// Quantro — Zero-Trust Parameterized Data API (/api/data)
// Strict table/column allowlists + server-derived identity + 100% parameterized $1..$N SQL.
// Nationwide Scale: Public SELECTs support GET + Vercel Edge CDN (s-maxage=30, SWR=300).
import { query } from './_lib/db.js';
import { getAuthUser } from './_lib/auth.js';
import { TABLE_POLICIES } from './_lib/policies.js';

// Per-instance sliding-window rate limiter for write mutations (anti-spam guard)
const writeBuckets = new Map();
function checkWriteRateLimit(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  const now = Date.now();
  const win = 60_000;
  let list = writeBuckets.get(ip);
  if (!list) { list = []; writeBuckets.set(ip, list); }
  while (list.length && now - list[0] > win) list.shift();
  if (list.length >= 60) return false;
  list.push(now);
  if (writeBuckets.size > 2000) {
    const oldestKey = writeBuckets.keys().next().value;
    writeBuckets.delete(oldestKey);
  }
  return true;
}

function parseQueryPayload(req) {
  if (req.method === 'GET') {
    const q = req.query || {};
    let filters = [];
    let order = null;
    try { if (q.filters) filters = JSON.parse(String(q.filters)); } catch { filters = []; }
    try { if (q.order) order = JSON.parse(String(q.order)); } catch { order = null; }
    const limit = q.limit ? parseInt(String(q.limit), 10) : null;
    return {
      table: String(q.table || ''),
      op: 'select',
      filters,
      order,
      limit: Number.isFinite(limit) ? limit : null,
      payload: null,
      single: q.single === '1' || q.single === 'true',
      head: q.head === '1' || q.head === 'true',
    };
  }
  return req.body || {};
}

function assertCol(policy, col) {
  if (!policy.columns.includes(col)) {
    throw Object.assign(new Error(`Geçersiz kolon: ${col}`), { statusCode: 400 });
  }
  return col;
}

function buildFilterClauses(policy, filters, params) {
  const clauses = [];
  for (const f of Array.isArray(filters) ? filters : []) {
    const col = assertCol(policy, String(f.col || ''));
    const op = String(f.op || 'eq');
    if (op === 'eq') {
      clauses.push(`${col} = $${params.push(f.val)}`);
    } else if (op === 'ilike') {
      clauses.push(`${col} ILIKE $${params.push(f.val)}`);
    } else if (op === 'neq') {
      clauses.push(`${col} <> $${params.push(f.val)}`);
    } else if (op === 'in' && Array.isArray(f.val)) {
      clauses.push(`${col} = ANY($${params.push(f.val)})`);
    } else if (op === 'is' && f.val === null) {
      clauses.push(`${col} IS NULL`);
    } else {
      throw Object.assign(new Error(`Desteklenmeyen filtre operatörü: ${op}`), { statusCode: 400 });
    }
  }
  return clauses;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Sadece GET veya POST desteklenir.' });
  }

  try {
    const { table, op, filters = [], order = null, limit = null, payload = null, single = false, head = false } =
      parseQueryPayload(req);

    const policy = TABLE_POLICIES[table];
    if (!policy) {
      return res.status(400).json({ error: 'Geçersiz tablo adı.' });
    }

    const isPublicEdgeCacheable = req.method === 'GET' && op === 'select' && policy.publicRead && !policy.scopeRead;
    const user = isPublicEdgeCacheable ? null : getAuthUser(req);

    // ==================== SELECT ====================
    if (op === 'select') {
      if (!policy.publicRead && !user) {
        return res.status(401).json({ error: 'Bu veriyi görüntülemek için giriş yapmalısınız.' });
      }
      if (isPublicEdgeCacheable) {
        res.setHeader('Cache-Control', 'public, max-age=10, s-maxage=30, stale-while-revalidate=300');
        res.setHeader('CDN-Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
      }
      const params = [];
      const whereParts = [];
      if (policy.scopeRead && user) {
        whereParts.push(policy.scopeRead(user, params));
      } else if (policy.scopeRead && !policy.publicRead) {
        whereParts.push('FALSE');
      }
      whereParts.push(...buildFilterClauses(policy, filters, params));
      const whereSql = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : '';

      if (head) {
        const countRes = await query(`SELECT COUNT(*)::int AS cnt FROM public.${table} ${whereSql}`, params);
        return res.status(200).json({ data: null, count: countRes.rows[0]?.cnt || 0 });
      }

      let orderSql = '';
      if (order && order.col) {
        const col = assertCol(policy, String(order.col));
        const dir = order.ascending ? 'ASC' : 'DESC';
        orderSql = `ORDER BY ${col} ${dir}`;
      }

      let limitSql = 'LIMIT 200';
      if (Number.isInteger(limit) && limit > 0) {
        limitSql = `LIMIT ${Math.min(limit, 500)}`;
      }

      const colsSql = policy.columns.join(', ');
      const sql = `SELECT ${colsSql} FROM public.${table} ${whereSql} ${orderSql} ${limitSql}`;
      const result = await query(sql, params);
      const data = single ? result.rows[0] || null : result.rows;
      return res.status(200).json({ data, count: result.rowCount });
    }

    if (!checkWriteRateLimit(req)) {
      return res.status(429).json({ error: 'Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar deneyin.' });
    }

    // ==================== INSERT ====================
    if (op === 'insert') {
      if (!policy.allowPublicInsert && !user) {
        return res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
      }
      if (!policy.insertCols.length) {
        return res.status(403).json({ error: 'Bu tabloya doğrudan kayıt eklenemez.' });
      }
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ error: 'Geçersiz veri gövdesi.' });
      }

      // Build clean row ONLY from allowlisted insertCols + server-forced ownership columns
      const cleanRow = {};
      for (const col of policy.insertCols) {
        if (Object.prototype.hasOwnProperty.call(payload, col) && payload[col] !== undefined) {
          cleanRow[col] = payload[col];
        }
      }
      if (policy.forceInsert && user) {
        Object.assign(cleanRow, policy.forceInsert(user));
      }
      if (policy.validateInsert && user) {
        await policy.validateInsert(user, cleanRow, query);
      }

      const cols = Object.keys(cleanRow);
      if (!cols.length) {
        return res.status(400).json({ error: 'Eklenecek geçerli alan bulunamadı.' });
      }
      const params = cols.map((c) => cleanRow[c]);
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
      const sql = `INSERT INTO public.${table} (${cols.join(', ')}) VALUES (${placeholders}) RETURNING ${policy.columns.join(', ')}`;
      const result = await query(sql, params);
      return res.status(201).json({ data: single ? result.rows[0] || null : result.rows });
    }

    // ==================== UPDATE ====================
    if (op === 'update') {
      if (!user) return res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
      if (!policy.updateCols.length) {
        return res.status(403).json({ error: 'Bu tablo güncellenemez.' });
      }
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ error: 'Geçersiz güncelleme verisi.' });
      }

      const params = [];
      const setParts = [];
      for (const col of policy.updateCols) {
        if (Object.prototype.hasOwnProperty.call(payload, col) && payload[col] !== undefined) {
          setParts.push(`${col} = $${params.push(payload[col])}`);
        }
      }
      if (!setParts.length) {
        return res.status(400).json({ error: 'Güncellenecek geçerli alan yok.' });
      }

      const whereParts = [];
      if (policy.scopeWrite) whereParts.push(policy.scopeWrite(user, params));
      whereParts.push(...buildFilterClauses(policy, filters, params));
      if (!whereParts.length) {
        return res.status(400).json({ error: 'Güncelleme için koşul gereklidir.' });
      }

      const sql = `UPDATE public.${table} SET ${setParts.join(', ')} WHERE ${whereParts.join(' AND ')} RETURNING ${policy.columns.join(', ')}`;
      const result = await query(sql, params);
      return res.status(200).json({ data: single ? result.rows[0] || null : result.rows });
    }

    // ==================== DELETE ====================
    if (op === 'delete') {
      if (!user) return res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
      if (!policy.allowDelete) {
        return res.status(403).json({ error: 'Bu tablodan kayıt silinemez.' });
      }
      const params = [];
      const whereParts = [];
      if (policy.scopeWrite) whereParts.push(policy.scopeWrite(user, params));
      whereParts.push(...buildFilterClauses(policy, filters, params));
      if (!whereParts.length) {
        return res.status(400).json({ error: 'Silme için koşul gereklidir.' });
      }
      const sql = `DELETE FROM public.${table} WHERE ${whereParts.join(' AND ')} RETURNING id`;
      const result = await query(sql, params);
      return res.status(200).json({ data: result.rows });
    }

    return res.status(400).json({ error: 'Geçersiz işlem (op).' });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('[api/data]', err.message);
    return res.status(code).json({ error: code < 500 ? err.message : 'Veritabanı işlemi başarısız oldu.' });
  }
}
