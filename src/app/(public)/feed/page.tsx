import { createClient } from "@supabase/supabase-js";
import PublicFeedClient from "./PublicFeedClient";
import { todayISO } from "@/lib/utils/date";

// Uses the public anon key — safe for server-side public reads
function createPublicSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export default async function FeedPage() {
  const supabase = createPublicSupabase();

  const today = todayISO();

  const [{ data: schedules }, { data: announcements }, { data: todayOps }] =
    await Promise.all([
    supabase
      .from("master_schedules")
      .select("*, sitio:sitios(id, name)")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("daily_operations")
      .select("id, schedule_id, status, notes, operation_date")
      .eq("operation_date", today),
  ]);

  // Shape the data as a flat array with `type` discriminators
  // so usePublicRealtime can filter and update it by type
  const initialData = [
    ...(schedules     ?? []).map((s) => ({ ...s, type: "schedule"     as const })),
    ...(announcements ?? []).map((a) => ({ ...a, type: "announcement" as const })),
  ];

  return (
    <PublicFeedClient
      initialData={initialData}
      initialTodayOps={todayOps ?? []}
    />
  );
}