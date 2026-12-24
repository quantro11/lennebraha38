// Quantro — Zero-Trust Authentication Endpoint (/api/auth)
// Parameterized SQL + scrypt password hashing + HttpOnly SameSite=Lax JWT cookie.
import crypto from 'node:crypto';
import { query } from './_lib/db.js';
import { checkDistributedRateLimit } from './_lib/rate-limit.js';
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

async function checkAuthRateLimit(req) {
  return checkDistributedRateLimit(req, 'auth', 15, 300);
}

let resetTableEnsured = false;
async function ensurePasswordResetsTable() {
  if (resetTableEnsured) return;
  await query(`
    CREATE TABLE IF NOT EXISTS public.password_resets (
      id SERIAL PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      token_hash VARCHAR(128) NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT now()
    )
  `);
  resetTableEnsured = true;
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

    if (
      (action === 'register' ||
        action === 'login' ||
        action === 'change-password' ||
        action === 'delete-account' ||
        action === 'request-reset' ||
        action === 'confirm-reset') &&
      !(await checkAuthRateLimit(req))
    ) {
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

    if (action === 'request-reset') {
      const email = String(req.body?.email || '').trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
      }
      await ensurePasswordResetsTable();
      const found = await query('SELECT id, email, full_name FROM public.users WHERE lower(email) = lower($1) LIMIT 1', [email]);
      const user = found.rows[0];
      if (user) {
        const rawToken = crypto.randomBytes(24).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        await query(
          `INSERT INTO public.password_resets (user_id, token_hash, expires_at)
           VALUES ($1, $2, now() + interval '15 minutes')`,
          [user.id, tokenHash]
        );
        if (process.env.RESEND_API_KEY) {
          const siteUrl = (process.env.SITE_URL || 'https://quantroabs.vercel.app').replace(/\/$/, '');
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM || 'Quantro <onboarding@resend.dev>',
              to: [user.email],
              subject: 'Quantro Şifre Sıfırlama Kodu',
              text: `Merhaba ${user.full_name || ''},\n\nŞifre sıfırlama kodunuz (15 dakika geçerli): ${rawToken}\n\nVeya bağlantı: ${siteUrl}/?reset=${rawToken}`,
            }),
          }).catch(() => {});
        }
      }
      // Anti-enumeration: always return generic 200 success
      return res.status(200).json({
        ok: true,
        message: 'E-posta kayıtlıysa şifre sıfırlama talimatları gönderildi.',
      });
    }

    if (action === 'confirm-reset') {
      const rawToken = String(req.body?.token || '').trim();
      const newPassword = String(req.body?.newPassword || '');
      if (!rawToken || rawToken.length < 16) {
        return res.status(400).json({ error: 'Geçersiz sıfırlama kodu.' });
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        return res.status(400).json({ error: 'Yeni şifre 6 ile 128 karakter arasında olmalıdır.' });
      }
      await ensurePasswordResetsTable();
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const found = await query(
        `SELECT id, user_id FROM public.password_resets
         WHERE token_hash = $1 AND used = false AND expires_at > now()
         LIMIT 1`,
        [tokenHash]
      );
      const rec = found.rows[0];
      if (!rec) {
        return res.status(400).json({ error: 'Sıfırlama kodu geçersiz veya süresi dolmuş.' });
      }
      const nextHash = hashPassword(newPassword);
      await query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [nextHash, rec.user_id]);
      await query('UPDATE public.password_resets SET used = true WHERE id = $1', [rec.id]);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Geçersiz kimlik doğrulama işlemi.' });
  } catch (err) {
    console.error('[api/auth]', err.message);
    return res.status(500).json({ error: 'Sunucu hatası. Veritabanı bağlantısını kontrol edin.' });
  }
}
