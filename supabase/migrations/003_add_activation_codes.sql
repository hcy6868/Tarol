CREATE TABLE IF NOT EXISTS activation_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  tier TEXT NOT NULL CHECK (tier IN ('pro', 'max')),
  duration_days INTEGER NOT NULL DEFAULT 30 CHECK (duration_days > 0),
  max_redemptions INTEGER NOT NULL DEFAULT 1 CHECK (max_redemptions > 0),
  redeemed_count INTEGER NOT NULL DEFAULT 0 CHECK (redeemed_count >= 0),
  expires_at TIMESTAMPTZ,
  note TEXT,
  disabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activation_code_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id UUID NOT NULL REFERENCES activation_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('pro', 'max')),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (code_id, user_id)
);

CREATE INDEX IF NOT EXISTS activation_codes_code_idx ON activation_codes(code);
CREATE INDEX IF NOT EXISTS activation_code_redemptions_user_id_idx ON activation_code_redemptions(user_id);

ALTER TABLE activation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE activation_code_redemptions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION redeem_activation_code(p_code TEXT, p_user_id UUID)
RETURNS TABLE(success BOOLEAN, error TEXT, tier TEXT, expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_code TEXT;
  code_row activation_codes%ROWTYPE;
  current_membership RECORD;
  effective_tier TEXT;
  base_time TIMESTAMPTZ;
  new_expires_at TIMESTAMPTZ;
BEGIN
  normalized_code := UPPER(REGEXP_REPLACE(TRIM(COALESCE(p_code, '')), '[^A-Za-z0-9]', '', 'g'));

  IF normalized_code = '' THEN
    RETURN QUERY SELECT FALSE, '请输入兑换码', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  SELECT * INTO code_row
  FROM activation_codes
  WHERE code = normalized_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, '兑换码不存在', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF code_row.disabled THEN
    RETURN QUERY SELECT FALSE, '兑换码已停用', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF code_row.expires_at IS NOT NULL AND code_row.expires_at < NOW() THEN
    RETURN QUERY SELECT FALSE, '兑换码已过期', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF code_row.redeemed_count >= code_row.max_redemptions THEN
    RETURN QUERY SELECT FALSE, '兑换码已被使用', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM activation_code_redemptions
    WHERE code_id = code_row.id AND user_id = p_user_id
  ) THEN
    RETURN QUERY SELECT FALSE, '你已经使用过这个兑换码', NULL::TEXT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  SELECT m.status, m.tier, m.expires_at INTO current_membership
  FROM memberships AS m
  WHERE m.user_id = p_user_id;

  effective_tier := code_row.tier;
  IF current_membership.status = 'active' AND current_membership.tier = 'max' AND code_row.tier = 'pro' THEN
    effective_tier := 'max';
  END IF;

  IF current_membership.status = 'active'
    AND current_membership.expires_at IS NOT NULL
    AND current_membership.expires_at > NOW()
  THEN
    base_time := current_membership.expires_at;
  ELSE
    base_time := NOW();
  END IF;

  new_expires_at := base_time + (code_row.duration_days || ' days')::INTERVAL;

  INSERT INTO activation_code_redemptions (code_id, user_id, tier)
  VALUES (code_row.id, p_user_id, code_row.tier);

  UPDATE activation_codes
  SET redeemed_count = redeemed_count + 1,
      updated_at = NOW()
  WHERE id = code_row.id;

  INSERT INTO memberships (user_id, order_no, status, tier, expires_at, updated_at)
  VALUES (p_user_id, 'code:' || code_row.code, 'active', effective_tier, new_expires_at, NOW())
  ON CONFLICT (user_id)
  DO UPDATE SET
    order_no = EXCLUDED.order_no,
    status = 'active',
    tier = EXCLUDED.tier,
    expires_at = EXCLUDED.expires_at,
    updated_at = NOW();

  RETURN QUERY SELECT TRUE, NULL::TEXT, effective_tier, new_expires_at;
END;
$$;
