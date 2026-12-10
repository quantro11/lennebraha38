-- ============================================================================
-- Quantro — 003: Idempotent Seed Data
-- ============================================================================

INSERT INTO public.etkinlikler (tarih, baslik, detay, renk, tur)
SELECT * FROM (VALUES
  ('2026-01-01'::date, 'Yılbaşı 🎆', 'Resmi Tatil', '#ef4444', 'tatil'),
  ('2026-04-23'::date, '23 Nisan 🎈', 'Resmi Tatil - TBMM açılışı 1920', '#ef4444', 'tatil'),
  ('2026-05-01'::date, 'Emek ve Dayanışma Günü 👷', 'Resmi Tatil', '#ef4444', 'tatil'),
  ('2026-05-19'::date, 'Atatürk''ü Anma, Gençlik ve Spor Bayramı 🏅', 'Resmi Tatil - 19 Mayıs 1919', '#ef4444', 'tatil'),
  ('2026-07-15'::date, 'Demokrasi ve Millî Birlik Günü 🇹🇷', 'Resmi Tatil - 15 Temmuz 2016', '#ef4444', 'tatil'),
  ('2026-08-30'::date, 'Zafer Bayramı 🏆', 'Resmi Tatil - 30 Ağustos 1922', '#ef4444', 'tatil'),
  ('2026-10-29'::date, 'Cumhuriyet Bayramı 🎉', 'Resmi Tatil - 29 Ekim 1923', '#ef4444', 'tatil'),
  ('2026-05-29'::date, 'İstanbul''un Fethi 🏰', '29 Mayıs 1453 - Fatih Sultan Mehmet', '#3b82f6', 'tarih'),
  ('2026-07-20'::date, 'Ay''a İlk İnsan Ayak Bastı 🌕', '20 Temmuz 1969 - Apollo 11', '#3b82f6', 'tarih'),
  ('2026-07-24'::date, 'Lozan Barış Antlaşması 🕊️', '24 Temmuz 1923', '#3b82f6', 'tarih')
) AS v(tarih, baslik, detay, renk, tur)
WHERE NOT EXISTS (SELECT 1 FROM public.etkinlikler);

INSERT INTO public.kategoriler (anahtar, emoji, baslik, alt_baslik, url, isim, aciklama, alt_emoji, durum, renk_sinifi)
SELECT * FROM (VALUES
  ('teknofest', '🚀', 'Teknofest 2026', '50+ kategori - Ankara', 'https://teknofest.org', 'İnsansız Hava Aracı (İHA)', 'Sabit/döner kanatlı ve multirotor', '✈️', 'Açık', NULL),
  ('teknofest', '🚀', 'Teknofest 2026', '50+ kategori - Ankara', 'https://teknofest.org', 'Yapay Zeka', 'Görüntü işleme, NLP ve otonomi', '🤖', 'Açık', NULL),
  ('teknofest', '🚀', 'Teknofest 2026', '50+ kategori - Ankara', 'https://teknofest.org', 'Siber Güvenlik', 'Saldırı tespiti ve güvenli yazılım', '🔐', 'Açık', NULL),
  ('teknofest', '🚀', 'Teknofest 2026', '50+ kategori - Ankara', 'https://teknofest.org', 'Model Roket', 'Yüksek irtifa ve hassas iniş', '🚀', 'Açık', NULL),
  ('teknofest', '🚀', 'Teknofest 2026', '50+ kategori - Ankara', 'https://teknofest.org', 'Elektrikli Araç', 'Formula-E tipi araç tasarımı', '🏎️', 'Açık', NULL),
  ('tubitak', '🔬', 'TÜBİTAK Programları', 'Projeler ve olimpiyatlar 2026', 'https://tubitak.gov.tr', '2204-A Lise Proje', 'Lise öğrencileri ulusal proje yarışması', '🏫', 'Açık', 'green'),
  ('tubitak', '🔬', 'TÜBİTAK Programları', 'Projeler ve olimpiyatlar 2026', 'https://tubitak.gov.tr', '2209-A Üniversite', 'Lisans öğrencileri araştırma desteği', '🎓', 'Açık', 'green'),
  ('tubitak', '🔬', 'TÜBİTAK Programları', 'Projeler ve olimpiyatlar 2026', 'https://tubitak.gov.tr', 'Matematik Olimpiyatı', 'Ulusal yarışma ve IMO seçmesi', '🔢', 'Açık', NULL),
  ('yazilim', '💻', 'Yazılım & Algoritma', 'Küresel ve ulusal yarışmalar', 'https://icpc.global', 'ACM-ICPC', 'Üniversiteler arası programlama şampiyonası', '🏆', 'Açık', NULL),
  ('yazilim', '💻', 'Yazılım & Algoritma', 'Küresel ve ulusal yarışmalar', 'https://icpc.global', 'Codeforces Rounds', 'Div 1-4 seviyeli yarışmalar', '🔥', 'Sürekli', 'green'),
  ('yazilim', '💻', 'Yazılım & Algoritma', 'Küresel ve ulusal yarışmalar', 'https://icpc.global', 'LeetCode Contest', 'Haftalık yarışmalar', '💡', 'Haftalık', 'green'),
  ('siber', '🔐', 'Siber Güvenlik', 'CTF ve güvenlik araştırmaları 2026', 'https://ctftime.org', 'CTF - Jeopardy', 'Web, crypto, pwn, forensics, RE', '🏴', 'Açık', NULL),
  ('siber', '🔐', 'Siber Güvenlik', 'CTF ve güvenlik araştırmaları 2026', 'https://ctftime.org', 'Attack & Defense CTF', 'Gerçek zamanlı takım savaşı', '⚔️', 'Açık', NULL),
  ('siber', '🔐', 'Siber Güvenlik', 'CTF ve güvenlik araştırmaları 2026', 'https://ctftime.org', 'Web Güvenliği', 'XSS, SQLi, SSRF, OWASP Top 10', '🕸️', 'Açık', NULL)
) AS v(anahtar, emoji, baslik, alt_baslik, url, isim, aciklama, alt_emoji, durum, renk_sinifi)
WHERE NOT EXISTS (SELECT 1 FROM public.kategoriler);
