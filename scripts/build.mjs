import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = process.env.SITE_URL || 'https://quantroabs.vercel.app';
const SUPABASE_SDK_VERSION = '2.49.1';

function assetVer(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/:(\s*)/g, ':')
    .trim();
}

const PAGE_META = {
  index: {
    title: 'Quantro ABS · Türkiye Yarışma ve Takım Kurma Platformu',
    description:
      'Quantro ABS — Teknofest, TÜBİTAK, ACM-ICPC ve CTF için takımını kur, mentorunu seç, Kanban panosunda ilerle ve projeni büyüt.',
    path: '/',
    priority: '1.0',
  },
  ilanlar: {
    title: 'Takım & Proje İlanları · Quantro',
    description:
      'Teknofest, TÜBİTAK ve yazılım yarışmaları için aktif takım arkadaşı, mentör ve proje ortağı ilanlarını keşfet.',
    path: '/ilanlar',
    priority: '0.9',
  },
  yarismalar: {
    title: 'Yarışmalar ve Başvuru Takibi · Quantro',
    description:
      'Türkiye ve dünyadaki teknoloji, bilim, algoritma ve siber güvenlik yarışmalarını takip et, başvurularını yönet.',
    path: '/yarismalar',
    priority: '0.9',
  },
  gorevler: {
    title: 'Ekipler ve Kanban Görev Panosu · Quantro',
    description:
      'Yarışma ekibini kur, davet linki ile üye ekle, Kanban görev panosu ve ekip duyurularıyla projeni yönet.',
    path: '/gorevler',
    priority: '0.8',
  },
  profiller: {
    title: 'Yarışmacı Profilleri · Quantro',
    description:
      'Yeteneklere, şehre ve müsaitlik durumuna göre yarışmacı profillerini incele ve ekibine uygun arkadaşları bul.',
    path: '/profiller',
    priority: '0.8',
  },
  forum: {
    title: 'Topluluk Forumu · Quantro',
    description:
      'Yarışmalar, takım kurma, teknik sorular ve mentorluk üzerine toplulukla tartış.',
    path: '/forum',
    priority: '0.8',
  },
  mentorlar: {
    title: 'Mentorlar · Quantro',
    description:
      'Deneyimli mentorlardan destek al veya tecrübeni yeni yarışmacılarla paylaş.',
    path: '/mentorlar',
    priority: '0.8',
  },
  projeler: {
    title: 'Projeler ve Kuluçka · Quantro',
    description:
      'Yarışma sonrası projeni fikirden MVP, yayın ve yatırımcı aşamasına kadar adım adım büyüt.',
    path: '/projeler',
    priority: '0.8',
  },
  liderlik: {
    title: 'Liderlik Tablosu ve Rozetler · Quantro',
    description:
      'Topluluk aktivitelerinden XP kazan, seviye atla, rozetlerini topla ve liderlik sıralamasında yerini al.',
    path: '/liderlik',
    priority: '0.7',
  },
  takvim: {
    title: 'Yarışma ve Etkinlik Takvimi · Quantro',
    description:
      'Yarışma son başvuru tarihlerini, önemli günleri ve topluluk etkinliklerini tek takvimde takip et.',
    path: '/takvim',
    priority: '0.7',
  },
  dogrula: {
    title: 'Sertifika Doğrulama · Quantro',
    description:
      'Quantro sertifika token kodu ile yarışma ve başarı sertifikalarının geçerliliğini anında doğrula.',
    path: '/dogrula',
    priority: '0.7',
  },
  panel: {
    title: 'Topluluk Analitik Paneli · Quantro',
    description:
      'Quantro topluluğundaki aktif ilanlar, projeler, ekipler ve etkinliklere genel bakış.',
    path: '/panel',
    priority: '0.6',
  },
  sss: {
    title: 'Sıkça Sorulan Sorular · Quantro',
    description:
      'Quantro platformu, takım kurma, ilan yayınlama ve yarışma süreçleri hakkında sıkça sorulan sorular.',
    path: '/sss',
    priority: '0.6',
  },
  iletisim: {
    title: 'İletişim · Quantro',
    description:
      'Quantro ekibiyle iletişime geç, öneri ve iş birliği taleplerini ilet.',
    path: '/iletisim',
    priority: '0.6',
  },
  gizlilik: {
    title: 'Gizlilik Politikası, KVKK ve Kullanım Şartları · Quantro',
    description:
      'Quantro KVKK aydınlatma metni, kişisel veri güvenliği mimarisi, gizlilik politikası ve topluluk kullanım şartları.',
    path: '/gizlilik',
    priority: '0.5',
  },
};

function escAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderHead(meta, hashes, opts = {}) {
  const baseUrl = SITE_URL.replace(/\/$/, '');
  const canonical = `${baseUrl}${meta.path === '/' ? '/' : meta.path}`;
  const ogImage = `${baseUrl}/assets/og-cover.svg`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'Quantro ABS',
        alternateName: ['Quantro', 'Quantro ABS', 'quantroabs', 'ABS Yarışma Platformu'],
        url: baseUrl,
        logo: `${baseUrl}/logo.png`,
        sameAs: ['https://github.com/quantro11/lennebraha38'],
      },
      {
        '@type': 'WebSite',
        name: 'Quantro ABS',
        alternateName: ['Quantro', 'quantroabs'],
        url: baseUrl,
        inLanguage: 'tr-TR',
        description: meta.description,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/ilanlar?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  });
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${escAttr(meta.description)}">
  <meta name="keywords" content="Quantro ABS, quantroabs, Quantro, Teknofest takım kurma, TÜBİTAK 2209-A, ACM-ICPC, CTF, yarışma ekibi, mühendislik yarışmaları">
  ${opts.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'}
  <meta name="theme-color" content="#FFFFFF">
  <meta name="google-site-verification" content="6kVae3BCWZqzRghV6XfTETawe0JeVPFZ7KcPkiu6sIQ">
  <title>${escAttr(meta.title)}</title>
  <link rel="canonical" href="${escAttr(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="tr_TR">
  <meta property="og:site_name" content="Quantro ABS">
  <meta property="og:title" content="${escAttr(meta.title)}">
  <meta property="og:description" content="${escAttr(meta.description)}">
  <meta property="og:url" content="${escAttr(canonical)}">
  <meta property="og:image" content="${escAttr(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escAttr(meta.title)}">
  <meta name="twitter:description" content="${escAttr(meta.description)}">
  <meta name="twitter:image" content="${escAttr(ogImage)}">
  <script type="application/ld+json">${jsonLd}</script>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%231d1d1f'/%3E%3Ctext x='50' y='68' font-size='52' text-anchor='middle' fill='%23ffffff'%3EQ%3C/text%3E%3C/svg%3E">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="preload" href="assets/css/quantro.min.css?v=${hashes.bundleCss}" as="style">
  <link rel="preload" href="assets/js/app.js?v=${hashes.appJs}" as="script">
  <link rel="stylesheet" href="assets/css/quantro.min.css?v=${hashes.bundleCss}">
  <!-- Zero-Trust Same-Origin API Client -->
  <script src="assets/js/api-client.js?v=${hashes.apiClient}"></script>
</head>
<body>
  <a href="#main-content" class="skip-link">Ana içeriğe geç</a>`;
}

function build() {
  const headerTpl = fs.readFileSync(path.join(ROOT, 'src/partials/header.html'), 'utf8');
  const footerTpl = fs.readFileSync(path.join(ROOT, 'src/partials/footer.html'), 'utf8');

  // Bundle + minify main.css + design-system.css into a single render-blocking stylesheet
  const mainCssRaw = fs.readFileSync(path.join(ROOT, 'assets/css/main.css'), 'utf8');
  const designCssRaw = fs.readFileSync(path.join(ROOT, 'assets/css/design-system.css'), 'utf8');
  const bundledCss = minifyCss(`${mainCssRaw}\n${designCssRaw}`);
  fs.writeFileSync(path.join(ROOT, 'assets/css/quantro.min.css'), bundledCss, 'utf8');

  const hashes = {
    bundleCss: assetVer('assets/css/quantro.min.css'),
    apiClient: assetVer('assets/js/api-client.js'),
    configJs: assetVer('assets/js/config.js'),
    appJs: assetVer('assets/js/app.js'),
    motionJs: assetVer('assets/js/apple-motion.js'),
  };
  const trMonths = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const now = new Date();
  const currentMonthTr = `${trMonths[now.getMonth()]} ${now.getFullYear()}`;

  let totalBytes = 0;
  const pages = Object.keys(PAGE_META);

  for (const page of pages) {
    const srcPath = path.join(ROOT, 'src/pages', `${page}.html`);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Missing source page: ${srcPath}`);
    }
    const meta = PAGE_META[page];
    const bodyContent = fs
      .readFileSync(srcPath, 'utf8')
      .replaceAll('{{CURRENT_MONTH_TR}}', currentMonthTr);

    // Split page inline <script> (if any) so footer renders before page script and app.js runs last
    const scriptIdx = bodyContent.indexOf('<script');
    let mainHtml = bodyContent;
    let pageScript = '';
    if (scriptIdx !== -1) {
      mainHtml = bodyContent.slice(0, scriptIdx).trimEnd();
      pageScript = bodyContent.slice(scriptIdx).trim();
    }

    const outHtml = [
      renderHead(meta, hashes),
      headerTpl.trimEnd(),
      '  <main id="main-content">',
      mainHtml,
      '  </main>',
      footerTpl.trimEnd(),
      pageScript,
      `  <script src="assets/js/config.js?v=${hashes.configJs}"></script>`,
      `  <script src="assets/js/app.js?v=${hashes.appJs}"></script>`,
      `  <script src="assets/js/apple-motion.js?v=${hashes.motionJs}" defer></script>`,
      '</body></html>\n',
    ]
      .filter(Boolean)
      .join('\n');

    const outPath = path.join(ROOT, `${page}.html`);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    totalBytes += Buffer.byteLength(outHtml, 'utf8');
  }

  // Build custom 404.html (noindex, excluded from sitemap)
  const src404 = path.join(ROOT, 'src/pages/404.html');
  if (fs.existsSync(src404)) {
    const meta404 = {
      title: 'Sayfa Bulunamadı (404) · Quantro',
      description: 'Aradığınız sayfa Quantro üzerinde bulunamadı.',
      path: '/404',
    };
    const body404 = fs.readFileSync(src404, 'utf8').trimEnd();
    const out404 = [
      renderHead(meta404, hashes, { noindex: true }),
      headerTpl.trimEnd(),
      '  <main id="main-content">',
      body404,
      '  </main>',
      footerTpl.trimEnd(),
      `  <script src="assets/js/config.js?v=${hashes.configJs}"></script>`,
      `  <script src="assets/js/app.js?v=${hashes.appJs}"></script>`,
      `  <script src="assets/js/apple-motion.js?v=${hashes.motionJs}" defer></script>`,
      '</body></html>\n',
    ].join('\n');
    fs.writeFileSync(path.join(ROOT, '404.html'), out404, 'utf8');
  }

  // Generate robots.txt
  const robots = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL.replace(/\/$/, '')}/sitemap.xml\n`;
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf8');

  // Generate sitemap.xml
  const today = now.toISOString().slice(0, 10);
  const urls = pages
    .map((p) => {
      const m = PAGE_META[p];
      const loc = `${SITE_URL.replace(/\/$/, '')}${m.path === '/' ? '/' : m.path}`;
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${m.priority}</priority>\n  </url>`;
    })
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf8');

  console.log(`Built ${pages.length} HTML pages (${(totalBytes / 1024).toFixed(1)} KB total, avg ${(totalBytes / pages.length / 1024).toFixed(1)} KB/page) + robots.txt + sitemap.xml`);
}

build();
