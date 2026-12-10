# Quantro — Türkiye Yarışma & Takım Kurma Platformu

Teknofest, TÜBİTAK, ICPC, Kaggle ve CTF yarışmaları için takım kurma, Kanban görev yönetimi, mentörlük, forum, proje kuluçka, oyunlaştırma (XP & rozet) ve sertifika doğrulama platformu.

## Mimari

- **Ön Yüz (Zero-PHP):** Saf HTML5 kaynak şablonları (`src/pages/*.html` + `src/partials/{header,footer}.html`) → `npm run build` ile önbelleklenebilir harici varlıklara (`assets/css/main.css`, `assets/js/config.js`, `assets/js/app.js`, `assets/js/task-board.js`) bağlı statik HTML + `robots.txt` + `sitemap.xml` üretimi. Tüm mevcut görsel tasarım %100 korunmuştur.
- **Veritabanı & Kimlik Doğrulama:** Supabase (PostgreSQL + Row Level Security + Realtime + Storage + RPC).
- **Sunucusuz AI Endpoint:** `api/ai-assist.js` (Vercel Serverless Function — API anahtarlarını sunucu tarafında tutar; Anthropic Claude, Google Gemini veya OpenAI destekler).
- **Barındırma:** Vercel (`vercel.json` ile Clean URLs, güvenlik başlıkları ve `/assets/*` önbellekleme).

## Kurulum & Geliştirme

### 1. Statik Sayfaları Derle ve Doğrula
```bash
npm run build
npm test
```

### 2. Supabase Veritabanı Kurulumu
Supabase Dashboard → **SQL Editor** içinde aşağıdaki 3 dosyayı **sırayla** çalıştırın (tamamı idempotenttir):
1. [`supabase/migrations/001_schema.sql`](supabase/migrations/001_schema.sql)
2. [`supabase/migrations/002_rls_and_rpcs.sql`](supabase/migrations/002_rls_and_rpcs.sql)
3. [`supabase/migrations/003_seed.sql`](supabase/migrations/003_seed.sql)

### 3. Ortam Değişkenleri (Vercel)
AI metin asistanı (`/api/ai-assist`) için aşağıdaki anahtarlardan **herhangi birini** Vercel Project Settings → Environment Variables bölümüne ekleyin:
- `ANTHROPIC_API_KEY` *(önerilen)*
- `GEMINI_API_KEY`
- `OPENAI_API_KEY`

İsteğe bağlı olarak canonical URL ve sitemap için `SITE_URL` (varsayılan: `https://quantro.vercel.app`) tanımlayabilirsiniz.

## Güvenlik Modeli

- Tüm `public.*` tablolarında **Row Level Security (RLS)** etkindir.
- XP (`kpuanlar`), rozet (`rozetler`) ve sertifikalar (`sertifikalar`) istemci tarafından doğrudan yazılamaz; sunucu tarafı allowlist'li `SECURITY DEFINER` RPC'ler (`xp_ekle`, `rozet_ver`, `sertifika_dogrula`) kullanılır.
- Mentor kendi `onayli` alanını değiştiremez; DM alıcısı mesaj içeriğini düzenleyemez (PostgreSQL `BEFORE UPDATE` trigger koruması).
- Tüm kullanıcı girdileri DOM'a yazılmadan önce `escapeHtml()` / `safeUrl()` ve `data-*` attribute pattern'leri ile XSS'e karşı sterilize edilir.
