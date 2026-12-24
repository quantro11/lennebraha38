// Quantro — Zero-Trust Authentication Endpoint (/api/auth)
// Parameterized SQL + scrypt password hashing + HttpOnly SameSite=Lax JWT cookie.
import { query } from './_lib/db.js';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  setSessionCookie,
  clearSessionCookie,
  getAuthUser,
  formatSessionUser,
} from './_lib/auth.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Per-IP brute-force protection for login/register (15 attempts per 5 minutes)
const authBuckets = new Map();
function checkAuthRateLimit(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon').split(',')[0].trim();
  const now = Date.now();
  const win = 5 * 60_000;
  let list = authBuckets.get(ip);
  if (!list) { list = []; authBuckets.set(ip, list); }
  while (list.length && now - list[0] > win) list.shift();
  if (list.length >= 15) return false;
  list.push(now);
  if (authBuckets.size > 2000) {
    authBuckets.delete(authBuckets.keys().next().value);
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const action = (req.query?.action || req.body?.action || '').toString().toLowerCase();

  try {
    if (req.method === 'GET' && action === 'me') {
      const user = getAuthUser(req);
      return res.status(200).json({
        session: user ? { user: formatSessionUser(user) } : null,
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Desteklenmeyen HTTP metodu.' });
    }

    if (action === 'logout') {
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

    if ((action === 'register' || action === 'login' || action === 'change-password' || action === 'delete-account') && !checkAuthRateLimit(req)) {
      return res.status(429).json({ error: 'Çok fazla deneme yapıldı. Lütfen birkaç dakika sonra tekrar deneyin.' });
    }

    if (action === 'register') {
      const email = String(req.body?.email || '').trim().toLowerCase();
      const password = String(req.body?.password || '');
      const fullName = String(req.body?.full_name || req.body?.name || '').trim().slice(0, 160);
      const username = String(req.body?.username || '').trim().slice(0, 80);

      if (!fullName || !email || !password) {
        return res.status(400).json({ error: 'Lütfen tüm zorunlu alanları doldurun.' });
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
      }
      if (password.length < 6 || password.length > 128) {
        return res.status(400).json({ error: 'Şifre 6 ile 128 karakter arasında olmalıdır.' });
      }

      const existing = await query('SELECT id FROM public.users WHERE lower(email) = lower($1) LIMIT 1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı dene.' });
      }

      const passwordHash = hashPassword(password);
      const inserted = await query(
        `INSERT INTO public.users (email, password_hash, full_name, username)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, full_name, username, role`,
        [email, passwordHash, fullName, username]
      );
      const user = inserted.rows[0];

      // Server-side initial XP & welcome badge (never trusted from client)
      await query(
        `INSERT INTO public.kpuanlar (kullanici_id, olay, xp) VALUES ($1, $2, $3)`,
        [user.id, 'kayit', 40]
      ).catch(() => {});
      await query(
        `INSERT INTO public.rozetler (kullanici_id, kod) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [user.id, 'ilk-kayit']
      ).catch(() => {});

      const token = signSessionToken(user);
      setSessionCookie(res, token);
      return res.status(201).json({
        user: formatSessionUser(user),
        session: { user: formatSessionUser(user) },
      });
    }

    if (action === 'login') {
      const identifier = String(req.body?.email || '').trim();
      const password = String(req.body?.password || '');
      if (!identifier || !password) {
        return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
      }

      const found = await query(
        `SELECT id, email, password_hash, full_name, username, role
         FROM public.users
         WHERE lower(email) = lower($1) OR (username <> '' AND lower(username) = lower($1))
         LIMIT 1`,
        [identifier]
      );
      const user = found.rows[0];
      if (!user || !verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
      }

      const token = signSessionToken(user);
      setSessionCookie(res, token);
      return res.status(200).json({
        user: formatSessionUser(user),
        session: { user: formatSessionUser(user) },
      });
    }

    if (action === 'change-password') {
      const authUser = getAuthUser(req);
      if (!authUser) {
        return res.status(401).json({ error: 'Şifre değiştirmek için giriş yapmalısınız.' });
      }
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Mevcut şifre ve yeni şifre gereklidir.' });
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({ error: 'Yeni şifre 6 ile 128 karakter arasında olmalıdır.' });
      }
      if (currentPassword === newPassword) {
        return res.status(400).json({ error: 'Yeni şifre mevcut şifrenizden farklı olmalıdır.' });
      }

      const found = await query('SELECT id, password_hash FROM public.users WHERE id = $1 LIMIT 1', [authUser.id]);
      const row = found.rows[0];
      if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        return res.status(401).json({ error: 'Mevcut şifreniz hatalı.' });
      }

      const nextHash = hashPassword(newPassword);
      await query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [nextHash, authUser.id]);
      return res.status(200).json({ ok: true });
    }

    if (action === 'delete-account') {
      const authUser = getAuthUser(req);
      if (!authUser) {
        return res.status(401).json({ error: 'Hesap silmek için giriş yapmalısınız.' });
      }
      await query('DELETE FROM public.users WHERE id = $1', [authUser.id]);
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Geçersiz kimlik doğrulama işlemi.' });
  } catch (err) {
    console.error('[api/auth]', err.message);
    return res.status(500).json({ error: 'Sunucu hatası. Veritabanı bağlantısını kontrol edin.' });
  }
}
