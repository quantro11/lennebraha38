-- ============================================================================
-- Quantro — 002: Hardened Row Level Security (RLS), Triggers & RPCs
-- Security principles:
--   1. RLS enabled on EVERY public table (zero unprotected tables).
--   2. No client-side self-awarding of XP, badges, certificates, or mentor approval.
--   3. Private records (applications, DMs, mentor requests, teams) scoped strictly to participants.
--   4. Public certificate verification via SECURITY DEFINER RPC (works without login).
-- ============================================================================

-- Enable RLS on ALL tables
ALTER TABLE public.ilanlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiller ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mesajlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.etkinlikler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kategoriler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ekipler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ekip_uyeleri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ekip_davetleri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ekip_duyurular ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gorevler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpuanlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rozetler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.yarisma_basvurulari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projeler ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorlar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_eslesmeleri ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_konulari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_cevaplari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dm_mesajlari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.halk_oylari ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sertifikalar ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ilan_basvurulari ENABLE ROW LEVEL SECURITY;

-- Helper function to avoid RLS infinite recursion between ekipler <-> ekip_uyeleri
CREATE OR REPLACE FUNCTION public.ekip_uyesi_mi(p_ekip_id INT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.ekip_uyeleri
    WHERE ekip_id = p_ekip_id
      AND (kullanici_id = auth.uid() OR lower(kullanici_email) = lower(auth.email()))
  );
$$;

-- ==================== 1. PUBLIC READ-ONLY CATALOGS ====================
DROP POLICY IF EXISTS "public_read_etkinlikler" ON public.etkinlikler;
CREATE POLICY "public_read_etkinlikler" ON public.etkinlikler FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_kategoriler" ON public.kategoriler;
CREATE POLICY "public_read_kategoriler" ON public.kategoriler FOR SELECT USING (true);

-- ==================== 2. ILANLAR ====================
DROP POLICY IF EXISTS "public_read_ilanlar" ON public.ilanlar;
DROP POLICY IF EXISTS "auth_insert_ilanlar" ON public.ilanlar;
DROP POLICY IF EXISTS "owner_update_ilanlar" ON public.ilanlar;
DROP POLICY IF EXISTS "owner_delete_ilanlar" ON public.ilanlar;
CREATE POLICY "public_read_ilanlar" ON public.ilanlar FOR SELECT USING (true);
CREATE POLICY "auth_insert_ilanlar" ON public.ilanlar FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND lower(kullanici_email) = lower(auth.email()));
CREATE POLICY "owner_update_ilanlar" ON public.ilanlar FOR UPDATE
  USING (auth.role() = 'authenticated' AND lower(kullanici_email) = lower(auth.email()))
  WITH CHECK (lower(kullanici_email) = lower(auth.email()));
CREATE POLICY "owner_delete_ilanlar" ON public.ilanlar FOR DELETE
  USING (auth.role() = 'authenticated' AND lower(kullanici_email) = lower(auth.email()));

-- ==================== 3. PROFILLER ====================
DROP POLICY IF EXISTS "public_read_profiller" ON public.profiller;
DROP POLICY IF EXISTS "auth_insert_profiller" ON public.profiller;
DROP POLICY IF EXISTS "owner_update_profiller" ON public.profiller;
DROP POLICY IF EXISTS "owner_delete_profiller" ON public.profiller;
CREATE POLICY "public_read_profiller" ON public.profiller FOR SELECT USING (true);
CREATE POLICY "auth_insert_profiller" ON public.profiller FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND user_id = auth.uid());
CREATE POLICY "owner_update_profiller" ON public.profiller FOR UPDATE
  USING (auth.role() = 'authenticated' AND user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "owner_delete_profiller" ON public.profiller FOR DELETE
  USING (auth.role() = 'authenticated' AND user_id = auth.uid());

-- ==================== 4. MESAJLAR (Contact form: insert only, no public read) ====================
DROP POLICY IF EXISTS "public_insert_mesajlar" ON public.mesajlar;
CREATE POLICY "public_insert_mesajlar" ON public.mesajlar FOR INSERT WITH CHECK (true);

-- ==================== 5. EKIPLER, UYELER, DAVETLER, DUYURULAR ====================
DROP POLICY IF EXISTS "public_read_ekipler" ON public.ekipler;
DROP POLICY IF EXISTS "member_read_ekipler" ON public.ekipler;
DROP POLICY IF EXISTS "auth_insert_ekipler" ON public.ekipler;
DROP POLICY IF EXISTS "owner_update_ekipler" ON public.ekipler;
DROP POLICY IF EXISTS "owner_delete_ekipler" ON public.ekipler;
CREATE POLICY "member_read_ekipler" ON public.ekipler FOR SELECT USING (
  auth.role() = 'authenticated' AND (olusturan_id = auth.uid() OR public.ekip_uyesi_mi(id))
);
CREATE POLICY "auth_insert_ekipler" ON public.ekipler FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND olusturan_id = auth.uid());
CREATE POLICY "owner_update_ekipler" ON public.ekipler FOR UPDATE
  USING (auth.role() = 'authenticated' AND olusturan_id = auth.uid());
CREATE POLICY "owner_delete_ekipler" ON public.ekipler FOR DELETE
  USING (auth.role() = 'authenticated' AND olusturan_id = auth.uid());

DROP POLICY IF EXISTS "public_read_ekip_uyeleri" ON public.ekip_uyeleri;
DROP POLICY IF EXISTS "member_read_ekip_uyeleri" ON public.ekip_uyeleri;
DROP POLICY IF EXISTS "auth_insert_ekip_uyeleri" ON public.ekip_uyeleri;
DROP POLICY IF EXISTS "invite_insert_ekip_uyeleri" ON public.ekip_uyeleri;
DROP POLICY IF EXISTS "leader_delete_ekip_uyeleri" ON public.ekip_uyeleri;
CREATE POLICY "member_read_ekip_uyeleri" ON public.ekip_uyeleri FOR SELECT USING (
  auth.role() = 'authenticated' AND (
    kullanici_id = auth.uid()
    OR ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
    OR public.ekip_uyesi_mi(ekip_id)
  )
);
CREATE POLICY "invite_insert_ekip_uyeleri" ON public.ekip_uyeleri FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND (
    ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
    OR (
      kullanici_id = auth.uid()
      AND ekip_id IN (SELECT ekip_id FROM public.ekip_davetleri WHERE lower(email) = lower(auth.email()) AND durum = 'bekliyor')
    )
  )
);
CREATE POLICY "leader_delete_ekip_uyeleri" ON public.ekip_uyeleri FOR DELETE USING (
  auth.role() = 'authenticated' AND (
    kullanici_id = auth.uid()
    OR ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "owner_read_ekip_davetleri" ON public.ekip_davetleri;
DROP POLICY IF EXISTS "leader_insert_ekip_davetleri" ON public.ekip_davetleri;
DROP POLICY IF EXISTS "leader_update_ekip_davetleri" ON public.ekip_davetleri;
DROP POLICY IF EXISTS "leader_delete_ekip_davetleri" ON public.ekip_davetleri;
CREATE POLICY "owner_read_ekip_davetleri" ON public.ekip_davetleri FOR SELECT USING (
  auth.role() = 'authenticated' AND (lower(davet_eden_email) = lower(auth.email()) OR lower(email) = lower(auth.email()))
);
CREATE POLICY "leader_insert_ekip_davetleri" ON public.ekip_davetleri FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND lower(davet_eden_email) = lower(auth.email())
  AND ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
);
CREATE POLICY "leader_update_ekip_davetleri" ON public.ekip_davetleri FOR UPDATE USING (
  auth.role() = 'authenticated' AND ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
);
CREATE POLICY "leader_delete_ekip_davetleri" ON public.ekip_davetleri FOR DELETE USING (
  auth.role() = 'authenticated' AND ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
);

DROP POLICY IF EXISTS "member_read_ekip_duyurular" ON public.ekip_duyurular;
DROP POLICY IF EXISTS "member_insert_ekip_duyurular" ON public.ekip_duyurular;
DROP POLICY IF EXISTS "member_update_ekip_duyurular" ON public.ekip_duyurular;
DROP POLICY IF EXISTS "leader_delete_ekip_duyurular" ON public.ekip_duyurular;
CREATE POLICY "member_read_ekip_duyurular" ON public.ekip_duyurular FOR SELECT USING (
  auth.role() = 'authenticated' AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR public.ekip_uyesi_mi(ekip_id))
);
CREATE POLICY "member_insert_ekip_duyurular" ON public.ekip_duyurular FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR public.ekip_uyesi_mi(ekip_id))
);
CREATE POLICY "member_update_ekip_duyurular" ON public.ekip_duyurular FOR UPDATE USING (
  auth.role() = 'authenticated' AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR lower(yazar_email) = lower(auth.email()))
);
CREATE POLICY "leader_delete_ekip_duyurular" ON public.ekip_duyurular FOR DELETE USING (
  auth.role() = 'authenticated' AND ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
);

-- ==================== 6. GOREVLER ====================
DROP POLICY IF EXISTS "public_read_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "member_read_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "auth_insert_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "member_insert_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "owner_update_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "member_update_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "owner_delete_gorevler" ON public.gorevler;
DROP POLICY IF EXISTS "member_delete_gorevler" ON public.gorevler;
CREATE POLICY "member_read_gorevler" ON public.gorevler FOR SELECT USING (
  auth.role() = 'authenticated' AND (
    (ekip_id IS NOT NULL AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR public.ekip_uyesi_mi(ekip_id)))
    OR (ekip_id IS NULL AND olusturan_id = auth.uid())
  )
);
CREATE POLICY "member_insert_gorevler" ON public.gorevler FOR INSERT WITH CHECK (
  auth.role() = 'authenticated' AND olusturan_id = auth.uid() AND (
    ekip_id IS NULL
    OR ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid())
    OR public.ekip_uyesi_mi(ekip_id)
  )
);
CREATE POLICY "member_update_gorevler" ON public.gorevler FOR UPDATE USING (
  auth.role() = 'authenticated' AND (
    (ekip_id IS NOT NULL AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR public.ekip_uyesi_mi(ekip_id)))
    OR (ekip_id IS NULL AND olusturan_id = auth.uid())
  )
);
CREATE POLICY "member_delete_gorevler" ON public.gorevler FOR DELETE USING (
  auth.role() = 'authenticated' AND (
    (ekip_id IS NOT NULL AND (ekip_id IN (SELECT id FROM public.ekipler WHERE olusturan_id = auth.uid()) OR public.ekip_uyesi_mi(ekip_id)))
    OR (ekip_id IS NULL AND olusturan_id = auth.uid())
  )
);

-- ==================== 7. GAMIFICATION (NO DIRECT CLIENT INSERT!) ====================
DROP POLICY IF EXISTS "kpuanlar_read" ON public.kpuanlar;
DROP POLICY IF EXISTS "kpuanlar_insert" ON public.kpuanlar;
CREATE POLICY "kpuanlar_read" ON public.kpuanlar FOR SELECT USING (true);
-- NOTE: Direct INSERT on kpuanlar is intentionally forbidden. Use xp_ekle() RPC.

DROP POLICY IF EXISTS "rozetler_read" ON public.rozetler;
DROP POLICY IF EXISTS "rozetler_insert" ON public.rozetler;
CREATE POLICY "rozetler_read" ON public.rozetler FOR SELECT USING (true);
-- NOTE: Direct INSERT on rozetler is intentionally forbidden. Use rozet_ver() RPC.

-- ==================== 8. YARISMA BASVURULARI (PRIVATE TO OWNER) ====================
DROP POLICY IF EXISTS "basvuru_select" ON public.yarisma_basvurulari;
DROP POLICY IF EXISTS "basvuru_insert" ON public.yarisma_basvurulari;
DROP POLICY IF EXISTS "basvuru_update" ON public.yarisma_basvurulari;
DROP POLICY IF EXISTS "basvuru_delete" ON public.yarisma_basvurulari;
CREATE POLICY "basvuru_select" ON public.yarisma_basvurulari FOR SELECT USING (kullanici_id = auth.uid());
CREATE POLICY "basvuru_insert" ON public.yarisma_basvurulari FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid());
CREATE POLICY "basvuru_update" ON public.yarisma_basvurulari FOR UPDATE USING (kullanici_id = auth.uid());
CREATE POLICY "basvuru_delete" ON public.yarisma_basvurulari FOR DELETE USING (kullanici_id = auth.uid());

-- ==================== 9. PROJELER ====================
DROP POLICY IF EXISTS "projeler_read" ON public.projeler;
DROP POLICY IF EXISTS "projeler_insert" ON public.projeler;
DROP POLICY IF EXISTS "projeler_update" ON public.projeler;
DROP POLICY IF EXISTS "projeler_delete" ON public.projeler;
CREATE POLICY "projeler_read" ON public.projeler FOR SELECT USING (true);
CREATE POLICY "projeler_insert" ON public.projeler FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid());
CREATE POLICY "projeler_update" ON public.projeler FOR UPDATE USING (kullanici_id = auth.uid());
CREATE POLICY "projeler_delete" ON public.projeler FOR DELETE USING (kullanici_id = auth.uid());

-- ==================== 10. MENTORLAR & ESLESMELER ====================
DROP POLICY IF EXISTS "mentorlar_read" ON public.mentorlar;
DROP POLICY IF EXISTS "mentorlar_insert" ON public.mentorlar;
DROP POLICY IF EXISTS "mentorlar_update" ON public.mentorlar;
DROP POLICY IF EXISTS "mentorlar_delete" ON public.mentorlar;
CREATE POLICY "mentorlar_read" ON public.mentorlar FOR SELECT USING (true);
CREATE POLICY "mentorlar_insert" ON public.mentorlar FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid() AND onayli = false);
CREATE POLICY "mentorlar_update" ON public.mentorlar FOR UPDATE USING (kullanici_id = auth.uid());
CREATE POLICY "mentorlar_delete" ON public.mentorlar FOR DELETE USING (kullanici_id = auth.uid());

-- Prevent mentors from self-approving via UPDATE
CREATE OR REPLACE FUNCTION public.prevent_mentor_self_approval()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() <> 'service_role' AND NEW.onayli IS DISTINCT FROM OLD.onayli THEN
    RAISE EXCEPTION 'ONAYLI_DEGISTIRILEMEZ';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_prevent_mentor_self_approval ON public.mentorlar;
CREATE TRIGGER trg_prevent_mentor_self_approval
  BEFORE UPDATE ON public.mentorlar
  FOR EACH ROW EXECUTE FUNCTION public.prevent_mentor_self_approval();

DROP POLICY IF EXISTS "m_eslesme_select" ON public.mentor_eslesmeleri;
DROP POLICY IF EXISTS "m_eslesme_insert" ON public.mentor_eslesmeleri;
DROP POLICY IF EXISTS "m_eslesme_update" ON public.mentor_eslesmeleri;
CREATE POLICY "m_eslesme_select" ON public.mentor_eslesmeleri FOR SELECT USING (
  auth.role() = 'authenticated' AND (
    kullanici_id = auth.uid()
    OR mentor_id IN (SELECT id FROM public.mentorlar WHERE kullanici_id = auth.uid())
  )
);
CREATE POLICY "m_eslesme_insert" ON public.mentor_eslesmeleri FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid() AND durum = 'bekliyor');
CREATE POLICY "m_eslesme_update" ON public.mentor_eslesmeleri FOR UPDATE USING (
  kullanici_id = auth.uid()
  OR mentor_id IN (SELECT id FROM public.mentorlar WHERE kullanici_id = auth.uid())
);

-- ==================== 11. FORUM ====================
DROP POLICY IF EXISTS "fkonu_select" ON public.forum_konulari;
DROP POLICY IF EXISTS "fkonu_insert" ON public.forum_konulari;
DROP POLICY IF EXISTS "fkonu_delete" ON public.forum_konulari;
CREATE POLICY "fkonu_select" ON public.forum_konulari FOR SELECT USING (true);
CREATE POLICY "fkonu_insert" ON public.forum_konulari FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid());
CREATE POLICY "fkonu_delete" ON public.forum_konulari FOR DELETE USING (kullanici_id = auth.uid());

DROP POLICY IF EXISTS "fcevap_select" ON public.forum_cevaplari;
DROP POLICY IF EXISTS "fcevap_insert" ON public.forum_cevaplari;
CREATE POLICY "fcevap_select" ON public.forum_cevaplari FOR SELECT USING (true);
CREATE POLICY "fcevap_insert" ON public.forum_cevaplari FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid());

-- ==================== 12. DM MESAJLARI ====================
DROP POLICY IF EXISTS "dm_select" ON public.dm_mesajlari;
DROP POLICY IF EXISTS "dm_insert" ON public.dm_mesajlari;
DROP POLICY IF EXISTS "dm_update" ON public.dm_mesajlari;
CREATE POLICY "dm_select" ON public.dm_mesajlari FOR SELECT USING (
  auth.role() = 'authenticated' AND (gonderen_id = auth.uid() OR lower(alici_email) = lower(auth.email()))
);
CREATE POLICY "dm_insert" ON public.dm_mesajlari FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND gonderen_id = auth.uid());
CREATE POLICY "dm_update" ON public.dm_mesajlari FOR UPDATE
  USING (auth.role() = 'authenticated' AND lower(alici_email) = lower(auth.email()));

-- Prevent DM recipient from mutating message content or sender
CREATE OR REPLACE FUNCTION public.protect_dm_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.icerik IS DISTINCT FROM OLD.icerik
     OR NEW.gonderen_id IS DISTINCT FROM OLD.gonderen_id
     OR NEW.alici_email IS DISTINCT FROM OLD.alici_email THEN
    RAISE EXCEPTION 'DM_ICERIK_DEGISTIRILEMEZ';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_dm_immutable_fields ON public.dm_mesajlari;
CREATE TRIGGER trg_protect_dm_immutable_fields
  BEFORE UPDATE ON public.dm_mesajlari
  FOR EACH ROW EXECUTE FUNCTION public.protect_dm_immutable_fields();

-- ==================== 13. HALK OYLARI ====================
DROP POLICY IF EXISTS "oy_select" ON public.halk_oylari;
DROP POLICY IF EXISTS "oy_insert" ON public.halk_oylari;
DROP POLICY IF EXISTS "oy_delete" ON public.halk_oylari;
CREATE POLICY "oy_select" ON public.halk_oylari FOR SELECT USING (true);
CREATE POLICY "oy_insert" ON public.halk_oylari FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND kullanici_id = auth.uid());
CREATE POLICY "oy_delete" ON public.halk_oylari FOR DELETE USING (kullanici_id = auth.uid());

-- ==================== 14. SERTIFIKALAR (NO SELF-FORGING!) ====================
DROP POLICY IF EXISTS "sertifika_select" ON public.sertifikalar;
DROP POLICY IF EXISTS "sertifika_insert" ON public.sertifikalar;
DROP POLICY IF EXISTS "sertifika_update" ON public.sertifikalar;
CREATE POLICY "sertifika_select" ON public.sertifikalar FOR SELECT USING (kullanici_id = auth.uid());
-- NOTE: Only service_role / admin workflows may issue or update certificates.
-- Public verification is served via sertifika_dogrula(p_token) RPC below.

-- ==================== 15. ILAN BASVURULARI ====================
DROP POLICY IF EXISTS "ib_select" ON public.ilan_basvurulari;
DROP POLICY IF EXISTS "ib_insert" ON public.ilan_basvurulari;
DROP POLICY IF EXISTS "ib_update" ON public.ilan_basvurulari;
CREATE POLICY "ib_select" ON public.ilan_basvurulari FOR SELECT USING (
  auth.role() = 'authenticated' AND (
    lower(kullanici_email) = lower(auth.email())
    OR ilan_id IN (SELECT id FROM public.ilanlar WHERE lower(kullanici_email) = lower(auth.email()) OR lower(iletisim_email) = lower(auth.email()))
  )
);
CREATE POLICY "ib_insert" ON public.ilan_basvurulari FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND lower(kullanici_email) = lower(auth.email()));
CREATE POLICY "ib_update" ON public.ilan_basvurulari FOR UPDATE USING (
  ilan_id IN (SELECT id FROM public.ilanlar WHERE lower(kullanici_email) = lower(auth.email()) OR lower(iletisim_email) = lower(auth.email()))
);

-- ==================== 16. STORAGE POLICIES ====================
DROP POLICY IF EXISTS "public_read_avatarlar" ON storage.objects;
DROP POLICY IF EXISTS "auth_insert_avatarlar" ON storage.objects;
DROP POLICY IF EXISTS "owner_update_avatarlar" ON storage.objects;
DROP POLICY IF EXISTS "owner_delete_avatarlar" ON storage.objects;
CREATE POLICY "public_read_avatarlar" ON storage.objects FOR SELECT USING (bucket_id = 'avatarlar');
CREATE POLICY "auth_insert_avatarlar" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatarlar' AND auth.role() = 'authenticated' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "owner_update_avatarlar" ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatarlar' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "owner_delete_avatarlar" ON storage.objects FOR DELETE
  USING (bucket_id = 'avatarlar' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ==================== 17. HARDENED RPCs ====================

-- A) Team Invite Acceptance
CREATE OR REPLACE FUNCTION public.ekip_daveti_kabul(p_token TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_invite ekip_davetleri%ROWTYPE;
  v_ekip ekipler%ROWTYPE;
BEGIN
  IF p_token IS NULL OR p_token = '' THEN RAISE EXCEPTION 'DAVET_BULUNAMADI'; END IF;
  SELECT * INTO v_invite FROM ekip_davetleri WHERE token = p_token;
  IF NOT FOUND OR v_invite.durum <> 'bekliyor' THEN RAISE EXCEPTION 'DAVET_BULUNAMADI'; END IF;
  IF lower(v_invite.email) <> lower(auth.email()) THEN RAISE EXCEPTION 'EPOSTA_ESLESMIYOR'; END IF;
  SELECT * INTO v_ekip FROM ekipler WHERE id = v_invite.ekip_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'DAVET_BULUNAMADI'; END IF;

  IF EXISTS (SELECT 1 FROM ekip_uyeleri WHERE ekip_id = v_invite.ekip_id AND lower(kullanici_email) = lower(auth.email())) THEN
    UPDATE ekip_davetleri SET durum = 'kabul', kabul_tarihi = now() WHERE id = v_invite.id;
    RETURN 'zaten_uye';
  END IF;

  IF v_ekip.uye_sayisi >= v_ekip.max_uye THEN RAISE EXCEPTION 'EKIP_DOLU'; END IF;

  INSERT INTO ekip_uyeleri (ekip_id, kullanici_email, kullanici_id, rol)
  VALUES (v_invite.ekip_id, auth.email(), auth.uid(), 'uye');

  UPDATE ekipler SET uye_sayisi = uye_sayisi + 1 WHERE id = v_invite.ekip_id;
  UPDATE ekip_davetleri SET durum = 'kabul', kabul_tarihi = now() WHERE id = v_invite.id;
  RETURN 'kabul';
END;
$$;
GRANT EXECUTE ON FUNCTION public.ekip_daveti_kabul(TEXT) TO authenticated;

-- B) Server-allowlisted XP Award (ignores client-supplied arbitrary XP values)
CREATE OR REPLACE FUNCTION public.xp_ekle(p_olay TEXT, p_xp INTEGER DEFAULT 0)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_xp INTEGER;
BEGIN
  v_xp := CASE p_olay
    WHEN 'kayit'          THEN 40
    WHEN 'profil-olustur' THEN 50
    WHEN 'gunluk-giris'   THEN 5
    WHEN 'forum-konu'     THEN 10
    WHEN 'forum-cevap'    THEN 5
    WHEN 'proje-ekle'     THEN 20
    WHEN 'proje-asama'    THEN 15
    WHEN 'mentor-ol'      THEN 25
    WHEN 'yarisma-kayit'  THEN 40
    WHEN 'ilan-basvuru'   THEN 15
    WHEN 'ilan-ekle'      THEN 20
    WHEN 'ekip-katil'     THEN 30
    WHEN 'ekip-kur'       THEN 30
    WHEN 'gorev-tamamla'  THEN 10
    ELSE NULL
  END;

  IF v_xp IS NULL THEN RETURN 'GECERSIZ_OLAY'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.kpuanlar
    WHERE kullanici_id = auth.uid() AND olay = p_olay AND tarih > now() - interval '12 hours'
  ) THEN
    RETURN 'TEKRAR';
  END IF;

  INSERT INTO public.kpuanlar (kullanici_id, olay, xp) VALUES (auth.uid(), p_olay, v_xp);
  RETURN 'OK';
END;
$$;
GRANT EXECUTE ON FUNCTION public.xp_ekle(TEXT, INTEGER) TO authenticated;

-- C) Server-allowlisted Badge Award
CREATE OR REPLACE FUNCTION public.rozet_ver(p_kod TEXT)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_kod NOT IN ('ilk-kayit', 'profil-tam', 'forumcu', 'proje-sahibi', 'mentor', 'ekip-lideri', 'yarismaci') THEN
    RETURN 'GECERSIZ_ROZET';
  END IF;
  INSERT INTO public.rozetler (kullanici_id, kod) VALUES (auth.uid(), p_kod)
  ON CONFLICT (kullanici_id, kod) DO NOTHING;
  RETURN 'OK';
END;
$$;
GRANT EXECUTE ON FUNCTION public.rozet_ver(TEXT) TO authenticated;

-- D) Public Certificate Verification RPC (safe for unauthenticated visitors)
CREATE OR REPLACE FUNCTION public.sertifika_dogrula(p_token TEXT)
RETURNS TABLE (
  kullanici_ad VARCHAR(120),
  baslik VARCHAR(200),
  derece VARCHAR(60),
  tarih TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.kullanici_ad, s.baslik, s.derece, s.tarih
  FROM public.sertifikalar s
  WHERE s.token = p_token
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.sertifika_dogrula(TEXT) TO anon, authenticated;
