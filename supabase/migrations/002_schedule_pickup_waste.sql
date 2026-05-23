-- Add pickup time window and waste categories to master_schedules

ALTER TABLE public.master_schedules
  ADD COLUMN IF NOT EXISTS pickup_time_start TIME,
  ADD COLUMN IF NOT EXISTS pickup_time_end   TIME,
  ADD COLUMN IF NOT EXISTS waste_categories  TEXT[] NOT NULL DEFAULT '{}';
