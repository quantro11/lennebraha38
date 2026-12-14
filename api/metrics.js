// Quantro — Single-Query Edge-Cached Live Metrics Endpoint (/api/metrics)
// Replaces 5 separate homepage API requests with 1 Edge-cached SQL query.
import { query } from './_lib/db.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Sadece GET desteklenir.' });
  }

  try {
    const [countsRes, topRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM public.kategoriler) AS kategoriler,
          (SELECT COUNT(*)::int FROM public.ilanlar) AS ilanlar,
          (SELECT COUNT(*)::int FROM public.profiller) AS profiller,
          (SELECT COUNT(*)::int FROM public.forum_konulari) AS forum
      `),
      query(`
        SELECT x.kullanici_id, x.xp, COALESCE(p.isim, u.full_name, 'Yarışmacı') AS isim
        FROM public.xp_toplam x
        LEFT JOIN public.profiller p ON p.user_id = x.kullanici_id
        LEFT JOIN public.users u ON u.id = x.kullanici_id
        ORDER BY x.xp DESC
        LIMIT 3
      `),
    ]);

    const c = countsRes.rows[0] || { kategoriler: 14, ilanlar: 0, profiller: 0, forum: 0 };
    res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=30, stale-while-revalidate=300');
    res.setHeader('CDN-Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    return res.status(200).json({
      kategoriler: c.kategoriler,
      ilanlar: c.ilanlar,
      profiller: c.profiller,
      forum: c.forum,
      top_xp: topRes.rows || [],
    });
  } catch (err) {
    console.error('[/api/metrics] error:', err.message);
    return res.status(500).json({ error: 'Metrikler alınamadı.' });
  }
}
