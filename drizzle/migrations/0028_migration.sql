-- 1. Listings: sellers create a listing with an allowlist of fields and may only change its visibility directly.
-- Every other edit goes through the server, which sends changed content back to moderation.
REVOKE INSERT, UPDATE ON public.products FROM authenticated;
GRANT INSERT (seller_id, title, description, price, category_id, custom_category, tags, is_tradable,
  affiliate_commission_pct, preview_url, sample_url, file_path, file_paths, status, license_terms)
  ON public.products TO authenticated;
GRANT UPDATE (status) ON public.products TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_product_private_paths()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE file_name text; media_url text;
BEGIN
  IF NEW.file_path IS NOT NULL AND (NEW.file_path NOT LIKE NEW.seller_id::text || '/%' OR position('..' in NEW.file_path) > 0) THEN
    RAISE EXCEPTION 'Product file must belong to the listing creator' USING ERRCODE = '42501';
  END IF;
  FOREACH file_name IN ARRAY COALESCE(NEW.file_paths, ARRAY[]::text[]) LOOP
    IF file_name NOT LIKE NEW.seller_id::text || '/%' OR position('..' in file_name) > 0 THEN
      RAISE EXCEPTION 'Product file must belong to the listing creator' USING ERRCODE = '42501';
    END IF;
  END LOOP;
  IF TG_OP = 'INSERT' AND auth.role() IN ('authenticated', 'anon') THEN
    FOREACH media_url IN ARRAY ARRAY[NEW.preview_url, NEW.sample_url] LOOP
      IF media_url IS NOT NULL AND (
        media_url !~ ('^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/product-previews/' || NEW.seller_id::text || '/')
        OR position('..' in media_url) > 0
      ) THEN
        RAISE EXCEPTION 'Product media must be uploaded by the listing creator' USING ERRCODE = '42501';
      END IF;
    END LOOP;
  END IF;
  IF TG_OP = 'UPDATE' AND auth.role() <> 'service_role' AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.seller_id := OLD.seller_id;
    NEW.review_notes := OLD.review_notes;
    NEW.reviewed_by := OLD.reviewed_by;
    NEW.reviewed_at := OLD.reviewed_at;
    NEW.malware_scan_status := OLD.malware_scan_status;
    NEW.malware_scan_notes := OLD.malware_scan_notes;
    NEW.ai_review_status := OLD.ai_review_status;
    NEW.ai_review_notes := OLD.ai_review_notes;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF OLD.status = 'published' AND NEW.status = 'archived' THEN
        NULL;
      ELSIF OLD.status = 'archived' AND NEW.status = 'published' THEN
        IF OLD.ai_review_status = 'archived_by_admin'
           OR EXISTS (SELECT 1 FROM public.profiles WHERE id = OLD.seller_id AND is_banned) THEN
          RAISE EXCEPTION 'To ogłoszenie zdjął administrator. Popraw je i wyślij ponownie do weryfikacji.' USING ERRCODE = '42501';
        END IF;
      ELSE
        NEW.status := OLD.status;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- Putting an archived listing back does not alert followers again.
CREATE OR REPLACE FUNCTION public.notify_followers_on_publish()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE seller_name text;
BEGIN
  IF NEW.status = 'published'::product_status
     AND (TG_OP = 'INSERT' OR OLD.status NOT IN ('published'::product_status, 'archived'::product_status)) THEN
    SELECT COALESCE(display_name, username, 'Twórca') INTO seller_name FROM public.profiles WHERE id = NEW.seller_id;
    INSERT INTO public.notifications (user_id, type, title, body, link, data)
    SELECT f.follower_id, 'new_product',
           COALESCE(seller_name, 'Twórca') || ' opublikował nowy produkt',
           NEW.title, '/product/' || NEW.id::text,
           jsonb_build_object('product_id', NEW.id, 'seller_id', NEW.seller_id)
    FROM public.follows f WHERE f.following_id = NEW.seller_id;
  END IF;
  RETURN NEW;
END; $function$;

-- 2. Members can write only the fields the app actually uses.
REVOKE INSERT, UPDATE ON public.messages FROM authenticated;
GRANT INSERT (sender_id, recipient_id, content), UPDATE (read_at) ON public.messages TO authenticated;

REVOKE INSERT, UPDATE ON public.reviews FROM authenticated;
GRANT INSERT (transaction_id, product_id, buyer_id, seller_id, rating, comment), UPDATE (rating, comment)
  ON public.reviews TO authenticated;

REVOKE INSERT, UPDATE ON public.notifications, public.seller_notifications FROM authenticated;
GRANT UPDATE (read_at) ON public.notifications, public.seller_notifications TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT UPDATE (username, display_name, avatar_url, bio, onboarding_completed) ON public.profiles TO authenticated;

REVOKE INSERT ON public.reports, public.privacy_requests FROM authenticated;
GRANT INSERT (reporter_id, target_type, target_id, reason, description) ON public.reports TO authenticated;
GRANT INSERT (user_id, kind, details) ON public.privacy_requests TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.exchanges FROM authenticated;
GRANT INSERT (proposer_id, receiver_id, offered_product_id, requested_product_id, message), UPDATE (status)
  ON public.exchanges TO authenticated;
REVOKE UPDATE ON public.exchange_items, public.follows, public.product_likes, public.affiliate_picks FROM authenticated;
REVOKE UPDATE, DELETE ON public.consents, public.cookie_consents FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.seller_tax_profiles FROM authenticated;

-- 3. A referrer must not read the buyer's payment session, which unlocks the purchased file.
-- The affiliate panel reads its figures through the server.
DROP POLICY IF EXISTS transactions_select_affiliate ON public.transactions;

-- 4. Commissions from test payments can never be withdrawn as real money.
CREATE OR REPLACE FUNCTION public.reserve_affiliate_withdrawal(_user_id uuid, _env text, _min numeric)
RETURNS TABLE(payout_id uuid, amount numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE earned numeric; withdrawn numeric; avail numeric; new_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('aff_wd_' || _user_id::text));
  SELECT coalesce(sum(t.affiliate_amount), 0) INTO earned
    FROM public.transactions t
    WHERE t.affiliate_user_id = _user_id AND t.status IN ('released','completed') AND t.stripe_env = _env;
  SELECT coalesce(sum(p.amount), 0) INTO withdrawn
    FROM public.affiliate_payouts p
    WHERE p.user_id = _user_id AND p.status IN ('processing','paid') AND p.environment = _env;
  avail := round(earned - withdrawn, 2);
  IF avail < _min THEN
    RAISE EXCEPTION 'Saldo % PLN jest niższe niż próg wypłaty % PLN', avail, _min;
  END IF;
  INSERT INTO public.affiliate_payouts (user_id, amount, currency, status, environment)
  VALUES (_user_id, avail, 'PLN', 'processing', _env)
  RETURNING id INTO new_id;
  RETURN QUERY SELECT new_id, avail;
END;
$function$;

-- 5. Administrator access is never granted from an e-mail address; the existing role stays in user_roles.
DROP TRIGGER IF EXISTS on_auth_user_confirmed_grant_owner_admin ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_grant_owner_admin ON auth.users;
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_dob date;
BEGIN
  BEGIN
    v_dob := NULLIF(NEW.raw_user_meta_data->>'date_of_birth','')::date;
  EXCEPTION WHEN others THEN
    v_dob := NULL;
  END;
  INSERT INTO public.profiles (id, display_name, username, onboarding_completed, date_of_birth)
  VALUES (
    NEW.id,
    NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
    COALESCE(NULLIF(lower(NEW.raw_user_meta_data->>'username'), ''), 'user_' || substr(replace(NEW.id::text,'-',''),1,10)),
    false,
    v_dob
  )
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$function$;

-- 6. Trigger functions are not callable through the API.
REVOKE EXECUTE ON FUNCTION public.assign_product_slug(), public.guard_paid_product_requires_connect(),
  public.guard_product_private_paths(), public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- 7. Uploaded files cannot be swapped or removed after moderation or purchase.
DROP POLICY IF EXISTS files_owner_all ON storage.objects;
DROP POLICY IF EXISTS files_owner_insert ON storage.objects;
DROP POLICY IF EXISTS files_owner_read ON storage.objects;
CREATE POLICY files_owner_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-files' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY files_owner_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'product-files' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS previews_owner_update ON storage.objects;
DROP POLICY IF EXISTS previews_owner_delete ON storage.objects;
DROP POLICY IF EXISTS avatars_owner_update ON storage.objects;