// Quantro — Parameterized PostgreSQL Connection Pool + Auto-Bootstrap (Zero-Trust Backend)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pool;
let schemaReadyPromise = null;

export function getPool() {
  if (!pool) {
    const connectionString =
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.QUANTROABS_DATABASE_URL ||
      process.env.QUANTROABS_POSTGRES_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not configured.');
    }
    const isLocal =
      connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
      statement_timeout: 8_000,
    });
  }
  return pool;
}

/**
 * Idempotently initializes all 22 tables + seed data on the first cold start
 * if public.users does not yet exist. Safe to run on any fresh Postgres / Neon DB.
 */
export async function ensureSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const p = getPool();
      const dbDir = path.resolve(__dirname, '../../db');
      const check = await p.query("SELECT to_regclass('public.users') AS tbl");
      if (!check.rows[0]?.tbl) {
        const schemaSql = fs.readFileSync(path.join(dbDir, '001_schema.sql'), 'utf8');
        const seedSql = fs.readFileSync(path.join(dbDir, '002_seed.sql'), 'utf8');
        await p.query(schemaSql);
        await p.query(seedSql);
      } else {
        const hasIlan = await p.query('SELECT 1 FROM public.ilanlar LIMIT 1');
        if (hasIlan.rowCount === 0) {
          const seedSql = fs.readFileSync(path.join(dbDir, '002_seed.sql'), 'utf8');
          await p.query(seedSql);
        }
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

/**
 * Execute a strictly parameterized SQL query ($1, $2, ...).
 * Never interpolate untrusted input into `text`.
 */
export async function query(text, params = []) {
  await ensureSchema();
  return getPool().query(text, params);
}

/**
 * Execute multiple parameterized queries atomically inside a transaction.
 */
export async function withTransaction(fn) {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
