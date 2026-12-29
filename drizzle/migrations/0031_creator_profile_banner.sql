ALTER TABLE public.profiles ADD COLUMN banner_url text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_banner_own_image CHECK (banner_url IS NULL OR (length(banner_url) <= 2048 AND banner_url LIKE 'https://vaclvpxspkankuqjegvy.supabase.co/storage/v1/object/public/avatars/' || id::text || '/%' AND banner_url NOT LIKE '%..%'));
GRANT SELECT (banner_url), UPDATE (banner_url) ON public.profiles TO authenticated;
CREATE OR REPLACE VIEW public.public_creator_profiles WITH (security_barrier = true) AS SELECT id,username,display_name,avatar_url,bio,is_verified_seller,created_at,banner_url FROM public.profiles WHERE is_banned = false;
REVOKE ALL ON public.public_creator_profiles FROM anon, authenticated;
GRANT SELECT ON public.public_creator_profiles TO anon, authenticated;
COMMENT ON COLUMN public.profiles.banner_url IS 'Optional public creator banner uploaded under the profile owner in avatars; NULL uses the product-cover collage.';