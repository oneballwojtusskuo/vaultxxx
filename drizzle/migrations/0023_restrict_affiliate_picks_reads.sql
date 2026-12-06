DROP POLICY IF EXISTS "Picks are public" ON public.affiliate_picks;
CREATE POLICY "Public picks of published products" ON public.affiliate_picks
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = affiliate_picks.product_id AND p.status = 'published'));
CREATE POLICY "Users read own picks" ON public.affiliate_picks
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);