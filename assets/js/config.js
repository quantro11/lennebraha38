// Quantro — Centralized Configuration & Core Security Utilities (v4.0)
// Zero-Trust Same-Origin Architecture: all DB & auth calls go through /api/* serverless routes.

const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';

window.QUANTRO_CONFIG = Object.freeze({
  appName: 'Quantro',
  version: '4.0.0',
  apiBase: '/api',
});

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed)) return escapeHtml(trimmed);
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return escapeHtml(trimmed);
  return '';
}

const SEHIR_MAP = Object.freeze({
  online: 'Uzaktan',
  adana: 'Adana', adiyaman: 'Adıyaman', afyonkarahisar: 'Afyonkarahisar', agri: 'Ağrı',
  aksaray: 'Aksaray', amasya: 'Amasya', ankara: 'Ankara', antalya: 'Antalya',
  ardahan: 'Ardahan', artvin: 'Artvin', aydin: 'Aydın', balikesir: 'Balıkesir',
  bartin: 'Bartın', batman: 'Batman', bayburt: 'Bayburt', bilecik: 'Bilecik',
  bingol: 'Bingöl', bitlis: 'Bitlis', bolu: 'Bolu', burdur: 'Burdur',
  bursa: 'Bursa', canakkale: 'Çanakkale', cankiri: 'Çankırı', corum: 'Çorum',
  denizli: 'Denizli', diyarbakir: 'Diyarbakır', duzce: 'Düzce', edirne: 'Edirne',
  elazig: 'Elazığ', erzincan: 'Erzincan', erzurum: 'Erzurum', eskisehir: 'Eskişehir',
  gaziantep: 'Gaziantep', giresun: 'Giresun', gumushane: 'Gümüşhane', hakkari: 'Hakkari',
  hatay: 'Hatay', igdir: 'Iğdır', isparta: 'Isparta', istanbul: 'İstanbul',
  izmir: 'İzmir', kahramanmaras: 'Kahramanmaraş', karabuk: 'Karabük', karaman: 'Karaman',
  kars: 'Kars', kastamonu: 'Kastamonu', kayseri: 'Kayseri', kilis: 'Kilis',
  kirikkale: 'Kırıkkale', kirklareli: 'Kırklareli', kirsehir: 'Kırşehir', kocaeli: 'Kocaeli',
  konya: 'Konya', kutahya: 'Kütahya', malatya: 'Malatya', manisa: 'Manisa',
  mardin: 'Mardin', mersin: 'Mersin', mugla: 'Muğla', mus: 'Muş',
  nevsehir: 'Nevşehir', nigde: 'Niğde', ordu: 'Ordu', osmaniye: 'Osmaniye',
  rize: 'Rize', sakarya: 'Sakarya', samsun: 'Samsun', sanliurfa: 'Şanlıurfa',
  siirt: 'Siirt', sinop: 'Sinop', sirnak: 'Şırnak', sivas: 'Sivas',
  tekirdag: 'Tekirdağ', tokat: 'Tokat', trabzon: 'Trabzon', tunceli: 'Tunceli',
  usak: 'Uşak', van: 'Van', yalova: 'Yalova', yozgat: 'Yozgat', zonguldak: 'Zonguldak',
});

const sehirLabel = (s) => SEHIR_MAP[s] || s || '—';
