// Quantro — Database Migration Runner (npm run db:migrate)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool } from '../api/_lib/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = path.resolve(__dirname, '../db');

async function migrate() {
  const pool = getPool();
  const files = fs.readdirSync(DB_DIR).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(DB_DIR, file), 'utf8');
    console.log(`Applying ${file}...`);
    await pool.query(sql);
    console.log(`  OK ${file}`);
  }
  await pool.end();
  console.log('All migrations applied successfully.');
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
