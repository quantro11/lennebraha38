import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = process.env.SITE_URL || 'https://quantro.vercel.app';

const PAGE_META = {
  index: {
    title: 'Quantro · Türkiye Yarışma ve Takım Kurma Platformu',
    description:
      "Teknofest, TÜBİTAK, ICPC ve Kaggle için takımını kur, mentörünü seç, görevlerini yönet ve projeni büyüt.",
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
};

function escAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderHead(meta) {
  const canonical = `${SITE_URL.replace(/\/$/, '')}${meta.path === '/' ? '/' : meta.path}`;
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${escAttr(meta.description)}">
  <meta name="theme-color" content="#060D18">
  <title>${escAttr(meta.title)}</title>
  <link rel="canonical" href="${escAttr(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="tr_TR">
  <meta property="og:site_name" content="Quantro">
  <meta property="og:title" content="${escAttr(meta.title)}">
  <meta property="og:description" content="${escAttr(meta.description)}">
  <meta property="og:url" content="${escAttr(canonical)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escAttr(meta.title)}">
  <meta name="twitter:description" content="${escAttr(meta.description)}">
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='22' fill='%237c5cff'/%3E%3Ctext x='50' y='68' font-size='52' text-anchor='middle' fill='white'%3EQ%3C/text%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Syne:wght@700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/main.css">
  <!-- Supabase JS SDK -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
</head>
<body>`;
}

function rewritePhpLinks(html) {
  return html
    .replace(/href="index\.php"/g, 'href="/"')
    .replace(/href="([a-z0-9-]+)\.php"/g, 'href="/$1"')
    .replace(/location\.href='index\.php'/g, "location.href='/'")
    .replace(/location\.href='([a-z0-9-]+)\.php'/g, "location.href='/$1'");
}

function build() {
  const headerTpl = fs.readFileSync(path.join(ROOT, 'templates/shared/header.php'), 'utf8');
  const footerTpl = fs.readFileSync(path.join(ROOT, 'templates/shared/footer.php'), 'utf8');
  const sharedJsTpl = fs.readFileSync(path.join(ROOT, 'templates/shared/shared-js.php'), 'utf8');

  let totalBytes = 0;
  const pages = Object.keys(PAGE_META);

  for (const page of pages) {
    const phpPath = path.join(ROOT, `${page}.php`);
    if (!fs.existsSync(phpPath)) {
      throw new Error(`Missing source template: ${phpPath}`);
    }
    let src = fs.readFileSync(phpPath, 'utf8');
    const meta = PAGE_META[page];

    src = src.replace(/<\?php\s+include\s+__DIR__\s*\.\s*["']\/templates\/shared\/head\.php["'];\s*\?>/g, () => renderHead(meta));
    src = src.replace(/<\?php\s+include\s+__DIR__\s*\.\s*["']\/templates\/shared\/header\.php["'];\s*\?>/g, () => headerTpl);
    src = src.replace(/<\?php\s+include\s+__DIR__\s*\.\s*["']\/templates\/shared\/footer\.php["'];\s*\?>/g, () => footerTpl);
    src = src.replace(/<\?php\s+include\s+__DIR__\s*\.\s*["']\/templates\/shared\/shared-js\.php["'];\s*\?>/g, () => sharedJsTpl);
    // Replace dynamic Turkish month/year expression in takvim.php
    src = src.replace(/<\?php\s+\$months\s*=.*?\?>/g, () => {
      const trMonths = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
      const now = new Date();
      return `${trMonths[now.getMonth()]} ${now.getFullYear()}`;
    });

    if (src.includes('<?php')) {
      throw new Error(`Unresolved PHP tag in ${page}.php`);
    }

    const outHtml = rewritePhpLinks(src);
    const outPath = path.join(ROOT, `${page}.html`);
    fs.writeFileSync(outPath, outHtml, 'utf8');
    totalBytes += Buffer.byteLength(outHtml, 'utf8');
  }

  // Generate robots.txt
  const robots = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL.replace(/\/$/, '')}/sitemap.xml\n`;
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots, 'utf8');

  // Generate sitemap.xml
  const today = new Date().toISOString().slice(0, 10);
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
