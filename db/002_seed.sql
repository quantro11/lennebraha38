-- ============================================================================
-- Quantro v4.0 — Idempotent Seed Data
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

-- Starter 2026 Community Listings (idempotent)
INSERT INTO public.ilanlar (baslik, aciklama, kategori, sehir, etiketler, kisi, durum, iletisim_email, ilan_tipi, emoji, kullanici_email)
SELECT * FROM (VALUES
  ('Teknofest 2026 Savaşan İHA — Görüntü İşleme & ROS2 Geliştirici', 'Sabit kanatlı İHA otonom kilitlenme modülü için YOLOv8 / OpenCV ve ROS2 deneyimi olan takım arkadaşı arıyoruz. Aviyonik ve gövde ekibimiz hazır.', 'teknofest', 'Ankara', 'Python,ROS2,OpenCV,YOLOv8', '2 Kişi', 'Açık', 'iha-ekip@quantro.tr', 'Takım Arkadaşı', '✈️', 'iha-ekip@quantro.tr'),
  ('TÜBİTAK 2209-A — Medikal Görüntüleme Derin Öğrenme Projesi', 'MR kesitlerinde erken anomali tespiti üzerine danışman hocamız onaylı 2209-A projemize PyTorch bilen 1 lisans öğrencisi arıyoruz.', 'tubitak', 'İstanbul', 'PyTorch,Medikal YZ,Python', '1 Kişi', 'Yeni', 'tubitak-yz@quantro.tr', 'Proje Ortağı', '🔬', 'tubitak-yz@quantro.tr'),
  ('ACM-ICPC 2026 Bölgesel — C++ Algoritma & Graf Teorisi Üyesi', 'Haftada 2 kez Codeforces Div.2/Div.1 sanal yarışma çözen 3 kişilik ICPC takımımıza dinamik programlama güçlü 3. üye arıyoruz.', 'yazilim', 'Online', 'C++,Algoritma,ICPC,Codeforces', '1 Kişi', 'Açık', 'icpc-tr@quantro.tr', 'Takım Arkadaşı', '💻', 'icpc-tr@quantro.tr'),
  ('Attack & Defense CTF Takımı — Reverse Engineering & Pwn', 'Ulusal ve uluslararası CTF etkinlikleri için Ghidra, binary exploitation ve Linux çekirdek güvenliği alanında ilgili takım arkadaşı.', 'siber', 'İzmir', 'CTF,Pwn,Ghidra,Linux', '2 Kişi', 'Son Gün', 'ctf-ops@quantro.tr', 'Takım Arkadaşı', '🔐', 'ctf-ops@quantro.tr'),
  ('Teknofest Model Roket — STM32 Aviyonik & PCB Tasarımcısı', 'Orta irtifa roket uçuş bilgisayarı (STM32 + LoRa telemetri + çift kurtarma) için KiCad PCB tasarımı yapabilecek mühendis arıyoruz.', 'teknofest', 'Kocaeli', 'STM32,KiCad,PCB,LoRa', '1 Kişi', 'Açık', 'roket-aviyonik@quantro.tr', 'Takım Arkadaşı', '🚀', 'roket-aviyonik@quantro.tr')
) AS v(baslik, aciklama, kategori, sehir, etiketler, kisi, durum, iletisim_email, ilan_tipi, emoji, kullanici_email)
WHERE NOT EXISTS (SELECT 1 FROM public.ilanlar);

-- Starter 2026 Competitor Profiles (idempotent)
INSERT INTO public.profiller (isim, eposta, bio, yetenekler, sehir, musaitlik, iletisim, universite, alan, saat, ariyorum)
SELECT * FROM (VALUES
  ('Kerem Aydın', 'kerem@quantro.tr', 'Otonom sistemler ve bilgisayarlı görü üzerine çalışıyorum. 2025 Teknofest İHA finalisti.', 'Python,ROS2,OpenCV,C++', 'Ankara', 'Müsait', 'kerem@quantro.tr', 'ODTÜ', 'Yapay Zeka & Otonomi', 'Haftada 12+ saat', 'Teknofest İHA veya Otonom Araç ekibi'),
  ('Zeynep Karaca', 'zeynep@quantro.tr', 'Gömülü yazılım ve 4 katmanlı KiCad PCB tasarımı. STM32 ve FreeRTOS ile uçuş kontrol kartı geliştiriyorum.', 'STM32,C,KiCad,FreeRTOS', 'İstanbul', 'Müsait', 'zeynep@quantro.tr', 'İTÜ', 'Gömülü Sistemler', 'Haftada 10 saat', 'Model Roket veya Elektrikli Araç aviyonik rolü'),
  ('Emre Yılmaz', 'emre@quantro.tr', 'Web güvenliği, CTF ve backend mimarisi. OWASP, Burp Suite ve Go/Node.js odaklı projeler geliştiriyorum.', 'CTF,Node.js,PostgreSQL,Linux', 'İzmir', 'Müsait', 'emre@quantro.tr', 'İYTE', 'Siber Güvenlik', 'Haftada 8-10 saat', 'Attack & Defense CTF takımı'),
  ('Selin Demir', 'selin@quantro.tr', 'Full-stack TypeScript ve ürün tasarımı. Yarışma projelerinin arayüz ve veri görselleştirme panellerini kuruyorum.', 'TypeScript,Next.js,Figma,SQL', 'Online', 'Müsait', 'selin@quantro.tr', 'Bilkent', 'Yazılım & Ürün Tasarımı', 'Haftada 10 saat', 'TÜBİTAK 2209-A veya hackathon ekibi')
) AS v(isim, eposta, bio, yetenekler, sehir, musaitlik, iletisim, universite, alan, saat, ariyorum)
WHERE NOT EXISTS (SELECT 1 FROM public.profiller);

-- Starter 2026 Forum Discussions (idempotent)
INSERT INTO public.forum_konulari (baslik, icerik, etiket, cevap_sayisi)
SELECT * FROM (VALUES
  ('Teknofest 2026 Ön Tasarım Raporu (ÖTR) için puan getiren kritik bölümler', 'Geçen sezon finalist puanlama rubriğine göre sistem mimarisi diyagramı, ağırlık-güç bütçesi ve risk matrisi en çok fark yaratan kısımlar. Tecrübesi olanlar şablon önerilerini paylaşabilir mi?', 'teknofest', 4),
  ('STM32H7 vs ESP32-S3: Roket telemetri ve kurtarma bilgisayarı seçimi', 'Çift yedekli barometre ve LoRa 433MHz haberleşme için hangi MCU ile daha kararlı sonuç aldınız? Watchdog ve brown-out tecrübelerinizi bekliyorum.', 'donanim', 6),
  ('TÜBİTAK 2209-A bütçe kalemlerinde bulut GPU kredisi yazılabiliyor mu?', '2026 çağrısında eğitim/çıkarım için bulut GPU veya veri seti erişim giderlerini sarf/hizmet alımı kaleminde gösteren ekipler nasıl onay aldı?', 'tubitak', 3),
  ('ICPC 2026 hazırlık: 3 kişilik takımda rol paylaşımı nasıl olmalı?', 'Genelde 1 kişi implementasyon/veri yapıları, 1 kişi matematik/graf, 1 kişi debug + hızlı problem tarama şeklinde bölüşüyoruz. Sizin takım rutininiz nedir?', 'yazilim', 5)
) AS v(baslik, icerik, etiket, cevap_sayisi)
WHERE NOT EXISTS (SELECT 1 FROM public.forum_konulari);

-- Starter 2026 Approved Mentors (idempotent)
INSERT INTO public.mentorlar (ad, unvan, alanlar, deneyim, tanitim, musait, onayli)
SELECT * FROM (VALUES
  ('Dr. Hakan Özdemir', 'Kıdemli Gömülü Sistemler Mühendisi', 'STM32, Aviyonik, PCB, Teknofest', '8 yıl savunma ve havacılık elektroniği', 'İHA ve Model Roket ekiplerine uçuş bilgisayarı mimarisi, sensör füzyonu ve ÖTR/KTR incelemesi konusunda destek veriyorum.', 'Hafta sonu 2 saat', true),
  ('Merve Kılıç', 'Staff ML Engineer · Eski TÜBİTAK Bursiyeri', 'Yapay Zeka, Görüntü İşleme, TÜBİTAK 2209', '6 yıl derin öğrenme ve akademik yayın', 'TÜBİTAK proje yazımı, deney tasarımı ve gerçek zamanlı model optimizasyonu üzerine mentorluk sağlıyorum.', 'Salı & Perşembe akşam', true),
  ('Canberk Arslan', 'Security Researcher · CTF Kaptanı', 'Siber Güvenlik, Web/Pwn CTF, AppSec', 'Uluslararası CTF ilk 10 dereceleri', 'Üniversite CTF takımlarına teknik yol haritası, zafiyet analizi ve yarışma stratejisi konularında rehberlik ediyorum.', 'Haftada 3 saat online', true)
) AS v(ad, unvan, alanlar, deneyim, tanitim, musait, onayli)
WHERE NOT EXISTS (SELECT 1 FROM public.mentorlar);

-- Starter 2026 Incubator Projects (idempotent)
INSERT INTO public.projeler (ad, asama, aciklama, etiketler, demo_url)
SELECT * FROM (VALUES
  ('AeroLock Vision', 'mvp', 'Sabit kanatlı İHA''lar için düşük gecikmeli Jetson Orin Nano tabanlı hedef takip ve otonom iniş yazılımı.', 'ROS2,TensorRT,OpenCV', 'https://quantroabs.vercel.app/projeler'),
  ('PulseGuard Telemetry', 'yayinda', 'Model roket ve elektrikli araç ekipleri için açık kaynak gerçek zamanlı LoRa telemetri ve yer istasyonu arayüzü.', 'STM32,LoRa,WebSerial', 'https://quantroabs.vercel.app/projeler'),
  ('MedScan-TR', 'spec', 'TÜBİTAK 2209-A kapsamında geliştirilen, düşük doz BT taramalarında erken nodül tarama destek aracı.', 'PyTorch,FastAPI,DICOM', 'https://quantroabs.vercel.app/projeler')
) AS v(ad, asama, aciklama, etiketler, demo_url)
WHERE NOT EXISTS (SELECT 1 FROM public.projeler);
