-- =============================================================================
-- 0001_init.sql — Coffee Roastery Platform: Initial Schema
-- =============================================================================
-- HOW TO APPLY:
--   1. Go to your Supabase project: https://lzmqmmlxhuqhhepehvdq.supabase.co
--   2. Open: Database → SQL Editor → New query
--   3. Paste this entire file and click "Run"
--   4. Apply migrations in order: 0001_init → 0002_rls → 0003_triggers
-- =============================================================================

-- ---------------------------------------------------------------------------
-- roasteries
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roasteries (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- profiles (mirrors auth.users 1:1)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id             UUID        PRIMARY KEY,  -- equals auth.users.id
  roastery_id    UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  email          TEXT        NOT NULL,
  full_name      TEXT,
  role           TEXT        NOT NULL CHECK (role IN (
                               'head_roaster',
                               'warehouse_manager',
                               'sales_person',
                               'taster',
                               'admin',
                               'pending'           -- transient: invite accepted but role not yet assigned
                             )),
  deactivated_at TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- inventory_lots
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_lots (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  roastery_id             UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  origin                  TEXT        NOT NULL,
  farm_producer           TEXT,
  processing_method       TEXT        NOT NULL,
  purchase_date           DATE        NOT NULL,
  bag_count               INT         NOT NULL CHECK (bag_count > 0),
  weight_per_bag_kg       NUMERIC     NOT NULL CHECK (weight_per_bag_kg > 0),
  initial_total_weight_kg NUMERIC     NOT NULL CHECK (initial_total_weight_kg > 0),
  current_weight_kg       NUMERIC     NOT NULL CHECK (current_weight_kg >= 0),
  low_stock_threshold_kg  NUMERIC     NOT NULL DEFAULT 100 CHECK (low_stock_threshold_kg >= 0),
  archived_at             TIMESTAMPTZ,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- roast_records
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roast_records (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  roastery_id          UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  roaster_id           UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  lot_id               UUID        NOT NULL REFERENCES public.inventory_lots(id) ON DELETE RESTRICT,
  date                 DATE        NOT NULL,
  coffee_origin        TEXT        NOT NULL,
  processing_method    TEXT        NOT NULL,
  green_weight_kg      NUMERIC     NOT NULL CHECK (green_weight_kg > 0),
  roaster_used         TEXT        NOT NULL,
  charge_temp_c        NUMERIC     NOT NULL CHECK (charge_temp_c >= 0),
  turning_point_min    NUMERIC     NOT NULL CHECK (turning_point_min >= 0),
  first_crack_min      NUMERIC     NOT NULL CHECK (first_crack_min >= 0),
  drop_time_min        NUMERIC     NOT NULL CHECK (drop_time_min >= 0),
  drop_temp_c          NUMERIC     NOT NULL CHECK (drop_temp_c >= 0),
  final_bean_weight_kg NUMERIC     NOT NULL CHECK (final_bean_weight_kg > 0),
  notes                TEXT,
  flavor_notes         TEXT,
  archived_at          TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- checkpoint_data  (one row per roast_record — chart data)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.checkpoint_data (
  id               UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  roast_record_id  UUID    NOT NULL UNIQUE REFERENCES public.roast_records(id) ON DELETE CASCADE,
  roastery_id      UUID    NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  charge_temp_c    NUMERIC NOT NULL,
  turning_point_min NUMERIC NOT NULL,
  first_crack_min  NUMERIC NOT NULL,
  drop_time_min    NUMERIC NOT NULL,
  drop_temp_c      NUMERIC NOT NULL
);

-- ---------------------------------------------------------------------------
-- stock_movements
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_id         UUID        NOT NULL REFERENCES public.inventory_lots(id) ON DELETE RESTRICT,
  roastery_id    UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  delta_kg       NUMERIC     NOT NULL CHECK (delta_kg <> 0),
  reason         TEXT        NOT NULL,
  source         TEXT        NOT NULL CHECK (source IN ('roast', 'manual', 'initial')),
  roast_record_id UUID       REFERENCES public.roast_records(id) ON DELETE SET NULL,
  created_by     UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- cupping_sessions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cupping_sessions (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  roastery_id     UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  roast_record_id UUID        NOT NULL REFERENCES public.roast_records(id) ON DELETE RESTRICT,
  taster_id       UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  session_date    DATE        NOT NULL,
  tasting_notes   TEXT,
  archived_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- cupping_scores  (one row per session — SCA 10 attributes)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cupping_scores (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID NOT NULL UNIQUE REFERENCES public.cupping_sessions(id) ON DELETE CASCADE,
  fragrance_aroma INT  NOT NULL CHECK (fragrance_aroma BETWEEN 1 AND 10),
  flavor          INT  NOT NULL CHECK (flavor          BETWEEN 1 AND 10),
  aftertaste      INT  NOT NULL CHECK (aftertaste      BETWEEN 1 AND 10),
  acidity         INT  NOT NULL CHECK (acidity         BETWEEN 1 AND 10),
  body            INT  NOT NULL CHECK (body            BETWEEN 1 AND 10),
  balance         INT  NOT NULL CHECK (balance         BETWEEN 1 AND 10),
  sweetness       INT  NOT NULL CHECK (sweetness       BETWEEN 1 AND 10),
  clean_cup       INT  NOT NULL CHECK (clean_cup       BETWEEN 1 AND 10),
  uniformity      INT  NOT NULL CHECK (uniformity      BETWEEN 1 AND 10),
  overall         INT  NOT NULL CHECK (overall         BETWEEN 1 AND 10)
);

-- ---------------------------------------------------------------------------
-- orders
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  roastery_id     UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  customer_name   TEXT        NOT NULL,
  lot_id          UUID        NOT NULL REFERENCES public.inventory_lots(id) ON DELETE RESTRICT,
  quantity_bags   INT         CHECK (quantity_bags > 0),
  quantity_kg     NUMERIC     CHECK (quantity_kg > 0),
  due_date        DATE        NOT NULL,
  current_status  TEXT        NOT NULL DEFAULT 'pending'
                              CHECK (current_status IN ('pending','in_production','ready','delivered')),
  notes           TEXT,
  created_by      UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  archived_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- at least one quantity field must be set
  CONSTRAINT orders_quantity_check CHECK (quantity_bags IS NOT NULL OR quantity_kg IS NOT NULL)
);

-- ---------------------------------------------------------------------------
-- order_status_events  (audit log of every Kanban move)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_status_events (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID        NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  roastery_id UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  from_status TEXT        CHECK (from_status IN ('pending','in_production','ready','delivered')),
  to_status   TEXT        NOT NULL CHECK (to_status IN ('pending','in_production','ready','delivered')),
  changed_by  UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  roastery_id    UUID        NOT NULL REFERENCES public.roasteries(id) ON DELETE RESTRICT,
  recipient_role TEXT        NOT NULL CHECK (recipient_role IN (
                               'head_roaster','warehouse_manager','sales_person','taster','admin'
                             )),
  message        TEXT        NOT NULL,
  order_id       UUID        REFERENCES public.orders(id) ON DELETE SET NULL,
  read_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Indexes for common query patterns
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_roastery       ON public.profiles(roastery_id);
CREATE INDEX IF NOT EXISTS idx_inventory_lots_roastery ON public.inventory_lots(roastery_id);
CREATE INDEX IF NOT EXISTS idx_roast_records_roastery  ON public.roast_records(roastery_id);
CREATE INDEX IF NOT EXISTS idx_roast_records_lot       ON public.roast_records(lot_id);
CREATE INDEX IF NOT EXISTS idx_roast_records_date      ON public.roast_records(date DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_lot     ON public.stock_movements(lot_id);
CREATE INDEX IF NOT EXISTS idx_cupping_sessions_roast  ON public.cupping_sessions(roast_record_id);
CREATE INDEX IF NOT EXISTS idx_orders_roastery         ON public.orders(roastery_id);
CREATE INDEX IF NOT EXISTS idx_orders_status           ON public.orders(current_status);
CREATE INDEX IF NOT EXISTS idx_notifications_role      ON public.notifications(roastery_id, recipient_role, read_at);
