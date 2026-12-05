CREATE TABLE public.affiliate_picks (
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
GRANT SELECT ON public.affiliate_picks TO anon;
GRANT SELECT, INSERT, DELETE ON public.affiliate_picks TO authenticated;
GRANT ALL ON public.affiliate_picks TO service_role;
ALTER TABLE public.affiliate_picks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Picks are public" ON public.affiliate_picks FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Users add own picks" ON public.affiliate_picks FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users remove own picks" ON public.affiliate_picks FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);