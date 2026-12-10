// Quantro — Health Check Endpoint (/api/health)
import { query } from './_lib/db.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const r = await query('SELECT 1 AS ok');
    return res.status(200).json({
      status: 'ok',
      app: 'Quantro',
      version: '4.0.0',
      database: r.rows[0]?.ok === 1 ? 'connected' : 'unknown',
    });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      app: 'Quantro',
      version: '4.0.0',
      error: err.message,
    });
  }
}
