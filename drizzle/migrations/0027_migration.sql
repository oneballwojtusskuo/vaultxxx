-- The public creator view is owned by a role that bypasses RLS, so it must be read-only.
REVOKE ALL ON public.public_creator_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_creator_profiles TO anon, authenticated;

-- Signed-out visitors never write directly to any table.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM authenticated;

-- Tables written only by the server or by triggers.
REVOKE INSERT, UPDATE, DELETE ON
  public.affiliate_payouts, public.categories, public.dac7_reports,
  public.dispute_messages, public.dispute_threads, public.launch_creators,
  public.product_price_history, public.stripe_connect_accounts,
  public.transaction_audit_logs
FROM authenticated;

-- Future tables and views do not become writable by default.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM authenticated;