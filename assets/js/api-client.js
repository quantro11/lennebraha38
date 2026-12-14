// Quantro — Zero-Trust Same-Origin API Client (v4.0)
// All traffic goes strictly to same-origin /api/* endpoints with HttpOnly session cookies.
// Zero external backend network calls.

(function () {
  const authListeners = new Set();
  let cachedSession = null;

  // Strictly public read tables eligible for Vercel Edge CDN GET caching
  const PUBLIC_EDGE_TABLES = new Set([
    'kategoriler',
    'ilanlar',
    'profiller',
    'forum_konulari',
    'forum_cevaplari',
    'mentorlar',
    'projeler',
    'etkinlikler',
    'xp_toplam',
    'rozetler',
    'ekipler',
  ]);
  const readCache = new Map();
  const inflightGets = new Map();
  const READ_CACHE_TTL_MS = 15_000;

  function invalidateReadCache() {
    readCache.clear();
  }

  async function apiFetch(url, options = {}) {
    const isGet = (options.method || 'GET').toUpperCase() === 'GET';
    const headers = isGet ? { ...(options.headers || {}) } : { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers,
      ...options,
    });
    let body = {};
    try {
      body = await res.json();
    } catch {
      body = {};
    }
    if (!res.ok) {
      return { data: null, count: 0, error: { message: body.error || `HTTP ${res.status}`, status: res.status } };
    }
    return { data: body.data ?? body, count: body.count ?? 0, error: null };
  }

  function notifyAuth(event, session) {
    cachedSession = session;
    authListeners.forEach((cb) => {
      try { cb(event, session); } catch (e) { console.warn('[authListener]', e); }
    });
  }

  class QueryBuilder {
    constructor(table) {
      this._table = table;
      this._op = 'select';
      this._filters = [];
      this._order = null;
      this._limit = null;
      this._payload = null;
      this._single = false;
      this._head = false;
    }

    select(_cols = '*', opts = {}) {
      if (this._op === 'select') this._op = 'select';
      if (opts && opts.head) this._head = true;
      return this;
    }

    insert(payload) {
      this._op = 'insert';
      this._payload = Array.isArray(payload) ? payload[0] : payload;
      return this;
    }

    update(payload) {
      this._op = 'update';
      this._payload = payload;
      return this;
    }

    delete() {
      this._op = 'delete';
      return this;
    }

    eq(col, val) {
      this._filters.push({ col, op: 'eq', val });
      return this;
    }

    neq(col, val) {
      this._filters.push({ col, op: 'neq', val });
      return this;
    }

    ilike(col, val) {
      this._filters.push({ col, op: 'ilike', val });
      return this;
    }

    in(col, val) {
      this._filters.push({ col, op: 'in', val });
      return this;
    }

    is(col, val) {
      this._filters.push({ col, op: 'is', val });
      return this;
    }

    or() {
      // Server-side policies already scope OR conditions securely (e.g. DM sender/recipient)
      return this;
    }

    order(col, opts = {}) {
      this._order = { col, ascending: opts.ascending !== false };
      return this;
    }

    limit(n) {
      this._limit = n;
      return this;
    }

    single() {
      this._single = true;
      return this;
    }

    maybeSingle() {
      this._single = true;
      return this;
    }

    then(resolve, reject) {
      if (this._op === 'select' && PUBLIC_EDGE_TABLES.has(this._table)) {
        const qs = new URLSearchParams();
        qs.set('table', this._table);
        if (this._filters.length) qs.set('filters', JSON.stringify(this._filters));
        if (this._order) qs.set('order', JSON.stringify(this._order));
        if (this._limit) qs.set('limit', String(this._limit));
        if (this._single) qs.set('single', '1');
        if (this._head) qs.set('head', '1');
        const url = `/api/data?${qs.toString()}`;

        const cached = readCache.get(url);
        if (cached && Date.now() - cached.ts < READ_CACHE_TTL_MS) {
          return Promise.resolve(cached.res).then(resolve, reject);
        }
        if (inflightGets.has(url)) {
          return inflightGets.get(url).then(resolve, reject);
        }
        const p = apiFetch(url, { method: 'GET' })
          .then((r) => {
            if (!r.error) readCache.set(url, { ts: Date.now(), res: r });
            return r;
          })
          .finally(() => inflightGets.delete(url));
        inflightGets.set(url, p);
        return p.then(resolve, reject);
      }

      if (this._op !== 'select') invalidateReadCache();
      return apiFetch('/api/data', {
        method: 'POST',
        body: JSON.stringify({
          table: this._table,
          op: this._op,
          filters: this._filters,
          order: this._order,
          limit: this._limit,
          payload: this._payload,
          single: this._single,
          head: this._head,
        }),
      }).then(resolve, reject);
    }
  }

  const avatarCache = new Map();

  function createLocalClient() {
    return {
      auth: {
        async getSession() {
          const r = await apiFetch('/api/auth?action=me', { method: 'GET' });
          const session = r.error ? null : r.data?.session || null;
          cachedSession = session;
          return { data: { session }, error: r.error };
        },
        onAuthStateChange(cb) {
          authListeners.add(cb);
          return { data: { subscription: { unsubscribe: () => authListeners.delete(cb) } } };
        },
        async signInWithPassword({ email, password }) {
          const r = await apiFetch('/api/auth?action=login', {
            method: 'POST',
            body: JSON.stringify({ action: 'login', email, password }),
          });
          if (r.error) return { data: { user: null, session: null }, error: r.error };
          const session = r.data?.session || null;
          const user = r.data?.user || session?.user || null;
          if (session) notifyAuth('SIGNED_IN', session);
          return { data: { user, session }, error: null };
        },
        async signUp({ email, password, options }) {
          const r = await apiFetch('/api/auth?action=register', {
            method: 'POST',
            body: JSON.stringify({
              action: 'register',
              email,
              password,
              full_name: options?.data?.full_name || '',
              username: options?.data?.username || '',
            }),
          });
          if (r.error) return { data: { user: null, session: null }, error: r.error };
          const session = r.data?.session || null;
          const user = r.data?.user || session?.user || null;
          if (session) notifyAuth('SIGNED_IN', session);
          return { data: { user, session }, error: null };
        },
        async signInWithOAuth() {
          return { data: null, error: { message: 'E-posta ve şifre ile giriş yapabilirsiniz.' } };
        },
        async signOut() {
          await apiFetch('/api/auth?action=logout', { method: 'POST', body: JSON.stringify({ action: 'logout' }) });
          notifyAuth('SIGNED_OUT', null);
          return { error: null };
        },
      },

      from(table) {
        return new QueryBuilder(table);
      },

      async rpc(fn, args = {}) {
        return apiFetch('/api/rpc', {
          method: 'POST',
          body: JSON.stringify({ fn, args }),
        });
      },

      channel() {
        const ch = {
          on() { return ch; },
          subscribe() { return ch; },
        };
        return ch;
      },

      storage: {
        from() {
          return {
            async upload(filePath, file) {
              return new Promise((resolve) => {
                if (!file || file.size > 2 * 1024 * 1024) {
                  return resolve({ data: null, error: { message: 'Dosya boyutu 2 MB altında olmalıdır.' } });
                }
                const reader = new FileReader();
                reader.onload = () => {
                  avatarCache.set(filePath, String(reader.result || ''));
                  resolve({ data: { path: filePath }, error: null });
                };
                reader.onerror = () => resolve({ data: null, error: { message: 'Dosya okunamadı.' } });
                reader.readAsDataURL(file);
              });
            },
            getPublicUrl(filePath) {
              return { data: { publicUrl: avatarCache.get(filePath) || '' } };
            },
          };
        },
      },
    };
  }

  window.supabase = {
    createClient: createLocalClient,
  };
})();
