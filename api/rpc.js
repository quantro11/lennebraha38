// Quantro — Zero-Trust Server RPC Endpoint (/api/rpc)
// Handles allowlisted XP awards, badge grants, public certificate verification, and team invite acceptance.
import { query, withTransaction } from './_lib/db.js';
import { getAuthUser } from './_lib/auth.js';

const XP_ALLOWLIST = Object.freeze({
  kayit: 40,
  'profil-olustur': 50,
  'gunluk-giris': 5,
  'forum-konu': 10,
  'forum-cevap': 5,
  'proje-ekle': 20,
  'proje-asama': 15,
  'mentor-ol': 25,
  'yarisma-kayit': 40,
  'ilan-basvuru': 15,
  'ilan-ekle': 20,
  'ekip-katil': 30,
  'ekip-kur': 30,
  'gorev-tamamla': 10,
});

const BADGE_ALLOWLIST = new Set([
  'ilk-kayit',
  'profil-tam',
  'forumcu',
  'proje-sahibi',
  'mentor',
  'ekip-lideri',
  'yarismaci',
]);

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Sadece POST desteklenir.' });
  }

  const { fn, args = {} } = req.body || {};
  const user = getAuthUser(req);

  try {
    // 1. Public certificate verification (no auth required)
    if (fn === 'sertifika_dogrula') {
      const token = String(args.p_token || '').trim();
      if (!token) return res.status(200).json({ data: [] });
      const r = await query(
        `SELECT kullanici_ad, baslik, derece, tarih FROM public.sertifikalar WHERE token = $1 LIMIT 1`,
        [token]
      );
      return res.status(200).json({ data: r.rows });
    }

    if (!user) {
      return res.status(401).json({ error: 'Bu işlem için giriş yapmalısınız.' });
    }

    // 2. Server-allowlisted XP award (ignores any client-supplied XP amount)
    if (fn === 'xp_ekle') {
      const olay = String(args.p_olay || '').trim();
      const xp = XP_ALLOWLIST[olay];
      if (!xp) return res.status(200).json({ data: 'GECERSIZ_OLAY' });

      const recent = await query(
        `SELECT 1 FROM public.kpuanlar WHERE kullanici_id = $1 AND olay = $2 AND tarih > now() - interval '12 hours' LIMIT 1`,
        [user.id, olay]
      );
      if (recent.rows.length > 0) return res.status(200).json({ data: 'TEKRAR' });

      await query(`INSERT INTO public.kpuanlar (kullanici_id, olay, xp) VALUES ($1, $2, $3)`, [user.id, olay, xp]);
      return res.status(200).json({ data: 'OK' });
    }

    // 3. Server-allowlisted badge award
    if (fn === 'rozet_ver') {
      const kod = String(args.p_kod || '').trim();
      if (!BADGE_ALLOWLIST.has(kod)) return res.status(200).json({ data: 'GECERSIZ_ROZET' });
      await query(
        `INSERT INTO public.rozetler (kullanici_id, kod) VALUES ($1, $2) ON CONFLICT (kullanici_id, kod) DO NOTHING`,
        [user.id, kod]
      );
      return res.status(200).json({ data: 'OK' });
    }

    // 4. Atomic team invite acceptance
    if (fn === 'ekip_daveti_kabul') {
      const token = String(args.p_token || '').trim();
      if (!token) return res.status(400).json({ error: 'DAVET_BULUNAMADI' });

      const result = await withTransaction(async (client) => {
        const invRes = await client.query(`SELECT * FROM public.ekip_davetleri WHERE token = $1 FOR UPDATE`, [token]);
        const invite = invRes.rows[0];
        if (!invite || invite.durum !== 'bekliyor') {
          throw Object.assign(new Error('DAVET_BULUNAMADI'), { statusCode: 404 });
        }
        if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
          throw Object.assign(new Error('EPOSTA_ESLESMIYOR'), { statusCode: 403 });
        }

        const teamRes = await client.query(`SELECT * FROM public.ekipler WHERE id = $1 FOR UPDATE`, [invite.ekip_id]);
        const ekip = teamRes.rows[0];
        if (!ekip) throw Object.assign(new Error('DAVET_BULUNAMADI'), { statusCode: 404 });

        const already = await client.query(
          `SELECT 1 FROM public.ekip_uyeleri WHERE ekip_id = $1 AND lower(kullanici_email) = lower($2)`,
          [invite.ekip_id, user.email]
        );
        if (already.rows.length > 0) {
          await client.query(`UPDATE public.ekip_davetleri SET durum = 'kabul', kabul_tarihi = now() WHERE id = $1`, [invite.id]);
          return 'zaten_uye';
        }

        if (ekip.uye_sayisi >= ekip.max_uye) {
          throw Object.assign(new Error('EKIP_DOLU'), { statusCode: 409 });
        }

        await client.query(
          `INSERT INTO public.ekip_uyeleri (ekip_id, kullanici_email, kullanici_id, rol) VALUES ($1, $2, $3, 'uye')`,
          [invite.ekip_id, user.email, user.id]
        );
        await client.query(`UPDATE public.ekipler SET uye_sayisi = uye_sayisi + 1 WHERE id = $1`, [invite.ekip_id]);
        await client.query(`UPDATE public.ekip_davetleri SET durum = 'kabul', kabul_tarihi = now() WHERE id = $1`, [invite.id]);
        return 'kabul';
      });

      return res.status(200).json({ data: result });
    }

    return res.status(400).json({ error: 'Bilinmeyen RPC fonksiyonu.' });
  } catch (err) {
    const code = err.statusCode || 500;
    console.error('[api/rpc]', err.message);
    return res.status(code).json({ error: err.message || 'RPC hatası.' });
  }
}
