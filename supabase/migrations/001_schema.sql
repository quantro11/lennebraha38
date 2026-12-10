-- ============================================================================
-- Quantro — 001: Database Schema (Idempotent)
-- Run order: 001_schema.sql -> 002_rls_and_rpcs.sql -> 003_seed.sql
-- ============================================================================

-- 1. ILANLAR
CREATE TABLE IF NOT EXISTS public.ilanlar (
  id SERIAL PRIMARY KEY,
  baslik VARCHAR(255) NOT NULL,
  aciklama TEXT,
  kategori VARCHAR(50),
  sehir VARCHAR(100),
  etiketler VARCHAR(255),
  kisi VARCHAR(50),
  durum VARCHAR(20) DEFAULT 'Açık',
  iletisim_email VARCHAR(120) DEFAULT '',
  ilan_tipi VARCHAR(50),
  emoji VARCHAR(10),
  kullanici_email VARCHAR(120),
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ilanlar_kategori_idx ON public.ilanlar (kategori);
CREATE INDEX IF NOT EXISTS ilanlar_kullanici_email_idx ON public.ilanlar (kullanici_email);

-- 2. PROFILLER
CREATE TABLE IF NOT EXISTS public.profiller (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  isim VARCHAR(160) NOT NULL,
  eposta VARCHAR(120) DEFAULT '',
  bio TEXT,
  yetenekler VARCHAR(255),
  sehir VARCHAR(100),
  musaitlik VARCHAR(50) DEFAULT 'Müsait',
  avatar_url VARCHAR(500),
  iletisim VARCHAR(255),
  universite VARCHAR(255),
  alan VARCHAR(100),
  saat VARCHAR(50),
  ariyorum VARCHAR(200) DEFAULT '',
  github VARCHAR(160) DEFAULT '',
  linkedin VARCHAR(160) DEFAULT '',
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS profiller_user_id_idx ON public.profiller (user_id);

-- 3. MESAJLAR (Iletisim formu)
CREATE TABLE IF NOT EXISTS public.mesajlar (
  id SERIAL PRIMARY KEY,
  gonderen_ad VARCHAR(160),
  gonderen_email VARCHAR(120),
  konu VARCHAR(100),
  mesaj TEXT,
  universite VARCHAR(255),
  bolum VARCHAR(100),
  proje VARCHAR(255),
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);

-- 4. ETKINLIKLER (Takvim)
CREATE TABLE IF NOT EXISTS public.etkinlikler (
  id SERIAL PRIMARY KEY,
  tarih DATE NOT NULL,
  baslik VARCHAR(255) NOT NULL,
  detay TEXT,
  renk VARCHAR(20) DEFAULT '#3b82f6',
  tur VARCHAR(50) DEFAULT 'genel'
);
CREATE INDEX IF NOT EXISTS etkinlikler_tarih_idx ON public.etkinlikler (tarih);

-- 5. KATEGORILER (Yarismalar)
CREATE TABLE IF NOT EXISTS public.kategoriler (
  id SERIAL PRIMARY KEY,
  anahtar VARCHAR(50) NOT NULL,
  emoji VARCHAR(10),
  baslik VARCHAR(255) NOT NULL,
  alt_baslik VARCHAR(255),
  url VARCHAR(500),
  isim VARCHAR(255) NOT NULL,
  aciklama TEXT,
  alt_emoji VARCHAR(10) DEFAULT '📌',
  durum VARCHAR(20) DEFAULT 'Açık',
  renk_sinifi VARCHAR(50)
);
CREATE INDEX IF NOT EXISTS kategoriler_anahtar_idx ON public.kategoriler (anahtar);

-- 6. EKIPLER
CREATE TABLE IF NOT EXISTS public.ekipler (
  id SERIAL PRIMARY KEY,
  isim VARCHAR(255) NOT NULL,
  aciklama TEXT,
  kategori VARCHAR(50),
  olusturan_email VARCHAR(120),
  olusturan_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  durum VARCHAR(20) DEFAULT 'Açık',
  uye_sayisi INT DEFAULT 1,
  max_uye INT DEFAULT 10,
  renk TEXT DEFAULT '#7c5cff',
  slogan TEXT DEFAULT '',
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ekipler_olusturan_id_idx ON public.ekipler (olusturan_id);

-- 7. EKIP UYELERI
CREATE TABLE IF NOT EXISTS public.ekip_uyeleri (
  id SERIAL PRIMARY KEY,
  ekip_id INT REFERENCES public.ekipler(id) ON DELETE CASCADE,
  kullanici_email VARCHAR(120),
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  rol VARCHAR(30) DEFAULT 'uye',
  katilma_tarihi TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT ekip_uyeleri_tekil UNIQUE (ekip_id, kullanici_email)
);
CREATE INDEX IF NOT EXISTS ekip_uyeleri_ekip_id_idx ON public.ekip_uyeleri (ekip_id);
CREATE INDEX IF NOT EXISTS ekip_uyeleri_kullanici_id_idx ON public.ekip_uyeleri (kullanici_id);

-- 8. EKIP DAVETLERI
CREATE TABLE IF NOT EXISTS public.ekip_davetleri (
  id SERIAL PRIMARY KEY,
  ekip_id INT REFERENCES public.ekipler(id) ON DELETE CASCADE,
  email VARCHAR(120) NOT NULL,
  token VARCHAR(100) NOT NULL UNIQUE,
  davet_eden_email VARCHAR(120),
  durum VARCHAR(20) DEFAULT 'bekliyor',
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now(),
  kabul_tarihi TIMESTAMPTZ,
  CONSTRAINT ekip_davetleri_tekil UNIQUE (ekip_id, email)
);
CREATE INDEX IF NOT EXISTS ekip_davetleri_token_idx ON public.ekip_davetleri (token);

-- 9. EKIP DUYURULARI
CREATE TABLE IF NOT EXISTS public.ekip_duyurular (
  id SERIAL PRIMARY KEY,
  ekip_id INTEGER REFERENCES public.ekipler(id) ON DELETE CASCADE,
  baslik TEXT NOT NULL,
  icerik TEXT DEFAULT '',
  yazar_email TEXT,
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ekip_duyurular_ekip_id_idx ON public.ekip_duyurular (ekip_id);

-- 10. GOREVLER (Kanban)
CREATE TABLE IF NOT EXISTS public.gorevler (
  id SERIAL PRIMARY KEY,
  baslik VARCHAR(255) NOT NULL,
  aciklama TEXT,
  durum VARCHAR(30) DEFAULT 'yapilacak',
  oncelik VARCHAR(20) DEFAULT 'orta',
  ekip_id INT REFERENCES public.ekipler(id) ON DELETE SET NULL,
  atanan_email VARCHAR(120),
  atanan_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  olusturan_email VARCHAR(120),
  olusturan_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  etiketler VARCHAR(255),
  son_tarih DATE,
  sira INT DEFAULT 0,
  olusturulma_tarihi TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gorevler_ekip_id_idx ON public.gorevler (ekip_id);
CREATE INDEX IF NOT EXISTS gorevler_olusturan_id_idx ON public.gorevler (olusturan_id);

-- 11. XP / GAMIFICATION
CREATE TABLE IF NOT EXISTS public.kpuanlar (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  olay VARCHAR(60) NOT NULL,
  xp INTEGER NOT NULL CHECK (xp >= 0 AND xp <= 100),
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS kpuanlar_kullanici_idx ON public.kpuanlar (kullanici_id);

CREATE OR REPLACE VIEW public.xp_toplam AS
  SELECT
    kullanici_id,
    SUM(xp)::INTEGER AS xp,
    COUNT(DISTINCT olay)::INTEGER AS olay_sayisi,
    MAX(tarih) AS son_aktivite
  FROM public.kpuanlar
  GROUP BY kullanici_id;

-- 12. ROZETLER
CREATE TABLE IF NOT EXISTS public.rozetler (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  kod VARCHAR(40) NOT NULL,
  tarih TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT rozetler_tekil UNIQUE (kullanici_id, kod)
);

-- 13. YARISMA BASVURULARI
CREATE TABLE IF NOT EXISTS public.yarisma_basvurulari (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  yarisma_ad VARCHAR(120) NOT NULL,
  kategori VARCHAR(80) DEFAULT '',
  takim_ad VARCHAR(120) DEFAULT '',
  durum VARCHAR(30) DEFAULT 'taslak',
  rapor_tarihi DATE,
  sonuc VARCHAR(80) DEFAULT '',
  notlar TEXT DEFAULT '',
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS yarisma_basvurulari_kullanici_idx ON public.yarisma_basvurulari (kullanici_id);

-- 14. PROJELER
CREATE TABLE IF NOT EXISTS public.projeler (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ekip_id INTEGER REFERENCES public.ekipler(id) ON DELETE SET NULL,
  ad VARCHAR(140) NOT NULL,
  asama VARCHAR(20) DEFAULT 'fikir',
  aciklama TEXT DEFAULT '',
  etiketler VARCHAR(160) DEFAULT '',
  demo_url VARCHAR(240) DEFAULT '',
  guncelleme TIMESTAMPTZ DEFAULT now(),
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS projeler_kullanici_idx ON public.projeler (kullanici_id);

-- 15. MENTORLAR & ESLESMELER
CREATE TABLE IF NOT EXISTS public.mentorlar (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ad VARCHAR(120) NOT NULL,
  unvan VARCHAR(140) DEFAULT '',
  alanlar VARCHAR(200) DEFAULT '',
  deneyim VARCHAR(300) DEFAULT '',
  tanitim TEXT DEFAULT '',
  musait VARCHAR(120) DEFAULT '',
  onayli BOOLEAN DEFAULT false,
  tarih TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mentor_eslesmeleri (
  id SERIAL PRIMARY KEY,
  mentor_id INTEGER REFERENCES public.mentorlar(id) ON DELETE CASCADE,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  mesaj VARCHAR(400) DEFAULT '',
  durum VARCHAR(20) DEFAULT 'bekliyor',
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mentor_eslesmeleri_mentor_idx ON public.mentor_eslesmeleri (mentor_id);

-- 16. FORUM
CREATE TABLE IF NOT EXISTS public.forum_konulari (
  id SERIAL PRIMARY KEY,
  baslik VARCHAR(160) NOT NULL,
  icerik TEXT DEFAULT '',
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  etiket VARCHAR(40) DEFAULT 'genel',
  cevap_sayisi INTEGER DEFAULT 0,
  tarih TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.forum_cevaplari (
  id SERIAL PRIMARY KEY,
  konu_id INTEGER REFERENCES public.forum_konulari(id) ON DELETE CASCADE,
  icerik TEXT NOT NULL,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS forum_cevaplari_konu_idx ON public.forum_cevaplari (konu_id);

-- 17. DM MESAJLARI
CREATE TABLE IF NOT EXISTS public.dm_mesajlari (
  id SERIAL PRIMARY KEY,
  gonderen_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  alici_email VARCHAR(120) NOT NULL,
  icerik TEXT NOT NULL,
  okundu BOOLEAN DEFAULT false,
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dm_mesajlari_alici_idx ON public.dm_mesajlari (alici_email);
CREATE INDEX IF NOT EXISTS dm_mesajlari_gonderen_idx ON public.dm_mesajlari (gonderen_id);

-- 18. HALK OYLAMASI
CREATE TABLE IF NOT EXISTS public.halk_oylari (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  yarisma_ad VARCHAR(120) NOT NULL,
  proje_ad VARCHAR(140) NOT NULL,
  tarih TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT oy_tekil UNIQUE (kullanici_id, yarisma_ad, proje_ad)
);

-- 19. SERTIFIKALAR
CREATE TABLE IF NOT EXISTS public.sertifikalar (
  id SERIAL PRIMARY KEY,
  kullanici_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  kullanici_ad VARCHAR(120) DEFAULT '',
  baslik VARCHAR(200) NOT NULL,
  derece VARCHAR(60) DEFAULT '',
  token VARCHAR(80) NOT NULL UNIQUE,
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sertifikalar_token_idx ON public.sertifikalar (token);

-- 20. ILAN BASVURULARI
CREATE TABLE IF NOT EXISTS public.ilan_basvurulari (
  id SERIAL PRIMARY KEY,
  ilan_id INTEGER REFERENCES public.ilanlar(id) ON DELETE CASCADE,
  kullanici_email VARCHAR(120) NOT NULL,
  mesaj TEXT DEFAULT '',
  durum VARCHAR(20) DEFAULT 'yeni',
  tarih TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ilan_basvurulari_ilan_idx ON public.ilan_basvurulari (ilan_id);

-- 21. AVATAR STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('avatarlar', 'avatarlar', true, 5242880)
ON CONFLICT (id) DO NOTHING;

-- 22. REALTIME PUBLICATIONS (Idempotent)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['ilanlar', 'profiller', 'ekipler', 'ekip_uyeleri', 'gorevler', 'dm_mesajlari', 'forum_cevaplari']
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;
