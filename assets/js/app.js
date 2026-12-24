// Quantro — Application Core & Domain Modules (v3.0, Zero-PHP Modular Architecture)
// Requires: assets/js/config.js (loaded before app.js)
var supabase;


function initSupabase() {
  if (typeof window.supabase === 'undefined') { console.error('Supabase SDK yüklenemedi!'); return false; }
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return true;
}

async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) { enterSiteWithUser(session.user, true); }
  else {
    window._qtAuthed = false;
    const loginBtn = document.getElementById('nav-login-btn');
    const userWrap = document.getElementById('nav-user-wrap');
    if (loginBtn) loginBtn.style.display = '';
    if (userWrap) userWrap.style.display = 'none';
  }
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session) enterSiteWithUser(session.user);
    else if (event === 'SIGNED_OUT') exitSite();
  });
}

window.openAuthModal = function(tab) {
  const overlay = document.getElementById('auth-overlay');
  if (!overlay) return;
  overlay.classList.remove('hiding');
  overlay.classList.add('open');
  overlay.style.display = 'flex';
  if (tab && typeof switchAuthTab === 'function') switchAuthTab(tab);
};

window.closeAuthModal = function() {
  const overlay = document.getElementById('auth-overlay');
  if (!overlay) return;
  overlay.classList.remove('open');
  overlay.style.display = 'none';
};

function enterSiteWithUser(user, instant) {
  window._qtAuthed = true;
  const overlay = document.getElementById('auth-overlay');
  if (overlay) {
    overlay.classList.remove('open');
    if (instant) { overlay.style.display = 'none'; }
    else { overlay.classList.add('hiding'); setTimeout(() => { overlay.style.display = 'none'; }, 350); }
  }
  const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Kullanıcı';
  const initials = name.split(' ').map(p => p[0] || '').join('').toUpperCase().slice(0,2) || 'U';
  const firstName = name.split(' ')[0];
  const navAvatar = document.getElementById('nav-user-avatar');
  const navName = document.getElementById('nav-user-name');
  const ddName = document.getElementById('dd-name');
  const ddEmail = document.getElementById('dd-email');
  const loginBtn = document.getElementById('nav-login-btn');
  const userWrap = document.getElementById('nav-user-wrap');
  if (navAvatar) navAvatar.textContent = initials;
  if (navName) navName.textContent = firstName;
  if (ddName) ddName.textContent = name;
  if (ddEmail) ddEmail.textContent = user.email || '—';
  if (loginBtn) loginBtn.style.display = 'none';
  if (userWrap) userWrap.style.display = '';
  if (!instant && typeof showToast === 'function') showToast('Hoş geldin, ' + firstName + '!');
}

function exitSite() {
  window._qtAuthed = false;
  window.closeAuthModal();
  const loginBtn = document.getElementById('nav-login-btn');
  const userWrap = document.getElementById('nav-user-wrap');
  if (loginBtn) loginBtn.style.display = '';
  if (userWrap) userWrap.style.display = 'none';
  ['login-username','login-password'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  if (typeof showToast === 'function') showToast('Çıkış yapıldı.');
}

function showAuthFeedback(message, isSuccess) {
  const el = document.getElementById('auth-error');
  if (el) {
    el.textContent = message;
    el.classList.toggle('success', !!isSuccess);
    el.classList.add('show');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (typeof showToast === 'function') showToast((isSuccess ? '✅ ' : '⚠️ ') + message);
}

function translateAuthError(msg) {
  const m = String(msg || '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-posta veya şifre hatalı.';
  if (m.includes('email not confirmed')) return 'E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.';
  if (m.includes('already registered') || m.includes('already exists')) return 'Bu e-posta adresi zaten kayıtlı. Giriş yapmayı dene.';
  if (m.includes('password should be at least')) return 'Şifre en az 6 karakter olmalıdır.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return 'Geçerli bir e-posta adresi girin.';
  if (m.includes('fetch') || m.includes('network')) return 'Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.';
  return msg || 'İşlem sırasında bir hata oluştu.';
}

async function supabaseLogin(email, password) {
  if (!supabase && !initSupabase()) {
    showAuthFeedback('Sunucu bağlantısı başlatılamadı. Sayfayı yenileyip tekrar dene.', false);
    return false;
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { showAuthFeedback(translateAuthError(error.message), false); return false; }
    if (data?.user) enterSiteWithUser(data.user, false);
    return true;
  } catch (err) {
    console.error('[supabaseLogin]', err);
    showAuthFeedback(translateAuthError(err?.message || 'Bağlantı hatası'), false);
    return false;
  }
}

async function supabaseRegister(name, email, password, username) {
  if (!supabase && !initSupabase()) {
    showAuthFeedback('Sunucu bağlantısı başlatılamadı. Sayfayı yenileyip tekrar dene.', false);
    return false;
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name, username: username || '' } }
    });
    if (error) { showAuthFeedback(translateAuthError(error.message), false); return false; }
    if (data?.session && data?.user) {
      enterSiteWithUser(data.user, false);
      xpEkle('kayit', 40);
      rozetVer('ilk-kayit');
      showAuthFeedback('Kayıt tamamlandı! Hoş geldin.', true);
    } else if (data?.user) {
      showAuthFeedback('Hesabın oluşturuldu! Giriş yapmak için e-postana gelen doğrulama bağlantısına tıkla.', true);
    } else {
      showAuthFeedback('Kayıt isteği alındı. E-postanı kontrol et.', true);
    }
    return true;
  } catch (err) {
    console.error('[supabaseRegister]', err);
    showAuthFeedback(translateAuthError(err?.message || 'Bağlantı hatası'), false);
    return false;
  }
}

async function supabaseGoogleLogin() {
  await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname } });
}

async function supabaseLogout() { await supabase.auth.signOut(); }

async function loadIlanlar() {
  const { data, error } = await supabase.from('ilanlar').select('*').order('id', { ascending: false });
  if (error) { console.error('İlanlar yüklenemedi:', error.message); return; }
  const grid = document.getElementById('ilanlar-grid'); if (!grid) return;
  grid.innerHTML = '';
  const emptyMsg = document.getElementById('ilanlar-empty-msg');
  if (!data.length) { if (emptyMsg) emptyMsg.style.display = ''; return; }
  if (emptyMsg) emptyMsg.style.display = 'none';
  const session = (await supabase.auth.getSession()).data.session;
  const currentUserEmail = session?.user?.email;
  data.forEach(ilan => { grid.appendChild(createIlanCardElement(ilan, currentUserEmail)); });
  if (typeof renderIlanlarWithLimit === 'function') renderIlanlarWithLimit();
}

function createIlanCardElement(ilan, currentUserEmail) {
  const isOwner = currentUserEmail && ilan.kullanici_email === currentUserEmail;
  const badgeClass = { 'Açık': 'badge-acik', 'Yeni': 'badge-yeni', 'Son Gün': 'badge-yakin' }[ilan.durum] || 'badge-yakin';
  const tipEmoji = ilan.emoji || { 'takim': '🤝', 'proje': '🚀', 'mentor': '🎓' }[ilan.ilan_tipi] || '📌';
  const card = document.createElement('div');
  card.className = 'ilan-card';
  const sehir = sehirLabel(ilan.sehir);
  card.dataset.baslik = ilan.baslik || ''; card.dataset.aciklama = ilan.aciklama || '';
  card.dataset.sehir = sehir; card.dataset.kisi = ilan.kisi || '';
  card.dataset.tip = ilan.ilan_tipi || ''; card.dataset.tipEmoji = tipEmoji;
  card.dataset.etiketler = ilan.etiketler || ''; card.dataset.badge = ilan.durum || 'Açık';
  card.dataset.badgeClass = badgeClass; card.dataset.owner = isOwner ? 'true' : 'false';
  card.dataset.tags = (ilan.kategori||'') + ' ' + (ilan.sehir||'') + ' ' + (ilan.etiketler||'');
  card.dataset.id = ilan.id;
  card.setAttribute('onmousemove', 'tiltCard(event, this)');
  card.setAttribute('onmouseleave', 'resetTilt(this)');
  card.setAttribute('onclick', 'openIlanDetail(this)');
  const tags = (ilan.etiketler || '').split(',').filter(Boolean).map(t => '<span class="ilan-tag">'+escapeHtml(t.trim())+'</span>').join('');
  const isSaved = typeof getSavedIlanIds === 'function' && getSavedIlanIds().has(String(ilan.id));
  card.innerHTML = '<div class="ilan-badge '+badgeClass+'">'+escapeHtml(ilan.durum||'Açık')+'</div>'+
    '<div class="ilan-tip-emoji">'+escapeHtml(tipEmoji)+'</div>'+
    '<h3 class="ilan-card-title">'+escapeHtml(ilan.baslik||'Başlıksız')+'</h3>'+
    '<p class="ilan-card-desc">'+escapeHtml((ilan.aciklama||'').substring(0,150))+((ilan.aciklama||'').length>150?'...':'')+'</p>'+
    '<div class="ilan-card-tags">'+tags+'</div>'+
    '<div class="ilan-card-meta"><span>'+escapeHtml(sehir)+'</span><span>'+escapeHtml(ilan.kisi||'1 Kişi')+'</span></div>'+
    '<div style="display:flex;gap:0.45rem;align-items:center;margin-top:0.4rem;">'+
    (isOwner ? '<button class="btn btn-ghost btn-sm" style="color:#991b1b;border-color:#fecaca;" onclick="event.stopPropagation();deleteIlanCard(this)" title="İlanı sil"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="m19 6-.867 14.142A2 2 0 0 1 16.138 22H7.862a2 2 0 0 1-1.995-1.858L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>Sil</button>'
      : '<button class="btn btn-ghost btn-sm" data-ilan-adi="'+escapeHtml(ilan.baslik||'')+'" onclick="event.stopPropagation();handleBasvur(this, this.dataset.ilanAdi)" title="Bu ilana başvur">Başvur →</button>')+
    '<button type="button" class="btn btn-ghost btn-sm save-ilan-btn'+(isSaved?' saved':'')+'" data-id="'+escapeHtml(String(ilan.id))+'" onclick="event.stopPropagation();toggleSaveIlan(this.dataset.id, this)" aria-label="İlanı kaydet">'+(isSaved?'Kaydedildi':'Kaydet')+'</button>'+
    '</div>';
  return card;
}

async function supabaseCreateIlan(fd) {
  const session = (await supabase.auth.getSession()).data.session;
  const { data, error } = await supabase.from('ilanlar').insert({
    baslik: fd.baslik, aciklama: fd.aciklama, kategori: fd.kategori, sehir: fd.sehir,
    etiketler: fd.etiketler, kisi: fd.kisi, ilan_tipi: fd.tip, durum: fd.durum || 'Açık',
    emoji: fd.tipEmoji, kullanici_email: session?.user?.email || '', iletisim_email: fd.iletisim
  }).select().single();
  if (error) { console.error(error.message); if (typeof showToast==='function') showToast('İlan oluşturulamadı!'); return null; }
  return data;
}

async function supabaseDeleteIlan(id) {
  const { error } = await supabase.from('ilanlar').delete().eq('id', id);
  return !error;
}

function overrideIlanFunctions() {
  window.submitIlanForm = async function() {
    const baslik = document.getElementById('if-baslik')?.value?.trim();
    const kategori = document.getElementById('if-kategori')?.value;
    const sehir = document.getElementById('if-sehir')?.value;
    const aciklama = document.getElementById('if-aciklama')?.value?.trim();
    const etiketler = document.getElementById('if-etiketler')?.value?.trim();
    const kisi = document.getElementById('if-kisi')?.value?.trim() || '1 Kişi';
    const iletisim = document.getElementById('if-iletisim')?.value?.trim() || '';
    if (!baslik || !kategori || !aciklama) { if (typeof showToast==='function') showToast('Zorunlu alanları doldurun!'); return; }
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) { if (typeof showToast==='function') showToast('İlan yayınlamak için önce giriş yapmalısın!'); return; }
    const tipKey = window._ilanTip || 'takim';
    const tipLabel = { 'takim': 'Takım Üyesi', 'mentor': 'Mentör', 'ortak': 'Proje Ortağı' }[tipKey] || 'Takım Üyesi';
    const tipEmoji = { 'takim': '🤝', 'mentor': '🎓', 'ortak': '🚀' }[tipKey] || '📌';
    const durumLabel = { 'yeni': 'Yeni', 'acik': 'Açık', 'yakin': 'Son Gün' }[kategori] || 'Açık';
    const r = await supabaseCreateIlan({ baslik, aciklama, kategori, sehir, etiketler, kisi, tip: tipLabel, tipEmoji, iletisim, durum: durumLabel });
    if (r) {
      await loadIlanlar();
      ['if-baslik','if-aciklama','if-etiketler','if-kisi','if-iletisim'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      if (typeof closeIlanForm==='function') closeIlanForm();
      if (typeof showToast==='function') showToast('İlan yayınlandı!');
    }
  };
  window.deleteIlanCard = async function(btn) {
    const card = btn.closest('.ilan-card');
    const id = parseInt(card?.dataset?.id);
    if (!id) return;
    const baslik = card.querySelector('.ilan-card-title')?.textContent?.trim() || 'bu ilan';
    if (!confirm('"'+baslik+'" ilanını silmek istediğine emin misin?')) return;
    if (await supabaseDeleteIlan(id)) {
      card.style.opacity = '0'; card.style.transform = 'scale(0.95)';
      setTimeout(() => { card.remove(); if (typeof showToast==='function') showToast('İlan silindi.'); }, 300);
    }
  };
}

async function loadProfiller() {
  const { data, error } = await supabase.from('profiller').select('*').order('id', { ascending: false });
  if (error) { console.error(error.message); return; }
  const grid = document.getElementById('profiller-grid'); if (!grid) return;
  grid.innerHTML = '';
  const emptyEl = document.getElementById('profiller-empty-msg-initial');
  if (!data.length) { if (emptyEl) emptyEl.style.display = ''; return; }
  if (emptyEl) emptyEl.style.display = 'none';
  let aktiviteMap = {};
  let benEposta = '';
  try {
    const s = (await supabase.auth.getSession()).data.session;
    benEposta = s?.user?.email || '';
    const userIds = data.map(p => p.user_id).filter(Boolean);
    if (userIds.length) {
      const { data: kpuan } = await supabase.from('kpuanlar').select('kullanici_id, tarih').in('kullanici_id', userIds).order('tarih', { ascending: false });
      if (kpuan) kpuan.forEach(k => { if (!aktiviteMap[k.kullanici_id]) aktiviteMap[k.kullanici_id] = k.tarih; });
    }
  } catch (e) {}
  data.forEach(p => { grid.appendChild(createProfilCardElement(p, aktiviteMap[p.user_id], benEposta)); });
}

function createProfilCardElement(p, sonAktif, benEposta) {
  const fullName = p.isim || '';
  const initials = fullName.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const color = p.avatar_url ? 'transparent' : 'linear-gradient(135deg,#3b82f6,#06b6d4)';
  const skillTags = (p.yetenekler||'').split(',').filter(Boolean).map(s => '<span class="profil-skill">'+s.trim()+'</span>').join('');
  const card = document.createElement('div');
  card.className = 'profil-card';
  card.dataset.name = fullName; card.dataset.alan = p.alan||''; card.dataset.sehir = p.sehir||'';
  card.dataset.iletisim = p.iletisim||''; card.dataset.saat = p.saat||''; card.dataset.uni = p.universite||'';
  card.dataset.eposta = p.eposta||'';
  card.dataset.ariyorum = p.ariyorum||'';
  card.dataset.avatar = p.avatar_url||''; card.dataset.color = color; card.dataset.initials = initials; card.dataset.id = p.id;
  const ariyorRozet = p.ariyorum ? '<div class="profil-ariyor" title="Takımda arıyor"><span>🧲</span>'+(p.ariyorum.length > 80 ? p.ariyorum.slice(0,80)+'…' : p.ariyorum)+'</div>' : '';
  let durum = 'Çevrimdışı', durumRenk = '#6b7280';
  if (sonAktif) {
    const fark = (Date.now() - new Date(sonAktif).getTime()) / 1000 / 3600;
    if (fark < 1) { durum = 'Aktif'; durumRenk = '#10b981'; }
    else if (fark < 24) { durum = 'Son 24 saat'; durumRenk = '#22c55e'; }
    else if (fark < 168) { durum = 'Bu hafta'; durumRenk = '#eab308'; }
  } else if (p.musaitlik) { durum = p.musaitlik; durumRenk = '#7c3aed'; }
  const alanlar = [p.isim, p.bio, p.yetenekler, p.sehir, p.universite, p.iletisim, p.alan, p.saat];
  const tamamlik = Math.round(alanlar.filter(Boolean).length / alanlar.length * 100);
  const safeAvatar = safeUrl(p.avatar_url);
  card.innerHTML = (safeAvatar
      ? '<div class="profil-avatar"><img src="'+safeAvatar+'" alt="'+escapeHtml(fullName)+'" style="width:100%;height:100%;object-fit:cover;border-radius:16px;display:block;"></div>'
    : '<div class="profil-avatar" style="background:'+color+';">'+escapeHtml(initials)+'</div>')+
    '<div class="profil-info"><div class="profil-info-name">'+escapeHtml(fullName)+'</div><div class="profil-info-role">'+escapeHtml(p.universite||'')+'</div></div>'+
    '<div class="profil-available" style="--dot-color:'+durumRenk+'"><span style="background:'+durumRenk+'"></span>'+escapeHtml(durum)+'</div>'+
    ariyorRozet+
    '<div class="profil-bio">'+escapeHtml(p.bio||'')+'</div><div class="profil-skills">'+skillTags+'</div>'+
    '<div class="profil-meta"><span>📍 '+escapeHtml(p.sehir||'—')+'</span><span>⏰ '+escapeHtml(p.saat||'—')+'</span></div>'+
    '<div class="profil-tamamlama" title="Profil tamamlama"><div class="pt-bar"><div style="width:'+tamamlik+'%"></div></div><span>%'+tamamlik+'</span></div>'+
    '<div class="profil-actions"><button class="btn btn-primary btn-sm" onclick="openProfilDetail(this.closest(\'.profil-card\'))" style="flex:1.4">Profili Gör</button>'+
    (p.eposta && p.eposta !== benEposta ? '<button class="btn btn-ghost btn-sm" data-dm-email="'+escapeHtml(p.eposta)+'" data-dm-name="'+escapeHtml(fullName)+'" onclick="openDmModal(this.dataset.dmEmail, this.dataset.dmName)" title="Mesaj gönder">Mesaj</button>' : '')+
    '<button class="btn btn-secondary btn-sm" onclick="editProfilCard(this)">Düzenle</button>'+
    '<button class="btn btn-ghost btn-sm" onclick="deleteProfilCard(this)" style="color:#f87171;border-color:rgba(239,68,68,0.2)">Sil</button></div>';
  return card;
}

let _currentAvatarFile = null;
window.handleAvatarUpload = function(input) {
  if (input.files && input.files[0]) {
    window._pfAvatarFile = input.files[0];
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = document.getElementById('avatar-preview');
      const ph = document.getElementById('avatar-placeholder');
      if (img) { img.src = e.target.result; img.style.display = ''; }
      if (ph) ph.style.opacity = '0';
    };
    reader.readAsDataURL(input.files[0]);
  }
};

window.resetAvatar = function() {
  _currentAvatarFile = null;
  const img = document.getElementById('avatar-preview');
  const ph = document.getElementById('avatar-placeholder');
  if (img) { img.src = ''; img.style.display = 'none'; }
  if (ph) ph.style.opacity = '1';
  const fi = document.getElementById('pf-photo-input'); if (fi) fi.value = '';
};

async function supabaseCreateProfil(fd, avatarFile) {
  const session = (await supabase.auth.getSession()).data.session;
  let avatarUrl = '';
  if (avatarFile) {
    const ext = avatarFile.name.split('.').pop();
    const fn = (session?.user?.id||'anon')+'_'+Date.now()+'.'+ext;
    const { error: upErr } = await supabase.storage.from('avatarlar').upload(fn, avatarFile);
    if (!upErr) { const { data: urlData } = supabase.storage.from('avatarlar').getPublicUrl(fn); avatarUrl = urlData?.publicUrl || ''; }
  }
  const insertData = {
    user_id: session?.user?.id, isim: fd.isim, eposta: session?.user?.email, bio: fd.bio,
    yetenekler: fd.yetenekler, sehir: fd.sehir, musaitlik: 'Müsait', avatar_url: avatarUrl,
    iletisim: fd.iletisim, universite: fd.universite, alan: fd.alan, saat: fd.saat
  };
  if (fd.ariyorum) insertData.ariyorum = fd.ariyorum;
  const { data, error } = await supabase.from('profiller').insert(insertData).select().single();
  if (error) { console.error(error.message); if (typeof showToast==='function') showToast('Profil oluşturulamadı!'); return null; }
  return data;
}

async function supabaseDeleteProfil(id) { const { error } = await supabase.from('profiller').delete().eq('id',id); return !error; }

async function supabaseUpdateProfil(id, fd, avatarFile) {
  const session = (await supabase.auth.getSession()).data.session;
  let avatarUrl = fd.avatar_url || '';
  if (avatarFile) {
    const ext = avatarFile.name.split('.').pop();
    const fn = (session?.user?.id||'anon')+'_'+Date.now()+'.'+ext;
    const { error: upErr } = await supabase.storage.from('avatarlar').upload(fn, avatarFile);
    if (!upErr) { const { data: urlData } = supabase.storage.from('avatarlar').getPublicUrl(fn); avatarUrl = urlData?.publicUrl || ''; }
  }
  const updateData = {
    isim: fd.isim, bio: fd.bio, yetenekler: fd.yetenekler, sehir: fd.sehir,
    avatar_url: avatarUrl, iletisim: fd.iletisim, universite: fd.universite, alan: fd.alan, saat: fd.saat
  };
  if (fd.ariyorum) updateData.ariyorum = fd.ariyorum;
  const { error } = await supabase.from('profiller').update(updateData).eq('id', id);
  if (error) { console.error(error.message); if (typeof showToast==='function') showToast('Profil güncellenemedi!'); return null; }
  return { id };
}

function overrideProfilFunctions() {
  window.submitProfilForm = async function() {
    const ad = document.getElementById('pf-ad')?.value?.trim();
    const soyad = document.getElementById('pf-soyad')?.value?.trim();
    const uni = document.getElementById('pf-uni')?.value?.trim();
    const alan = document.getElementById('pf-alan')?.value;
    const sehir = document.getElementById('pf-sehir')?.value;
    const skills = document.getElementById('pf-skills')?.value?.trim();
    const bio = document.getElementById('pf-bio')?.value?.trim();
    const iletisim = document.getElementById('pf-iletisim')?.value?.trim();
    const saat = document.getElementById('pf-saat')?.value;
    const ariyorum = document.getElementById('pf-ariyorum')?.value?.trim() || '';
    const isim = ad+' '+soyad;
    if (!ad || !soyad || !bio || !skills || !iletisim) { if (typeof showToast==='function') showToast('Zorunlu alanları doldurun!'); return; }
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) { if (typeof showToast==='function') showToast('Profil eklemek için önce giriş yapmalısın!'); return; }
    const editId = window._editProfilId || null;
    const avatarFile = window._pfAvatarFile || null;
    const r = editId
      ? await supabaseUpdateProfil(editId, { isim, bio, yetenekler: skills, sehir, iletisim, universite: uni, alan, saat: saat||'Esnek', avatar_url: (document.getElementById('avatar-preview')?.src || ''), ariyorum }, avatarFile)
      : await supabaseCreateProfil({ isim, bio, yetenekler: skills, sehir, iletisim, universite: uni, alan, saat: saat||'Esnek', ariyorum }, avatarFile);
    if (r) {
      window._pfAvatarFile = null;
      window._editProfilId = null;
      if (!editId) { xpEkle('profil-olustur', 50); rozetVer('profil-tam'); }
      await loadProfiller();
      if (typeof closeProfilForm==='function') closeProfilForm();
      if (typeof showToast==='function') showToast(''+isim+' profili ' + (editId ? 'güncellendi!' : 'eklendi!'));
    }
  };
  window.deleteProfilCard = async function(btn) {
    const card = btn.closest('.profil-card');
    const id = parseInt(card?.dataset?.id);
    const name = card?.querySelector('.profil-info-name')?.textContent?.trim() || 'bu profil';
    if (!confirm('"'+name+'" profilini silmek istediğine emin misin?')) return;
    if (id) await supabaseDeleteProfil(id);
    card.style.opacity = '0'; card.style.transform = 'scale(0.95)';
    setTimeout(() => { card.remove(); if (typeof showToast==='function') showToast('Profil silindi.'); }, 300);
  };
}

function overrideContactForm() {
  window.sendGmail = async function() {
    const ad = document.getElementById('field-ad')?.value?.trim();
    const soyad = document.getElementById('field-soyad')?.value?.trim();
    const email = document.getElementById('field-email')?.value?.trim();
    const konu = document.getElementById('field-konu')?.value;
    const mesaj = document.getElementById('field-mesaj')?.value?.trim();
    const uni = document.getElementById('field-universite')?.value?.trim()||'';
    const bolum = document.getElementById('field-bolum')?.value?.trim()||'';
    const proje = document.getElementById('field-proje')?.value?.trim()||'';
    if (!ad || !email || !mesaj) { if (typeof showToast==='function') showToast('Zorunlu alanları doldurun!'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { if (typeof showToast==='function') showToast('Geçerli e-posta girin!'); return; }
    const { error } = await supabase.from('mesajlar').insert({
      gonderen_ad: ad+' '+soyad, gonderen_email: email, konu, mesaj, universite: uni, bolum, proje
    });
    if (!error) {
      if (typeof showToast==='function') showToast('Mesajınız iletildi!');
      ['field-ad','field-soyad','field-email','field-mesaj','field-universite','field-bolum','field-proje'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    } else { if (typeof showToast==='function') showToast('Mesaj gönderilemedi.'); }
  };
}

function setupRealtime() {
  supabase.channel('ilanlar-rt').on('postgres_changes', { event: '*', schema: 'public', table: 'ilanlar' }, () => { loadIlanlar(); }).subscribe();
  supabase.channel('profiller-rt').on('postgres_changes', { event: '*', schema: 'public', table: 'profiller' }, () => { loadProfiller(); }).subscribe();
}

async function loadEtkinlikler() {
  const { data } = await supabase.from('etkinlikler').select('*');
  if (data && data.length) {
    const events = {};
    data.forEach(e => { const d = new Date(e.tarih); const k = d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); if (!events[k]) events[k] = []; events[k].push({ color: e.renk||'#3b82f6', title: e.baslik, detail: e.detay||'' }); });
    window._dynamicEvents = { ...(typeof EVENTS !== 'undefined' ? EVENTS : {}), ...events };
    if (typeof renderCalendar === 'function') setTimeout(() => renderCalendar(), 100);
  }
}

async function loadKategoriler() {
  const { data } = await supabase.from('kategoriler').select('*');
  if (data && data.length) {
    const kd = {};
    data.forEach(kat => {
      if (!kd[kat.anahtar]) kd[kat.anahtar] = { emoji: kat.emoji, title: kat.baslik, subtitle: kat.alt_baslik||'', url: kat.url||'#', cats: [] };
      kd[kat.anahtar].cats.push({ e: kat.alt_emoji||'📌', n: kat.isim, d: kat.aciklama||'', t: kat.durum||'Açık', c: kat.renk_sinifi||'' });
    });
    window._dynamicKD = kd;
  }
}

function overrideAuthFunctions() {
  window.doGoogleLogin = function() { supabaseGoogleLogin(); };
  window.doLogout = async function() {
    if (!confirm('Çıkış yapmak istiyor musun?')) return;
    await supabaseLogout();
  };
  window.doLogin = async function() {
    const email = document.getElementById('login-username')?.value?.trim();
    const pass = document.getElementById('login-password')?.value;
    if (!email || !pass) { showAuthFeedback('Lütfen e-posta ve şifrenizi girin.', false); return; }
    const btn = document.querySelector('#auth-login-form .auth-btn');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Giriş yapılıyor...'; }
    try {
      await supabaseLogin(email, pass);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
  };
  window.doRegister = async function() {
    const name = document.getElementById('reg-name')?.value?.trim();
    const uname = document.getElementById('reg-username')?.value?.trim() || '';
    const email = document.getElementById('reg-email')?.value?.trim();
    const pass = document.getElementById('reg-password')?.value;
    const pass2 = document.getElementById('reg-password2')?.value;
    if (!name || !email || !pass) { showAuthFeedback('Lütfen tüm zorunlu alanları doldurun.', false); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showAuthFeedback('Geçerli bir e-posta adresi girin.', false); return; }
    if (pass.length < 6) { showAuthFeedback('Şifre en az 6 karakter olmalı.', false); return; }
    if (pass !== pass2) { showAuthFeedback('Şifreler eşleşmiyor.', false); return; }
    const btn = document.querySelector('#auth-register-form .auth-btn');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Hesap oluşturuluyor...'; }
    try {
      await supabaseRegister(name, email, pass, uname);
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
    }
  };
}

// ===== HATA IZLEME (gizli, ?debug=1 ile panel) =====
window.__QT_HATALAR = [];
try { window.__QT_HATALAR = JSON.parse(localStorage.getItem('quantro-hatalar') || '[]'); } catch (e) {}
function __qtHataKaydet(kayit) {
  window.__QT_HATALAR.push(kayit);
  if (window.__QT_HATALAR.length > 40) window.__QT_HATALAR.shift();
  try { localStorage.setItem('quantro-hatalar', JSON.stringify(window.__QT_HATALAR)); } catch (e) {}
}
window.addEventListener('error', function (e) {
  __qtHataKaydet({ t: new Date().toISOString(), tip: 'error', msg: String(e.message || '').slice(0, 220), yer: String(e.filename || '').split('/').pop() + ':' + (e.lineno || '') });
});
window.addEventListener('unhandledrejection', function (e) {
  __qtHataKaydet({ t: new Date().toISOString(), tip: 'promise', msg: String(e.reason).slice(0, 220), yer: '' });
});
window.qtDebugPanel = function () {
  let panel = document.getElementById('qt-debug-panel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'qt-debug-panel';
    panel.style.cssText = 'position:fixed;bottom:1rem;right:1rem;z-index:99999;width:340px;max-height:60vh;overflow:auto;background:#0b0f17;border:1px solid #2a3a55;border-radius:14px;padding:1rem;font-family:monospace !important;font-size:11px;color:#c7d3e8;box-shadow:0 12px 40px rgba(0,0,0,.5);';
    document.body.appendChild(panel);
  }
  const list = window.__QT_HATALAR.length ? window.__QT_HATALAR.slice().reverse().map(h =>
    `<div style="border-bottom:1px solid #22304a;padding:.4rem 0;"><b style="color:#f87171">[${h.tip}]</b> ${h.msg.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}<br><span style="color:#64748b">${h.t} ${h.yer}</span></div>`
  ).join('') : '<div style="color:#34d399">Sıfır hata kaydı 🎉</div>';
  panel.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;"><b style="color:#93c5fd">🧪 Quantro Hata Kaydı</b><span><button id="qt-debug-temiz" style="background:#1e293b;border:1px solid #334155;color:#cbd5e1;border-radius:8px;padding:.2rem .6rem;cursor:pointer;font-size:10px;margin-right:.3rem;">Temizle</button><button id="qt-debug-kapat" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:14px;">✕</button></span></div>${list}`;
  document.getElementById('qt-debug-kapat').onclick = () => panel.remove();
  document.getElementById('qt-debug-temiz').onclick = () => { window.__QT_HATALAR = []; localStorage.removeItem('quantro-hatalar'); qtDebugPanel(); };
};
if (new URLSearchParams(location.search).has('debug')) {
  window.addEventListener('load', () => setTimeout(window.qtDebugPanel, 800));
}

// ===== TEMA =====
// Kurumsal aydınlık tema — her yüzey kendi logosunu (logo.png / logo-beyaz.png) kullanır
localStorage.removeItem('quantro-theme');
document.documentElement.setAttribute('data-theme', 'light');

// ===== VIZYON MODULU — XP / Rozet / Eslesme / DM / Forum / Proje / Mentor / Oylama / Sertifika =====
function qtId(ad) { return ad.toLowerCase().replace(/[^a-z0-9çğıöşü]+/g, '-').replace(/^-+|-+$/g, ''); }
function seviyeHesapla(xp) { return Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1; }
function seviyeIlerleme(xp) { const s = seviyeHesapla(xp); const taban = 100 * (s - 1) * (s - 1); const hedef = 100 * s * s; return Math.min(100, Math.round(((xp - taban) / (hedef - taban)) * 100)); }

async function xpEkle(olay, puan) {
  try {
    const r = await supabase.rpc('xp_ekle', { p_olay: olay, p_xp: puan });
    if (r.data === 'OK') { qtVizyonBildirim('+'+puan+' XP · ' + (window.QT_XP_ADI || olay)); return true; }
  } catch (e) {}
  return false;
}
async function rozetVer(kod) { try { await supabase.rpc('rozet_ver', { p_kod: kod }); } catch (e) {} }

function qtVizyonBildirim(metin) {
  let el = document.getElementById('vizyon-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'vizyon-toast';
    document.body.appendChild(el);
  }
  el.textContent = metin;
  el.classList.add('show');
  clearTimeout(window.__vtTimer);
  window.__vtTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

async function rozetlerim() {
  try { const { data } = await supabase.from('rozetler').select('kod').eq('kullanici_id', (await supabase.auth.getUser()).data.user?.id); return data || []; } catch (e) { return []; }
}
async function xpToplamim() {
  try { const { data } = await supabase.from('xp_toplam').select('xp').eq('kullanici_id', (await supabase.auth.getUser()).data.user?.id).single(); return data?.xp || 0; } catch (e) { return 0; }
}

async function initVizyon() {
  const oturum = (await supabase.auth.getSession()).data.session;
  if (!oturum) return;
  xpEkle('gunluk-giris', 5);
  // Nav rozet: okunmamis DM
  try {
    const { count } = await supabase.from('dm_mesajlari').select('id', { count: 'exact', head: true }).eq('alici_email', oturum.user.email).eq('okundu', false);
    const rozet = document.getElementById('dm-bildirim-rozet');
    if (rozet) { rozet.textContent = count || ''; rozet.style.display = count ? 'flex' : 'none'; }
  } catch (e) {}
  if (typeof initVizyonPage === 'function') initVizyonPage();
}

// ---- PROFIL ESLEŞTIRME (Aptex modeli: "eksigi kapanla esle") ----
function profilUyumSkoru(profil, aranan) {
  let puan = 0;
  const ariyorum = (profil.ariyorum || '').toLowerCase();
  const beceriler = (profil.yetenekler || '').toLowerCase();
  const arananKelimeler = (aranan || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  arananKelimeler.forEach(k => {
    if (beceriler.includes(k)) puan += 3;
    if (ariyorum.includes(k)) puan += 2;
  });
  if (puan > 0 && profil.musaitlik === 'Müsait') puan += 1;
  return puan;
}

// ---- DM ----
async function dmGonder(aliciEmail, icerik) {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return false; }
    if (!icerik.trim()) { showToast('Mesaj boş olamaz!'); return false; }
    const { error } = await supabase.from('dm_mesajlari').insert({ gonderen_id: s.user.id, alici_email: aliciEmail, icerik });
    if (error) { console.error(error.message); showToast('Mesaj gönderilemedi!'); return false; }
    showToast('Mesaj gönderildi!');
    return true;
  } catch (e) { showToast('Mesaj gönderilemedi!'); return false; }
}
async function dmKonusmam(aliciEmail) {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) return [];
    const { data } = await supabase.from('dm_mesajlari').select('*')
      .or(`and(gonderen_id.eq.${s.user.id},alici_email.eq.${aliciEmail}),and(gonderen_id.neq.${s.user.id},alici_email.eq.${s.user.email},gonderen_id.in.(${(await supabase.from('dm_mesajlari').select('gonderen_id').eq('alici_email', aliciEmail)).data?.map(m => "'" + m.gonderen_id + "'").join(',') || "'____'"})`);
    return (data || []).sort((a, b) => new Date(a.tarih) - new Date(b.tarih));
  } catch (e) { return []; }
}
window.dmGonder = dmGonder;
window.openDmModal = function(aliciEmail, aliciAd) {
  const m = document.getElementById('dm-modal');
  if (!m) return;
  document.getElementById('dm-alici').value = aliciEmail || '';
  document.getElementById('dm-alici-ad').textContent = aliciAd || aliciEmail || '';
  document.getElementById('dm-icerik').value = '';
  dmTab(aliciEmail ? 'yeni' : 'gelen');
  m.classList.add('open');
  if (!aliciEmail) dmGelenKutusuYukle();
};
window.closeDmModal = function() { const m = document.getElementById('dm-modal'); if (m) m.classList.remove('open'); };
window.gonderDm = async function() {
  const alici = document.getElementById('dm-alici')?.value;
  const icerik = document.getElementById('dm-icerik')?.value;
  if (await dmGonder(alici, icerik)) { document.getElementById('dm-icerik').value = ''; dmTab('gelen'); dmGelenKutusuYukle(); }
};
window.dmTab = function(sekme) {
  const gelen = document.getElementById('dm-gelen-kutusu');
  const yeni = document.getElementById('dm-yeni-form');
  const tg = document.getElementById('dm-tab-gelen');
  const ty = document.getElementById('dm-tab-yeni');
  if (!gelen || !yeni) return;
  if (sekme === 'gelen') {
    gelen.style.display = ''; yeni.style.display = 'none';
    tg.classList.add('active'); ty.classList.remove('active');
    dmGelenKutusuYukle();
  } else {
    gelen.style.display = 'none'; yeni.style.display = '';
    tg.classList.remove('active'); ty.classList.add('active');
  }
};
async function dmGelenKutusuYukle() {
  const kutucuk = document.getElementById('dm-gelen-kutusu');
  if (!kutucuk) return;
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { kutucuk.innerHTML = '<div class="forum-bos">Mesajları görmek için giriş yapmalısın.</div>'; return; }
    const { data } = await supabase.from('dm_mesajlari').select('*').eq('alici_email', s.user.email).order('tarih', { ascending: false }).limit(50);
    if (!data || !data.length) { kutucuk.innerHTML = '<div class="forum-bos">Gelen kutusu boş. Profillerden birine "Mesaj" gönderebilirsin.</div>'; return; }
    kutucuk.innerHTML = data.map(m => `
      <div class="dm-mesaj ${m.okundu ? '' : 'yeni'}">
        <div class="dm-mesaj-ust"><b>${m.okundu ? '👁️' : '🆕'} ${m.gonderen_id.slice(0, 8)}</b><span>${new Date(m.tarih).toLocaleString('tr-TR')}</span></div>
        <div class="dm-mesaj-icerik">${m.icerik.replace(/</g, '&lt;').replace(/\n/g, '<br>')}</div>
      </div>`).join('');
    const ids = data.filter(m => !m.okundu).map(m => m.id);
    if (ids.length) { try { await supabase.from('dm_mesajlari').update({ okundu: true }).in('id', ids); } catch (e) {} }
    const rozet = document.getElementById('dm-bildirim-rozet');
    if (rozet) { rozet.textContent = ''; rozet.style.display = 'none'; }
  } catch (e) { kutucuk.innerHTML = '<div class="forum-bos">Gelen kutusu yüklenemedi.</div>'; }
}

// ---- FORUM ----
const FORUM_ETIKETLER = { 'genel': 'Genel', 'yarisma': 'Yarışma', 'takim': 'Takım', 'mentorluk': 'Mentorluk', 'duyuru': 'Duyuru' };
async function forumYukle(etiket = 'genel') {
  try {
    let q = supabase.from('forum_konulari').select('*').order('tarih', { ascending: false }).limit(60);
    if (etiket) q = q.eq('etiket', etiket);
    const { data, error } = await q;
    if (error) throw error;
    const konteyner = document.getElementById('forum-konu-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz konu yok — ilk konuyu sen aç! 🚀</div>'; return; }
    konteyner.innerHTML = data.map(k => `
      <div class="forum-konu" tabindex="0" role="button" onclick="forumDetayYukle(${Number(k.id)})" onkeydown="if(event.key==='Enter')forumDetayYukle(${Number(k.id)})">
        <div class="forum-konu-etiket">${escapeHtml(FORUM_ETIKETLER[k.etiket] || k.etiket)}</div>
        <div class="forum-konu-baslik">${escapeHtml(k.baslik)}</div>
        <div class="forum-konu-meta">${Number(k.cevap_sayisi) || 0} cevap · ${new Date(k.tarih).toLocaleDateString('tr-TR')}</div>
      </div>`).join('');
  } catch (e) { console.error(e.message); }
}
window.forumYukle = forumYukle;
window.forumEtiketSec = function(el, etiket) {
  document.querySelectorAll('.forum-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  forumYukle(etiket);
};
window.toggleForumForm = function() { const f = document.getElementById('forum-form-alani'); if (f) f.classList.toggle('open'); };
window.forumKonuEkle = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const baslik = document.getElementById('forum-baslik')?.value?.trim();
    const icerik = document.getElementById('forum-icerik')?.value?.trim();
    const etiket = document.getElementById('forum-etiket')?.value || 'genel';
    if (!baslik) { showToast('Başlık gerekli!'); return; }
    const { error } = await supabase.from('forum_konulari').insert({ baslik, icerik, kullanici_id: s.user.id, etiket });
    if (error) { console.error(error.message); showToast('Konu açılamadı!'); return; }
    document.getElementById('forum-form-alani')?.classList.remove('open');
    document.getElementById('forum-baslik').value = '';
    document.getElementById('forum-icerik').value = '';
    forumYukle(etiket);
    showToast('Konu yayınlandı!');
    xpEkle('forum-konu', 10);
    rozetVer('forumcu');
  } catch (e) { showToast('Konu açılamadı!'); }
};
window.forumDetayYukle = async function(konuId) {
  try {
    const { data: konu } = await supabase.from('forum_konulari').select('*').eq('id', konuId).single();
    const { data: cevaplar } = await supabase.from('forum_cevaplari').select('*').eq('konu_id', konuId).order('tarih', { ascending: true });
    if (!konu) return;
    const list = document.getElementById('forum-konu-listesi');
    list.innerHTML = `
      <div class="forum-detay">
        <button class="btn btn-ghost" onclick="forumGeriDon()">← Geri</button>
        <h3 class="forum-detay-baslik">${escapeHtml(konu.baslik)}</h3>
        <div class="forum-detay-icerik">${escapeHtml(konu.icerik || '').replace(/\n/g, '<br>')}</div>
        <div class="forum-cevaplar">${(cevaplar || []).map(c => `
          <div class="forum-cevap">
            <div class="forum-cevap-icerik">${escapeHtml(c.icerik || '').replace(/\n/g, '<br>')}</div>
            <div class="forum-cevap-tarih">${new Date(c.tarih).toLocaleString('tr-TR')}</div>
          </div>`).join('') || '<div class="forum-bos">Henüz cevap yok.</div>'}
        </div>
        <div class="forum-cevap-form">
          <input type="text" id="forum-cevap-icerik" placeholder="Cevabını yaz..." onkeydown="if(event.key==='Enter')forumCevapEkle(${konuId})">
          <button class="btn btn-primary" onclick="forumCevapEkle(${konuId})">Gönder</button>
        </div>
      </div>`;
  } catch (e) { console.error(e.message); }
};
window.forumGeriDon = function() { forumYukle(); };
window.forumCevapEkle = async function(konuId) {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const icerik = document.getElementById('forum-cevap-icerik')?.value?.trim();
    if (!icerik) { showToast('Cevap boş olamaz!'); return; }
    const { error } = await supabase.from('forum_cevaplari').insert({ konu_id: konuId, icerik, kullanici_id: s.user.id });
    if (error) { console.error(error.message); showToast('Cevap gönderilemedi!'); return; }
    await supabase.from('forum_konulari').update({ cevap_sayisi: (await supabase.from('forum_konulari').select('cevap_sayisi').eq('id', konuId).single()).data.cevap_sayisi + 1 }).eq('id', konuId);
    forumDetayYukle(konuId);
    xpEkle('forum-cevap', 5);
  } catch (e) { showToast('Cevap gönderilemedi!'); }
};

// ---- PROJELER (post-event kuluçka) ----
const PROJE_ASAMALARI = [
  ['fikir', '💡 Fikir'],
  ['spec', '📋 Spec / Tasarım'],
  ['mvp', '🛠️ MVP'],
  ['yayinda', '🚀 Yayında'],
  ['yatirimci', '💎 Yatırımcı']
];
async function projeYukle() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) return;
    const { data, error } = await supabase.from('projeler').select('*').eq('kullanici_id', s.user.id).order('guncelleme', { ascending: false });
    if (error) throw error;
    const konteyner = document.getElementById('proje-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz proje yok — yarışma sonrası projeni burada büyüt! 🚀</div>'; return; }
    konteyner.innerHTML = data.map(p => {
      const asamaIdx = Math.max(0, PROJE_ASAMALARI.findIndex(a => a[0] === p.asama));
      return `
      <div class="proje-kart">
        <div class="proje-kart-ust">
          <h4>${escapeHtml(p.ad)}</h4>
          <div class="proje-asama">${escapeHtml(PROJE_ASAMALARI[asamaIdx][1])}</div>
        </div>
        <div class="proje-asama-cubuk">${PROJE_ASAMALARI.map((a, i) => `<div class="pa-${i <= asamaIdx ? 'dolu' : 'bos'}"></div>`).join('')}</div>
        <p class="proje-aciklama">${escapeHtml(p.aciklama || '')}</p>
        <div class="proje-kart-alt">
          <button class="btn btn-ghost" onclick="projeAsamaGuncelle(${p.id})">Aşama İlerlet</button>
          <button class="btn btn-danger-ghost" onclick="projeSil(${p.id})">Sil</button>
        </div>
      </div>`;
    }).join('');
  } catch (e) { console.error(e.message); }
}
window.projeYukle = projeYukle;
window.toggleProjeForm = function() { const f = document.getElementById('proje-form-alani'); if (f) f.classList.toggle('open'); };
window.projeKaydet = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const ad = document.getElementById('proje-ad')?.value?.trim();
    if (!ad) { showToast('Proje adı gerekli!'); return; }
    const { error } = await supabase.from('projeler').insert({
      kullanici_id: s.user.id, ad,
      aciklama: document.getElementById('proje-aciklama')?.value?.trim() || '',
      etiketler: document.getElementById('proje-etiketler')?.value?.trim() || '',
      asama: 'fikir'
    });
    if (error) { console.error(error.message); showToast('Proje kaydedilemedi!'); return; }
    document.getElementById('proje-form-alani')?.classList.remove('open');
    document.getElementById('proje-ad').value = '';
    document.getElementById('proje-aciklama').value = '';
    document.getElementById('proje-etiketler').value = '';
    projeYukle();
    xpEkle('proje-ekle', 20);
    rozetVer('proje-sahibi');
    showToast('Proje eklendi!');
  } catch (e) { showToast('Proje kaydedilemedi!'); }
};
window.projeAsamaGuncelle = async function(id) {
  try {
    const { data } = await supabase.from('projeler').select('asama').eq('id', id).single();
    const idx = PROJE_ASAMALARI.findIndex(a => a[0] === data.asama);
    if (idx >= PROJE_ASAMALARI.length - 1) { showToast('Zirvedesin — proje tamam!'); return; }
    await supabase.from('projeler').update({ asama: PROJE_ASAMALARI[idx + 1][0], guncelleme: new Date().toISOString() }).eq('id', id);
    projeYukle();
    xpEkle('proje-asama', 15);
    showToast('Aşama ilerletildi!');
  } catch (e) { showToast('Güncellenemedi!'); }
};
window.projeSil = async function(id) {
  if (!confirm('Projeyi silmek istiyor musun?')) return;
  try { await supabase.from('projeler').delete().eq('id', id); projeYukle(); } catch (e) { showToast('Silinemedi!'); }
};

// ---- MENTORLAR ----
async function mentorYukle() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    const benId = s?.user?.id;
    const { data, error } = await supabase.from('mentorlar').select('*').order('tarih', { ascending: false });
    if (error) throw error;
    const konteyner = document.getElementById('mentor-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz mentor yok — ilk mentor sen ol! 🎓</div>'; return; }
    konteyner.innerHTML = data.map(m => `
      <div class="mentor-kart">
        <div class="mentor-avatar">${escapeHtml((m.ad || '?').charAt(0))}</div>
        <div class="mentor-bilgi">
          <h4>${escapeHtml(m.ad)}</h4>
          <div class="mentor-unvan">${escapeHtml(m.unvan || '')}</div>
          <div class="mentor-alanlar">${(m.alanlar || '').split(',').filter(Boolean).map(a => `<span class="mentor-alan">${escapeHtml(a.trim())}</span>`).join('')}</div>
          <p class="mentor-tanitim">${escapeHtml(m.tanitim || '')}</p>
          <div class="mentor-kart-alt">
            ${m.kullanici_id !== benId ? `<button class="btn btn-primary" data-mentor-id="${Number(m.id)}" data-mentor-ad="${escapeHtml(m.ad)}" onclick="mentorTalebiModal(Number(this.dataset.mentorId), this.dataset.mentorAd)">Mentorluk İste</button>` : '<span style="font-size:.78rem;color:var(--text-dim);">Bu senin mentor profilin</span>'}
          </div>
        </div>
      </div>`).join('');
  } catch (e) { console.error(e.message); }
}
window.mentorYukle = mentorYukle;
window.toggleMentorForm = function() { const f = document.getElementById('mentor-form-alani'); if (f) f.classList.toggle('open'); };
window.mentorKaydet = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const ad = document.getElementById('mentor-ad')?.value?.trim();
    if (!ad) { showToast('Ad gerekli!'); return; }
    const { error } = await supabase.from('mentorlar').insert({
      kullanici_id: s.user.id, ad,
      unvan: document.getElementById('mentor-unvan')?.value?.trim() || '',
      alanlar: document.getElementById('mentor-alanlar')?.value?.trim() || '',
      deneyim: document.getElementById('mentor-deneyim')?.value?.trim() || '',
      tanitim: document.getElementById('mentor-tanitim')?.value?.trim() || '',
      musait: document.getElementById('mentor-musait')?.value?.trim() || '',
      onayli: false
    });
    if (error) { console.error(error.message); showToast('Mentor kaydedilemedi!'); return; }
    document.getElementById('mentor-form-alani')?.classList.remove('open');
    ['mentor-ad','mentor-unvan','mentor-alanlar','mentor-deneyim','mentor-musait','mentor-tanitim'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    mentorYukle();
    xpEkle('mentor-ol', 25);
    rozetVer('mentor');
    showToast('Mentor profili oluşturuldu!');
  } catch (e) { showToast('Mentor kaydedilemedi!'); }
};
window.mentorTalebiModal = function(id, ad) {
  const f = document.getElementById('mentor-talep-form');
  if (!f) return;
  document.getElementById('mentor-talep-id').value = id;
  document.getElementById('mentor-talep-ad').textContent = ad;
  document.getElementById('mentor-talep-mesaj').value = '';
  f.classList.add('open');
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
};
window.mentorTalepKapat = function() { const f = document.getElementById('mentor-talep-form'); if (f) f.classList.remove('open'); };
window.mentorTalepGonder = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const id = parseInt(document.getElementById('mentor-talep-id')?.value);
    const mesaj = document.getElementById('mentor-talep-mesaj')?.value?.trim() || '';
    const { error } = await supabase.from('mentor_eslesmeleri').insert({ mentor_id: id, kullanici_id: s.user.id, mesaj });
    if (error) { console.error(error.message); showToast('Talep gönderilemedi!'); return; }
    mentorTalepKapat();
    showToast('Mentorluk talebi gönderildi!');
  } catch (e) { showToast('Talep gönderilemedi!'); }
};

// ---- YARISMA BASVURU TAKIP ----
const BASVURU_DURUMLARI = { 'taslak': 'Taslak', 'basvuruldu': 'Başvuruldu', 'on-eleme': 'Ön Eleme', 'final': 'Final 🏆', 'elendi': 'Elendi' };
async function basvuruYukle() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) return;
    const { data, error } = await supabase.from('yarisma_basvurulari').select('*').eq('kullanici_id', s.user.id).order('tarih', { ascending: false });
    if (error) throw error;
    const konteyner = document.getElementById('basvuru-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz başvuru kaydı yok — yarışma kayıtlarını buradan takip et! 📋</div>'; return; }
    konteyner.innerHTML = data.map(b => `
      <div class="basvuru-kart">
        <div class="basvuru-kart-ust">
          <h4>${b.yarisma_ad}</h4>
          <span class="basvuru-durum bs-${b.durum}">${BASVURU_DURUMLARI[b.durum] || b.durum}</span>
        </div>
        <div class="basvuru-meta">${b.takim_ad ? 'Takım: ' + b.takim_ad + ' · ' : ''}${b.kategori || ''}${b.rapor_tarihi ? ' · Rapor: ' + b.rapor_tarihi : ''}</div>
        ${b.sonuc ? `<div class="basvuru-sonuc">Sonuç: ${b.sonuc}</div>` : ''}
        <div class="basvuru-kart-alt">
          <select class="basvuru-durum-select" onchange="basvuruDurumGuncelle(${b.id}, this.value)">
            ${Object.entries(BASVURU_DURUMLARI).map(([k, v]) => `<option value="${k}" ${k === b.durum ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
          <button class="btn btn-ghost" onclick="basvuruSil(${b.id})">Sil</button>
        </div>
      </div>`).join('');
  } catch (e) { console.error(e.message); }
}
window.basvuruYukle = basvuruYukle;
window.toggleBasvuruForm = function() { const f = document.getElementById('basvuru-form-alani'); if (f) f.classList.toggle('open'); };
window.basvuruKaydet = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const yarisma_ad = document.getElementById('basvuru-yarisma')?.value?.trim();
    if (!yarisma_ad) { showToast('Yarışma adı gerekli!'); return; }
    const { error } = await supabase.from('yarisma_basvurulari').insert({
      kullanici_id: s.user.id, yarisma_ad,
      kategori: document.getElementById('basvuru-kategori')?.value?.trim() || '',
      takim_ad: document.getElementById('basvuru-takim')?.value?.trim() || '',
      durum: 'taslak',
      rapor_tarihi: document.getElementById('basvuru-rapor')?.value || null
    });
    if (error) { console.error(error.message); showToast('Başvuru kaydedilemedi!'); return; }
    document.getElementById('basvuru-form-alani')?.classList.remove('open');
    document.getElementById('basvuru-yarisma').value = '';
    document.getElementById('basvuru-kategori').value = '';
    document.getElementById('basvuru-takim').value = '';
    document.getElementById('basvuru-rapor').value = '';
    basvuruYukle();
    xpEkle('yarisma-kayit', 40);
    showToast('Başvuru kaydı eklendi!');
  } catch (e) { showToast('Başvuru kaydedilemedi!'); }
};
window.basvuruDurumGuncelle = async function(id, durum) {
  try { await supabase.from('yarisma_basvurulari').update({ durum }).eq('id', id); } catch (e) {}
};
window.basvuruSil = async function(id) {
  if (!confirm('Başvuru kaydını silmek istiyor musun?')) return;
  try { await supabase.from('yarisma_basvurulari').delete().eq('id', id); basvuruYukle(); } catch (e) { showToast('Silinemedi!'); }
};

// ---- HALK OYLAMASI ----
window.oyVer = async function(yarisma, proje) {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Oy vermek için giriş yap!'); return; }
    const { error } = await supabase.from('halk_oylari').insert({ kullanici_id: s.user.id, yarisma_ad: yarisma, proje_ad: proje });
    if (error) { showToast('Daha önce oy verdin!'); return; }
    showToast('Oy verildi! 🗳️');
    oylarYukle(yarisma);
  } catch (e) { showToast('Oy verilemedi!'); }
};
async function oylarYukle(yarisma) {
  try {
    const { data } = await supabase.from('halk_oylari').select('proje_ad').eq('yarisma_ad', yarisma);
    const sayaclar = {};
    (data || []).forEach(o => { sayaclar[o.proje_ad] = (sayaclar[o.proje_ad] || 0) + 1; });
    const konteyner = document.getElementById('oy-sonuclari');
    if (konteyner && Object.keys(sayaclar).length) {
      const sirali = Object.entries(sayaclar).sort((a, b) => b[1] - a[1]);
      konteyner.innerHTML = '<h4>🗳️ Halkın Seçimi — Canlı Sonuçlar</h4>' + sirali.map(([p, n]) => `
        <div class="oy-satir"><span>${p}</span><div class="oy-bar"><div style="width:${Math.round(n / sirali[0][1] * 100)}%"></div></div><b>${n}</b></div>`).join('');
    }
  } catch (e) {}
}

// ---- SERTIFIKALAR ----
async function sertifikaYukle() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) return;
    const { data, error } = await supabase.from('sertifikalar').select('*').eq('kullanici_id', s.user.id).order('tarih', { ascending: false });
    if (error) throw error;
    const konteyner = document.getElementById('sertifika-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz sertifika yok — derece aldığında otomatik oluşturulur! 🏅</div>'; return; }
    konteyner.innerHTML = data.map(c => `
      <div class="sertifika-kart">
        <div class="sertifika-ikon">🏅</div>
        <div>
          <h4>${c.baslik}</h4>
          <div class="sertifika-meta">${c.derece} · ${new Date(c.tarih).toLocaleDateString('tr-TR')}</div>
          <a class="sertifika-link" href="dogrula.html?token=${c.token}" target="_blank">Doğrula →</a>
        </div>
      </div>`).join('');
  } catch (e) { console.error(e.message); }
}
window.sertifikaYukle = sertifikaYukle;
window.sertifikaOlustur = async function() {
  if (typeof showToast === 'function') showToast('Sertifikalar yalnızca platform yöneticileri tarafından düzenlenir.');
};
async function sertifikaDogrula(token) {
  const alan = document.getElementById('sertifika-dogrulama');
  if (!alan) return;
  try {
    const { data: rows, error } = await supabase.rpc('sertifika_dogrula', { p_token: String(token || '').trim() });
    if (error) throw error;
    const data = Array.isArray(rows) ? rows[0] : rows;
    if (!data) { alan.innerHTML = '<div class="sertifika-sonuc hatali">Sertifika bulunamadı. Doğrulama kodu geçersiz.</div>'; return; }
    alan.innerHTML = `
      <div class="cert-frame sertifika-sonuc gecerli" id="printable-cert">
        <div class="cert-top-row">
          <span class="cert-brand">QUANTRO · RESMİ BAŞARI BELGESİ</span>
          <span class="cert-seal">DOĞRULANDI</span>
        </div>
        <h3 class="cert-title">${escapeHtml(data.baslik)}</h3>
        <p class="cert-recipient">${escapeHtml(data.kullanici_ad)}</p>
        <p class="cert-rank">${escapeHtml(data.derece)}</p>
        <div class="cert-meta-row">
          <span>Düzenleme Tarihi: ${new Date(data.tarih).toLocaleDateString('tr-TR')}</span>
          <span>Doğrulama Kodu: ${escapeHtml(token)}</span>
        </div>
        <div class="cert-actions no-print">
          <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">Belgeyi Yazdır / PDF Kaydet</button>
        </div>
      </div>`;
  } catch (e) {
    console.warn('[sertifikaDogrula]', e?.message || e);
    alan.innerHTML = '<div class="sertifika-sonuc hatali">Doğrulama sırasında bir hata oluştu.</div>';
  }
}
window.sertifikaDogrula = sertifikaDogrula;

// ---- ILAN BASVURULARI ----
window.ilanBasvuruModal = function(ilanId, ilanAd) {
  const f = document.getElementById('ilan-basvuru-form');
  if (!f) return;
  document.getElementById('ib-iland-id').value = ilanId;
  document.getElementById('ib-iland-ad').textContent = ilanAd;
  document.getElementById('ib-mesaj').value = '';
  f.classList.add('open');
  f.scrollIntoView({ behavior: 'smooth', block: 'center' });
};
window.ilanBasvuruKapat = function() { const f = document.getElementById('ilan-basvuru-form'); if (f) f.classList.remove('open'); };
window.ilanBasvuruGonder = async function() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) { showToast('Önce giriş yapmalısın!'); return; }
    const ilanId = parseInt(document.getElementById('ib-iland-id')?.value);
    const mesaj = document.getElementById('ib-mesaj')?.value?.trim();
    const { error } = await supabase.from('ilan_basvurulari').insert({ ilan_id: ilanId, kullanici_email: s.user.email, mesaj });
    if (error) { console.error(error.message); showToast('Başvuru gönderilemedi!'); return; }
    ilanBasvuruKapat();
    document.getElementById('ib-mesaj').value = '';
    showToast('İlana başvurdun! Sahibiyle iletişime geçilecek.');
    xpEkle('ilan-basvuru', 15);
  } catch (e) { showToast('Başvuru gönderilemedi!'); }
};
async function ilanBasvurularim() {
  try {
    const s = (await supabase.auth.getSession()).data.session;
    if (!s) return;
    const { data, error } = await supabase.from('ilan_basvurulari').select('*, ilanlar(ad, iletisim_email)').eq('kullanici_email', s.user.email).order('tarih', { ascending: false });
    if (error) throw error;
    const konteyner = document.getElementById('ib-listesi');
    if (!konteyner) return;
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">Henüz ilan başvurun yok.</div>'; return; }
    konteyner.innerHTML = data.map(b => `
      <div class="ib-kart">
        <h4>${b.ilanlar?.ad || 'İlan'}</h4>
        <div class="ib-meta">${b.mesaj || ''} · ${new Date(b.tarih).toLocaleDateString('tr-TR')}</div>
        <span class="basvuru-durum bs-${b.durum}">${b.durum}</span>
      </div>`).join('');
  } catch (e) {}
}

// ---- LIDERLIK ----
async function liderlikYukle() {
  try {
    const { data, error } = await supabase.from('xp_toplam').select('kullanici_id, xp').order('xp', { ascending: false }).limit(50);
    if (error) throw error;
    const rozetler = (await rozetlerim());
    const rozetKodlari = new Set(rozetler.map(r => r.kod));
    const konteyner = document.getElementById('liderlik-listesi');
    if (!konteyner) return;
    konteyner.style.display = '';
    const rozetKutusu = document.getElementById('rozetlerim-listesi');
    if (rozetKutusu) rozetKutusu.style.display = 'none';
    rozetlerimGoster._acik = false;
    const rozetBtn = document.querySelector('button[onclick*="rozetlerimGoster"]');
    if (rozetBtn) { rozetBtn.classList.remove('btn-primary'); rozetBtn.classList.add('btn-ghost'); }
    const siralaBtn = document.querySelector('button[onclick*="liderlikYukle"]');
    if (siralaBtn) { siralaBtn.classList.add('btn-primary'); siralaBtn.classList.remove('btn-ghost'); }
    if (!data.length) { konteyner.innerHTML = '<div class="forum-bos">XP henüz toplanmadı — aktivitelerden XP kazan ve zirveye çık! 🏆</div>'; return; }
    const s = (await supabase.auth.getSession()).data.session;
    const ben = s?.user?.id;
    konteyner.innerHTML = data.map((k, i) => `
      <div class="liderlik-satir ${k.kullanici_id === ben ? 'ben' : ''}">
        <div class="liderlik-sira">${i + 1}</div>
        <div class="liderlik-kullanici">${i === 0 ? '👑 ' : ''}${k.kullanici_id === ben ? 'Sen' : '#' + k.kullanici_id.slice(0, 6)}</div>
        <div class="liderlik-xp">${k.xp} XP · Seviye ${seviyeHesapla(k.xp)}</div>
      </div>`).join('');
  } catch (e) { console.error(e.message); }
}
window.liderlikYukle = liderlikYukle;
async function rozetlerimGoster() {
  try {
    const konteyner = document.getElementById('rozetlerim-listesi');
    if (!konteyner) return;
    const rozetler = (await rozetlerim()).map(r => r.kod);
    const tanimlar = {
      'profil-tam': '👤 Profilini Tamamla', 'ilk-kayit': '📝 İlk Yarışma Kaydı', 'ilk-ekip': '🤝 İlk Ekip',
      'forumcu': '💬 Forum Yazarı', 'proje-sahibi': '🚀 Proje Sahibi', 'mentor': '🎓 Mentor',
      'seri-7': '🔥 7 Gün Seri', 'degisken': '⚡ Aktif Üye'
    };
    konteyner.innerHTML = Object.keys(tanimlar).map(k => `
      <div class="rozet-kart ${rozetler.includes(k) ? '' : 'kilitli'}">
        <div class="rozet-ikon">${tanimlar[k].split(' ')[0]}</div>
        <div class="rozet-ad">${tanimlar[k].split(' ').slice(1).join(' ')}</div>
      </div>`).join('');
    konteyner.style.display = 'flex';
    konteyner.style.flexWrap = 'wrap';
    konteyner.style.gap = '.8rem';
    document.getElementById('liderlik-listesi').style.display = 'none';
    rozetlerimGoster._acik = true;
    document.querySelector('button[onclick*="rozetlerimGoster"]').classList.add('btn-primary');
    document.querySelector('button[onclick*="rozetlerimGoster"]').classList.remove('btn-ghost');
    const siralaBtn = document.querySelector('button[onclick*="liderlikYukle"]');
    if (siralaBtn) { siralaBtn.classList.remove('btn-primary'); siralaBtn.classList.add('btn-ghost'); }
  } catch (e) {}
}
window.rozetlerimGoster = rozetlerimGoster;

// ---- ANALITIK (panel) ----
async function analitikYukle() {
  try {
    const out = {};
    const say = async (tablo) => { try { const { count } = await supabase.from(tablo).select('id', { count: 'exact', head: true }); return count || 0; } catch (e) { return 0; } };
    out.profil = await say('profiller');
    out.ilan = await say('ilanlar');
    out.etkinlik = await say('etkinlikler');
    out.forum = await say('forum_konulari');
    out.proje = await say('projeler');
    out.mentor = await say('mentorlar');
    try { const { count } = await supabase.from('profiller').select('universite', { count: 'exact', head: true }); } catch (e) {}
    const alan = document.getElementById('analitik-panel');
    if (!alan) return;
    alan.innerHTML = `
      <div class="analitik-grid">
        <div class="analitik-kart"><b>${out.profil}</b><span>Üye Profili</span></div>
        <div class="analitik-kart"><b>${out.ilan}</b><span>İlan</span></div>
        <div class="analitik-kart"><b>${out.etkinlik}</b><span>Etkinlik</span></div>
        <div class="analitik-kart"><b>${out.forum}</b><span>Forum Konusu</span></div>
        <div class="analitik-kart"><b>${out.proje}</b><span>Proje</span></div>
        <div class="analitik-kart"><b>${out.mentor}</b><span>Mentor</span></div>
      </div>`;
  } catch (e) {}
}
window.analitikYukle = analitikYukle;

// ---- TAKVIM ICS DISA AKTARIM ----
window.takvimExportICS = function() {
  try {
    const SRC = window._dynamicEvents || (typeof EVENTS !== 'undefined' ? EVENTS : {});
    const events = [];
    Object.entries(SRC).forEach(([key, list]) => {
      const [y, m, d] = key.split('-').map(Number);
      (list || []).forEach(e => {
        events.push({
          baslik: e.title || 'Etkinlik',
          detay: e.detail || '',
          tarih: new Date(y, m - 1, d, 10, 0)
        });
      });
    });
    if (!events.length) { showToast('Dışa aktarılacak etkinlik yok!'); return; }
    let ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Quantro//Takvim//TR\n';
    events.forEach(e => {
      const fmt = (dt) => dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0') + 'T' + String(dt.getHours()).padStart(2, '0') + String(dt.getMinutes()).padStart(2, '0') + '00';
      const uid = 'qt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      ics += 'BEGIN:VEVENT\nUID:' + uid + '\nDTSTART;TZID=Europe/Istanbul:' + fmt(e.tarih) + '\nDTEND;TZID=Europe/Istanbul:' + fmt(new Date(e.tarih.getTime() + 3600000)) + '\nSUMMARY:' + e.baslik.replace(/\n/g, ' ').replace(/[;,]/g, '\\$&') + '\nDESCRIPTION:' + (e.detay || '').replace(/\n/g, ' ').replace(/[;,]/g, '\\$&') + '\nEND:VEVENT\n';
    });
    ics += 'END:VCALENDAR';
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'quantro-takvim.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
    showToast('Takvim dışa aktarıldı (' + events.length + ' etkinlik)');
  } catch (e) { showToast('Dışa aktarılamadı!'); }
};

async function initApp() {
  // Always wire real Supabase button handlers FIRST so no button ever uses legacy mocks
  overrideAuthFunctions();
  if (typeof overrideProfilFunctions === 'function') overrideProfilFunctions();
  if (typeof overrideContactForm === 'function') overrideContactForm();
  if (typeof overrideIlanFunctions === 'function') overrideIlanFunctions();

  if (!initSupabase()) return;
  try { await initAuth(); } catch (e) { console.warn('[initAuth]', e?.message || e); }
  try { setupRealtime(); } catch (e) { console.warn('[setupRealtime]', e?.message || e); }
  try { if (typeof initPage === 'function') await initPage(); } catch (e) { console.warn('[initPage]', e?.message || e); }
  try { await initVizyon(); } catch (e) { console.warn('[initVizyon]', e?.message || e); }
  console.log('✅ Quantro hazir!');
}

// === PART 2: UI Interactions, Modals, Filters & Animations ===
// Quantro UI Utilities
    /* ---- SSS TOGGLE ---- */
    function toggleSSS(btn) {
      const item = btn.closest('.sss-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.sss-item.open').forEach(el => el.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    }

    /* ---- NAV SCROLL ---- */
    const nav = document.getElementById('main-nav');
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 40);
    });

    /* ---- MOBILE MENU ---- */
    function toggleMenu() {
      const menu = document.getElementById('mobile-menu');
      const burger = document.getElementById('hamburger');
      menu.classList.toggle('open');
      burger.classList.toggle('open');
      document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
    }

    function closeMenu() {
      const menu = document.getElementById('mobile-menu');
      const burger = document.getElementById('hamburger');
      menu.classList.remove('open');
      burger.classList.remove('open');
      document.body.style.overflow = '';
    }

    /* ---- SMOOTH SCROLL ---- */
    function scrollToSection(id) {
      const el = document.getElementById(id);
      if (el) {
        const offset = 80;
        const top = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }

    function scrollToContact() {
      window.location.href = 'iletisim.php';
    }

    /* ---- RIPPLE ---- */
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const r = document.createElement('span');
        r.className = 'ripple-wave';
        const rect = this.getBoundingClientRect();
        r.style.left = (e.clientX - rect.left - 5) + 'px';
        r.style.top  = (e.clientY - rect.top  - 5) + 'px';
        this.appendChild(r);
        setTimeout(() => r.remove(), 700);
      });
    });

    /* ---- TOAST ---- */
    let toastTimer;
    function showToast(msg, icon = '') {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
    }

    /* ---- CARD TILT (disabled for crisp, distortion-free reading) ---- */
    function tiltCard() {}
    function resetTilt() {}

    /* ---- İLAN FILTER ---- */
    let activeIlanFilters = new Set();
    let showAllIlanlar    = false;
    const ILAN_LIMIT      = 6;

    function filterIlanlar(tag, btn) {
      if (tag === 'all') {
        // Tümü'ne basılınca tüm seçimleri temizle
        activeIlanFilters.clear();
      } else {
        // Toggle: seçiliyse kaldır, değilse ekle
        if (activeIlanFilters.has(tag)) {
          activeIlanFilters.delete(tag);
        } else {
          activeIlanFilters.add(tag);
        }
      }
      showAllIlanlar = false;

      // Buton görünümlerini güncelle
      document.querySelectorAll('#ilanlar .filter-btns .btn').forEach(b => {
        const t = b.dataset.tag;
        if (t === 'all') {
          const isAll = activeIlanFilters.size === 0;
          b.classList.toggle('btn-primary', isAll);
          b.classList.toggle('btn-ghost', !isAll);
        } else {
          const active = activeIlanFilters.has(t);
          b.classList.toggle('btn-primary', active);
          b.classList.toggle('btn-ghost', !active);
        }
      });

      renderIlanlarWithLimit();
    }

    function renderIlanlarWithLimit() {
      const cards = Array.from(document.querySelectorAll('.ilan-card'));
      const savedIds = typeof getSavedIlanIds === 'function' ? getSavedIlanIds() : new Set();
      const matched = cards.filter(card => {
        if (activeIlanFilters.size === 0) return true;
        const tags = (card.dataset.tags || '').toLowerCase();
        return [...activeIlanFilters].every(f => f === 'saved' ? savedIds.has(String(card.dataset.id)) : tags.includes(f));
      });

      cards.forEach(card => card.style.display = 'none');

      // Boş durum: filtreler aktif ama eşleşen yok
      const emptyMsg = document.getElementById('ilanlar-empty-msg');
      if (emptyMsg) {
        if (matched.length === 0 && activeIlanFilters.size > 0) {
          emptyMsg.style.display = 'block';
          emptyMsg.innerHTML = '<div class="empty-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></div><h4>Eşleşen ilan yok</h4><p>Seçili filtrelerle eşleşen ilan bulunamadı.</p><button class="btn btn-primary btn-sm" style="margin-top:0.7rem;" onclick="resetIlanFilter()">Filtreleri Temizle</button>';
        } else if (matched.length > 0) {
          emptyMsg.style.display = 'none';
        }
      }

      const visible = showAllIlanlar ? matched : matched.slice(0, ILAN_LIMIT);
      visible.forEach(card => {
        card.style.display   = 'flex';
        card.style.opacity   = '0';
        card.style.transform = 'translateY(20px)';
        requestAnimationFrame(() => {
          card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
          card.style.opacity    = '1';
          card.style.transform  = '';
        });
      });

      // "Tüm İlanları Gör" butonunu güncelle
      const showMoreBtn = document.getElementById('show-all-ilanlar-btn');
      if (showMoreBtn) {
        if (!showAllIlanlar && matched.length > ILAN_LIMIT) {
          showMoreBtn.style.display = 'inline-flex';
          showMoreBtn.innerHTML = `Tüm İlanları Gör (${matched.length})
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
        } else {
          showMoreBtn.style.display = matched.length > ILAN_LIMIT ? 'inline-flex' : 'none';
          if (matched.length > ILAN_LIMIT) {
            showMoreBtn.innerHTML = `Daha Az Göster
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 19-7-7 7-7"/></svg>`;
          }
        }
      }
    }

    function toggleShowAllIlanlar() {
      showAllIlanlar = !showAllIlanlar;
      renderIlanlarWithLimit();
    }

    function resetIlanFilter() {
      activeIlanFilters.clear();
      showAllIlanlar = false;
      document.querySelectorAll('#ilanlar .filter-btns .btn').forEach(b => {
        const isAll = b.dataset.tag === 'all';
        b.classList.toggle('btn-primary', isAll);
        b.classList.toggle('btn-ghost', !isAll);
      });
      renderIlanlarWithLimit();
    }

    async function deleteIlanCard(btn) {
      const card = btn.closest('.ilan-card');
      const baslik = card.dataset.baslik || card.querySelector('h4')?.textContent.trim() || 'bu ilan';
      if (!confirm(`"${baslik}" ilanını silmek istediğine emin misin?`)) return;
      const ok = await supabaseDeleteIlan(card.dataset.id);
      if (!ok) { showToast('İlan silinemedi!'); return; }
      card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(0.95)';
      setTimeout(() => {
        card.remove();
        renderIlanlarWithLimit();
        showToast('İlan silindi.');
      }, 300);
    }

    function openIlanDetail(card) {
      const baslik    = card.dataset.baslik    || card.querySelector('h4')?.textContent.trim() || '';
      const aciklama  = card.dataset.aciklama  || card.querySelector('p')?.textContent.trim()  || '';
      const sehir     = card.dataset.sehir     || '';
      const kisi      = card.dataset.kisi      || '';
      const tip       = card.dataset.tip       || '';
      const tipEmoji  = card.dataset.tipEmoji  || '📋';
      const etiketler = card.dataset.etiketler || '';
      const badge     = card.dataset.badge     || 'Yeni';
      const badgeClass= card.dataset.badgeClass|| 'badge-yeni';
      const isOwner   = card.dataset.owner === 'true';

      const tagHTML = etiketler.split(',').map(t => t.trim()).filter(Boolean)
        .map(t => `<span class="idm-tag">${escapeHtml(t)}</span>`).join('');

      const overlay = document.getElementById('ilan-detail-overlay');
      overlay.innerHTML = `
        <div class="ilan-detail-modal">
          <div class="idm-header">
            <div>
              <span class="ilan-badge ${badgeClass}" style="margin-bottom:0.8rem;display:inline-flex;">${escapeHtml(badge)}</span>
              <div class="idm-title">${escapeHtml(baslik)}</div>
            </div>
            <button class="idm-close-btn" onclick="closeIlanDetail()" aria-label="Kapat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="idm-body">
            <div>
              <div class="idm-section-title">Açıklama</div>
              <div class="idm-desc">${escapeHtml(aciklama) || '<span style="color:var(--text-dim);font-style:italic;">Açıklama eklenmemiş.</span>'}</div>
            </div>
            <div>
              <div class="idm-section-title">Detaylar</div>
              <div class="idm-info-grid">
                <div class="idm-info-chip">
                  <div class="chip-icon">📍</div>
                  <div><div class="chip-label">Konum</div><div class="chip-val">${escapeHtml(sehir) || '—'}</div></div>
                </div>
                <div class="idm-info-chip">
                  <div class="chip-icon">${tipEmoji}</div>
                  <div><div class="chip-label">Tür</div><div class="chip-val">${escapeHtml(tip) || '—'}</div></div>
                </div>
                <div class="idm-info-chip" style="grid-column:1/-1;">
                  <div class="chip-icon">👥</div>
                  <div><div class="chip-label">Aranan Kişi</div><div class="chip-val">${escapeHtml(kisi) || '—'}</div></div>
                </div>
              </div>
            </div>
            ${tagHTML ? `<div>
              <div class="idm-section-title">Etiketler</div>
              <div class="idm-tags">${tagHTML}</div>
            </div>` : ''}
            ${isOwner
              ? `<button class="idm-apply-btn" disabled>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>
                  Kendi İlanın
                </button>`
              : `<button class="idm-apply-btn" id="idm-apply-btn" onclick="applyFromDetail(this.dataset.ilanAdi)" data-ilan-adi="${escapeHtml(baslik)}">
                  Başvur →
                </button>`
            }
          </div>
        </div>`;
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function closeIlanDetail() {
      document.getElementById('ilan-detail-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }

    async function applyFromDetail(ilanAdi) {
      const btn = document.getElementById('idm-apply-btn');
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) { showToast('Başvuru için önce giriş yapmalısın!'); return; }
      const email = session.user.email;
      const { data: existing } = await supabase.from('mesajlar')
        .select('id').eq('gonderen_email', email).eq('konu', 'İlan Başvurusu').eq('proje', ilanAdi).limit(1);
      if (existing && existing.length) {
        if (btn) { btn.textContent = '✓ Başvuruldu'; btn.disabled = true; btn.style.boxShadow = 'none'; }
        showToast('Bu ilana zaten başvurdun.');
        return;
      }
      const { error } = await supabase.from('mesajlar').insert({
        gonderen_ad: session?.user?.user_metadata?.full_name || 'Kullanıcı',
        gonderen_email: session?.user?.email || '',
        konu: 'İlan Başvurusu',
        mesaj: `"${ilanAdi}" ilanına başvuru yapıldı.`,
        proje: ilanAdi
      });
      if (error) { console.error(error.message); showToast('Başvuru gönderilemedi!'); return; }
      if (btn) {
        btn.textContent = '✓ Başvuruldu';
        btn.disabled = true;
        btn.style.background = 'rgba(16,185,129,0.15)';
        btn.style.border = '1px solid rgba(16,185,129,0.3)';
        btn.style.color = 'var(--success)';
        btn.style.boxShadow = 'none';
      }
      showToast(`"${ilanAdi}" ilanına başvurunuz alındı!`);
    }

    /* ---- BAŞVUR HANDLER ---- */
    async function handleBasvur(btn, ilanAdi) {
      if (btn.disabled) return;
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) { showToast('Başvuru için önce giriş yapmalısın!'); return; }
      const email = session.user.email;
      const { data: existing } = await supabase.from('mesajlar')
        .select('id').eq('gonderen_email', email).eq('konu', 'İlan Başvurusu').eq('proje', ilanAdi).limit(1);
      if (existing && existing.length) {
        btn.textContent = '✓ Başvuruldu';
        btn.disabled = true;
        btn.style.background = 'rgba(16,185,129,0.2)';
        btn.style.color = '#10b981';
        btn.style.borderColor = 'rgba(16,185,129,0.3)';
        showToast('Bu ilana zaten başvurdun.');
        return;
      }
      const { error } = await supabase.from('mesajlar').insert({
        gonderen_ad: session.user.user_metadata?.full_name || 'Kullanıcı',
        gonderen_email: email,
        konu: 'İlan Başvurusu',
        mesaj: `"${ilanAdi}" ilanına başvuru yapıldı.`,
        proje: ilanAdi
      });
      if (error) { console.error(error.message); showToast('Başvuru gönderilemedi!'); return; }
      const ilanId = parseInt(btn.closest('.ilan-card')?.dataset?.id) || null;
      if (ilanId) {
        try { await supabase.from('ilan_basvurulari').insert({ ilan_id: ilanId, kullanici_email: email }); xpEkle('ilan-basvuru', 15); } catch (e) {}
      }
      btn.textContent = '✓ Başvuruldu';
      btn.disabled = true;
      btn.style.background = 'rgba(16,185,129,0.2)';
      btn.style.color = '#10b981';
      btn.style.borderColor = 'rgba(16,185,129,0.3)';
      showToast(`"${ilanAdi}" ilanına başvurunuz alındı!`);
    }

    /* ---- GMAIL CONTACT ---- */
    function sendGmail() {
      const ad     = document.getElementById('field-ad').value.trim();
      const soyad  = document.getElementById('field-soyad').value.trim();
      const email  = document.getElementById('field-email').value.trim();
      const konu   = document.getElementById('field-konu').value;
      const mesaj  = document.getElementById('field-mesaj').value.trim();
      const uni    = document.getElementById('field-universite') ? document.getElementById('field-universite').value.trim() : '';
      const bolum  = document.getElementById('field-bolum')      ? document.getElementById('field-bolum').value.trim()      : '';
      const proje  = document.getElementById('field-proje')      ? document.getElementById('field-proje').value.trim()      : '';

      if (!ad || !email || !mesaj) {
        showToast('Lütfen zorunlu alanları doldurun!');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Geçerli bir e-posta adresi girin!');
        return;
      }

      const konuMap = {
        takim: 'Takım Kurma / Üye Arama',
        mentor: 'Mentörlük Talebi',
        proje: 'Proje Ortaklığı',
        teknofest: 'Teknofest Başvurusu',
        tubitak: 'TÜBİTAK Projesi',
        platform: 'Platform Hakkında',
        diger: 'Diğer',
        '': 'Genel İletişim'
      };

      const subject = encodeURIComponent(`[Quantro] ${konuMap[konu] || 'Mesaj'} — ${ad} ${soyad}`);
      const body    = encodeURIComponent(
        `Gönderen: ${ad} ${soyad}\nE-posta: ${email}\nÜniversite/Okul: ${uni || '—'}\nBölüm/Sınıf: ${bolum || '—'}\nProje/Yarışma: ${proje || '—'}\nKonu: ${konuMap[konu] || '-'}\n\n${mesaj}`
      );

      window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=quantro@gmail.com&su=${subject}&body=${body}`, '_blank');
      showToast('Gmail açılıyor...');
    }

    /* ---- CALENDAR ---- */
    const MONTHS_TR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
                       'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

    const EVENTS = {
      /* ===== OCAK ===== */
      '2026-1-1': [
        { color:'#ef4444', title:'Yılbaşı 🎆', detail:'Resmi Tatil · Yeni yılın ilk günü · Tüm Türkiye\'de tatil' },
      ],
      '2026-1-20': [
        { color:'#3b82f6', title:'Avrupa İnsan Hakları Mahkemesi Kuruldu 🏛️', detail:'20 Ocak 1959 — AİHM resmen faaliyete geçti · Avrupa\'da insan haklarının güvencesi' },
      ],

      /* ===== ŞUBAT ===== */
      '2026-2-6': [
        { color:'#3b82f6', title:'Kahramanmaraş Depremleri Yıl Dönümü 🕯️', detail:'6 Şubat 2023 — 7.7 ve 7.6 büyüklüğündeki depremler · 11 ilde büyük yıkım · 50.000+ hayat kaybı' },
      ],
      '2026-2-14': [
        { color:'#8b5cf6', title:'Sevgililer Günü 💙', detail:'14 Şubat — Dünya genelinde sevgi ve dostluk günü' },
      ],

      /* ===== MART ===== */
      '2026-3-8': [
        { color:'#8b5cf6', title:'Dünya Kadınlar Günü 👩', detail:'8 Mart — BM tarafından 1975\'te kabul edildi · Kadın hakları ve eşitlik günü' },
      ],
      '2026-3-18': [
        { color:'#ef4444', title:'Çanakkale Zaferi 🏆', detail:'18 Mart 1915 — Çanakkale Deniz Zaferi · Türk kuvvetleri İtilaf donanmasını geri çevirdi · "Çanakkale geçilmez!"' },
      ],
      '2026-3-20': [
        { color:'#10b981', title:'Ramazan Bayramı 1. Günü 🌙', detail:'Dini Tatil · Şeker Bayramı · Ramazan ayının sona ermesiyle kutlanan mübarek bayram' },
      ],
      '2026-3-21': [
        { color:'#10b981', title:'Ramazan Bayramı 2. Günü 🌙', detail:'Dini Tatil · Aile ziyaretleri, şeker ve çikolata ikramları · Bayramlaşma günü' },
        { color:'#f59e0b', title:'Nevruz 🌸', detail:'21 Mart — Baharın gelişini kutlayan Orta Asya kökenli bayram · Birçok ülkede kutlanır' },
      ],
      '2026-3-22': [
        { color:'#10b981', title:'Ramazan Bayramı 3. Günü 🌙', detail:'Dini Tatil · Şeker Bayramı\'nın son günü · Mezarlık ziyaretleri' },
      ],

      /* ===== NİSAN ===== */
      '2026-4-23': [
        { color:'#ef4444', title:'Ulusal Egemenlik ve Çocuk Bayramı 🎈', detail:'Resmi Tatil · 23 Nisan 1920 — TBMM kuruldu · Dünyanın çocuklara armağan edilen ilk ve tek bayramı' },
      ],
      '2026-4-24': [
        { color:'#3b82f6', title:'1915 Olayları Anma Günü', detail:'24 Nisan — Ermeni toplumunun 1915 olaylarını andığı gün · Tarihsel tartışmaların güncelliğini koruduğu önemli tarih' },
      ],

      /* ===== MAYIS ===== */
      '2026-5-1': [
        { color:'#ef4444', title:'İşçi ve Emekçi Bayramı 🔨', detail:'Resmi Tatil · Emek ve Dayanışma Günü · 1886 Şikago işçi eylemlerinin anısına her yıl kutlanır' },
      ],
      '2026-5-19': [
        { color:'#ef4444', title:'Gençlik ve Spor Bayramı 🏅', detail:'Resmi Tatil · 19 Mayıs 1919 — Atatürk Samsun\'a ayak bastı · Kurtuluş Savaşı\'nın sembolik başlangıcı' },
      ],
      '2026-5-25': [
        { color:'#10b981', title:'Kurban Bayramı Arifesi 🐑', detail:'Dini Tatil (Yarım Gün) · Arife günü · Kurban hazırlıkları, dua ve ibadet' },
      ],
      '2026-5-26': [
        { color:'#10b981', title:'Kurban Bayramı 1. Günü 🐑', detail:'Dini Tatil · Hz. İbrahim\'in Allah\'a olan bağlılığının anısı · Kurban kesilir, etler dağıtılır' },
      ],
      '2026-5-27': [
        { color:'#10b981', title:'Kurban Bayramı 2. Günü 🐑', detail:'Dini Tatil · 27 Mayıs 1960 — Türkiye\'nin ilk askeri darbesi de bu gün yaşandı' },
      ],
      '2026-5-28': [
        { color:'#10b981', title:'Kurban Bayramı 3. Günü 🐑', detail:'Dini Tatil · Aile ziyaretleri ve bayramlaşma · Mezarlık ziyaretleri' },
      ],
      '2026-5-29': [
        { color:'#10b981', title:'Kurban Bayramı 4. Günü 🐑', detail:'Dini Tatil · Kurban Bayramı\'nın son günü' },
        { color:'#3b82f6', title:'İstanbul\'un Fethi 🏰', detail:'29 Mayıs 1453 — Fatih Sultan Mehmet İstanbul\'u fethetti · Bizans İmparatorluğu sona erdi · Orta Çağ kapandı' },
      ],

      /* ===== HAZİRAN ===== */
      '2026-6-5': [
        { color:'#f59e0b', title:'Dünya Çevre Günü 🌍', detail:'5 Haziran — BM tarafından 1972\'de ilan edildi · Doğa ve çevre koruma farkındalığı günü' },
      ],
      '2026-6-25': [
        { color:'#3b82f6', title:'Kore Savaşı Başladı (1950) ⚔️', detail:'25 Haziran 1950 — Kore Savaşı başladı · Türk ordusu BM bünyesinde savaşa katıldı · Koreye "Kuzey Yıldızı" dediler' },
      ],

      /* ===== TEMMUZ ===== */
      '2026-7-15': [
        { color:'#ef4444', title:'Demokrasi ve Millî Birlik Günü 🇹🇷', detail:'Resmi Tatil · 15 Temmuz 2016 — Darbe girişimi · Millet meydanlara inerek demokrasiye sahip çıktı' },
      ],
      '2026-7-20': [
        { color:'#3b82f6', title:'Ay\'a İlk İnsan Ayak Bastı 🌕', detail:'20 Temmuz 1969 — Apollo 11 · Neil Armstrong "Bu benim için küçük bir adım, insanlık için büyük bir sıçrayış" dedi' },
      ],
      '2026-7-24': [
        { color:'#3b82f6', title:'Lozan Barış Antlaşması 🕊️', detail:'24 Temmuz 1923 — Türkiye Cumhuriyeti uluslararası arenada tanındı · Kapitülasyonlar sona erdi' },
      ],

      /* ===== AĞUSTOS ===== */
      '2026-8-26': [
        { color:'#3b82f6', title:'Büyük Taarruz Başladı 🏆', detail:'26 Ağustos 1922 — Kurtuluş Savaşı\'nın son büyük hücumu · Türk ordusu Yunan cephesini yardı' },
      ],
      '2026-8-30': [
        { color:'#ef4444', title:'Zafer Bayramı 🏆', detail:'Resmi Tatil · 30 Ağustos 1922 — Büyük Taarruz zaferle sonuçlandı · Kurtuluş Savaşı\'nın dönüm noktası' },
      ],

      /* ===== EYLÜL ===== */
      '2026-9-2': [
        { color:'#3b82f6', title:'II. Dünya Savaşı Sona Erdi ✌️', detail:'2 Eylül 1945 — Japonya\'nın teslim belgesi imzalandı · 6 yıl süren savaş resmen bitti · 70 milyon+ hayat kaybı' },
      ],
      '2026-9-12': [
        { color:'#3b82f6', title:'1980 Askeri Darbesi Yıl Dönümü', detail:'12 Eylül 1980 — Türkiye\'nin en kapsamlı askeri darbesi · Anayasa askıya alındı · Siyasi partiler kapatıldı' },
      ],

      /* ===== EKİM ===== */
      '2026-10-28': [
        { color:'#ef4444', title:'Cumhuriyet Bayramı Arifesi 🇹🇷', detail:'28 Ekim yarım gün resmi tatil · Bayram kutlamalarının başladığı gün' },
      ],
      '2026-10-29': [
        { color:'#ef4444', title:'Cumhuriyet Bayramı 🇹🇷', detail:'Resmi Tatil · 29 Ekim 1923 — Türkiye Cumhuriyeti ilan edildi · Atatürk ilk cumhurbaşkanı seçildi · "Ne mutlu Türk\'üm diyene!"' },
      ],

      /* ===== KASIM ===== */
      '2026-11-10': [
        { color:'#3b82f6', title:'Atatürk\'ü Anma 🎗️', detail:'10 Kasım 1938, saat 09:05 — Mustafa Kemal Atatürk hayatını kaybetti · Tüm Türkiye saygı duruşunda bulunur · Sirenlerin çaldığı an' },
      ],

      /* ===== ARALIK ===== */
      '2026-12-10': [
        { color:'#8b5cf6', title:'Dünya İnsan Hakları Günü ⚖️', detail:'10 Aralık 1948 — BM İnsan Hakları Evrensel Beyannamesi ilan edildi · Her insanın temel haklarını güvence altına alır' },
      ],
    };

let calYear   = new Date().getFullYear();
let calMonth  = new Date().getMonth();
    let selectedDay = null; // { y, m, d }

    function getEventKey(y, m, d) { return `${y}-${m+1}-${d}`; }

    function renderCalendar() {
      const title = document.getElementById('cal-title');
      const grid  = document.getElementById('cal-days');
      if (!title || !grid) return; // takvim yalnizca takvim.php sayfasinda var
      title.textContent = `${MONTHS_TR[calMonth]} ${calYear}`;
      grid.innerHTML = '';

      const firstDay   = new Date(calYear, calMonth, 1).getDay();
      const offset     = (firstDay === 0) ? 6 : firstDay - 1;
      const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
      const today      = new Date();

      for (let i = 0; i < offset; i++) {
        const d = document.createElement('div');
        d.className = 'cal-day faded';
        grid.appendChild(d);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const cell = document.createElement('div');
        cell.className = 'cal-day current-month';
        cell.textContent = d;

        const isToday = d === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear();
        if (isToday) cell.classList.add('today');

        const key = getEventKey(calYear, calMonth, d);
        const SRC = window._dynamicEvents || EVENTS;
        if (SRC[key]) cell.classList.add('has-event');

        const isSelected = selectedDay && selectedDay.y === calYear && selectedDay.m === calMonth && selectedDay.d === d;
        if (isSelected) cell.classList.add('selected');

        cell.onclick = () => selectDay(calYear, calMonth, d);
        grid.appendChild(cell);
      }
    }

    function selectDay(y, m, d) {
      selectedDay = { y, m, d };
      renderCalendar();
      renderEventPanel(y, m, d);
    }

    function renderEventPanel(y, m, d) {
      const panel = document.getElementById('cal-event-panel');
      const key   = getEventKey(y, m, d);
      const SRC   = window._dynamicEvents || EVENTS;
      const evs   = SRC[key];

      const dateStr = `${d} ${MONTHS_TR[m]} ${y}`;
      let html = `<div class="cal-event-panel-date">📅 ${dateStr}</div>`;

      if (evs && evs.length > 0) {
        evs.forEach(ev => {
          html += `<div class="cal-event-item">
            <div class="cal-event-dot" style="background:${ev.color};box-shadow:0 0 6px ${ev.color}88;"></div>
            <div><strong>${ev.title}</strong><span>${ev.detail}</span></div>
          </div>`;
        });
      } else {
        html += `<div class="cal-no-event">Bu tarihte kayıtlı olay yok</div>`;
      }

      panel.innerHTML = html;
    }

    function changeMonth(dir) {
      calMonth += dir;
      if (calMonth < 0)  { calMonth = 11; calYear--; }
      if (calMonth > 11) { calMonth = 0;  calYear++; }
      renderCalendar();
    }

    renderCalendar();

    /* ---- SCROLL REVEAL ---- */
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

    /* ---- COUNTER ANIMATION ---- */
    function animateCounters() {
      document.querySelectorAll('.stat-num[data-target]').forEach(el => {
        const target = parseInt(el.dataset.target);
        let current = 0;
        const step = Math.ceil(target / 40);
        const interval = setInterval(() => {
          current = Math.min(current + step, target);
          el.textContent = current + '+';
          if (current >= target) clearInterval(interval);
        }, 30);
      });
    }

    const heroObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { animateCounters(); heroObserver.disconnect(); }
    }, { threshold: 0.3 });

    const heroEl = document.querySelector('.hero-stats');
    if (heroEl) heroObserver.observe(heroEl);

    /* ════════════════════════════════════════════════════════
       PARTICLE BACKGROUND CANVAS
    ════════════════════════════════════════════════════════ */
(function(){
      const canvas = document.getElementById('v-bg-canvas');
      if (!canvas) return;
      const ctx    = canvas.getContext('2d');
      const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      let W, H, N;
      let particles = [];
      let running = true;
      let lastPaint = 0;
      let t = 0;
      // Guclu cihazlarda 50fps'te boya, zayif cihazlarda 24fps — 360Hz hissi icin
      // yuksek tekrar, jank icin dusuk tekrar
      const FRAME_MS = (navigator.hardwareConcurrency || 4) >= 6 ? 20 : 41;

      function makeGlow(size, color){
        const s = document.createElement('canvas');
        s.width = s.height = size;
        const c = s.getContext('2d');
        const g = c.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        g.addColorStop(0, color);
        g.addColorStop(.4, color.replace(/[\d.]+\)$/, '.10)'));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
        return s;
      }
      const GLOW = makeGlow(26, 'rgba(190,215,255,0.42)');
      const CORES = ['235,242,255', '190,215,255', '150,195,255'];
      const SPARKLE = (Math.random() < .25) ? makeGlow(14, 'rgba(255,255,255,0.55)') : null;

      function resize(){
        W = canvas.width  = Math.ceil(window.innerWidth  * DPR);
        H = canvas.height = Math.ceil(window.innerHeight * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        N = Math.max(12, Math.min(60, Math.round((window.innerWidth * window.innerHeight) / 16000)));
        particles = Array.from({length: N}, () => new Particle());
      }

      function Particle(){
        const depth = Math.random();
        this.x  = Math.random() * window.innerWidth;
        this.y  = Math.random() * window.innerHeight;
        this.r  = .55 + depth * 1.35;
        this.vx = (Math.random() - .5) * (.03 + depth * .08);
        this.vy = (Math.random() - .5) * (.03 + depth * .08);
        this.a  = .28 + depth * .44;
        this.si = (Math.random() * 3) | 0;
        this.tw = .0009 + Math.random() * .004;
        this.tp = Math.random() * Math.PI * 2;
        this.sw = .008 + Math.random() * .012;
        this.sp = Math.random() * Math.PI * 2;
        this.hero = depth > .72 && Math.random() < .5;
        this.sl = 2 + depth * 3;
      }

      function draw(){
        if (!running) return;
        requestAnimationFrame(draw);
        const now = performance.now();
        if (now - lastPaint < FRAME_MS) return;
        lastPaint = now;
        t += 1;
        ctx.clearRect(0, 0, W, H);

        for(let i = 0; i < N; i++){
          const p = particles[i];
          const tw = .75 + .25 * Math.sin(t * p.tw + p.tp);
          const alpha = Math.min(1, p.a * tw);

          // Isik halesi
          ctx.globalAlpha = alpha * .45;
          ctx.drawImage(GLOW, p.x - GLOW.width/2, p.y - GLOW.height/2);
          ctx.globalAlpha = 1;

          // UHD parlak yildizlar: cekirdek + capraz isima
          if (p.hero && alpha > .45) {
            ctx.strokeStyle = `rgba(${CORES[p.si]},${alpha * .6})`;
            ctx.lineWidth = .6;
            const L = p.sl * (1 + .15 * Math.sin(t * p.tw * 2 + p.tp));
            ctx.beginPath();
            ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y);
            ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L);
            ctx.stroke();
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.15, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.fill();
          } else {
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${CORES[p.si]},${alpha})`;
            ctx.fill();
          }

          p.x += p.vx;
          p.y += p.vy + Math.sin(t * p.sw + p.sp) * .06;
          const M = 40;
          if (p.x < -M) p.x = window.innerWidth + M; else if (p.x > window.innerWidth + M) p.x = -M;
          if (p.y < -M) p.y = window.innerHeight + M; else if (p.y > window.innerHeight + M) p.y = -M;
        }
      }
      document.addEventListener('visibilitychange', () => {
        running = !document.hidden;
        if (running) requestAnimationFrame(draw);
      });
      let scrollTimer = null;
      window.addEventListener('scroll', () => {
        if (running) { running = false; }
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => { running = true; requestAnimationFrame(draw); }, 120);
      }, { passive: true });
      window.addEventListener('resize', resize);
      resize(); draw();
    })();

    /* ════════════════════════════════════════════════════════
       3D WIREFRAME SPHERE
    ════════════════════════════════════════════════════════ */
    (function(){
      const canvas = document.getElementById('v-sphere-canvas');
      if(!canvas) return;
      const ctx = canvas.getContext('2d');
      const W = 500, H = 500;
      canvas.width = W; canvas.height = H;
      const RINGS = 11, SEGS = 18, R = 175, FOV = 620;
      let rotY = 0, rotX = .28, mx = 0, my = 0;

      function rot(px,py,pz){
        const cy=Math.cos(rotY),sy=Math.sin(rotY);
        const x2=px*cy-pz*sy, z2=px*sy+pz*cy;
        const cx=Math.cos(rotX),sx=Math.sin(rotX);
        return [x2, py*cx-z2*sx, py*sx+z2*cx];
      }
      function proj(px,py,pz){
        const s = FOV/(FOV+pz*R+R*3);
        return [W/2+px*R*s, H/2+py*R*s, pz];
      }
      function drawLine(pts, color, lw){
        ctx.beginPath(); ctx.strokeStyle=color; ctx.lineWidth=lw;
        pts.forEach(([px,py,pz],i)=>{
          const [rx,ry,rz]=rot(px,py,pz);
          const [sx,sy]=proj(rx,ry,rz);
          i===0?ctx.moveTo(sx,sy):ctx.lineTo(sx,sy);
        }); ctx.stroke();
      }
      function render(){
        ctx.clearRect(0,0,W,H);
        // glow
        const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,190);
        g.addColorStop(0,'rgba(59,130,246,.08)'); g.addColorStop(1,'transparent');
        ctx.beginPath(); ctx.arc(W/2,H/2,190,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
        // latitude
        for(let i=0;i<=RINGS;i++){
          const lat=i/RINGS*Math.PI, ry=-Math.cos(lat), r=Math.sin(lat);
          const pts=[];
          for(let j=0;j<=SEGS;j++) pts.push([r*Math.cos(j/SEGS*Math.PI*2),ry,r*Math.sin(j/SEGS*Math.PI*2)]);
          const [,,mz]=rot(pts[Math.floor(SEGS/2)][0],pts[Math.floor(SEGS/2)][1],pts[Math.floor(SEGS/2)][2]);
          drawLine(pts, `rgba(59,130,246,${Math.max(.04,.04+.42*((mz+1)/2))})`, .75);
        }
        // longitude
        for(let j=0;j<SEGS;j++){
          const lon=j/SEGS*Math.PI*2, co=Math.cos(lon), si=Math.sin(lon);
          const pts=[];
          for(let i=0;i<=RINGS*2;i++) pts.push([Math.sin(i/(RINGS*2)*Math.PI)*co,-Math.cos(i/(RINGS*2)*Math.PI),Math.sin(i/(RINGS*2)*Math.PI)*si]);
          const [,,mz]=rot(co,0,si);
          drawLine(pts, `rgba(59,130,246,${Math.max(.04,.04+.42*((mz+1)/2))})`, .75);
        }
        // glowing nodes
        for(let i=0;i<=RINGS;i+=2){
          const lat=i/RINGS*Math.PI, ry=-Math.cos(lat), r=Math.sin(lat);
          for(let j=0;j<SEGS;j+=2){
            const lon=j/SEGS*Math.PI*2;
            const [rx2,ry2,rz]=rot(r*Math.cos(lon),ry,r*Math.sin(lon));
            if(rz>.1){
              const [sx,sy]=proj(rx2,ry2,rz);
              const a=.3+.7*((rz+1)/2);
              const ng=ctx.createRadialGradient(sx,sy,0,sx,sy,5);
              ng.addColorStop(0,`rgba(6,182,212,${a*.9})`); ng.addColorStop(1,'transparent');
              ctx.beginPath(); ctx.arc(sx,sy,5,0,Math.PI*2); ctx.fillStyle=ng; ctx.fill();
              ctx.beginPath(); ctx.arc(sx,sy,1.8,0,Math.PI*2);
              ctx.fillStyle=`rgba(6,182,212,${a})`; ctx.fill();
            }
          }
        }
        // equator highlight
        const ep=[];
        for(let j=0;j<=SEGS*2;j++) ep.push([Math.cos(j/(SEGS*2)*Math.PI*2),0,Math.sin(j/(SEGS*2)*Math.PI*2)]);
        drawLine(ep,'rgba(6,182,212,.38)',1.2);
      }
      let lastFrame = 0;
      let offscreen = false;
      let loopActive = true;
      function kickLoop(){ if (!loopActive) { loopActive = true; requestAnimationFrame(loop); } }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
          offscreen = !entries[0].isIntersecting;
          if (!offscreen) kickLoop();
        }).observe(canvas);
      }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) kickLoop(); });
      function loop(ts){
        if (document.hidden || offscreen) { loopActive = false; return; }
        if (ts - lastFrame >= 20) {
          lastFrame = ts;
          rotY += .0038 + mx*.0009;
          rotX  = Math.max(-.5, Math.min(.8, rotX + my*.00025));
          render();
        }
        requestAnimationFrame(loop);
      }
      window.addEventListener('mousemove', e=>{
        mx = (e.clientX/window.innerWidth -.5)*2;
        my = (e.clientY/window.innerHeight-.5)*2;
      }, { passive: true });
      requestAnimationFrame(loop);
    })();

    /* ════════════════════════════════════════════════════════
       CUSTOM CURSOR — 120fps optimized, RAF timestamp-driven
    ════════════════════════════════════════════════════════ */
    (function(){
      if('ontouchstart' in window) return;
      const dot  = document.getElementById('v-cursor');
      const ring = document.getElementById('v-cursor-ring');
      if (!dot || !ring) return;

      let mx = 0, my = 0;
      let rx = 0, ry = 0;
      let dx = 0, dy = 0;

      // Use time-based lerp so speed is FPS-independent (120fps smooth)
      const RING_SPEED = 24;   // 360Hz hissi: hizli ve akici takip
      const DOT_SPEED  = 64;

      let lastTime = 0;
      let isHovering = false;
      let wasHovering = null;

      document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; lastMove = performance.now(); if (!running) { running = true; requestAnimationFrame(loop); } }, { passive: true });

      document.addEventListener('mouseover', e => {
        if (e.target.closest('a,button,.card-link,.ilan-card,.card-3d,.profil-card,.nav-user-badge,.dropdown-item')) {
          isHovering = true;
          if (!running) { running = true; requestAnimationFrame(loop); }
        }
      });
      document.addEventListener('mouseout', e => {
        if (e.target.closest('a,button,.card-link,.ilan-card,.card-3d,.profil-card,.nav-user-badge,.dropdown-item')) {
          isHovering = false;
          if (!running) { running = true; requestAnimationFrame(loop); }
        }
      });

      let running = true;
      let lastMove = performance.now();
      let hoverDirty = false;

      function loop(ts) {
        // Fare 300ms'den uzun sure hareketsizse donguyu tamamen kapat
        if (ts - lastMove > 300) { running = false; return; }

        const dt = Math.min((ts - lastTime) / 1000, 0.05); // cap at 50ms to avoid jumps
        lastTime = ts;

        // Time-based exponential lerp: pos += (target - pos) * (1 - e^(-speed * dt))
        const df = 1 - Math.exp(-DOT_SPEED  * dt);
        const rf = 1 - Math.exp(-RING_SPEED * dt);

        dx += (mx - dx) * df;
        dy += (my - dy) * df;
        rx += (mx - rx) * rf;
        ry += (my - ry) * rf;

        // Yerlesme toleransina ulasildiysa stil yazmayi birak (kalem cekilmis gibi donuyor)
        const settled = Math.abs(dx - mx) < .05 && Math.abs(dy - my) < .05 && Math.abs(rx - mx) < .3 && Math.abs(ry - my) < .3;
        if (!settled || hoverDirty) {
          dot.style.transform  = `translate(calc(${dx}px - 50%), calc(${dy}px - 50%))`;
          ring.style.transform = `translate(calc(${rx}px - 50%), calc(${ry}px - 50%))`;
        }

        // Sadece durum degistiginde stil yaz (her karede degil)
        if (isHovering !== wasHovering) {
          wasHovering = isHovering;
          hoverDirty = true;
          if (isHovering) {
            dot.style.width = dot.style.height = '6px';
            ring.style.width = ring.style.height = '54px';
            ring.style.borderColor = 'rgba(6,182,212,.65)';
            ring.style.borderWidth = '1.5px';
          } else {
            dot.style.width = dot.style.height = '12px';
            ring.style.width = ring.style.height = '36px';
            ring.style.borderColor = 'rgba(6,182,212,.35)';
            ring.style.borderWidth = '1px';
          }
        } else {
          hoverDirty = false;
        }

        requestAnimationFrame(loop);
      }

      // Override position-based to transform-based
      dot.style.left = '0'; dot.style.top = '0';
      ring.style.left = '0'; ring.style.top = '0';
      dot.style.willChange = 'transform, width, height';
      ring.style.willChange = 'transform, width, height';

      requestAnimationFrame(ts => { lastTime = ts; requestAnimationFrame(loop); });
    })();
    /* ════════════════════════════════════════════════════════
       PROFİL FİLTRELEME
    ════════════════════════════════════════════════════════ */
    function filterProfiller() {
      const q    = (document.getElementById('profil-search').value || '').toLowerCase().trim();
      const alan = document.getElementById('profil-alan').value;
      const sehir= document.getElementById('profil-sehir').value;
      let visible = 0;
      document.querySelectorAll('.profil-card').forEach(card => {
        const name  = (card.dataset.name  || '').toLowerCase();
        const alanD = (card.dataset.alan  || '').toLowerCase();
        const sehirD= (card.dataset.sehir || '').toLowerCase();
        const skillsText = card.querySelector('.profil-skills')?.textContent.toLowerCase() || '';
        const bioText    = card.querySelector('.profil-bio')?.textContent.toLowerCase()    || '';
        const ariyorText = (card.dataset.ariyorum || '').toLowerCase();

        const matchQ     = !q     || name.includes(q) || skillsText.includes(q) || bioText.includes(q) || sehirD.includes(q) || ariyorText.includes(q);
        const matchAlan  = !alan  || alanD.includes(alan);
        const matchSehir = !sehir || sehirD.includes(sehir);

        const show = matchQ && matchAlan && matchSehir;
        card.dataset.hidden = show ? 'false' : 'true';
        card.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      const cards = document.querySelectorAll('.profil-card');
      const emptyEl = document.getElementById('profil-empty-msg');
      if (!cards.length) { if (emptyEl) emptyEl.style.display = 'none'; return; }
      if (visible === 0) {
        emptyEl.innerHTML = '<p style="color:var(--text-dim);font-size:0.95rem;">🔍 Aramanızla eşleşen profil bulunamadı. <button class="btn btn-ghost btn-sm" onclick="resetProfilFilter()">Filtreleri Temizle</button></p>';
        emptyEl.style.display = 'block';
      } else {
        emptyEl.style.display = 'none';
      }
    }

    function resetProfilFilter() {
      document.getElementById('profil-search').value = '';
      document.getElementById('profil-alan').value = '';
      document.getElementById('profil-sehir').value = '';
      filterProfiller();
    }

    /* ════════════════════════════════════════════════════════
       AI SEARCH MODAL
    ════════════════════════════════════════════════════════ */
    /* ════════════════════════════════════════════════════════
       BAŞVURU MODAL
    ════════════════════════════════════════════════════════ */
    let basvurTarget = { name: '', email: '', discord: '' };

    function openBasvurModal(name, email, discord) {
      basvurTarget = { name, email, discord };
      document.getElementById('basvur-title').textContent = name + ' — Davet Gönder';
      document.getElementById('basvur-subtitle').textContent = 'İletişim yöntemini seç ve mesajını gönder';
      document.getElementById('basvur-overlay').classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeBasvurModal(e) {
      if (e && e.target !== document.getElementById('basvur-overlay')) return;
      document.getElementById('basvur-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    function setBasvurTab(tab, el) {
      document.querySelectorAll('.basvur-tab').forEach(t => t.classList.remove('active'));
      el.classList.add('active');
      document.getElementById('basvur-email-form').style.display = tab === 'email' ? '' : 'none';
    }
    function sendBasvurEmail() {
      const adi    = document.getElementById('b-adi').value.trim();
      const email  = document.getElementById('b-email').value.trim();
      const mesaj  = document.getElementById('b-mesaj').value.trim();
      if (!adi || !email || !mesaj) { showToast('Lütfen tüm alanları doldurun.'); return; }
      const subject = encodeURIComponent(`Quantro — Takım Daveti: ${basvurTarget.name}`);
      const body    = encodeURIComponent(`Merhaba ${basvurTarget.name},\n\nQuantro platformu üzerinden seni takımımıza davet etmek istiyorum.\n\n${mesaj}\n\nGönderen: ${adi}\nE-posta: ${email}`);
      window.open(`https://mail.google.com/mail/?view=cm&to=${basvurTarget.email}&su=${subject}&body=${body}`, '_blank');
      closeBasvurModal();
      showToast('Gmail açıldı — mesajınızı gönderin!');
    }


    /* ════════════════════════════════════════════════════════
       PROFİL EKLEME FORMU
    ════════════════════════════════════════════════════════ */

    // Şifre göster/gizle
    function togglePw(inputId, btn) {
      const input = document.getElementById(inputId);
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.innerHTML = isHidden
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
      btn.style.color = isHidden ? 'var(--primary)' : '';
    }

    // Profil fotoğrafı yükleme
    let currentAvatarDataUrl = null;

    function handleAvatarUpload(event) {
      const file = event.target.files[0];
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        showToast('Fotoğraf 5 MB\'dan küçük olmalı.'); return;
      }
      window._pfAvatarFile = file;
      const reader = new FileReader();
      reader.onload = function(e) {
        currentAvatarDataUrl = e.target.result;
        const img = document.getElementById('avatar-preview');
        const placeholder = document.getElementById('avatar-placeholder');
        img.src = currentAvatarDataUrl;
        img.classList.add('loaded');
        placeholder.style.opacity = '0';
        showToast('Fotoğraf yüklendi!');
      };
      reader.readAsDataURL(file);
    }

    function openProfilForm() {
      // Reset avatar state
      window._editProfilId = null;
      currentAvatarDataUrl = null;
      const img = document.getElementById('avatar-preview');
      const placeholder = document.getElementById('avatar-placeholder');
      if (img) { img.src = ''; img.classList.remove('loaded'); }
      if (placeholder) placeholder.style.opacity = '1';
      const fileInput = document.getElementById('pf-photo-input');
      if (fileInput) fileInput.value = '';

      document.getElementById('profil-form-overlay').classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeProfilForm(e) {
      if (e && e.target !== document.getElementById('profil-form-overlay')) return;
      document.getElementById('profil-form-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    function closeProfilFormBtn() {
      document.getElementById('profil-form-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    function submitProfilForm() {
      const ad    = document.getElementById('pf-ad').value.trim();
      const soyad = document.getElementById('pf-soyad').value.trim();
      const uni   = document.getElementById('pf-uni').value.trim();
      const alan  = document.getElementById('pf-alan').value;
      const sehir = document.getElementById('pf-sehir').value;
      const skills= document.getElementById('pf-skills').value.trim();
      const bio   = document.getElementById('pf-bio').value.trim();
      const ilet  = document.getElementById('pf-iletisim').value.trim();
      const saat  = document.getElementById('pf-saat').value;

      if (!ad || !soyad || !bio || !skills || !ilet) {
        showToast('Lütfen tüm zorunlu alanları doldurun.'); return;
      }

      const fullName = `${ad} ${soyad}`;
      const initials = (ad[0] + soyad[0]).toUpperCase();
      const colors   = [
        'linear-gradient(135deg,#3b82f6,#06b6d4)',
        'linear-gradient(135deg,#8b5cf6,#ec4899)',
        'linear-gradient(135deg,#10b981,#3b82f6)',
        'linear-gradient(135deg,#f59e0b,#ef4444)',
      ];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const sehirLabel = {istanbul:'İstanbul',ankara:'Ankara',izmir:'İzmir',bursa:'Bursa',kayseri:'Kayseri',online:'Online'}[sehir] || sehir;

      const skillTags = skills.split(',').map(s => `<span class="profil-skill">${s.trim()}</span>`).join('');

      // Avatar HTML: fotoğraf varsa img, yoksa initials
      const avatarHTML = currentAvatarDataUrl
        ? `<div class="profil-avatar" style="background:transparent;padding:0;overflow:hidden;"><img src="${currentAvatarDataUrl}" alt="${fullName}" style="width:100%;height:100%;object-fit:cover;border-radius:16px;display:block;"></div>`
        : `<div class="profil-avatar" style="background:${color};">${initials}</div>`;

      const card = document.createElement('div');
      card.className = 'profil-card';
      card.dataset.alan  = alan;
      card.dataset.sehir = sehir;
      card.dataset.name  = fullName.toLowerCase();
      card.dataset.iletisim = ilet;
      card.dataset.saat  = saat;
      card.dataset.uni   = uni;
      card.dataset.avatar = currentAvatarDataUrl || '';
      card.dataset.color  = color;
      card.dataset.initials = initials;
      card.setAttribute('onmousemove','tiltCard(event,this)');
      card.setAttribute('onmouseleave','resetTilt(this)');
      card.innerHTML = `
        <div class="profil-top">
          ${avatarHTML}
          <div>
            <div class="profil-info-name">${fullName}</div>
            <div class="profil-info-role">${uni}</div>
          </div>
          <div class="profil-available"><span></span>Yeni</div>
        </div>
        <div class="profil-bio">${bio}</div>
        <div class="profil-skills">${skillTags}</div>
        <div class="profil-meta">
          <span>📍 ${sehirLabel}</span>
          <span>⏰ ${saat}</span>
        </div>
        <div class="profil-actions">
          <button class="btn btn-primary btn-sm" onclick="openProfilDetail(this.closest('.profil-card'))" title="Profil detaylarını gör" style="flex:1.4;">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
            Profili Gör
          </button>
          <button class="btn btn-secondary btn-sm" onclick="editProfilCard(this)" title="Profili düzenle">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Düzenle
          </button>
          <button class="btn btn-ghost btn-sm" onclick="deleteProfilCard(this)" style="color:#f87171;border-color:rgba(239,68,68,0.2);" title="Profili sil">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="m19 6-.867 14.142A2 2 0 0 1 16.138 22H7.862a2 2 0 0 1-1.995-1.858L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>
            Sil
          </button>
        </div>`;

      const grid = document.getElementById('profiller-grid');
      grid.insertBefore(card, grid.firstChild);

      // Ayrıca nav avatar'ı da güncelle (ilk profil eklenmişse)
      if (currentAvatarDataUrl) {
        const navAvatar = document.getElementById('nav-user-avatar');
        if (navAvatar) {
          navAvatar.innerHTML = `<img src="${currentAvatarDataUrl}" alt="${fullName}">`;
          navAvatar.style.background = 'transparent';
          navAvatar.style.padding = '0';
          navAvatar.style.overflow = 'hidden';
        }
      }

      // Hide empty state
      const emptyInit = document.getElementById('profiller-empty-msg-initial');
      if (emptyInit) emptyInit.style.display = 'none';

      closeProfilForm();
      showToast(`${fullName} profili eklendi!`);

      // Scroll to new card
      setTimeout(() => {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.boxShadow = '0 0 0 2px var(--primary), var(--shadow-3d)';
        setTimeout(() => card.style.boxShadow = '', 2000);
      }, 300);
    }

    function editProfilCard(btn) {
      const card = btn.closest('.profil-card');
      // Form'u aç ve mevcut değerleri doldur
      openProfilForm();
      window._editProfilId = parseInt(card.dataset.id) || null;
      setTimeout(() => {
        const bioEl   = card.querySelector('.profil-bio');
        const nameEl  = card.querySelector('.profil-info-name');
        const roleEl  = card.querySelector('.profil-info-role');
        const metaEls = card.querySelectorAll('.profil-meta span');
        if (nameEl) {
          const parts = nameEl.textContent.trim().split(' ');
          document.getElementById('pf-ad').value    = parts[0] || '';
          document.getElementById('pf-soyad').value = parts.slice(1).join(' ') || '';
        }
        if (roleEl)  document.getElementById('pf-uni').value = roleEl.textContent.trim();
        if (bioEl)   document.getElementById('pf-bio').value = bioEl.textContent.trim();
        const skills = Array.from(card.querySelectorAll('.profil-skill')).map(s => s.textContent.trim()).join(', ');
        document.getElementById('pf-skills').value = skills;
        // Tum alanlari doldur — aksi halde Guncelle, zorunlu alan bos diye sessizce iptal olur
        if (card.dataset.iletisim) document.getElementById('pf-iletisim').value = card.dataset.iletisim;
        const sehirEl = document.getElementById('pf-sehir');
        if (sehirEl && card.dataset.sehir) sehirEl.value = card.dataset.sehir;
        const saatEl = document.getElementById('pf-saat');
        if (saatEl && card.dataset.saat) saatEl.value = card.dataset.saat;
        const alanEl = document.getElementById('pf-alan');
        if (alanEl && card.dataset.alan) alanEl.value = card.dataset.alan;
        document.getElementById('pf-ariyorum').value = card.dataset.ariyorum || '';
        // Eski kartı kaydet, kaydet butonunu "Güncelle" moduna al
        document.getElementById('profil-form-overlay').dataset.editCard = '';
        const submitBtn = document.querySelector('#profil-form-overlay .btn-primary');
        if (submitBtn) {
          submitBtn._oldCard = card;
          submitBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v14a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Profili Güncelle`;
          const originalHTML = submitBtn.innerHTML;
          submitBtn.onclick = async function() {
            const oldCard = this._oldCard;
            // Supabase yolu (sayfa override'ini kullanir) — veritabaninda gunceller
            const w = window.submitProfilForm;
            if (typeof w === 'function' && w !== submitProfilForm) {
              await w();
            } else {
              submitProfilForm();
            }
            if (oldCard && oldCard.parentNode) oldCard.remove();
            const closed = !document.getElementById('profil-form-overlay').classList.contains('open');
            if (closed) {
              this.innerHTML = originalHTML;
              this.onclick = submitProfilForm;
              this._oldCard = null;
            }
          };
        }
      }, 100);
    }

    function deleteProfilCard(btn) {
      const card = btn.closest('.profil-card');
      const nameEl = card.querySelector('.profil-info-name');
      const name = nameEl ? nameEl.textContent.trim() : 'bu profil';
      if (!confirm(`"${name}" profilini silmek istediğine emin misin?`)) return;
      card.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      card.style.opacity = '0';
      card.style.transform = 'scale(0.95)';
      setTimeout(() => {
        card.remove();
        showToast('Profil silindi.');
      }, 300);
    }


    function openProfilDetail(card) {
      const name     = card.querySelector('.profil-info-name')?.textContent.trim() || '';
      const uni      = card.dataset.uni || card.querySelector('.profil-info-role')?.textContent.trim() || '';
      const bio      = card.querySelector('.profil-bio')?.textContent.trim() || '';
      const sehirRaw = card.querySelector('.profil-meta span:first-child')?.textContent.trim() || '';
      const saat     = card.dataset.saat || card.querySelector('.profil-meta span:last-child')?.textContent.replace('⏰','').trim() || '';
      const iletisim = card.dataset.iletisim || '';
      const avatarSrc= card.dataset.avatar || '';
      const color    = card.dataset.color || 'linear-gradient(135deg,#3b82f6,#06b6d4)';
      const initials = card.dataset.initials || name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
      const alan     = card.dataset.alan || '';
      const ariyorum = card.dataset.ariyorum || '';
      const eposta   = card.dataset.eposta || '';
      const alanLabel= {yazilim:'Yazılım',  'yapay-zeka':'Yapay Zeka', donanim:'Donanım / Elektronik', tasarım:'Tasarım', siber:'Siber Güvenlik', mekanik:'Mekanik'}[alan] || alan;
      const durumBadge = card.querySelector('.profil-available span');
      const durum = card.querySelector('.profil-available')?.textContent?.trim() || 'Çevrimdışı';
      const durumRenk = durumBadge?.style?.background || '#6b7280';

      const skills = Array.from(card.querySelectorAll('.profil-skill')).map(s => s.textContent.trim());
      const skillHTML = skills.map(s => `<span class="pdm-skill">${escapeHtml(s)}</span>`).join('');

      const avatarHTML = avatarSrc
        ? `<div class="pdm-avatar"><img src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(name)}"></div>`
        : `<div class="pdm-avatar" style="background:${color};">${escapeHtml(initials)}</div>`;

      const overlay = document.getElementById('profil-detail-overlay');
      overlay.innerHTML = `
        <div class="profil-detail-modal">
          <div class="pdm-cover">
            <button class="pdm-close-btn" onclick="closeProfilDetail()" aria-label="Kapat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            <div class="pdm-avatar-wrap">${avatarHTML}</div>
          </div>
          <div class="pdm-body">
            <div class="pdm-header">
              <div>
                <div class="pdm-name">${escapeHtml(name)}</div>
                <div class="pdm-uni">${escapeHtml(uni)}</div>
              </div>
              <div class="pdm-available-badge" style="background:${durumRenk}22;color:${durumRenk};border:1px solid ${durumRenk}44">${durum}</div>
            </div>
            <div class="pdm-bio">${escapeHtml(bio) || '<span style="color:var(--text-dim);font-style:italic;">Biyografi eklenmemiş.</span>'}</div>
            ${ariyorum ? `<div class="profil-ariyor" style="margin-top:.7rem;">${escapeHtml(ariyorum)}</div>` : ''}
            ${skills.length ? `
            <div class="pdm-section-title">Beceriler &amp; Uzmanlıklar</div>
            <div class="pdm-skills">${skillHTML}</div>` : ''}
            <div class="pdm-section-title">Detaylar</div>
            <div class="pdm-info-grid">
              <div class="pdm-info-chip">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>
                <div><div class="chip-label">Şehir</div><div class="chip-val">${escapeHtml(sehirRaw.replace('📍','').trim()) || '—'}</div></div>
              </div>
              <div class="pdm-info-chip">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
                <div><div class="chip-label">Haftalık Süre</div><div class="chip-val">${escapeHtml(saat) || '—'}</div></div>
              </div>
              ${alanLabel ? `<div class="pdm-info-chip" style="grid-column:1/-1;">
                <div class="chip-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></div>
                <div><div class="chip-label">Alan</div><div class="chip-val">${escapeHtml(alanLabel)}</div></div>
              </div>` : ''}
            </div>
            ${card.dataset.id ? `<button class="idm-apply-btn" id="pdm-share-link" onclick="copyProfilShareLink(this.dataset.pid)" data-pid="${escapeHtml(card.dataset.id)}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              Profil Linkini Kopyala
            </button>` : ''}
            ${iletisim ? `<button class="idm-apply-btn" id="pdm-contact-copy" onclick="copyContactInfo(this.dataset.info)" data-info="${escapeHtml(iletisim)}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              İletişimi Kopyala
            </button>` : ''}
            ${eposta ? `<button class="idm-apply-btn" style="background:var(--primary);color:#fff;border:none;" onclick="closeProfilDetail();openDmModal('${escapeHtml(eposta)}', '${escapeHtml(name)}')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              Mesaj Gönder
            </button>` : ''}

          </div>
        </div>`;
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function closeProfilDetail() {
      const overlay = document.getElementById('profil-detail-overlay');
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    function copyContactInfo(info) {
      navigator.clipboard.writeText(info).then(() => {
        const btn = document.getElementById('pdm-contact-copy');
        if (btn) {
          btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Kopyalandı!`;
          btn.style.background = 'rgba(16,185,129,0.15)';
          btn.style.border = '1px solid rgba(16,185,129,0.35)';
          btn.style.color = 'var(--success)';
          btn.style.boxShadow = '0 4px 15px rgba(16,185,129,0.2)';
          setTimeout(() => { closeProfilDetail(); }, 1500);
        }
        showToast('İletişim bilgisi kopyalandı!');
      }).catch(() => {
        showToast('' + info);
      });
    }

    function autoFillForm(konu, mesaj) {
      document.getElementById('field-konu').value = konu;
      document.getElementById('field-mesaj').value = mesaj;
      updateCharCount(document.getElementById('field-mesaj'));
      updateFormSteps();
      scrollToSection('iletisim');
      setTimeout(() => document.getElementById('field-ad').focus(), 400);
      showToast('Form otomatik dolduruldu!');
    }

    function updateCharCount(ta) {
      const el = document.getElementById('char-count');
      if (el) el.textContent = ta.value.length + ' / 800';
    }

    function updateFormSteps() {
      const ad    = document.getElementById('field-ad')?.value.trim();
      const email = document.getElementById('field-email')?.value.trim();
      const konu  = document.getElementById('field-konu')?.value;
      const s1 = document.getElementById('step-1');
      const s2 = document.getElementById('step-2');
      const s3 = document.getElementById('step-3');
      if (!s1) return;
      if (ad && email) {
        s1.classList.add('done'); s1.classList.remove('active');
        s2.classList.add('active');
      }
      if (ad && email && konu) {
        s2.classList.add('done'); s2.classList.remove('active');
        s3.classList.add('active');
      }
    }

    function copyToClipboard(text, msg) {
      navigator.clipboard.writeText(text).then(() => showToast('' + msg)).catch(() => showToast('' + text));
    }

    function copyFormContact() {
      const ad    = document.getElementById('field-ad')?.value || '';
      const email = document.getElementById('field-email')?.value || '';
      const mesaj = document.getElementById('field-mesaj')?.value || '';
      const text  = `Ad: ${ad}\nE-posta: ${email}\nMesaj: ${mesaj}`;
      navigator.clipboard.writeText(text).then(() => showToast('Bilgiler panoya kopyalandı!')).catch(() => showToast('Kopyalama başarısız.'));
    }

    async function fillWithAI() {
      const prompt = window.prompt('Ne arıyorsun? Kısaca anlat (Türkçe):');
      if (!prompt || !prompt.trim()) return;

      showToast('AI mesajı hazırlıyor...');
      try {
        const res = await fetch('/api/ai-assist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'contact', prompt })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI hatası');
        const text = (data.text || '').trim();
        if (text) {
          document.getElementById('field-mesaj').value = text;
          updateCharCount(document.getElementById('field-mesaj'));
          showToast('AI mesajı hazırladı!');
        }
      } catch {
        showToast('AI bağlantı hatası. Manuel yazabilirsin.');
      }
    }

    /* ════════════════════════════════════════════════════════
       İLAN EKLEME FORMU
    ════════════════════════════════════════════════════════ */
    let ilanTip = 'takim';

    function setIlanTab(tab) {
      ilanTip = tab;
      window._ilanTip = tab;
      ['takim','mentor','ortak'].forEach(t => {
        const btn = document.getElementById('ilan-tab-' + t);
        if (t === tab) {
          btn.style.background = 'var(--primary)';
          btn.style.color = 'white';
        } else {
          btn.style.background = 'transparent';
          btn.style.color = 'var(--text-dim)';
        }
      });
      // Update placeholder contextually
      const placeholders = {
        takim: 'Örn: Teknofest 2026 için Python / ML geliştiricisi aranıyor',
        mentor: 'Örn: TÜBİTAK 2209-B projesi için veri bilimi mentörü aranıyor',
        ortak: 'Örn: Roket tasarımı için Makine Mühendisliği öğrencisi aranıyor',
      };
      document.getElementById('if-baslik').placeholder = placeholders[tab];
    }

    function openIlanForm() {
      const ov = document.getElementById('ilan-form-overlay');
      if (!ov) { window.location.href = '/ilanlar'; return; }
      ov.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeIlanForm(e) {
      if (e && e.target !== document.getElementById('ilan-form-overlay')) return;
      document.getElementById('ilan-form-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }

    async function fillIlanWithAI() {
      const prompt = window.prompt('İlanı kısaca anlat (Türkçe) — AI senin için açıklama yazsın:');
      if (!prompt || !prompt.trim()) return;
      showToast('AI açıklama hazırlıyor...');
      try {
        const res = await fetch('/api/ai-assist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'ilan', prompt })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI hatası');
        const text = (data.text || '').trim();
        if (text) {
          document.getElementById('if-aciklama').value = text;
          showToast('AI açıklama oluşturdu!');
        }
      } catch {
        showToast('AI bağlantı hatası. Manuel yazabilirsin.');
      }
    }

    function submitIlanForm() {
      const baslik   = document.getElementById('if-baslik').value.trim();
      const kategori = document.getElementById('if-kategori').value;
      const sehir    = document.getElementById('if-sehir').value;
      const aciklama = document.getElementById('if-aciklama').value.trim();
      const etiketler= document.getElementById('if-etiketler').value.trim();
      const kisi     = document.getElementById('if-kisi').value.trim() || '1 Kişi';

      if (!baslik || !aciklama) {
        showToast('Lütfen başlık ve açıklamayı doldurun.'); return;
      }

      const badgeMap  = { yeni: 'badge-yeni', acik: 'badge-acik', yakin: 'badge-yakin' };
      const badgeLabel= { yeni: 'Yeni', acik: 'Açık', yakin: 'Son Gün' };
      const sehirMap  = { online:'Uzaktan', adana:'Adana', adiyaman:'Adıyaman', afyonkarahisar:'Afyonkarahisar', agri:'Ağrı', aksaray:'Aksaray', amasya:'Amasya', ankara:'Ankara', antalya:'Antalya', ardahan:'Ardahan', artvin:'Artvin', aydin:'Aydın', balikesir:'Balıkesir', bartin:'Bartın', batman:'Batman', bayburt:'Bayburt', bilecik:'Bilecik', bingol:'Bingöl', bitlis:'Bitlis', bolu:'Bolu', burdur:'Burdur', bursa:'Bursa', canakkale:'Çanakkale', cankiri:'Çankırı', corum:'Çorum', denizli:'Denizli', diyarbakir:'Diyarbakır', duzce:'Düzce', edirne:'Edirne', elazig:'Elazığ', erzincan:'Erzincan', erzurum:'Erzurum', eskisehir:'Eskişehir', gaziantep:'Gaziantep', giresun:'Giresun', gumushane:'Gümüşhane', hakkari:'Hakkari', hatay:'Hatay', igdir:'Iğdır', isparta:'Isparta', istanbul:'İstanbul', izmir:'İzmir', kahramanmaras:'Kahramanmaraş', karabuk:'Karabük', karaman:'Karaman', kars:'Kars', kastamonu:'Kastamonu', kayseri:'Kayseri', kilis:'Kilis', kirikkale:'Kırıkkale', kirklareli:'Kırklareli', kirsehir:'Kırşehir', kocaeli:'Kocaeli', konya:'Konya', kutahya:'Kütahya', malatya:'Malatya', manisa:'Manisa', mardin:'Mardin', mersin:'Mersin', mugla:'Muğla', mus:'Muş', nevsehir:'Nevşehir', nigde:'Niğde', ordu:'Ordu', osmaniye:'Osmaniye', rize:'Rize', sakarya:'Sakarya', samsun:'Samsun', sanliurfa:'Şanlıurfa', siirt:'Siirt', sinop:'Sinop', sirnak:'Şırnak', sivas:'Sivas', tekirdag:'Tekirdağ', tokat:'Tokat', trabzon:'Trabzon', tunceli:'Tunceli', usak:'Uşak', van:'Van', yalova:'Yalova', yozgat:'Yozgat', zonguldak:'Zonguldak' };
      const sehirLabel= sehirMap[sehir] || sehir;

      const tagHTML = etiketler.split(',').map(t => t.trim()).filter(Boolean)
        .map(t => `<span class="ilan-tag">${t}</span>`).join('');

      const tipEmoji = { takim:'👥', mentor:'🎓', ortak:'🤝' }[ilanTip] || '📋';
      const tipLabel = { takim:'Takım Üyesi', mentor:'Mentör', ortak:'Proje Ortağı' }[ilanTip] || '';

      const card = document.createElement('div');
      card.className = 'ilan-card';
      card.style.cursor = 'pointer';
      card.dataset.tags     = `${kategori} ${sehir}`;
      card.dataset.baslik   = baslik;
      card.dataset.aciklama = aciklama;
      card.dataset.sehir    = sehirLabel;
      card.dataset.kisi     = kisi;
      card.dataset.tip      = tipLabel;
      card.dataset.tipEmoji = tipEmoji;
      card.dataset.etiketler= etiketler;
      card.dataset.badge    = badgeLabel[kategori] || 'Yeni';
      card.dataset.badgeClass = badgeMap[kategori] || 'badge-yeni';
      card.dataset.owner    = 'true';
      card.setAttribute('onmousemove', 'tiltCard(event,this)');
      card.setAttribute('onmouseleave', 'resetTilt(this)');
      card.setAttribute('onclick', 'openIlanDetail(this)');
      card.innerHTML = `
        <span class="ilan-badge ${badgeMap[kategori]}">${badgeLabel[kategori]}</span>
        <h4>${baslik}</h4>
        <p>${aciklama}</p>
        <div class="ilan-tags">${tagHTML}</div>
        <div class="ilan-meta">
          <span>📍 ${sehirLabel}</span>
          <span>${tipEmoji} ${kisi}</span>
          <span>🕐 Şimdi yayınlandı</span>
        </div>
        <button class="btn btn-ghost btn-sm" disabled style="cursor:default;opacity:0.55;border-color:rgba(255,255,255,0.1);" onclick="event.stopPropagation()">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>
          Kendi İlanın
        </button>
        <button class="btn btn-ghost btn-sm" style="color:#f87171;border-color:rgba(239,68,68,0.2);margin-top:0.3rem;" onclick="event.stopPropagation();deleteIlanCard(this)" title="İlanı sil">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="m19 6-.867 14.142A2 2 0 0 1 16.138 22H7.862a2 2 0 0 1-1.995-1.858L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"/></svg>
          Sil
        </button>
      `;

      const grid = document.getElementById('ilanlar-grid');
      grid.insertBefore(card, grid.firstChild);

      // Hide empty state
      const emptyMsg = document.getElementById('ilanlar-empty-msg');
      if (emptyMsg) emptyMsg.style.display = 'none';

      // Limit'e göre yeniden render et
      renderIlanlarWithLimit();

      // Reset form
      ['if-baslik','if-aciklama','if-etiketler','if-kisi','if-iletisim'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });

      closeIlanForm();
      showToast(`İlanınız yayınlandı! (${tipLabel})`);

      setTimeout(() => {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.boxShadow = '0 0 0 2px var(--primary), var(--shadow-3d)';
        setTimeout(() => card.style.boxShadow = '', 2200);
      }, 350);
    }

    /* ESC key closes all modals */
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeBasvurModal();
        closeProfilForm();
        closeProfilDetail();
        closeIlanDetail();
        closeSettingsModal();
        closeUserDropdown();
        const ilanOverlay = document.getElementById('ilan-form-overlay');
        if (ilanOverlay) { ilanOverlay.classList.remove('open'); }
        document.body.style.overflow = '';
      }
    });

    /* ════════════════════════════════════════════════════════
       AUTH SYSTEM
    ════════════════════════════════════════════════════════ */
    (function() {
      function getUsers() {
        try { return JSON.parse(localStorage.getItem('lb38_users') || '[]'); } catch { return []; }
      }
      function saveUsers(arr) { localStorage.setItem('lb38_users', JSON.stringify(arr)); }
      function getSession() {
        try { return JSON.parse(sessionStorage.getItem('lb38_session') || 'null'); } catch { return null; }
      }
      function saveSession(user) { sessionStorage.setItem('lb38_session', JSON.stringify(user)); }
      window.clearSession = function() { sessionStorage.removeItem('lb38_session'); };

      function showAuthError(msg) {
        const el = document.getElementById('auth-error');
        el.textContent = msg; el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 3500);
      }

      function enterSite(user) {
        const overlay = document.getElementById('auth-overlay');
        overlay.classList.add('hiding');
        setTimeout(() => { overlay.style.display = 'none'; }, 500);
        const initials = (user.name || 'U').split(' ').map(p => p[0] || '').join('').toUpperCase().slice(0,2) || 'U';
        document.getElementById('nav-user-avatar').textContent = initials;
        const firstName = (user.name || 'Kullanıcı').split(' ')[0];
        document.getElementById('nav-user-name').textContent = firstName;
        document.getElementById('dd-name').textContent = user.name || 'Kullanıcı';
        document.getElementById('dd-email').textContent = user.email || '—';
        showToast('Hoş geldin, ' + firstName + '!');
      }

      // [SUPABASE] Eski localStorage auto-login devre dışı — Supabase Auth kullanılıyor
      // const existingSession = getSession();
      // if (existingSession) {
      //   enterSite(existingSession);
      // }

      window.switchAuthTab = function(tab) {
        document.getElementById('tab-login').classList.toggle('active', tab === 'login');
        document.getElementById('tab-register').classList.toggle('active', tab === 'register');
        document.getElementById('auth-login-form').style.display = tab === 'login' ? 'flex' : 'none';
        document.getElementById('auth-register-form').style.display = tab === 'register' ? 'flex' : 'none';
        const rf = document.getElementById('auth-reset-form');
        if (rf) rf.style.display = 'none';
        document.getElementById('auth-error').classList.remove('show');
      };

      window.openResetForm = function() {
        document.getElementById('auth-login-form').style.display = 'none';
        document.getElementById('auth-register-form').style.display = 'none';
        const rf = document.getElementById('auth-reset-form');
        if (rf) rf.style.display = 'flex';
        document.getElementById('auth-error').classList.remove('show');
      };

      window.doRequestReset = async function() {
        const email = (document.getElementById('reset-email')?.value || '').trim();
        if (!email) { showAuthError('Lütfen kayıtlı e-posta adresinizi girin.'); return; }
        try {
          const res = await fetch('/api/auth?action=request-reset', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'request-reset', email }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) { showAuthError(body.error || 'İşlem başarısız.'); return; }
          showToast(body.message || 'Şifre sıfırlama talebi alındı.');
        } catch {
          showAuthError('Bağlantı hatası. Lütfen tekrar deneyin.');
        }
      };

      window.doConfirmReset = async function() {
        const token = (document.getElementById('reset-token')?.value || '').trim();
        const newPassword = (document.getElementById('reset-new-pw')?.value || '').trim();
        if (!token || newPassword.length < 6) {
          showAuthError('Geçerli bir sıfırlama kodu ve en az 6 karakterli yeni şifre girin.');
          return;
        }
        try {
          const res = await fetch('/api/auth?action=confirm-reset', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'confirm-reset', token, newPassword }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) { showAuthError(body.error || 'Sıfırlama başarısız.'); return; }
          showToast('Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.');
          window.switchAuthTab('login');
        } catch {
          showAuthError('Bağlantı hatası. Lütfen tekrar deneyin.');
        }
      };

      // Legacy localStorage doLogin/doRegister removed — handled by Supabase Auth in overrideAuthFunctions()

      // Legacy Google Mock removed

      window.doLogout = function() {
        if (!confirm('Çıkış yapmak istiyor musun?')) return;
        clearSession();
        const overlay = document.getElementById('auth-overlay');
        overlay.style.display = 'flex';
        overlay.classList.remove('hiding');
        document.getElementById('login-username').value = '';
        document.getElementById('login-password').value = '';
        showToast('Çıkış yapıldı.');
      };
    })();

    /* ════════════════════════════════════════════════════════
       NAV USER DROPDOWN
    ════════════════════════════════════════════════════════ */
    function toggleUserDropdown() {
      const dd = document.getElementById('nav-user-dropdown');
      const chevron = document.getElementById('nav-chevron');
      const isOpen = dd.classList.contains('open');
      if (isOpen) {
        dd.classList.remove('open');
        chevron.style.transform = 'rotate(0deg)';
      } else {
        dd.classList.add('open');
        chevron.style.transform = 'rotate(180deg)';
      }
    }

    function closeUserDropdown() {
      document.getElementById('nav-user-dropdown').classList.remove('open');
      document.getElementById('nav-chevron').style.transform = 'rotate(0deg)';
    }

    // Close dropdown when clicking outside
    document.addEventListener('click', function(e) {
      const wrap = document.getElementById('nav-user-wrap');
      if (wrap && !wrap.contains(e.target)) {
        closeUserDropdown();
      }
    });

    /* ════════════════════════════════════════════════════════
       AYARLAR MODAL
    ════════════════════════════════════════════════════════ */
    function openSettingsModal() {
      document.getElementById('settings-overlay').classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeSettingsModal() {
      document.getElementById('settings-overlay').classList.remove('open');
      document.body.style.overflow = '';
    }
    function qtAyarlarOku() {
      try { return JSON.parse(localStorage.getItem('quantro-ayarlar') || '{}'); } catch (e) { return {}; }
    }
    function qtAyarYaz(id, on) {
      const a = qtAyarlarOku(); a[id] = on;
      localStorage.setItem('quantro-ayarlar', JSON.stringify(a));
    }
    function uygulaAyarlar() {
      const a = qtAyarlarOku();
      ['n-yarisma', 'n-ilan', 'n-davet', 'reduced-motion-toggle'].forEach(id => {
        const el = document.getElementById(id);
        if (el && a[id] !== undefined) el.classList.toggle('on', !!a[id]);
      });
      document.documentElement.classList.toggle('reduce-motion', !!a['reduced-motion-toggle']);
    }
    function toggleAyar(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('on');
      const on = el.classList.contains('on');
      qtAyarYaz(id, on);
      if (id === 'reduced-motion-toggle') {
        document.documentElement.classList.toggle('reduce-motion', on);
      }
    }
    function kaydetAyarlar() {
      ['n-yarisma', 'n-ilan', 'n-davet', 'reduced-motion-toggle'].forEach(id => {
        const el = document.getElementById(id);
        if (el) qtAyarYaz(id, el.classList.contains('on'));
      });
      uygulaAyarlar();
      closeSettingsModal();
      showToast('Ayarlar kaydedildi.');
    }
    uygulaAyarlar();

    /* ════════════════════════════════════════════════════════
       ŞİFRE DEĞİŞTİRME (/api/auth?action=change-password)
    ════════════════════════════════════════════════════════ */
    window.doChangePassword = async function() {
      const curEl = document.getElementById('pw-current');
      const newEl = document.getElementById('pw-new');
      const currentPassword = (curEl?.value || '').trim();
      const newPassword = (newEl?.value || '').trim();
      if (!currentPassword || !newPassword) {
        showToast('Mevcut şifre ve yeni şifrenizi girin.');
        return;
      }
      if (newPassword.length < 6) {
        showToast('Yeni şifre en az 6 karakter olmalıdır.');
        return;
      }
      try {
        const res = await fetch('/api/auth?action=change-password', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'change-password', currentPassword, newPassword }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(body.error || 'Şifre güncellenemedi.');
          return;
        }
        if (curEl) curEl.value = '';
        if (newEl) newEl.value = '';
        showToast('Şifreniz güvenle güncellendi.');
      } catch (e) {
        showToast('Bağlantı hatası. Lütfen tekrar deneyin.');
      }
    };

    /* ════════════════════════════════════════════════════════
       HESAP SİLME (KVKK — /api/auth?action=delete-account)
    ════════════════════════════════════════════════════════ */
    window.doDeleteAccount = async function() {
      if (!confirm('Hesabını ve tüm ilişkili verilerini kalıcı olarak silmek istediğinden emin misin? Bu işlem geri alınamaz.')) return;
      try {
        const res = await fetch('/api/auth?action=delete-account', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete-account' }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(body.error || 'Hesap silinemedi. Lütfen tekrar giriş yapıp deneyin.');
          return;
        }
        closeSettingsModal();
        showToast('Hesabınız ve ilişkili verileriniz kalıcı olarak silindi.');
        setTimeout(() => { location.href = '/'; }, 900);
      } catch (e) {
        showToast('Bağlantı hatası. Lütfen tekrar deneyin.');
      }
    };

    /* ════════════════════════════════════════════════════════
       OTOMATİK AKTİF SAYFA VURGUSU (.nav-active)
    ════════════════════════════════════════════════════════ */
    (function highlightActiveNav() {
      const norm = (p) => {
        let s = String(p || '/').replace(/\.html$/i, '').replace(/\/+$/, '');
        return s === '' || s === '/index' ? '/' : s;
      };
      const cur = norm(location.pathname);
      document.querySelectorAll('.nav-primary-links a, .drawer-links a').forEach((a) => {
        const href = norm(a.getAttribute('href'));
        if (href === cur) {
          a.classList.add('nav-active');
          a.setAttribute('aria-current', 'page');
        }
      });
    })();

    /* ════════════════════════════════════════════════════════
       AKILLI EKİP EŞLEŞTİRME SKORU (% UYUMLULUK — /ilanlar)
    ════════════════════════════════════════════════════════ */
    window.toggleMatchChip = function(skill, btn) {
      const inp = document.getElementById('ilan-match-input');
      if (!inp) return;
      const list = inp.value.split(',').map((s) => s.trim()).filter(Boolean);
      const existsIdx = list.findIndex((s) => s.toLowerCase() === skill.toLowerCase());
      if (existsIdx >= 0) {
        list.splice(existsIdx, 1);
        if (btn) btn.classList.remove('active');
      } else {
        list.push(skill);
        if (btn) btn.classList.add('active');
      }
      inp.value = list.join(', ');
      window.applyIlanSkillMatch(inp.value, true);
    };

    window.applyIlanSkillMatch = function(rawSkills, shouldSort) {
      const grid = document.getElementById('ilanlar-grid');
      if (!grid) return;
      const skills = String(rawSkills || '')
        .split(/[,;]+/)
        .map((s) => s.trim().toLocaleLowerCase('tr'))
        .filter((s) => s.length >= 2);
      const cards = Array.from(grid.querySelectorAll('.ilan-card'));
      const statusEl = document.getElementById('match-status-text');

      if (!skills.length) {
        cards.forEach((c) => {
          const old = c.querySelector('.match-pill');
          if (old) old.remove();
          c.dataset.matchScore = '0';
        });
        if (statusEl) statusEl.textContent = 'Becerilerini seç veya yaz, ilanlar uyumluluğa göre sıralansın';
        return;
      }

      let matchedCount = 0;
      cards.forEach((c) => {
        const hay = ((c.dataset.etiketler || '') + ' ' + (c.dataset.baslik || '') + ' ' + (c.dataset.aciklama || '') + ' ' + (c.dataset.tags || '')).toLocaleLowerCase('tr');
        let hits = 0;
        skills.forEach((sk) => { if (hay.includes(sk)) hits++; });
        const score = hits > 0 ? Math.min(98, Math.round(45 + (hits / skills.length) * 53)) : 0;
        c.dataset.matchScore = String(score);
        let pill = c.querySelector('.match-pill');
        if (score > 0) {
          matchedCount++;
          if (!pill) {
            pill = document.createElement('div');
            pill.className = 'match-pill';
            c.insertBefore(pill, c.firstChild);
          }
          pill.className = 'match-pill' + (score >= 75 ? ' high' : '');
          pill.textContent = `%${score} Uyumlu`;
        } else if (pill) {
          pill.remove();
        }
      });

      if (shouldSort) {
        cards
          .sort((a, b) => Number(b.dataset.matchScore || 0) - Number(a.dataset.matchScore || 0))
          .forEach((c) => grid.appendChild(c));
      }
      if (statusEl) {
        statusEl.textContent = matchedCount > 0
          ? `${matchedCount} ilan becerilerinle eşleşti ve uyumluluğa göre sıralandı`
          : 'Bu becerilerle doğrudan eşleşen ilan bulunamadı — farklı etiketler deneyebilirsin';
      }
    };

    /* ════════════════════════════════════════════════════════
       PAYLAŞILABİLİR PROFİL LİNKİ (/profiller?p=ID)
    ════════════════════════════════════════════════════════ */
    window.copyProfilShareLink = function(pid) {
      const url = `${location.origin}/profiller?p=${encodeURIComponent(pid)}`;
      navigator.clipboard.writeText(url).then(() => {
        showToast('Profil bağlantısı panoya kopyalandı.');
      }).catch(() => {
        showToast(url);
      });
    };

    /* ════════════════════════════════════════════════════════
       CANLI GERİ SAYIM & TEK TIK .ICS TAKVİM İNDİRME
    ════════════════════════════════════════════════════════ */
    window.downloadSingleICS = function(title, ymd, desc) {
      const cleanDate = String(ymd || '20270220').replace(/[^0-9]/g, '').slice(0, 8);
      const uid = `quantro-${cleanDate}-${Math.random().toString(36).slice(2, 8)}@quantro.tr`;
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Quantro//Competition Calendar//TR',
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTART;VALUE=DATE:${cleanDate}`,
        `DTEND;VALUE=DATE:${cleanDate}`,
        `SUMMARY:${String(title || 'Quantro Yarışma').replace(/\r?\n/g, ' ')}`,
        `DESCRIPTION:${String(desc || 'Quantro yarışma hatırlatıcısı').replace(/\r?\n/g, ' ')}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${String(title || 'quantro-etkinlik').toLowerCase().replace(/[^a-z0-9çğıöşü]+/gi, '-')}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      showToast('Takvim dosyası (.ics) indirildi.');
    };

    (function initCountdowns() {
      const nodes = document.querySelectorAll('[data-countdown]');
      if (!nodes.length) return;
      const tick = () => {
        const now = Date.now();
        nodes.forEach((el) => {
          const target = Date.parse(el.getAttribute('data-countdown') || '');
          if (!Number.isFinite(target)) return;
          const diff = target - now;
          if (diff <= 0) {
            el.textContent = 'Süre Doldu';
            return;
          }
          const d = Math.floor(diff / 86_400_000);
          const h = Math.floor((diff % 86_400_000) / 3_600_000);
          const m = Math.floor((diff % 3_600_000) / 60_000);
          el.textContent = `${d}g : ${String(h).padStart(2, '0')}s : ${String(m).padStart(2, '0')}dk`;
        });
      };
      tick();
      setInterval(tick, 30_000);
    })();

    /* ════════════════════════════════════════════════════════
       İLAN KAYDETME / FAVORİLERİM (localStorage)
    ════════════════════════════════════════════════════════ */
    function getSavedIlanIds() {
      try { return new Set(JSON.parse(localStorage.getItem('quantro-saved-ilanlar') || '[]').map(String)); }
      catch { return new Set(); }
    }
    window.getSavedIlanIds = getSavedIlanIds;

    window.toggleSaveIlan = function(id, btn) {
      const set = getSavedIlanIds();
      const key = String(id);
      if (set.has(key)) {
        set.delete(key);
        if (btn) { btn.classList.remove('saved'); btn.textContent = 'Kaydet'; }
        showToast('İlan kaydedilenlerden çıkarıldı.');
      } else {
        set.add(key);
        if (btn) { btn.classList.add('saved'); btn.textContent = 'Kaydedildi'; }
        showToast('İlan kaydedilenlere eklendi.');
      }
      try { localStorage.setItem('quantro-saved-ilanlar', JSON.stringify([...set])); } catch (e) {}
      if (typeof activeIlanFilters !== 'undefined' && activeIlanFilters.has('saved') && typeof renderIlanlarWithLimit === 'function') {
        renderIlanlarWithLimit();
      }
    };

    /* ════════════════════════════════════════════════════════
       TEK TIK KANBAN YARIŞMA ŞABLONU YÜKLEME (/gorevler)
    ════════════════════════════════════════════════════════ */
    const KANBAN_TEMPLATES = {
      teknofest: [
        { baslik: 'Sistem Mimarisi & Görev Senaryosu Diyagramı', durum: 'yapilacak', oncelik: 'yuksek', etiketler: 'ÖTR,Mimari' },
        { baslik: 'Ağırlık, Güç ve Uçuş Süresi Bütçesi Tablosu', durum: 'yapilacak', oncelik: 'yuksek', etiketler: 'ÖTR,Aviyonik' },
        { baslik: 'Uçuş Kontrol & Telemetri Haberleşme Testi', durum: 'devam', oncelik: 'yuksek', etiketler: 'Donanım,STM32' },
        { baslik: 'Risk Analizi ve Acil Durum (Failsafe) Matrisi', durum: 'yapilacak', oncelik: 'orta', etiketler: 'ÖTR,Güvenlik' },
        { baslik: 'Görüntü İşleme / Otonomi Algoritma Benchmark', durum: 'devam', oncelik: 'orta', etiketler: 'Yazılım,ROS2' },
        { baslik: 'Ön Tasarım Raporu (ÖTR) PDF Son Kontrolü', durum: 'kontrol', oncelik: 'yuksek', etiketler: 'Teslimat' },
      ],
      tubitak: [
        { baslik: 'Literatür Taraması ve Özgün Değer Özeti', durum: 'yapilacak', oncelik: 'yuksek', etiketler: '2209-A,Akademik' },
        { baslik: 'Yöntem, Veri Seti ve Deney Düzeneği Tasarımı', durum: 'devam', oncelik: 'yuksek', etiketler: 'Araştırma' },
        { baslik: 'Akademik Danışman Onay & Geri Bildirim Görüşmesi', durum: 'yapilacak', oncelik: 'orta', etiketler: 'Danışman' },
        { baslik: 'İş-Zaman Çizelgesi ve Bütçe Kalemleri', durum: 'yapilacak', oncelik: 'orta', etiketler: 'Planlama' },
        { baslik: 'İlk Prototip / Model Doğrulama Metrikleri', durum: 'devam', oncelik: 'yuksek', etiketler: 'Prototip' },
        { baslik: 'TÜBİTAK Başvuru Formu Son İnceleme', durum: 'kontrol', oncelik: 'yuksek', etiketler: 'Teslimat' },
      ],
      icpc: [
        { baslik: 'Haftalık Codeforces Div.2 Sanal Takım Yarışması', durum: 'devam', oncelik: 'yuksek', etiketler: 'Pratik,ICPC' },
        { baslik: 'Graf Teorisi & Dinamik Programlama Şablon Defteri', durum: 'yapilacak', oncelik: 'yuksek', etiketler: 'C++,Kütüphane' },
        { baslik: 'CTF Web & Reverse Engineering Ortak Lab Ortamı', durum: 'yapilacak', oncelik: 'orta', etiketler: 'CTF,Linux' },
        { baslik: 'Hata Ayıklama ve Hızlı Problem Dağılım Provası', durum: 'yapilacak', oncelik: 'orta', etiketler: 'Strateji' },
        { baslik: 'Takım Kaydı & Kuralların Son Kontrolü', durum: 'kontrol', oncelik: 'yuksek', etiketler: 'Kayıt' },
      ],
    };

    window.loadKanbanTemplate = async function(key) {
      const list = KANBAN_TEMPLATES[key];
      if (!list) return;
      const s = (await supabase.auth.getSession()).data.session;
      if (!s) {
        showToast('Şablon görevleri panona eklemek için giriş yapmalısın.');
        if (typeof openAuthModal === 'function') openAuthModal('login');
        return;
      }
      const ekipSel = document.getElementById('gorev-ekip-filter');
      const ekipId = ekipSel && ekipSel.value ? parseInt(ekipSel.value, 10) : null;
      let added = 0;
      for (const item of list) {
        const payload = {
          baslik: item.baslik,
          durum: item.durum,
          oncelik: item.oncelik,
          etiketler: item.etiketler,
          ...(ekipId ? { ekip_id: ekipId } : {}),
        };
        const { error } = await supabase.from('gorevler').insert(payload);
        if (!error) added++;
      }
      showToast(`${added} şablon görevi Kanban panona eklendi.`);
      if (typeof loadGorevler === 'function') await loadGorevler();
    };

    /* ════════════════════════════════════════════════════════
       ÜST MENÜ BİLDİRİM MERKEZİ
    ════════════════════════════════════════════════════════ */
    window.toggleNotifDropdown = function() {
      const dd = document.getElementById('nav-notif-dropdown');
      const btn = document.getElementById('nav-notif-btn');
      if (!dd) return;
      const isOpen = dd.classList.toggle('open');
      if (btn) btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) loadNotifications();
    };
    window.closeNotifDropdown = function() {
      const dd = document.getElementById('nav-notif-dropdown');
      const btn = document.getElementById('nav-notif-btn');
      if (dd) dd.classList.remove('open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    };
    async function loadNotifications() {
      const list = document.getElementById('notif-list');
      const dot = document.getElementById('nav-notif-dot');
      if (!list) return;
      try {
        const s = (await supabase.auth.getSession()).data.session;
        let itemsHtml = '';
        let unreadCount = 0;
        if (s?.user?.email) {
          const { data: dms } = await supabase.from('dm_mesajlari').select('*').eq('okundu', false).limit(5);
          const unreadDms = Array.isArray(dms) ? dms.filter((m) => String(m.alici_email || '').toLowerCase() === s.user.email.toLowerCase()) : [];
          unreadCount = unreadDms.length;
          if (unreadCount > 0) {
            itemsHtml += `<button type="button" class="notif-item" onclick="closeNotifDropdown();openDmModal('','')">
              <span class="notif-tag" style="color:var(--bronze);">${unreadCount} Okunmamış Mesaj</span>
              <span class="notif-text">Gelen kutunda yanıt bekleyen yeni mesajların var.</span>
            </button>`;
          }
        }
        itemsHtml += `
          <a href="/yarismalar" class="notif-item" onclick="closeNotifDropdown()">
            <span class="notif-tag">Yarışma Takvimi</span>
            <span class="notif-text">Teknofest, TÜBİTAK 2209-A ve ICPC geri sayımları aktif.</span>
          </a>
          <a href="/ilanlar" class="notif-item" onclick="closeNotifDropdown()">
            <span class="notif-tag">Akıllı Eşleştirme</span>
            <span class="notif-text">Becerilerine göre % uyumluluk skoruyla ilanları sırala.</span>
          </a>`;
        list.innerHTML = itemsHtml;
        if (dot) dot.style.display = unreadCount > 0 ? 'block' : 'none';
      } catch (e) {}
    }
    document.addEventListener('click', (e) => {
      const wrap = document.getElementById('nav-notif-wrap');
      if (wrap && !wrap.contains(e.target)) window.closeNotifDropdown();
    });
    setTimeout(loadNotifications, 1500);

    /* ════════════════════════════════════════════════════════
       21ST.DEV COMMAND PALETTE (⌘K / Ctrl+K) + LIVE DATA
    ════════════════════════════════════════════════════════ */
    let _cmdIdx = 0;
    let _cmdLiveLoaded = false;
    async function loadCmdLiveItems() {
      if (_cmdLiveLoaded) return;
      _cmdLiveLoaded = true;
      const list = document.getElementById('cmd-list');
      if (!list) return;
      try {
        const res = await fetch('/api/data?table=ilanlar&limit=8', { credentials: 'same-origin' });
        if (!res.ok) return;
        const body = await res.json();
        const rows = Array.isArray(body.data) ? body.data : [];
        rows.forEach((il) => {
          const a = document.createElement('a');
          a.href = '/ilanlar';
          a.className = 'cmd-item';
          a.setAttribute('data-cmd', `${il.baslik || ''} ${il.kategori || ''} ${il.sehir || ''} ${il.etiketler || ''}`);
          const titleSpan = document.createElement('span');
          titleSpan.textContent = String(il.baslik || 'Aktif İlan').slice(0, 56);
          const hintSpan = document.createElement('span');
          hintSpan.className = 'cmd-item-hint';
          hintSpan.textContent = 'İlan · ' + (il.sehir || 'Online');
          a.appendChild(titleSpan);
          a.appendChild(hintSpan);
          list.appendChild(a);
        });
      } catch (e) {}
    }
    function openCmdPalette() {
      const overlay = document.getElementById('cmd-overlay');
      const input = document.getElementById('cmd-input');
      if (!overlay) return;
      overlay.classList.add('open');
      loadCmdLiveItems();
      if (input) {
        input.value = '';
        filterCmdPalette('');
        setTimeout(() => input.focus(), 20);
      }
    }
    function closeCmdPalette() {
      const overlay = document.getElementById('cmd-overlay');
      if (overlay) overlay.classList.remove('open');
    }
    function filterCmdPalette(q) {
      const norm = String(q || '').toLocaleLowerCase('tr').trim();
      const items = Array.from(document.querySelectorAll('#cmd-list .cmd-item'));
      let firstVisible = -1;
      items.forEach((el, i) => {
        const hay = ((el.textContent || '') + ' ' + (el.getAttribute('data-cmd') || '')).toLocaleLowerCase('tr');
        const match = !norm || hay.includes(norm);
        el.style.display = match ? 'flex' : 'none';
        el.classList.remove('cmd-active');
        if (match && firstVisible === -1) firstVisible = i;
      });
      _cmdIdx = firstVisible;
      if (_cmdIdx >= 0 && items[_cmdIdx]) items[_cmdIdx].classList.add('cmd-active');
    }
    document.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const overlay = document.getElementById('cmd-overlay');
        if (overlay && overlay.classList.contains('open')) closeCmdPalette();
        else openCmdPalette();
        return;
      }
      const overlay = document.getElementById('cmd-overlay');
      if (!overlay || !overlay.classList.contains('open')) return;
      if (e.key === 'Escape') { closeCmdPalette(); return; }
      const visible = Array.from(document.querySelectorAll('#cmd-list .cmd-item')).filter(el => el.style.display !== 'none');
      if (!visible.length) return;
      let cur = visible.findIndex(el => el.classList.contains('cmd-active'));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cur >= 0) visible[cur].classList.remove('cmd-active');
        cur = (cur + 1) % visible.length;
        visible[cur].classList.add('cmd-active');
        visible[cur].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cur >= 0) visible[cur].classList.remove('cmd-active');
        cur = (cur - 1 + visible.length) % visible.length;
        visible[cur].classList.add('cmd-active');
        visible[cur].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && cur >= 0) {
        e.preventDefault();
        visible[cur].click();
      }
    });

// === BOOTSTRAP (always runs AFTER Part 1 & Part 2 definitions) ===
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

// Register Quantro PWA Service Worker (non-blocking)
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
