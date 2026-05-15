CREATE TABLE IF NOT EXISTS payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('pro', 'max')),
  base_amount_cents INTEGER NOT NULL CHECK (base_amount_cents > 0),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  payment_method TEXT NOT NULL DEFAULT 'smsforwarder',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'activation_failed', 'cancelled')),
  notify_payload JSONB,
  matched_text TEXT,
  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payment_orders_user_id_idx ON payment_orders(user_id);
CREATE INDEX IF NOT EXISTS payment_orders_pending_amount_idx
  ON payment_orders(amount_cents, expires_at)
  WHERE status = 'pending';

ALTER TABLE payment_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read their own payment orders" ON payment_orders;
CREATE POLICY "Users can read their own payment orders"
  ON payment_orders
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create their own payment orders" ON payment_orders;
CREATE POLICY "Users can create their own payment orders"
  ON payment_orders
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);
