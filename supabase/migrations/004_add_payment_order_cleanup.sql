CREATE OR REPLACE FUNCTION cleanup_payment_orders()
RETURNS TABLE(expired_count INTEGER, deleted_count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  marked_expired INTEGER;
  deleted_old INTEGER;
BEGIN
  UPDATE payment_orders
  SET status = 'expired',
      updated_at = NOW()
  WHERE status = 'pending'
    AND expires_at < NOW();

  GET DIAGNOSTICS marked_expired = ROW_COUNT;

  DELETE FROM payment_orders
  WHERE status IN ('expired', 'cancelled', 'activation_failed')
    AND created_at < NOW() - INTERVAL '7 days';

  GET DIAGNOSTICS deleted_old = ROW_COUNT;

  RETURN QUERY SELECT marked_expired, deleted_old;
END;
$$;

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

SELECT cron.unschedule(jobname)
FROM cron.job
WHERE jobname = 'weekly-payment-order-cleanup';

SELECT cron.schedule(
  'weekly-payment-order-cleanup',
  '0 4 * * 1',
  $$SELECT * FROM public.cleanup_payment_orders();$$
);
