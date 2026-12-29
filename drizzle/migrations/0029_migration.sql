-- Hidden (banned) creators disappear from the public launch list and public picks too.
DROP POLICY IF EXISTS "Launch creators with published products are readable" ON public.launch_creators;
CREATE POLICY "Launch creators with published products are readable" ON public.launch_creators
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.seller_id = launch_creators.seller_id AND p.status = 'published'::product_status)
    AND EXISTS (SELECT 1 FROM public.public_creator_profiles c WHERE c.id = launch_creators.seller_id)
  );
DROP POLICY IF EXISTS "Public picks of published products" ON public.affiliate_picks;
CREATE POLICY "Public picks of published products" ON public.affiliate_picks
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = affiliate_picks.product_id AND p.status = 'published'::product_status)
    AND EXISTS (SELECT 1 FROM public.public_creator_profiles c WHERE c.id = affiliate_picks.user_id)
  );

-- Like totals without revealing who liked a product.
CREATE OR REPLACE FUNCTION public.product_like_count(_product_id uuid)
RETURNS bigint LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT count(*) FROM public.product_likes WHERE product_id = _product_id $$;
REVOKE ALL ON FUNCTION public.product_like_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.product_like_count(uuid) TO anon, authenticated, service_role;