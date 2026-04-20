-- =============================================================================
-- 0003_triggers.sql — Triggers and stored procedures
-- =============================================================================
-- HOW TO APPLY:
--   Paste EACH section separately into Supabase Dashboard → SQL Editor.
--   There are 3 sections below — run them one at a time.
-- =============================================================================

-- =============================================================================
-- SECTION 1: handle_new_user trigger function
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $func$
DECLARE
  v_roastery_id uuid;
BEGIN
  v_roastery_id := (NEW.raw_user_meta_data->>'roastery_id')::uuid;

  IF v_roastery_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.profiles (id, roastery_id, email, role)
  VALUES (
    NEW.id,
    v_roastery_id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'pending')
  );

  RETURN NEW;
EXCEPTION WHEN others THEN
  RAISE WARNING 'handle_new_user failed for user %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$func$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- =============================================================================
-- SECTION 2: submit_roast_with_inventory RPC
-- =============================================================================

CREATE OR REPLACE FUNCTION public.submit_roast_with_inventory(
  p_roastery_id          UUID,
  p_roaster_id           UUID,
  p_lot_id               UUID,
  p_date                 DATE,
  p_coffee_origin        TEXT,
  p_processing_method    TEXT,
  p_green_weight_kg      NUMERIC,
  p_roaster_used         TEXT,
  p_charge_temp_c        NUMERIC,
  p_turning_point_min    NUMERIC,
  p_first_crack_min      NUMERIC,
  p_drop_time_min        NUMERIC,
  p_drop_temp_c          NUMERIC,
  p_final_bean_weight_kg NUMERIC,
  p_notes                TEXT DEFAULT NULL,
  p_flavor_notes         TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $func$
DECLARE
  v_roast_id UUID;
BEGIN
  -- Deduct stock atomically. The WHERE clause enforces both existence
  -- and sufficient stock in one statement — no SELECT INTO needed.
  UPDATE public.inventory_lots
     SET current_weight_kg = current_weight_kg - p_green_weight_kg
   WHERE id = p_lot_id
     AND roastery_id = p_roastery_id
     AND current_weight_kg >= p_green_weight_kg;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient stock or lot not found (lot_id: %)', p_lot_id;
  END IF;

  INSERT INTO public.roast_records (
    roastery_id, roaster_id, lot_id, date, coffee_origin, processing_method,
    green_weight_kg, roaster_used, charge_temp_c, turning_point_min,
    first_crack_min, drop_time_min, drop_temp_c, final_bean_weight_kg,
    notes, flavor_notes
  ) VALUES (
    p_roastery_id, p_roaster_id, p_lot_id, p_date, p_coffee_origin, p_processing_method,
    p_green_weight_kg, p_roaster_used, p_charge_temp_c, p_turning_point_min,
    p_first_crack_min, p_drop_time_min, p_drop_temp_c, p_final_bean_weight_kg,
    p_notes, p_flavor_notes
  )
  RETURNING id INTO v_roast_id;

  INSERT INTO public.checkpoint_data (
    roast_record_id, roastery_id, charge_temp_c, turning_point_min,
    first_crack_min, drop_time_min, drop_temp_c
  ) VALUES (
    v_roast_id, p_roastery_id, p_charge_temp_c, p_turning_point_min,
    p_first_crack_min, p_drop_time_min, p_drop_temp_c
  );

  INSERT INTO public.stock_movements (
    lot_id, roastery_id, delta_kg, reason, source, roast_record_id, created_by
  ) VALUES (
    p_lot_id, p_roastery_id, -p_green_weight_kg,
    'Deducted for roast batch', 'roast', v_roast_id, p_roaster_id
  );

  RETURN v_roast_id;
END;
$func$;
