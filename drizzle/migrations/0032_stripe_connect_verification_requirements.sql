ALTER TABLE public.stripe_connect_accounts
  ADD COLUMN IF NOT EXISTS requirements_status text
    CHECK (requirements_status IS NULL OR requirements_status IN ('currently_due', 'past_due')),
  ADD COLUMN IF NOT EXISTS requirements_deadline timestamptz,
  ADD COLUMN IF NOT EXISTS verification_notified_status text
    CHECK (verification_notified_status IS NULL OR verification_notified_status IN ('currently_due', 'past_due'));