-- =============================================================================
-- 0002_rls.sql — Row Level Security policies
-- =============================================================================
-- HOW TO APPLY:
--   Run AFTER 0001_init.sql in Supabase Dashboard → SQL Editor
--   Safe to re-run: DROP POLICY IF EXISTS precedes every CREATE POLICY
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER so they bypass RLS on profiles table)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.get_user_roastery_id()
RETURNS uuid AS $$
  SELECT roastery_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

-- ---------------------------------------------------------------------------
-- roasteries
-- ---------------------------------------------------------------------------
ALTER TABLE public.roasteries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roasteries_select"       ON public.roasteries;
DROP POLICY IF EXISTS "roasteries_insert_admin" ON public.roasteries;
DROP POLICY IF EXISTS "roasteries_update_admin" ON public.roasteries;

CREATE POLICY "roasteries_select" ON public.roasteries
  FOR SELECT TO authenticated
  USING (id = public.get_user_roastery_id());

CREATE POLICY "roasteries_insert_admin" ON public.roasteries
  FOR INSERT TO authenticated
  WITH CHECK (public.get_user_role() = 'admin');

CREATE POLICY "roasteries_update_admin" ON public.roasteries
  FOR UPDATE TO authenticated
  USING (id = public.get_user_roastery_id() AND public.get_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own"    ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"    ON public.profiles;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.get_user_role() = 'admin'
    AND roastery_id = public.get_user_roastery_id()
  );

CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    public.get_user_role() = 'admin'
    AND roastery_id = public.get_user_roastery_id()
  )
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
  );

-- Users update their own non-sensitive fields (full_name only).
-- WITH CHECK prevents self-elevation: role and roastery_id must not change.
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND roastery_id = (SELECT roastery_id FROM public.profiles WHERE id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- inventory_lots
-- head_roaster=view, warehouse_manager=full, sales_person=view, taster=none, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.inventory_lots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inventory_lots_select" ON public.inventory_lots;
DROP POLICY IF EXISTS "inventory_lots_insert" ON public.inventory_lots;
DROP POLICY IF EXISTS "inventory_lots_update" ON public.inventory_lots;
DROP POLICY IF EXISTS "inventory_lots_delete" ON public.inventory_lots;

CREATE POLICY "inventory_lots_select" ON public.inventory_lots
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','warehouse_manager','sales_person','admin')
  );

CREATE POLICY "inventory_lots_insert" ON public.inventory_lots
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('warehouse_manager','admin')
  );

CREATE POLICY "inventory_lots_update" ON public.inventory_lots
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('warehouse_manager','admin')
  );

CREATE POLICY "inventory_lots_delete" ON public.inventory_lots
  FOR DELETE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() = 'admin'
  );

-- ---------------------------------------------------------------------------
-- roast_records
-- head_roaster=full, warehouse_manager=view, sales_person=none, taster=view, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.roast_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roast_records_select" ON public.roast_records;
DROP POLICY IF EXISTS "roast_records_insert" ON public.roast_records;
DROP POLICY IF EXISTS "roast_records_update" ON public.roast_records;
DROP POLICY IF EXISTS "roast_records_delete" ON public.roast_records;

CREATE POLICY "roast_records_select" ON public.roast_records
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','warehouse_manager','taster','admin')
  );

CREATE POLICY "roast_records_insert" ON public.roast_records
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','admin')
  );

CREATE POLICY "roast_records_update" ON public.roast_records
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','admin')
  );

CREATE POLICY "roast_records_delete" ON public.roast_records
  FOR DELETE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() = 'admin'
  );

-- ---------------------------------------------------------------------------
-- checkpoint_data — same access as roast_records
-- ---------------------------------------------------------------------------
ALTER TABLE public.checkpoint_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "checkpoint_data_select" ON public.checkpoint_data;
DROP POLICY IF EXISTS "checkpoint_data_insert" ON public.checkpoint_data;
DROP POLICY IF EXISTS "checkpoint_data_update" ON public.checkpoint_data;

CREATE POLICY "checkpoint_data_select" ON public.checkpoint_data
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','warehouse_manager','taster','admin')
  );

CREATE POLICY "checkpoint_data_insert" ON public.checkpoint_data
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','admin')
  );

CREATE POLICY "checkpoint_data_update" ON public.checkpoint_data
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','admin')
  );

-- ---------------------------------------------------------------------------
-- stock_movements
-- head_roaster=view, warehouse_manager=full, sales_person=view, taster=none, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "stock_movements_select" ON public.stock_movements;
DROP POLICY IF EXISTS "stock_movements_insert" ON public.stock_movements;

CREATE POLICY "stock_movements_select" ON public.stock_movements
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','warehouse_manager','sales_person','admin')
  );

CREATE POLICY "stock_movements_insert" ON public.stock_movements
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('warehouse_manager','admin')
  );

-- stock_movements are immutable — no UPDATE/DELETE

-- ---------------------------------------------------------------------------
-- cupping_sessions
-- head_roaster=view, warehouse_manager=none, sales_person=view, taster=full, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.cupping_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cupping_sessions_select" ON public.cupping_sessions;
DROP POLICY IF EXISTS "cupping_sessions_insert" ON public.cupping_sessions;
DROP POLICY IF EXISTS "cupping_sessions_update" ON public.cupping_sessions;
DROP POLICY IF EXISTS "cupping_sessions_delete" ON public.cupping_sessions;

CREATE POLICY "cupping_sessions_select" ON public.cupping_sessions
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('head_roaster','sales_person','taster','admin')
  );

CREATE POLICY "cupping_sessions_insert" ON public.cupping_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('taster','admin')
  );

CREATE POLICY "cupping_sessions_update" ON public.cupping_sessions
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('taster','admin')
  );

CREATE POLICY "cupping_sessions_delete" ON public.cupping_sessions
  FOR DELETE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() = 'admin'
  );

-- ---------------------------------------------------------------------------
-- cupping_scores — follows cupping_sessions access
-- ---------------------------------------------------------------------------
ALTER TABLE public.cupping_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cupping_scores_select" ON public.cupping_scores;
DROP POLICY IF EXISTS "cupping_scores_insert" ON public.cupping_scores;
DROP POLICY IF EXISTS "cupping_scores_update" ON public.cupping_scores;

CREATE POLICY "cupping_scores_select" ON public.cupping_scores
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.cupping_sessions cs
      WHERE cs.id = cupping_scores.session_id
        AND cs.roastery_id = public.get_user_roastery_id()
        AND public.get_user_role() IN ('head_roaster','sales_person','taster','admin')
    )
  );

CREATE POLICY "cupping_scores_insert" ON public.cupping_scores
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cupping_sessions cs
      WHERE cs.id = cupping_scores.session_id
        AND cs.roastery_id = public.get_user_roastery_id()
        AND public.get_user_role() IN ('taster','admin')
    )
  );

CREATE POLICY "cupping_scores_update" ON public.cupping_scores
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.cupping_sessions cs
      WHERE cs.id = cupping_scores.session_id
        AND cs.roastery_id = public.get_user_roastery_id()
        AND public.get_user_role() IN ('taster','admin')
    )
  );

-- ---------------------------------------------------------------------------
-- orders
-- head_roaster=none, warehouse_manager=view, sales_person=full, taster=none, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_select" ON public.orders;
DROP POLICY IF EXISTS "orders_insert" ON public.orders;
DROP POLICY IF EXISTS "orders_update" ON public.orders;
DROP POLICY IF EXISTS "orders_delete" ON public.orders;

CREATE POLICY "orders_select" ON public.orders
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('warehouse_manager','sales_person','admin')
  );

CREATE POLICY "orders_insert" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('sales_person','admin')
  );

CREATE POLICY "orders_update" ON public.orders
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('sales_person','admin')
  );

CREATE POLICY "orders_delete" ON public.orders
  FOR DELETE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() = 'admin'
  );

-- ---------------------------------------------------------------------------
-- order_status_events — immutable audit log
-- warehouse_manager=view, sales_person=full, admin=full
-- ---------------------------------------------------------------------------
ALTER TABLE public.order_status_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_status_events_select" ON public.order_status_events;
DROP POLICY IF EXISTS "order_status_events_insert" ON public.order_status_events;

CREATE POLICY "order_status_events_select" ON public.order_status_events
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('warehouse_manager','sales_person','admin')
  );

CREATE POLICY "order_status_events_insert" ON public.order_status_events
  FOR INSERT TO authenticated
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND public.get_user_role() IN ('sales_person','admin')
  );

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select"          ON public.notifications;
DROP POLICY IF EXISTS "notifications_update_read_at"  ON public.notifications;

CREATE POLICY "notifications_select" ON public.notifications
  FOR SELECT TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND recipient_role = public.get_user_role()
  );

CREATE POLICY "notifications_update_read_at" ON public.notifications
  FOR UPDATE TO authenticated
  USING (
    roastery_id = public.get_user_roastery_id()
    AND recipient_role = public.get_user_role()
  )
  WITH CHECK (
    roastery_id = public.get_user_roastery_id()
    AND recipient_role = public.get_user_role()
  );
