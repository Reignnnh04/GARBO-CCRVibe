-- ============================================================================
-- GARBO — daily_operations status system (per-day route status)
-- Safe to re-run: uses IF NOT EXISTS / conditional alters where possible.
-- Migrates enum → TEXT with check constraint; adds public read RLS.
-- ============================================================================

-- ── 1. Ensure table exists (minimal columns; alters below fill gaps) ─────────
CREATE TABLE IF NOT EXISTS public.daily_operations (
  id               UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  schedule_id      UUID        NOT NULL,
  sitio_id         UUID        NOT NULL,
  operation_date   DATE        NOT NULL,
  status           TEXT        NOT NULL DEFAULT 'Pending',
  notes            TEXT,
  updated_by       UUID,
  updated_at       TIMESTAMPTZ,
  fuel_consumed_l  FLOAT,
  waste_volume_kg  FLOAT
);

-- ── 2. Foreign keys (skip if already present) ─────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'daily_operations_schedule_id_fkey'
  ) THEN
    ALTER TABLE public.daily_operations
      ADD CONSTRAINT daily_operations_schedule_id_fkey
      FOREIGN KEY (schedule_id) REFERENCES public.master_schedules(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'daily_operations_sitio_id_fkey'
  ) THEN
    ALTER TABLE public.daily_operations
      ADD CONSTRAINT daily_operations_sitio_id_fkey
      FOREIGN KEY (sitio_id) REFERENCES public.sitios(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'daily_operations_updated_by_fkey'
  ) THEN
    ALTER TABLE public.daily_operations
      ADD CONSTRAINT daily_operations_updated_by_fkey
      FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ── 3. Migrate status column: enum → TEXT + new values ───────────────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'daily_operations'
      AND column_name  = 'status'
      AND udt_name     = 'operation_status_enum'
  ) THEN
    ALTER TABLE public.daily_operations
      ALTER COLUMN status TYPE TEXT
      USING (
        CASE status::TEXT
          WHEN 'Missed' THEN 'Cancelled'
          ELSE status::TEXT
        END
      );
  END IF;
END $$;

-- Ensure status is TEXT (no-op if already TEXT)
ALTER TABLE public.daily_operations
  ALTER COLUMN status SET DEFAULT 'Pending';

-- Drop old check if re-running
ALTER TABLE public.daily_operations
  DROP CONSTRAINT IF EXISTS daily_operations_status_check;

ALTER TABLE public.daily_operations
  ADD CONSTRAINT daily_operations_status_check
  CHECK (status IN ('Pending', 'Ongoing', 'Delayed', 'Cancelled', 'Completed'));

-- Map any legacy values
UPDATE public.daily_operations SET status = 'Cancelled' WHERE status = 'Missed';

-- ── 4. Unique constraint: one status per route per day ──────────────────────
ALTER TABLE public.daily_operations
  DROP CONSTRAINT IF EXISTS uq_daily_ops_schedule_date;

ALTER TABLE public.daily_operations
  ADD CONSTRAINT uq_daily_ops_schedule_date
  UNIQUE (schedule_id, operation_date);

-- ── 5. Indexes ────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_ops_date   ON public.daily_operations(operation_date);
CREATE INDEX IF NOT EXISTS idx_ops_status ON public.daily_operations(status);
CREATE INDEX IF NOT EXISTS idx_ops_sitio  ON public.daily_operations(sitio_id);

-- ── 6. Drop legacy enum type if unused ────────────────────────────────────────
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'operation_status_enum') THEN
    DROP TYPE public.operation_status_enum;
  END IF;
EXCEPTION
  WHEN dependent_objects_still_exist THEN NULL;
END $$;

-- ── 7. RLS ────────────────────────────────────────────────────────────────────
ALTER TABLE public.daily_operations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ops: authenticated read"  ON public.daily_operations;
DROP POLICY IF EXISTS "ops: authenticated write" ON public.daily_operations;
DROP POLICY IF EXISTS "ops: public read"         ON public.daily_operations;

CREATE POLICY "ops: authenticated read" ON public.daily_operations
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "ops: authenticated write" ON public.daily_operations
  FOR ALL USING (auth.role() = 'authenticated');

-- Residents / public feed (anon key)
CREATE POLICY "ops: public read" ON public.daily_operations
  FOR SELECT USING (true);

-- ── 8. Refresh daily_summary view ─────────────────────────────────────────────
CREATE OR REPLACE VIEW public.daily_summary AS
SELECT
  operation_date,
  COUNT(*)                                               AS total_routes,
  COUNT(*) FILTER (WHERE status = 'Completed')           AS completed,
  COUNT(*) FILTER (WHERE status = 'Ongoing')             AS ongoing,
  COUNT(*) FILTER (WHERE status = 'Delayed')             AS delayed,
  COUNT(*) FILTER (WHERE status = 'Cancelled')           AS cancelled,
  COUNT(*) FILTER (WHERE status = 'Pending')             AS pending,
  ROUND(
    COUNT(*) FILTER (WHERE status = 'Completed')::NUMERIC
    / NULLIF(COUNT(*), 0) * 100, 1
  )                                                      AS completion_rate,
  COALESCE(SUM(waste_volume_kg), 0)                      AS total_waste_kg,
  COALESCE(SUM(fuel_consumed_l), 0)                      AS total_fuel_l
FROM public.daily_operations
GROUP BY operation_date
ORDER BY operation_date DESC;
