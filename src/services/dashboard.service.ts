/**
 * GARBO — Dashboard Service
 * Server-side data fetching for the Home dashboard.
 * SDD §4.1.2 — Data Dashboard Grid: real-time KPI cards + operational overview.
 * SRS §3.4.1 — Dashboard must load in under 2 seconds.
 *
 * All functions accept a Supabase server client so they can be called from
 * Server Components without creating a new client on each call.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import type { DashboardKPIs, RecentActivity, OperationStatus } from "@/types/app.types";
import { getSchedules } from "@/services/schedules.service";
import { todayISO, currentMonthRange, daysAgoISO } from "@/lib/utils/date";

type DB = SupabaseClient<Database>;

// ─────────────────────────────────────────────────────────────────────────────
// KPI aggregation
// Runs parallel queries with Promise.all to stay under 2s budget.
// ─────────────────────────────────────────────────────────────────────────────
export async function getDashboardKPIs(supabase: DB): Promise<DashboardKPIs> {
  const today = todayISO();
  const { start: monthStart, end: monthEnd } = currentMonthRange();

  const [
    todayOpsResult,
    monthOpsResult,
    openIncidentsResult,
    announcementsResult,
    sitiosResult,
  ] = await Promise.all([
    // Today's operations
    supabase
      .from("daily_operations")
      .select("status")
      .eq("operation_date", today),

    // This month's resource totals
    supabase
      .from("daily_operations")
      .select("status, fuel_consumed_l, waste_volume_kg")
      .gte("operation_date", monthStart)
      .lte("operation_date", monthEnd),

    // Open incidents (last 7 days)
    supabase
      .from("incidents")
      .select("id", { count: "exact", head: true })
      .gte("incident_date", daysAgoISO(7)),

    // Active announcements
    supabase
      .from("announcements")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    // Active sitios deployed
    supabase
      .from("master_schedules")
      .select("sitio_id", { count: "exact", head: true })
      .eq("is_active", true),
  ]);

  // ── Today's stats ────────────────────────────────────────────────────────
  const todayOps   = todayOpsResult.data ?? [];
  const pending    = todayOps.filter((o) => o.status === "Pending").length;
  const ongoing    = todayOps.filter((o) => o.status === "Ongoing").length;
  const completed  = todayOps.filter((o) => o.status === "Completed").length;
  const delayed    = todayOps.filter((o) => o.status === "Delayed").length;
  const cancelled  = todayOps.filter((o) => o.status === "Cancelled").length;
  const total      = todayOps.length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // ── Month-to-date resource totals ────────────────────────────────────────
  const monthOps = monthOpsResult.data ?? [];
  const totalWasteKg = monthOps.reduce(
    (sum, o) => sum + (o.waste_volume_kg ?? 0), 0
  );
  const totalFuelL = monthOps.reduce(
    (sum, o) => sum + (o.fuel_consumed_l ?? 0), 0
  );

  return {
    pendingRoutes:       pending,
    ongoingToday:        ongoing,
    completedToday:      completed,
    delayedToday:        delayed,
    cancelledToday:      cancelled,
    completionRate,
    totalWasteKg,
    totalFuelL,
    openIncidents:       openIncidentsResult.count    ?? 0,
    activeAnnouncements: announcementsResult.count    ?? 0,
    sitiosDeployed:      sitiosResult.count           ?? 0,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Recent activity feed (last 10 events across operations + incidents + announcements)
// ─────────────────────────────────────────────────────────────────────────────
export async function getRecentActivity(
  supabase: DB,
  limit = 8
): Promise<RecentActivity[]> {
  const since = daysAgoISO(3);

  const [opsResult, incidentsResult, announcementsResult] = await Promise.all([
    supabase
      .from("daily_operations")
      .select("id, status, operation_date, sitios(name), updated_at")
      .gte("operation_date", since)
      .in("status", ["Completed", "Delayed", "Cancelled", "Ongoing"])
      .order("updated_at", { ascending: false })
      .limit(limit),

    supabase
      .from("incidents")
      .select("id, incident_type, reason_tag, created_at, sitios(name)")
      .gte("incident_date", since)
      .order("created_at", { ascending: false })
      .limit(4),

    supabase
      .from("announcements")
      .select("id, title, type, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const activities: RecentActivity[] = [];

  // Operations
  for (const op of opsResult.data ?? []) {
    const sitioName =
      (op.sitios as { name: string } | null)?.name ?? "Unknown Sitio";
    activities.push({
      id:          op.id,
      type:        "operation",
      description: `${sitioName} — route marked as ${op.status}`,
      timestamp:   op.updated_at ?? op.operation_date,
      status:      op.status as import("@/types/app.types").OperationStatus,
    });
  }

  // Incidents
  for (const inc of incidentsResult.data ?? []) {
    const sitioName =
      (inc.sitios as { name: string } | null)?.name ?? "Unknown Sitio";
    activities.push({
      id:          inc.id,
      type:        "incident",
      description: `${inc.incident_type} reported at ${sitioName} — ${inc.reason_tag}`,
      timestamp:   inc.created_at,
    });
  }

  // Announcements
  for (const ann of announcementsResult.data ?? []) {
    activities.push({
      id:          ann.id,
      type:        "announcement",
      description: `Announcement posted: "${ann.title}"`,
      timestamp:   ann.created_at,
    });
  }

  // Sort all activities by timestamp descending, take top N
  return activities
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

// ─────────────────────────────────────────────────────────────────────────────
// 7-day completion trend (for the mini sparkline chart on the dashboard)
// ─────────────────────────────────────────────────────────────────────────────
export interface DailyTrend {
  date:           string;  // "YYYY-MM-DD"
  completionRate: number;  // 0–100
  completed:      number;
  total:          number;
}

export async function getWeeklyTrend(supabase: DB): Promise<DailyTrend[]> {
  const since = daysAgoISO(6);

  const { data } = await supabase
    .from("daily_operations")
    .select("operation_date, status")
    .gte("operation_date", since)
    .order("operation_date", { ascending: true });

  if (!data || data.length === 0) return [];

  // Group by date
  const grouped = new Map<string, { completed: number; total: number }>();

  for (const row of data) {
    const entry = grouped.get(row.operation_date) ?? { completed: 0, total: 0 };
    entry.total++;
    if (row.status === "Completed") entry.completed++;
    grouped.set(row.operation_date, entry);
  }

  return Array.from(grouped.entries()).map(([date, { completed, total }]) => ({
    date,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    completed,
    total,
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Today's collection routes with per-day status (merged from schedules + ops)
// ─────────────────────────────────────────────────────────────────────────────
export interface TodayCollectionRoute {
  scheduleId:        string;
  operationId:       string | null;
  sitioId:           string;
  sitioName:         string;
  routeName:         string;
  pickupTimeStart:   string | null;
  pickupTimeEnd:     string | null;
  wasteCategories:   string[];
  status:            OperationStatus;
  notes:             string | null;
}

export interface TodaySitioProgressRow {
  scheduleId:        string;
  operationId:       string | null;
  sitioName:         string;
  routeName:         string;
  pickupTimeStart:   string | null;
  pickupTimeEnd:     string | null;
  status:            OperationStatus;
  notes:             string | null;
}

function todayDayName(): string {
  return new Date().toLocaleDateString("en-US", { weekday: "long" });
}

async function fetchTodayOpsBySchedule(
  supabase: DB
): Promise<Map<string, { id: string; status: string; notes: string | null }>> {
  const { data } = await supabase
    .from("daily_operations")
    .select("id, schedule_id, status, notes")
    .eq("operation_date", todayISO());

  const map = new Map<string, { id: string; status: string; notes: string | null }>();
  for (const row of data ?? []) {
    map.set(row.schedule_id, {
      id:     row.id,
      status: row.status,
      notes:  row.notes,
    });
  }
  return map;
}

export async function getTodayCollectionRoutes(
  supabase: DB
): Promise<TodayCollectionRoute[]> {
  const schedules = await getSchedules(supabase, {
    isActive: true,
    day:      todayDayName(),
  });
  const opsMap = await fetchTodayOpsBySchedule(supabase);

  return schedules.map((s) => {
    const op = opsMap.get(s.id);
    return {
      scheduleId:      s.id,
      operationId:     op?.id ?? null,
      sitioId:         s.sitio_id,
      sitioName:       s.sitio.name,
      routeName:       s.route_name,
      pickupTimeStart: s.pickup_time_start,
      pickupTimeEnd:   s.pickup_time_end,
      wasteCategories: s.waste_categories ?? [],
      status:          (op?.status ?? "Pending") as OperationStatus,
      notes:           op?.notes ?? null,
    };
  });
}

export async function getTodaySitioProgress(
  supabase: DB
): Promise<TodaySitioProgressRow[]> {
  const routes = await getTodayCollectionRoutes(supabase);
  return routes.map((r) => ({
    scheduleId:      r.scheduleId,
    operationId:     r.operationId,
    sitioName:       r.sitioName,
    routeName:       r.routeName,
    pickupTimeStart: r.pickupTimeStart,
    pickupTimeEnd:   r.pickupTimeEnd,
    status:          r.status,
    notes:           r.notes,
  }));
}

/** @deprecated Use getTodaySitioProgress — kept for legacy callers */
export interface TodayRoute {
  operationId:  string | null;
  scheduleId:   string;
  routeName:    string;
  sitioName:    string;
  status:       OperationStatus;
  fuelL:        number | null;
  wasteKg:      number | null;
}

export async function getTodayRoutes(supabase: DB): Promise<TodayRoute[]> {
  const rows = await getTodaySitioProgress(supabase);
  return rows.map((r) => ({
    operationId: r.operationId,
    scheduleId:  r.scheduleId,
    routeName:   r.routeName,
    sitioName:   r.sitioName,
    status:      r.status,
    fuelL:       null,
    wasteKg:     null,
  }));
}