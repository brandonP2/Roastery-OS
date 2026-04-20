-- =============================================================================
-- 0005_order_trigger.sql — Notify head_roasters on new order
-- =============================================================================
-- HOW TO APPLY:
--   Run AFTER 0001_init.sql → 0002_rls.sql → 0003_triggers.sql in Supabase
--   Dashboard → SQL Editor → New query. Paste and click "Run".
-- =============================================================================

-- ---------------------------------------------------------------------------
-- notify_head_roasters()
-- Fires AFTER INSERT ON orders.
-- Inserts one notification row per active head_roaster in the same roastery.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.notify_head_roasters()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_message TEXT;
BEGIN
  v_message := 'New order from ' || NEW.customer_name
    || ' — ' || NEW.quantity_kg::TEXT || ' kg by ' || TO_CHAR(NEW.due_date, 'YYYY-MM-DD');

  INSERT INTO public.notifications (roastery_id, recipient_role, message, order_id)
  SELECT
    NEW.roastery_id,
    'head_roaster',
    v_message,
    NEW.id
  FROM public.profiles p
  WHERE p.roastery_id = NEW.roastery_id
    AND p.role = 'head_roaster'
    AND p.deactivated_at IS NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_order_created ON public.orders;

CREATE TRIGGER on_order_created
  AFTER INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notify_head_roasters();
