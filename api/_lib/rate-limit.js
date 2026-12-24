// Quantro — Distributed PostgreSQL Sliding-Window Rate Limiter
// Shared across all Vercel Serverless instances with automatic in-memory fallback.
import { query } from './db.js';

const fallbackBuckets = new Map();
let tableEnsured = false;

function getClientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon')
    .split(',')[0]
    .trim()
    .slice(0, 80);
}

function checkFallback(key, maxHits, windowMs) {
  const now = Date.now();
  let list = fallbackBuckets.get(key);
  if (!list) { list = []; fallbackBuckets.set(key, list); }
  while (list.length && now - list[0] > windowMs) list.shift();
  if (list.length >= maxHits) return false;
  list.push(now);
  if (fallbackBuckets.size > 2000) fallbackBuckets.delete(fallbackBuckets.keys().next().value);
  return true;
}

export async function checkDistributedRateLimit(req, scope, maxHits, windowSeconds) {
  const ip = getClientIp(req);
  const bucketKey = `${scope}:${ip}`;
  try {
    if (!tableEnsured) {
      await query(`
        CREATE TABLE IF NOT EXISTS public.rate_limits (
          bucket_key VARCHAR(160) PRIMARY KEY,
          hits INTEGER NOT NULL DEFAULT 1,
          reset_at TIMESTAMPTZ NOT NULL
        )
      `);
      tableEnsured = true;
    }
    const res = await query(
      `INSERT INTO public.rate_limits (bucket_key, hits, reset_at)
       VALUES ($1, 1, now() + ($2 || ' seconds')::interval)
       ON CONFLICT (bucket_key) DO UPDATE
       SET hits = CASE WHEN public.rate_limits.reset_at < now() THEN 1 ELSE public.rate_limits.hits + 1 END,
           reset_at = CASE WHEN public.rate_limits.reset_at < now() THEN now() + ($2 || ' seconds')::interval ELSE public.rate_limits.reset_at END
       RETURNING hits`,
      [bucketKey, String(windowSeconds)]
    );
    const hits = Number(res.rows[0]?.hits || 1);
    return hits <= maxHits;
  } catch {
    return checkFallback(bucketKey, maxHits, windowSeconds * 1000);
  }
}
