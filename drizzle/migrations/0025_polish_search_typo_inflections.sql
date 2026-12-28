-- Shared, conservative Polish word-family matching. No product data is changed.
CREATE OR REPLACE FUNCTION public.product_search_tokens(value text)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT COALESCE(array_agg(DISTINCT token), '{}'::text[])
 FROM regexp_split_to_table(public.pl_norm(COALESCE(value,'')), '[^a-z0-9]+') token
 WHERE token <> '' AND token NOT IN ('i','a','w','we','z','ze','do','na','dla','od','o','oraz');
$$;
CREATE OR REPLACE FUNCTION public.product_search_stem(word text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT CASE
 WHEN word ~ '^kolorowan(ka|ki|ke|ek|kom|kach|kami)$' THEN 'kolorowan'
 WHEN word ~ '^ksiaz(k[aiey]|ek|kom|kach|kami)$' OR word ~ '^ksieg(a|i|e|om|ach|ami)$' THEN 'ksieg'
 ELSE CASE WHEN length(regexp_replace(word, '(owego|owej|owych|owymi|ami|ach|owie|owi|ego|emu|iej|ych|ym|om|ow|ie|ze|y|a|i|e|u)$', '')) >= 4
 THEN regexp_replace(word, '(owego|owej|owych|owymi|ami|ach|owie|owi|ego|emu|iej|ych|ym|om|ow|ie|ze|y|a|i|e|u)$', '') ELSE word END END;
$$;
CREATE OR REPLACE FUNCTION public.product_search_word_score(document text, term text)
RETURNS real LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT COALESCE(MAX(CASE
 WHEN word = term THEN 1.0
 WHEN public.product_search_stem(word) = public.product_search_stem(term) THEN 0.85
 WHEN length(term) >= 4 AND starts_with(word,term) THEN 0.7
 WHEN length(term) >= 5 AND length(word) >= 5 AND abs(length(word)-length(term)) <= 2
 AND (public.similarity(word,term) >= 0.55 OR (
   length(public.product_search_stem(word)) >= 6
   AND length(public.product_search_stem(term)) >= 6
   AND left(word,3) = left(term,3)
   AND public.similarity(public.product_search_stem(word),public.product_search_stem(term)) >= 0.55
 )) THEN 0.5
 ELSE 0 END),0)::real
 FROM unnest(public.product_search_tokens(document)) word;
$$;

CREATE OR REPLACE FUNCTION public.search_products(
  q text DEFAULT NULL,
  cat text DEFAULT NULL,
  min_price numeric DEFAULT NULL,
  max_price numeric DEFAULT NULL,
  sort_by text DEFAULT 'relevance',
  min_seller_rating numeric DEFAULT NULL,
  free_only boolean DEFAULT false,
  tradable_only boolean DEFAULT false,
  min_downloads integer DEFAULT NULL
)
RETURNS TABLE(
  id uuid, title text, price numeric, currency text, preview_url text,
  is_tradable boolean, downloads_count integer, seller_id uuid,
  custom_category text, category_name text, category_icon text, category_slug text,
  score real
)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  WITH base AS (
    SELECT
      p.id, p.title, p.price, p.currency, p.preview_url, p.is_tradable, p.downloads_count,
      p.seller_id, p.custom_category, c.name AS category_name, c.icon AS category_icon,
      c.slug AS category_slug, p.created_at,
      COALESCE((SELECT SUM(
        10 * public.product_search_word_score(p.title,t)
        + 6 * public.product_search_word_score(array_to_string(p.tags,' '),t)
        + 5 * public.product_search_word_score(p.custom_category,t)
        + 4 * public.product_search_word_score(c.name,t)
        + 2 * public.product_search_word_score(p.description,t)
      ) FROM unnest(public.product_search_tokens(q)) t),0)::real AS score,
      (SELECT AVG(r.rating)::numeric FROM public.reviews r WHERE r.seller_id = p.seller_id) AS seller_rating
    FROM public.products p
    LEFT JOIN public.categories c ON c.id = p.category_id
    WHERE p.status = 'published'::product_status
      AND (cat IS NULL OR c.slug = cat)
      AND (min_price IS NULL OR p.price >= min_price)
      AND (max_price IS NULL OR p.price <= max_price)
      AND (NOT COALESCE(free_only,false) OR p.price = 0)
      AND (NOT COALESCE(tradable_only,false) OR p.is_tradable IS TRUE)
      AND (min_downloads IS NULL OR COALESCE(p.downloads_count,0) >= min_downloads)
      AND NOT EXISTS (
        SELECT 1 FROM unnest(public.product_search_tokens(q)) t
        WHERE public.product_search_word_score(concat_ws(' ',p.title,p.description,
          p.custom_category,c.name,array_to_string(p.tags,' ')),t) = 0
      )
  )
  SELECT id, title, price, currency, preview_url, is_tradable, downloads_count, seller_id,
         custom_category, category_name, category_icon, category_slug, score
  FROM base
  WHERE min_seller_rating IS NULL OR COALESCE(seller_rating, 0) >= min_seller_rating
  ORDER BY
    CASE WHEN sort_by = 'price_asc' THEN price END ASC NULLS LAST,
    CASE WHEN sort_by = 'price_desc' THEN price END DESC NULLS LAST,
    CASE WHEN sort_by IN ('downloads','popular') THEN downloads_count END DESC NULLS LAST,
    CASE WHEN sort_by = 'newest' THEN created_at END DESC NULLS LAST,
    CASE WHEN sort_by = 'rating' THEN seller_rating END DESC NULLS LAST,
    score DESC, downloads_count DESC, created_at DESC, id ASC
  LIMIT 240;
$function$;

REVOKE ALL ON FUNCTION public.search_products(text, text, numeric, numeric, text, numeric, boolean, boolean, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_products(text, text, numeric, numeric, text, numeric, boolean, boolean, integer) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.product_search_tokens(text), public.product_search_stem(text), public.product_search_word_score(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.product_search_tokens(text), public.product_search_stem(text), public.product_search_word_score(text,text) TO anon, authenticated, service_role;
