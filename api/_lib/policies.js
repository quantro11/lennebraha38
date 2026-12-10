// Quantro — Zero-Trust Table & Column Allowlists + Server-Side Access Policies
// Every SQL table name, column name, and ownership rule is strictly validated here.
// Client-supplied user IDs, emails, roles, XP, or approval flags are NEVER trusted.

const TEAM_MEMBER_CLAUSE = (userIdParam, emailParam, col = 'ekip_id') =>
  `(${col} IN (SELECT id FROM public.ekipler WHERE olusturan_id = ${userIdParam}) OR ${col} IN (SELECT ekip_id FROM public.ekip_uyeleri WHERE kullanici_id = ${userIdParam} OR lower(kullanici_email) = lower(${emailParam})))`;

export const TABLE_POLICIES = {
  etkinlikler: {
    publicRead: true,
    columns: ['id', 'tarih', 'baslik', 'detay', 'renk', 'tur'],
    insertCols: [],
    updateCols: [],
    allowDelete: false,
  },
  kategoriler: {
    publicRead: true,
    columns: ['id', 'anahtar', 'emoji', 'baslik', 'alt_baslik', 'url', 'isim', 'aciklama', 'alt_emoji', 'durum', 'renk_sinifi'],
    insertCols: [],
    updateCols: [],
    allowDelete: false,
  },
  ilanlar: {
    publicRead: true,
    columns: ['id', 'baslik', 'aciklama', 'kategori', 'sehir', 'etiketler', 'kisi', 'durum', 'iletisim_email', 'ilan_tipi', 'emoji', 'kullanici_email', 'olusturulma_tarihi'],
    insertCols: ['baslik', 'aciklama', 'kategori', 'sehir', 'etiketler', 'kisi', 'durum', 'iletisim_email', 'ilan_tipi', 'emoji'],
    updateCols: ['baslik', 'aciklama', 'kategori', 'sehir', 'etiketler', 'kisi', 'durum', 'iletisim_email', 'ilan_tipi', 'emoji'],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_email: u.email }),
    scopeWrite: (u, p) => {
      const idx = p.push(u.email);
      return `lower(kullanici_email) = lower($${idx})`;
    },
  },
  profiller: {
    publicRead: true,
    columns: ['id', 'user_id', 'isim', 'eposta', 'bio', 'yetenekler', 'sehir', 'musaitlik', 'avatar_url', 'iletisim', 'universite', 'alan', 'saat', 'ariyorum', 'github', 'linkedin', 'olusturulma_tarihi'],
    insertCols: ['isim', 'eposta', 'bio', 'yetenekler', 'sehir', 'musaitlik', 'avatar_url', 'iletisim', 'universite', 'alan', 'saat', 'ariyorum', 'github', 'linkedin'],
    updateCols: ['isim', 'eposta', 'bio', 'yetenekler', 'sehir', 'musaitlik', 'avatar_url', 'iletisim', 'universite', 'alan', 'saat', 'ariyorum', 'github', 'linkedin'],
    allowDelete: true,
    forceInsert: (u) => ({ user_id: u.id, eposta: u.email }),
    scopeWrite: (u, p) => {
      const idx = p.push(u.id);
      return `user_id = $${idx}`;
    },
  },
  mesajlar: {
    publicRead: false,
    allowPublicInsert: true,
    columns: ['id', 'gonderen_ad', 'gonderen_email', 'konu', 'mesaj', 'universite', 'bolum', 'proje', 'olusturulma_tarihi'],
    insertCols: ['gonderen_ad', 'gonderen_email', 'konu', 'mesaj', 'universite', 'bolum', 'proje'],
    updateCols: [],
    allowDelete: false,
    scopeRead: () => 'FALSE',
  },
  ekipler: {
    publicRead: false,
    columns: ['id', 'isim', 'aciklama', 'kategori', 'olusturan_email', 'olusturan_id', 'durum', 'uye_sayisi', 'max_uye', 'renk', 'slogan', 'olusturulma_tarihi'],
    insertCols: ['isim', 'aciklama', 'kategori', 'durum', 'max_uye', 'renk', 'slogan'],
    updateCols: ['isim', 'aciklama', 'kategori', 'durum', 'max_uye', 'renk', 'slogan', 'olusturan_id', 'olusturan_email'],
    allowDelete: true,
    forceInsert: (u) => ({ olusturan_id: u.id, olusturan_email: u.email, uye_sayisi: 1 }),
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `(olusturan_id = $${uid} OR id IN (SELECT ekip_id FROM public.ekip_uyeleri WHERE kullanici_id = $${uid} OR lower(kullanici_email) = lower($${em})))`;
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      return `olusturan_id = $${uid}`;
    },
  },
  ekip_uyeleri: {
    publicRead: false,
    columns: ['id', 'ekip_id', 'kullanici_email', 'kullanici_id', 'rol', 'katilma_tarihi'],
    insertCols: ['ekip_id', 'kullanici_email', 'kullanici_id', 'rol'],
    updateCols: [],
    allowDelete: true,
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `(kullanici_id = $${uid} OR ${TEAM_MEMBER_CLAUSE(`$${uid}`, `$${em}`, 'ekip_id')})`;
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      return `(kullanici_id = $${uid} OR ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = $${uid}))`;
    },
    validateInsert: async (u, row, queryFn) => {
      if (!row.ekip_id) throw new Error('ekip_id gerekli');
      const r = await queryFn('SELECT olusturan_id FROM public.ekipler WHERE id = $1', [row.ekip_id]);
      if (!r.rows[0] || r.rows[0].olusturan_id !== u.id) {
        throw new Error('Yalnızca ekip lideri doğrudan üye ekleyebilir');
      }
    },
  },
  ekip_davetleri: {
    publicRead: false,
    columns: ['id', 'ekip_id', 'email', 'token', 'davet_eden_email', 'durum', 'olusturulma_tarihi', 'kabul_tarihi'],
    insertCols: ['ekip_id', 'email', 'token'],
    updateCols: ['durum'],
    allowDelete: true,
    forceInsert: (u) => ({ davet_eden_email: u.email, durum: 'bekliyor' }),
    scopeRead: (u, p) => {
      const em = p.push(u.email);
      return `(lower(davet_eden_email) = lower($${em}) OR lower(email) = lower($${em}))`;
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      return `ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = $${uid})`;
    },
    validateInsert: async (u, row, queryFn) => {
      const r = await queryFn('SELECT olusturan_id FROM public.ekipler WHERE id = $1', [row.ekip_id]);
      if (!r.rows[0] || r.rows[0].olusturan_id !== u.id) {
        throw new Error('Yalnızca ekip lideri davet gönderebilir');
      }
    },
  },
  ekip_duyurular: {
    publicRead: false,
    columns: ['id', 'ekip_id', 'baslik', 'icerik', 'yazar_email', 'olusturulma_tarihi'],
    insertCols: ['ekip_id', 'baslik', 'icerik'],
    updateCols: ['baslik', 'icerik'],
    allowDelete: true,
    forceInsert: (u) => ({ yazar_email: u.email }),
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return TEAM_MEMBER_CLAUSE(`$${uid}`, `$${em}`, 'ekip_id');
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `(ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = $${uid}) OR lower(yazar_email) = lower($${em}))`;
    },
    validateInsert: async (u, row, queryFn) => {
      const r = await queryFn(
        `SELECT 1 FROM public.ekipler WHERE id = $1 AND (olusturan_id = $2 OR id IN (SELECT ekip_id FROM public.ekip_uyeleri WHERE kullanici_id = $2 OR lower(kullanici_email) = lower($3)))`,
        [row.ekip_id, u.id, u.email]
      );
      if (!r.rows[0]) throw new Error('Bu ekibe duyuru paylaşma yetkiniz yok');
    },
  },
  gorevler: {
    publicRead: false,
    columns: ['id', 'baslik', 'aciklama', 'durum', 'oncelik', 'ekip_id', 'atanan_email', 'atanan_id', 'olusturan_email', 'olusturan_id', 'etiketler', 'son_tarih', 'sira', 'olusturulma_tarihi'],
    insertCols: ['baslik', 'aciklama', 'durum', 'oncelik', 'ekip_id', 'atanan_email', 'etiketler', 'son_tarih', 'sira'],
    updateCols: ['baslik', 'aciklama', 'durum', 'oncelik', 'ekip_id', 'atanan_email', 'etiketler', 'son_tarih', 'sira'],
    allowDelete: true,
    forceInsert: (u) => ({ olusturan_id: u.id, olusturan_email: u.email }),
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `((ekip_id IS NOT NULL AND ${TEAM_MEMBER_CLAUSE(`$${uid}`, `$${em}`, 'ekip_id')}) OR (ekip_id IS NULL AND olusturan_id = $${uid}))`;
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `((ekip_id IS NOT NULL AND ${TEAM_MEMBER_CLAUSE(`$${uid}`, `$${em}`, 'ekip_id')}) OR (ekip_id IS NULL AND olusturan_id = $${uid}))`;
    },
  },
  kpuanlar: {
    publicRead: true,
    columns: ['id', 'kullanici_id', 'olay', 'xp', 'tarih'],
    insertCols: [], // Strictly via /api/rpc xp_ekle
    updateCols: [],
    allowDelete: false,
  },
  xp_toplam: {
    publicRead: true,
    columns: ['kullanici_id', 'xp', 'olay_sayisi', 'son_aktivite'],
    insertCols: [],
    updateCols: [],
    allowDelete: false,
  },
  rozetler: {
    publicRead: true,
    columns: ['id', 'kullanici_id', 'kod', 'tarih'],
    insertCols: [], // Strictly via /api/rpc rozet_ver
    updateCols: [],
    allowDelete: false,
  },
  yarisma_basvurulari: {
    publicRead: false,
    columns: ['id', 'kullanici_id', 'yarisma_ad', 'kategori', 'takim_ad', 'durum', 'rapor_tarihi', 'sonuc', 'notlar', 'tarih'],
    insertCols: ['yarisma_ad', 'kategori', 'takim_ad', 'durum', 'rapor_tarihi', 'sonuc', 'notlar'],
    updateCols: ['yarisma_ad', 'kategori', 'takim_ad', 'durum', 'rapor_tarihi', 'sonuc', 'notlar'],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id }),
    scopeRead: (u, p) => `kullanici_id = $${p.push(u.id)}`,
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  projeler: {
    publicRead: true,
    columns: ['id', 'kullanici_id', 'ekip_id', 'ad', 'asama', 'aciklama', 'etiketler', 'demo_url', 'guncelleme', 'tarih'],
    insertCols: ['ekip_id', 'ad', 'asama', 'aciklama', 'etiketler', 'demo_url'],
    updateCols: ['ekip_id', 'ad', 'asama', 'aciklama', 'etiketler', 'demo_url', 'guncelleme'],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id }),
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  mentorlar: {
    publicRead: true,
    columns: ['id', 'kullanici_id', 'ad', 'unvan', 'alanlar', 'deneyim', 'tanitim', 'musait', 'onayli', 'tarih'],
    insertCols: ['ad', 'unvan', 'alanlar', 'deneyim', 'tanitim', 'musait'], // onayli excluded -> cannot self-approve!
    updateCols: ['ad', 'unvan', 'alanlar', 'deneyim', 'tanitim', 'musait'], // onayli excluded!
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id, onayli: false }),
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  mentor_eslesmeleri: {
    publicRead: false,
    columns: ['id', 'mentor_id', 'kullanici_id', 'mesaj', 'durum', 'tarih'],
    insertCols: ['mentor_id', 'mesaj'],
    updateCols: ['durum'],
    allowDelete: false,
    forceInsert: (u) => ({ kullanici_id: u.id, durum: 'bekliyor' }),
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      return `(kullanici_id = $${uid} OR mentor_id IN (SELECT id FROM public.mentorlar WHERE kullanici_id = $${uid}))`;
    },
    scopeWrite: (u, p) => {
      const uid = p.push(u.id);
      return `(kullanici_id = $${uid} OR mentor_id IN (SELECT id FROM public.mentorlar WHERE kullanici_id = $${uid}))`;
    },
  },
  forum_konulari: {
    publicRead: true,
    columns: ['id', 'baslik', 'icerik', 'kullanici_id', 'etiket', 'cevap_sayisi', 'tarih'],
    insertCols: ['baslik', 'icerik', 'etiket'],
    updateCols: ['cevap_sayisi'],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id, cevap_sayisi: 0 }),
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  forum_cevaplari: {
    publicRead: true,
    columns: ['id', 'konu_id', 'icerik', 'kullanici_id', 'tarih'],
    insertCols: ['konu_id', 'icerik'],
    updateCols: [],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id }),
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  dm_mesajlari: {
    publicRead: false,
    columns: ['id', 'gonderen_id', 'alici_email', 'icerik', 'okundu', 'tarih'],
    insertCols: ['alici_email', 'icerik'],
    updateCols: ['okundu'], // Recipient can ONLY mark as read — cannot alter icerik!
    allowDelete: false,
    forceInsert: (u) => ({ gonderen_id: u.id, okundu: false }),
    scopeRead: (u, p) => {
      const uid = p.push(u.id);
      const em = p.push(u.email);
      return `(gonderen_id = $${uid} OR lower(alici_email) = lower($${em}))`;
    },
    scopeWrite: (u, p) => `lower(alici_email) = lower($${p.push(u.email)})`,
  },
  halk_oylari: {
    publicRead: true,
    columns: ['id', 'kullanici_id', 'yarisma_ad', 'proje_ad', 'tarih'],
    insertCols: ['yarisma_ad', 'proje_ad'],
    updateCols: [],
    allowDelete: true,
    forceInsert: (u) => ({ kullanici_id: u.id }),
    scopeWrite: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  sertifikalar: {
    publicRead: false,
    columns: ['id', 'kullanici_id', 'kullanici_ad', 'baslik', 'derece', 'token', 'tarih'],
    insertCols: [], // Cannot self-forge certificates!
    updateCols: [],
    allowDelete: false,
    scopeRead: (u, p) => `kullanici_id = $${p.push(u.id)}`,
  },
  ilan_basvurulari: {
    publicRead: false,
    columns: ['id', 'ilan_id', 'kullanici_email', 'mesaj', 'durum', 'tarih'],
    insertCols: ['ilan_id', 'mesaj'],
    updateCols: ['durum'],
    allowDelete: false,
    forceInsert: (u) => ({ kullanici_email: u.email, durum: 'yeni' }),
    scopeRead: (u, p) => {
      const em = p.push(u.email);
      return `(lower(kullanici_email) = lower($${em}) OR ilan_id IN (SELECT id FROM public.ilanlar WHERE lower(kullanici_email) = lower($${em}) OR lower(iletisim_email) = lower($${em})))`;
    },
    scopeWrite: (u, p) => {
      const em = p.push(u.email);
      return `ilan_id IN (SELECT id FROM public.ilanlar WHERE lower(kullanici_email) = lower($${em}) OR lower(iletisim_email) = lower($${em}))`;
    },
  },
};
