import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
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
    'assets/js/api-client.js',
    'assets/js/config.js',
    'assets/js/app.js',
    'assets/js/task-board.js',
    'api/_lib/db.js',
    'api/_lib/auth.js',
    'api/_lib/policies.js',
    'api/auth.js',
    'api/data.js',
    'api/rpc.js',
    'api/health.js',
    'api/ai-assist.js',
    'scripts/build.mjs',
    'scripts/migrate.mjs',
    'tests/verify.mjs',
  ];
  for (const rel of files) {
    execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'pipe' });
  }
});

test('Zero external supabase.co URLs remain in client JS or built HTML', () => {
  for (const rel of ['assets/js/api-client.js', 'assets/js/config.js', 'assets/js/app.js', 'index.html']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!content.includes('.supabase.co'), `${rel} must not call *.supabase.co directly`);
  }
});

await test('Zero-trust policies block client writes to kpuanlar, rozetler, sertifikalar, and mentorlar.onayli', async () => {
  const { TABLE_POLICIES } = await import('../api/_lib/policies.js');
  assert.equal(TABLE_POLICIES.kpuanlar.insertCols.length, 0);
  assert.equal(TABLE_POLICIES.rozetler.insertCols.length, 0);
  assert.equal(TABLE_POLICIES.sertifikalar.insertCols.length, 0);
  assert.ok(!TABLE_POLICIES.mentorlar.insertCols.includes('onayli'));
  assert.ok(!TABLE_POLICIES.mentorlar.updateCols.includes('onayli'));
  assert.deepEqual(TABLE_POLICIES.dm_mesajlari.updateCols, ['okundu']);
});

await test('scrypt password hashing and HS256 JWT verification reject tampering', async () => {
  process.env.JWT_SECRET = 'test-secret-key-at-least-32-chars-long!!';
  const { hashPassword, verifyPassword, signSessionToken, verifySessionToken } = await import('../api/_lib/auth.js');
  const hash = hashPassword('Quantro2026!');
  assert.ok(verifyPassword('Quantro2026!', hash), 'Valid password must verify');
  assert.ok(!verifyPassword('WrongPass123', hash), 'Invalid password must fail');

  const token = signSessionToken({ id: 'u-123', email: 'test@quantro.tr', full_name: 'Test', role: 'user' });
  const verified = verifySessionToken(token);
  assert.equal(verified?.id, 'u-123');
  assert.equal(verified?.email, 'test@quantro.tr');
  assert.equal(verifySessionToken(token + 'tamper'), null, 'Tampered JWT must be rejected');
});

test('Zero legacy PHP files remain in repository', () => {
  const phpFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.php'));
  assert.equal(phpFiles.length, 0, `Legacy PHP files must be removed: ${phpFiles.join(', ')}`);
  assert.ok(!fs.existsSync(path.join(ROOT, 'templates')), 'Legacy templates/ directory must be removed');
  assert.ok(fs.existsSync(path.join(ROOT, 'src/pages/index.html')), 'src/pages/index.html must exist');
  assert.ok(fs.existsSync(path.join(ROOT, 'src/partials/header.html')), 'src/partials/header.html must exist');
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

test('All 15 built HTML pages have unique SEO tags, external assets, and zero PHP leaks', () => {
  const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && f !== '404.html');
  assert.equal(htmlFiles.length, 15, `Expected 15 HTML files, got ${htmlFiles.length}`);

  const titles = new Set();
  const descriptions = new Set();

  for (const file of htmlFiles) {
    const full = path.join(ROOT, file);
    const html = fs.readFileSync(full, 'utf8');
    const sizeKb = Buffer.byteLength(html, 'utf8') / 1024;

    assert.ok(sizeKb < 75, `${file} is too large (${sizeKb.toFixed(1)} KB) — inline bloat detected`);
    assert.ok(!html.includes('<?php'), `${file} contains unresolved PHP tag`);
    assert.ok(!/href="[^"]+\.php"/.test(html), `${file} contains raw .php link`);
    assert.ok(/href="assets\/css\/quantro\.min\.css\?v=[a-f0-9]+"/.test(html), `${file} missing content-hashed quantro.min.css bundle`);
    assert.ok(/src="assets\/js\/app\.js\?v=[a-f0-9]+"/.test(html), `${file} missing content-hashed app.js`);
    assert.ok(html.includes('rel="canonical"'), `${file} missing canonical link`);
    assert.ok(html.includes('property="og:title"'), `${file} missing og:title`);
    assert.ok(html.includes('property="og:image"'), `${file} missing og:image`);
    assert.ok(html.includes('application/ld+json'), `${file} missing JSON-LD structured data`);
    assert.ok(html.includes('<main id="main-content">'), `${file} missing <main> landmark`);
    assert.ok(html.includes('class="skip-link"'), `${file} missing WCAG skip-link`);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    assert.ok(titleMatch, `${file} missing <title>`);
    assert.ok(descMatch, `${file} missing meta description`);
    titles.add(titleMatch[1]);
    descriptions.add(descMatch[1]);
  }

  assert.equal(titles.size, 15, 'All 15 pages must have unique <title> tags');
  assert.equal(descriptions.size, 15, 'All 15 pages must have unique meta descriptions');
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

test('Auth bootstrap runs after Part 2 and legacy doLogin/doRegister mocks cannot overwrite Supabase', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  const part2Idx = appJs.indexOf('// === PART 2:');
  const bootstrapIdx = appJs.indexOf('// === BOOTSTRAP');
  assert.ok(part2Idx > 0 && bootstrapIdx > part2Idx, 'initApp() bootstrap must run after Part 2');
  const part2 = appJs.slice(part2Idx);
  assert.ok(!part2.includes('window.doLogin ='), 'Part 2 must not overwrite window.doLogin');
  assert.ok(!part2.includes('window.doRegister ='), 'Part 2 must not overwrite window.doRegister');
});

test('All inline button handlers across all 15 HTML pages + 404 resolve to defined functions', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
  const tbJs = fs.readFileSync(path.join(ROOT, 'assets/js/task-board.js'), 'utf8');
  const collectFuncs = (src) => {
    const s = new Set();
    for (const m of src.matchAll(/(?:window\.(\w+)\s*=|(?:async\s+)?function\s+(\w+)\s*\()/g)) {
      s.add(m[1] || m[2]);
    }
    return s;
  };
  const sharedFuncs = collectFuncs(appJs);
  const tbFuncs = collectFuncs(tbJs);
  const builtins = new Set(['if','for','while','switch','return','alert','confirm','location','window','document','event','this','console','parseInt','Number','encodeURIComponent','getElementById','closest','stopPropagation','preventDefault','click','focus','remove','add','toggle']);

  for (const file of fs.readdirSync(ROOT).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const localFuncs = collectFuncs(html);
    const avail = new Set([...sharedFuncs, ...localFuncs, ...(file === 'gorevler.html' ? tbFuncs : [])]);
    for (const m of html.matchAll(/on(?:click|change|input|submit|keydown)=["']([^"']+)["']/g)) {
      for (const fm of m[1].matchAll(/\b([a-zA-Z_$]\w*)\s*\(/g)) {
        const fn = fm[1];
        if (!builtins.has(fn)) {
          assert.ok(avail.has(fn), `${file}: unresolved handler function "${fn}" in "${m[1].slice(0, 60)}"`);
        }
      }
    }
  }
});

test('PWA manifest, Service Worker, HSTS Preload, and strict CSP are configured', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'manifest.webmanifest')), 'manifest.webmanifest missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'sw.js')), 'sw.js missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/css/quantro.min.css')), 'quantro.min.css bundle missing');
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const globalHeaders = vercel.headers[0]?.headers || [];
  const hsts = globalHeaders.find((h) => h.key === 'Strict-Transport-Security');
  const csp = globalHeaders.find((h) => h.key === 'Content-Security-Policy');
  assert.ok(hsts && hsts.value.includes('preload'), 'HSTS preload header missing');
  assert.ok(csp && csp.value.includes("connect-src 'self'"), 'Strict CSP connect-src self missing');
});

test('Edge-cached /api/metrics, GET /api/data caching, and auth/write rate limits are active', () => {
  const metricsApi = fs.readFileSync(path.join(ROOT, 'api/metrics.js'), 'utf8');
  const dataApi = fs.readFileSync(path.join(ROOT, 'api/data.js'), 'utf8');
  const authApi = fs.readFileSync(path.join(ROOT, 'api/auth.js'), 'utf8');
  assert.ok(metricsApi.includes('s-maxage=30'), '/api/metrics must set Edge s-maxage');
  assert.ok(dataApi.includes('s-maxage=30') && dataApi.includes('checkWriteRateLimit'), '/api/data must enable Edge GET caching & write rate limiting');
  assert.ok(authApi.includes('checkAuthRateLimit'), '/api/auth must enforce brute-force rate limiting');
});

test('Custom branded 404.html, KVKK gizlilik.html, change-password API and og-cover.svg exist', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/og-cover.svg')), 'assets/og-cover.svg missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'gizlilik.html')), 'gizlilik.html missing');
  const html404 = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
  assert.ok(html404.includes('noindex'), '404.html must be noindex');
  assert.ok(html404.includes('<main id="main-content">'), '404.html must include <main> landmark');
  const authApi = fs.readFileSync(path.join(ROOT, 'api/auth.js'), 'utf8');
  assert.ok(authApi.includes("action === 'change-password'"), 'api/auth.js missing change-password endpoint');
  assert.ok(authApi.includes("action === 'delete-account'"), 'api/auth.js missing delete-account endpoint');
});

test('Distributed PostgreSQL rate limiter is wired across api/auth.js and api/data.js', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'api/_lib/rate-limit.js')), 'api/_lib/rate-limit.js missing');
  const rl = fs.readFileSync(path.join(ROOT, 'api/_lib/rate-limit.js'), 'utf8');
  const authApi = fs.readFileSync(path.join(ROOT, 'api/auth.js'), 'utf8');
  const dataApi = fs.readFileSync(path.join(ROOT, 'api/data.js'), 'utf8');
  assert.ok(rl.includes('public.rate_limits'), 'rate-limit.js must use PostgreSQL rate_limits table');
  assert.ok(authApi.includes('checkDistributedRateLimit'), 'api/auth.js must use distributed rate limiter');
  assert.ok(dataApi.includes('checkDistributedRateLimit'), 'api/data.js must use distributed rate limiter');
});

test('Password reset (request-reset + confirm-reset) API and UI are wired cleanly', () => {
  const authApi = fs.readFileSync(path.join(ROOT, 'api/auth.js'), 'utf8');
  const headerHtml = fs.readFileSync(path.join(ROOT, 'src/partials/header.html'), 'utf8');
  assert.ok(authApi.includes("action === 'request-reset'"), 'api/auth.js missing request-reset');
  assert.ok(authApi.includes("action === 'confirm-reset'"), 'api/auth.js missing confirm-reset');
  assert.ok(headerHtml.includes('auth-reset-form') && headerHtml.includes('doRequestReset()'), 'header.html missing password reset UI');
});

console.log(`\n${passed} tests passed.`);
