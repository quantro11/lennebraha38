import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('Running Quantro Verification Suite...\n');

test('JS syntax check passes on all scripts and API routes', () => {
  const files = [
    'assets/js/app.js',
    'assets/js/task-board.js',
    'api/ai-assist.js',
    'scripts/build.mjs',
    'tests/verify.mjs',
  ];
  for (const rel of files) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'pipe' });
  }
});

test('No direct browser calls to api.anthropic.com in client JS', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  assert.ok(!appJs.includes('api.anthropic.com'), 'Client JS must call /api/ai-assist, not api.anthropic.com directly');
  assert.ok(appJs.includes("fetch('/api/ai-assist'"), 'Client JS must use /api/ai-assist endpoint');
});

test('No unescaped string-interpolated XSS patterns in onclick handlers', () => {
  for (const rel of ['assets/js/app.js', 'assets/js/task-board.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes("openDmModal(''+"), `Unescaped openDmModal onclick in ${rel}`);
    assert.ok(!content.includes("mentorTalebiModal(${m.id}, '"), `Unescaped mentorTalebiModal onclick in ${rel}`);
    assert.ok(!content.includes("kopyalaDavetLinkiBasit('${"), `Unescaped kopyalaDavetLinkiBasit onclick in ${rel}`);
  }
});

test('Certificate verification uses public RPC and escapes output', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  assert.ok(appJs.includes("supabase.rpc('sertifika_dogrula'"), 'sertifikaDogrula must call sertifika_dogrula RPC');
  assert.ok(appJs.includes('${escapeHtml(data.baslik)}'), 'Certificate title must be HTML-escaped');
});

test('All 14 built HTML pages have unique SEO tags, external assets, and zero PHP leaks', () => {
  const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'));
  assert.equal(htmlFiles.length, 14, `Expected 14 HTML files, got ${htmlFiles.length}`);

  const titles = new Set();
  const descriptions = new Set();

  for (const file of htmlFiles) {
    const full = path.join(ROOT, file);
    const html = fs.readFileSync(full, 'utf8');
    const sizeKb = Buffer.byteLength(html, 'utf8') / 1024;

    assert.ok(sizeKb < 75, `${file} is too large (${sizeKb.toFixed(1)} KB) — inline bloat detected`);
    assert.ok(!html.includes('<?php'), `${file} contains unresolved PHP tag`);
    assert.ok(!/href="[^"]+\.php"/.test(html), `${file} contains raw .php link`);
    assert.ok(html.includes('href="assets/css/main.css"'), `${file} missing external main.css`);
    assert.ok(html.includes('src="assets/js/app.js"'), `${file} missing external app.js`);
    assert.ok(html.includes('rel="canonical"'), `${file} missing canonical link`);
    assert.ok(html.includes('property="og:title"'), `${file} missing og:title`);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    assert.ok(titleMatch, `${file} missing <title>`);
    assert.ok(descMatch, `${file} missing meta description`);
    titles.add(titleMatch[1]);
    descriptions.add(descMatch[1]);
  }

  assert.equal(titles.size, 14, 'All 14 pages must have unique <title> tags');
  assert.equal(descriptions.size, 14, 'All 14 pages must have unique meta descriptions');
});

test('SQL migrations are consolidated and every table has RLS enabled', () => {
  const rootSql = fs.readdirSync(ROOT).filter((f) => f.endsWith('.sql'));
  assert.equal(rootSql.length, 0, `Legacy root SQL files must be removed: ${rootSql.join(', ')}`);

  const schema = fs.readFileSync(path.join(ROOT, 'supabase/migrations/001_schema.sql'), 'utf8');
  const rls = fs.readFileSync(path.join(ROOT, 'supabase/migrations/002_rls_and_rpcs.sql'), 'utf8');

  const tables = [...schema.matchAll(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.(\w+)/gi)].map((m) => m[1]);
  assert.ok(tables.length >= 20, `Expected at least 20 tables, found ${tables.length}`);

  for (const tbl of tables) {
    const pattern = new RegExp(`ALTER\\s+TABLE\\s+public\\.${tbl}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`, 'i');
    assert.ok(pattern.test(rls), `Table public.${tbl} is missing ENABLE ROW LEVEL SECURITY`);
  }

  assert.ok(!/CREATE\s+POLICY.*ON\s+public\.kpuanlar\s+FOR\s+INSERT/i.test(rls), 'kpuanlar must not allow direct client INSERT');
  assert.ok(!/CREATE\s+POLICY.*ON\s+public\.rozetler\s+FOR\s+INSERT/i.test(rls), 'rozetler must not allow direct client INSERT');
  assert.ok(!/CREATE\s+POLICY.*ON\s+public\.sertifikalar\s+FOR\s+INSERT/i.test(rls), 'sertifikalar must not allow direct client INSERT');
  assert.ok(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.sertifika_dogrula/i.test(rls), 'sertifika_dogrula RPC must exist');
});

test('SEO and Vercel security configuration files exist', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'robots.txt')), 'robots.txt missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'sitemap.xml')), 'sitemap.xml missing');
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.equal(vercel.cleanUrls, true);
  assert.ok(Array.isArray(vercel.headers) && vercel.headers.length >= 2, 'vercel.json must define security & cache headers');
});

console.log(`\n${passed} tests passed.`);
