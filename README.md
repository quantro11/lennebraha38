# Quantro v4.0 — Türkiye Yarışma & Takım Kurma Platformu

Teknofest, TÜBİTAK, ICPC, Kaggle ve CTF yarışmaları için takım kurma, Kanban görev yönetimi, mentörlük, forum, proje kuluçka, oyunlaştırma (XP & rozet) ve sertifika doğrulama platformu.

## Mimari (v4.0 — Zero-Trust Serverless + Parameterized PostgreSQL)

- **Ön Yüz (Zero-PHP):** Saf HTML5 şablonları (`src/pages/*.html` + `src/partials/{header,footer}.html`) → `npm run build` ile önbelleklenebilir harici varlıklara (`assets/css/main.css`, `assets/js/api-client.js`, `assets/js/config.js`, `assets/js/app.js`, `assets/js/task-board.js`) bağlı statik HTML + `robots.txt` + `sitemap.xml` üretimi.
- **Same-Origin Zero-Trust API (`api/`):**
  - `api/auth.js` — `scrypt` şifre hash + `timingSafeEqual` + `HttpOnly; SameSite=Lax; Secure` HS256 JWT oturum çerezi.
  - `api/data.js` — Tüm 21 tablo için sıkı tablo/kolon allowlist (`api/_lib/policies.js`), sunucu kaynaklı sahiplik doğrulaması ve **%100 parametreli SQL (`$1, $2, ...`)**.
  - `api/rpc.js` — Sunucu allowlist'li `xp_ekle`, `rozet_ver`, atomik transaction'lı `ekip_daveti_kabul` ve girişsiz `sertifika_dogrula`.
  - `api/ai-assist.js` — Sunucu tarafı AI metin asistanı (Anthropic / Gemini / OpenAI).
  - `api/health.js` — Veritabanı sağlık kontrolü.
- **Veritabanı (`db/`):** Standart PostgreSQL 15+ (Neon, Vercel Postgres, Railway, Render vb. herhangi bir Postgres ile uyumlu — harici `*.supabase.co` bağımlılığı yok!).

## Kurulum & Yayınlama (Vercel + Neon Postgres)

### 1. Ortam Değişkenleri (Vercel → Project Settings → Environment Variables)
- `DATABASE_URL` — PostgreSQL bağlantı adresiniz *(ör. Neon veya Vercel Postgres connection string)*
- `JWT_SECRET` — En az 32 karakterlik rastgele gizli anahtar
- *(İsteğe bağlı AI asistanı için)* `ANTHROPIC_API_KEY`, `GEMINI_API_KEY` veya `OPENAI_API_KEY`

### 2. Veritabanı Tablolarını Oluşturma
Postgres SQL Editor'da (veya `DATABASE_URL` ile `npm run db:migrate` çalıştırarak) sırayla uygulayın:
1. [`db/001_schema.sql`](db/001_schema.sql)
2. [`db/002_seed.sql`](db/002_seed.sql)

### 3. Derleme ve Doğrulama
```bash
npm run build
npm test
```
