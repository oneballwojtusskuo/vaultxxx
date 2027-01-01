-- Commissions that wait for an administrator because the buyer and the referrer look related.
-- Kept apart from transactions: buyers and sellers may read their own transaction rows.
CREATE TABLE public.referral_reviews (
  transaction_id uuid PRIMARY KEY REFERENCES public.transactions(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (reason IN ('same_network', 'check_failed')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  returned_amount numeric(12,2) NOT NULL DEFAULT 0,
  return_transfer_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid
);
GRANT ALL ON public.referral_reviews TO service_role;
ALTER TABLE public.referral_reviews ENABLE ROW LEVEL SECURITY;
CREATE INDEX referral_reviews_status_idx ON public.referral_reviews (status);

-- One internet connection: the IPv4 address, or the /64 a provider gives one IPv6 customer.
-- Unreadable and private addresses give NULL, so they never match anyone.
CREATE FUNCTION public.network_of(_ip text)
RETURNS cidr LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE a inet;
BEGIN
  a := host(regexp_replace(btrim(_ip), '^::ffff:(\d+\.\d+\.\d+\.\d+)$', '\1', 'i')::inet)::inet;
  IF family(a) = 4 THEN
    IF a << '10.0.0.0/8' OR a << '127.0.0.0/8' OR a << '172.16.0.0/12' OR a << '192.168.0.0/16' THEN
      RETURN NULL;
    END IF;
    RETURN network(a);
  END IF;
  IF a << '::/64' OR a << 'fc00::/7' OR a << 'fe80::/10' THEN RETURN NULL; END IF;
  RETURN network(set_masklen(a, 64));
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- Ania.K+sklep@gmail.com and aniak@gmail.com are the same mailbox.
CREATE FUNCTION public.same_mailbox(_a text, _b text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT count(DISTINCT CASE WHEN domain IN ('gmail.com', 'googlemail.com')
      THEN replace(mailbox, '.', '') || '@gmail.com' ELSE mailbox || '@' || domain END) = 1
    AND count(*) = 2
  FROM (
    SELECT split_part(split_part(e, '@', 1), '+', 1) AS mailbox, split_part(e, '@', 2) AS domain
    FROM unnest(ARRAY[lower(btrim(_a)), lower(btrim(_b))]) AS e
    WHERE e LIKE '%_@_%'
  ) parts
$$;

-- Connections an account used within 30 days of a moment.
CREATE FUNCTION public.account_networks(_user_id uuid, _at timestamptz)
RETURNS SETOF cidr LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT public.network_of(host(s.ip)) FROM auth.sessions s
   WHERE s.user_id = _user_id AND s.ip IS NOT NULL
     AND s.created_at <= _at + interval '30 days'
     AND coalesce(s.updated_at, s.created_at) >= _at - interval '30 days'
  UNION
  SELECT public.network_of(l.ip_address) FROM public.transaction_audit_logs l
   WHERE l.user_id = _user_id
     AND l.created_at BETWEEN _at - interval '30 days' AND _at + interval '30 days'
$$;

-- 'blocked': certainly the same person. 'review': same connection, a person decides. 'ok': pay normally.
CREATE FUNCTION public.assess_referral(_referrer_id uuid, _buyer_id uuid, _ips text[])
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT CASE
    WHEN _referrer_id = _buyer_id THEN 'blocked'
    WHEN EXISTS (
      SELECT 1 FROM auth.users r JOIN auth.users b ON b.id = _buyer_id
      WHERE r.id = _referrer_id AND public.same_mailbox(r.email, b.email)
    ) THEN 'blocked'
    WHEN EXISTS (
      SELECT 1 FROM public.account_networks(_referrer_id, now()) AS r(net)
      JOIN (
        SELECT public.network_of(ip) AS net FROM unnest(_ips) AS ip
        UNION SELECT n.net FROM public.account_networks(_buyer_id, now()) AS n(net)
      ) b ON b.net = r.net
    ) THEN 'review'
    ELSE 'ok'
  END
$$;

CREATE FUNCTION public.notify_admins_referral_review(_transaction_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.notifications (user_id, type, title, body, link, data)
  SELECT ur.user_id, 'referral_review', 'Polecenie do sprawdzenia',
    'Prowizja ' || to_char(t.affiliate_amount, 'FM999999990.00') || ' ' || coalesce(t.currency, 'PLN') ||
    ' za „' || coalesce(p.title, 'produkt') || '” jest wstrzymana, bo kupujący i polecający wyglądają na powiązanych. Zdecyduj w zakładce Płatności.',
    '/admin', jsonb_build_object('transaction_id', t.id, 'product_id', t.product_id)
  FROM public.transactions t
  LEFT JOIN public.products p ON p.id = t.product_id
  JOIN public.user_roles ur ON ur.role = 'admin'::public.app_role
  WHERE t.id = _transaction_id AND t.stripe_env = 'live'
$$;

-- Second look before money leaves: catches a referrer who was signed out while buying.
-- Commissions already covered by an earlier withdrawal are left alone.
CREATE FUNCTION public.flag_referral_commissions(_user_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_count integer := 0; v_last_payout timestamptz;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('aff_wd_' || _user_id::text));
  SELECT coalesce(max(p.created_at), '-infinity') INTO v_last_payout FROM public.affiliate_payouts p
   WHERE p.user_id = _user_id AND p.status IN ('processing', 'paid') AND p.environment = 'live';
  FOR v_id IN
    INSERT INTO public.referral_reviews (transaction_id, reason)
    SELECT t.id, 'same_network' FROM public.transactions t
     WHERE t.affiliate_user_id = _user_id AND t.affiliate_amount > 0 AND t.stripe_env = 'live'
       AND t.status::text IN ('held', 'released', 'completed', 'disputed')
       AND (t.released_at IS NULL OR t.released_at > v_last_payout)
       AND EXISTS (
         SELECT 1 FROM public.transaction_audit_logs l
         JOIN public.account_networks(_user_id, t.created_at) AS n(net) ON n.net = public.network_of(l.ip_address)
         WHERE l.transaction_id = t.id
       )
    ON CONFLICT (transaction_id) DO NOTHING
    RETURNING transaction_id
  LOOP
    PERFORM public.notify_admins_referral_review(v_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- Approve pays the referrer as usual; reject gives the whole commission back to the creator.
CREATE FUNCTION public.resolve_referral_review(_transaction_id uuid, _approve boolean, _admin_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.transactions%ROWTYPE; v_title text; v_amount text;
BEGIN
  SELECT * INTO t FROM public.transactions WHERE id = _transaction_id FOR UPDATE;
  UPDATE public.referral_reviews
     SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
         returned_amount = CASE WHEN _approve THEN 0 ELSE t.affiliate_amount END,
         decided_at = now(), decided_by = _admin_id
   WHERE transaction_id = _transaction_id AND status = 'pending';
  IF NOT FOUND THEN RETURN 'already_decided'; END IF;

  SELECT title INTO v_title FROM public.products WHERE id = t.product_id;
  v_amount := to_char(t.affiliate_amount, 'FM999999990.00') || ' ' || coalesce(t.currency, 'PLN');

  IF _approve THEN
    INSERT INTO public.notifications (user_id, type, title, body, link, data)
    VALUES (t.affiliate_user_id, 'affiliate_review', 'Prowizja z polecenia potwierdzona',
      'Sprawdziliśmy polecenie „' || coalesce(v_title, 'produkt') || '”. Prowizja ' || v_amount || ' jest Twoja.',
      '/dashboard?tab=affiliate', jsonb_build_object('transaction_id', t.id, 'product_id', t.product_id));
    RETURN 'approved';
  END IF;

  UPDATE public.transactions
     SET seller_amount = seller_amount + affiliate_amount, affiliate_amount = 0
   WHERE id = t.id;
  INSERT INTO public.notifications (user_id, type, title, body, link, data)
  VALUES
    (t.affiliate_user_id, 'affiliate_review', 'Prowizja z polecenia nie została zaliczona',
      'Zakup „' || coalesce(v_title, 'produkt') || '” uznaliśmy za zakup z własnego polecenia. Jeśli to pomyłka, napisz do nas.',
      '/dashboard?tab=affiliate', jsonb_build_object('transaction_id', t.id, 'product_id', t.product_id)),
    (t.seller_id, 'affiliate_review', 'Zwracamy Ci prowizję z polecenia',
      'Polecenie „' || coalesce(v_title, 'produkt') || '” nie zostało zaliczone, więc ' || v_amount || ' wraca do Ciebie.',
      '/dashboard?tab=sales', jsonb_build_object('transaction_id', t.id, 'product_id', t.product_id));
  RETURN 'rejected';
END;
$$;

-- A withdrawal never includes commissions that wait for a decision.
CREATE OR REPLACE FUNCTION public.reserve_affiliate_withdrawal(_user_id uuid, _env text, _min numeric)
RETURNS TABLE(payout_id uuid, amount numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE earned numeric; withdrawn numeric; avail numeric; new_id uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('aff_wd_' || _user_id::text));
  SELECT coalesce(sum(t.affiliate_amount), 0) INTO earned
    FROM public.transactions t
    WHERE t.affiliate_user_id = _user_id AND t.status IN ('released','completed') AND t.stripe_env = _env
      AND NOT EXISTS (SELECT 1 FROM public.referral_reviews r WHERE r.transaction_id = t.id AND r.status = 'pending');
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

CREATE OR REPLACE FUNCTION public.notify_on_transaction_paid()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_prod_title text; v_buyer_name text; v_buyer_username text; v_in_review boolean;
BEGIN
  IF COALESCE(NEW.source,'purchase') <> 'purchase' THEN RETURN NEW; END IF;
  IF NEW.status NOT IN ('held'::transaction_status,'released'::transaction_status) THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status IN ('held'::transaction_status,'released'::transaction_status) THEN RETURN NEW; END IF;

  SELECT title INTO v_prod_title FROM public.products WHERE id = NEW.product_id;
  SELECT COALESCE(display_name, username, 'Kupujący'), username INTO v_buyer_name, v_buyer_username FROM public.profiles WHERE id = NEW.buyer_id;

  INSERT INTO public.notifications (user_id, type, title, body, link, data)
  VALUES (NEW.seller_id, 'product_sold', 'Twój produkt został sprzedany 🎉',
    COALESCE(v_buyer_name,'Ktoś') || ' kupił „' || COALESCE(v_prod_title,'produkt') || '". Kwota ' ||
      to_char(COALESCE(NEW.seller_amount, NEW.amount), 'FM999999990.00') || ' ' || COALESCE(NEW.currency,'PLN') ||
      ' zostanie wypłacona po potwierdzeniu dostawy przez kupującego.',
    '/dashboard',
    jsonb_build_object('transaction_id', NEW.id, 'product_id', NEW.product_id, 'actor_id', NEW.buyer_id, 'actor_name', v_buyer_name, 'actor_username', v_buyer_username));

  IF NEW.affiliate_user_id IS NOT NULL AND COALESCE(NEW.affiliate_amount,0) > 0 THEN
    v_in_review := EXISTS (SELECT 1 FROM public.referral_reviews r WHERE r.transaction_id = NEW.id AND r.status = 'pending');
    INSERT INTO public.notifications (user_id, type, title, body, link, data)
    VALUES (NEW.affiliate_user_id, 'affiliate_sale', 'Ktoś kupił z Twojego linku polecającego 💸',
      CASE WHEN v_in_review THEN 'Prowizja ' ELSE 'Zarobiłeś ' END ||
      to_char(NEW.affiliate_amount, 'FM999999990.00') || ' ' || COALESCE(NEW.currency,'PLN') ||
      ' za polecenie „' || COALESCE(v_prod_title,'produktu') ||
      CASE WHEN v_in_review THEN '" czeka na sprawdzenie. Damy Ci znać, gdy ją potwierdzimy.'
           ELSE '". Prowizja zostanie wypłacona po potwierdzeniu dostawy.' END,
      '/dashboard',
      jsonb_build_object('transaction_id', NEW.id, 'product_id', NEW.product_id, 'actor_id', NEW.buyer_id, 'actor_name', v_buyer_name, 'actor_username', v_buyer_username));
    IF v_in_review THEN PERFORM public.notify_admins_referral_review(NEW.id); END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_funds_released()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_title text; v_buyer text; v_buyer_username text;
BEGIN
  IF COALESCE(NEW.source,'purchase') <> 'purchase' THEN RETURN NEW; END IF;
  IF NEW.status <> 'released'::transaction_status OR OLD.status = NEW.status THEN RETURN NEW; END IF;

  SELECT title INTO v_title FROM public.products WHERE id = NEW.product_id;
  SELECT COALESCE(display_name, username), username INTO v_buyer, v_buyer_username FROM public.profiles WHERE id = NEW.buyer_id;

  INSERT INTO public.notifications (user_id, type, title, body, link, data)
  VALUES (NEW.seller_id, 'funds_released', 'Kupujący zatwierdził produkt — środki wypłacone 💰',
    COALESCE(v_buyer,'Kupujący') || ' potwierdził odbiór „' || COALESCE(v_title,'produktu') || '". Kwota ' ||
      to_char(COALESCE(NEW.seller_amount, NEW.amount), 'FM999999990.00') || ' ' || COALESCE(NEW.currency,'PLN') ||
      ' została zwolniona z depozytu do wypłaty.',
    '/dashboard',
    jsonb_build_object('transaction_id', NEW.id, 'product_id', NEW.product_id, 'actor_id', NEW.buyer_id, 'actor_name', v_buyer, 'actor_username', v_buyer_username));

  IF NEW.affiliate_user_id IS NOT NULL AND COALESCE(NEW.affiliate_amount,0) > 0
     AND NOT EXISTS (SELECT 1 FROM public.referral_reviews r WHERE r.transaction_id = NEW.id AND r.status = 'pending') THEN
    INSERT INTO public.notifications (user_id, type, title, body, link, data)
    VALUES (NEW.affiliate_user_id, 'affiliate_released', 'Prowizja z polecenia zwolniona 💸',
      'Twoja prowizja ' || to_char(NEW.affiliate_amount, 'FM999999990.00') || ' ' || COALESCE(NEW.currency,'PLN') ||
      ' za „' || COALESCE(v_title,'produkt') || '" została zwolniona do wypłaty.', '/dashboard',
      jsonb_build_object('transaction_id', NEW.id, 'product_id', NEW.product_id));
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.network_of(text), public.same_mailbox(text, text),
  public.account_networks(uuid, timestamptz), public.assess_referral(uuid, uuid, text[]),
  public.notify_admins_referral_review(uuid), public.flag_referral_commissions(uuid),
  public.resolve_referral_review(uuid, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assess_referral(uuid, uuid, text[]),
  public.flag_referral_commissions(uuid), public.resolve_referral_review(uuid, boolean, uuid) TO service_role;
