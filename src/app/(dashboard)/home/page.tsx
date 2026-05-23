import type { Metadata } from "next";
import Link from "next/link";
import { createSupabaseServerClientReadOnly } from "../../../../supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getDashboardKPIs,
  getTodayCollectionRoutes,
  getTodaySitioProgress,
} from "@/services/dashboard.service";
import { TodayCollectionRoutesTable } from "@/components/organisms/TodayCollectionRoutesTable";
import { TodayLiveSitioProgress } from "@/components/organisms/TodayLiveSitioProgress";
import { formatDateWithDay, todayISO } from "@/lib/utils/date";
import type { Database } from "@/types/database.types";

export const metadata: Metadata = { title: "Home" };
export const revalidate = 60;

export default async function HomePage() {
  const supabase = await createSupabaseServerClientReadOnly();

  const [kpis, todayCollectionRoutes, todayProgress, { data: { user } }] =
    await Promise.all([
      getDashboardKPIs(supabase as unknown as SupabaseClient<Database>),
      getTodayCollectionRoutes(supabase as unknown as SupabaseClient<Database>),
      getTodaySitioProgress(supabase as unknown as SupabaseClient<Database>),
      supabase.auth.getUser(),
    ]);

  const adminName = user?.email?.split("@")[0]?.split(".")?.[0] ?? "Admin";
  const greeting = getGreeting();
  const dateLabel = formatDateWithDay(todayISO());

  const totalRoutes = todayCollectionRoutes.length;

  return (
    <div className="animate-fade-in max-w-[1360px]">
      <div className="space-y-4 mb-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-primary)]">
            Admin homepage
          </p>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-[var(--color-text-primary)]">
              {greeting}{" "}
              <span className="text-[var(--color-primary)] capitalize">{adminName}</span>
            </h1>
            <p className="max-w-2xl text-sm text-[var(--color-text-muted)]">
              {dateLabel} · {totalRoutes} routes scheduled today · {kpis.openIncidents}{" "}
              open incidents.
            </p>
          </div>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-8">
        <div className="card p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
            Today&apos;s Routes
          </span>
          <p className="mt-4 text-3xl font-semibold text-[var(--color-text-primary)]">
            {totalRoutes}
          </p>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Total routes today · {kpis.sitiosDeployed} active sitios deployed
          </p>
        </div>

        <div className="card p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
            Completion Rate
          </span>
          <p className="mt-4 text-3xl font-semibold text-[var(--color-text-primary)]">
            {kpis.completionRate}%
          </p>
          <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-[var(--color-bg-table-stripe)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
              style={{ width: `${kpis.completionRate}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Progress across today&apos;s saved operation statuses.
          </p>
        </div>

        <div className="card p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
            Open Incidents
          </span>
          <p className="mt-4 text-3xl font-semibold text-[var(--color-text-primary)]">
            {kpis.openIncidents}
          </p>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Active alerts from the last 7 days.
          </p>
        </div>

        <div className="card p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
            Organic Waste
          </span>
          <p className="mt-4 text-3xl font-semibold text-[var(--color-text-primary)]">
            {kpis.totalWasteKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg
          </p>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Month-to-date collection volume.
          </p>
        </div>
      </section>

      <section className="card p-5 mb-8" aria-labelledby="today-schedule-heading">
        <div className="mb-5">
          <h2
            id="today-schedule-heading"
            className="text-lg font-semibold text-[var(--color-text-primary)]"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Today&apos;s Collection Routes
          </h2>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Active routes for {formatDateWithDay(todayISO())}. Set today&apos;s status per route.
          </p>
        </div>
        <TodayCollectionRoutesTable routes={todayCollectionRoutes} />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.65fr_1fr]">
        <section className="card p-5" aria-labelledby="sitio-progress-heading">
          <div className="mb-5">
            <h2
              id="sitio-progress-heading"
              className="text-lg font-semibold text-[var(--color-text-primary)]"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Today&apos;s Live Sitio Progress
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Live collection status for today. Filter by status below.
            </p>
          </div>
          <TodayLiveSitioProgress rows={todayProgress} />
        </section>

        <section className="card p-5" aria-labelledby="quick-actions-heading">
          <div className="mb-5">
            <h2
              id="quick-actions-heading"
              className="text-lg font-semibold text-[var(--color-text-primary)]"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Quick Actions Matrix
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Fast access to the most important admin actions.
            </p>
          </div>

          <div className="grid gap-3">
            <Link
              href="/alerts"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-text-on-primary)] transition hover:bg-[var(--color-primary-dark)] hover:text-[var(--color-text-on-primary)]"
            >
              + Log Incident
            </Link>
            <Link
              href="/announcements/new"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-primary)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              + Post Notice
            </Link>
            <Link
              href="/schedule"
              className="inline-flex h-12 items-center justify-center rounded-xl bg-[var(--color-bg-surface)] text-sm font-semibold text-[var(--color-text-primary)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition"
            >
              View Full Schedule
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 18) return "Good afternoon,";
  return "Good evening,";
}
