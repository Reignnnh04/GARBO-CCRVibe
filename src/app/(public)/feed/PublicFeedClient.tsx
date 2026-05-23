"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePublicRealtime } from "@/hooks/usePublicRealtime";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatPickupWindow } from "@/lib/utils/schedule-display";
import { WasteCategoryPills } from "@/components/molecules/WasteCategoryPills";
import { StatusPill, statusNeedsNotes } from "@/components/atoms/StatusPill";
import { todayISO } from "@/lib/utils/date";
import type { OperationStatus } from "@/types/app.types";
import {
  Search, Calendar as CalendarIcon, ArrowUpRight, Megaphone,
  AlertTriangle, Trash2, RefreshCw, Leaf, ArrowLeft, ChevronDown,
  TrendingUp, Truck, CheckCircle, Clock, MapPin, Activity, Zap,
} from "lucide-react";

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors duration-150"
    >
      {children}
    </Link>
  );
}

interface TodayOp {
  id:             string;
  schedule_id:    string;
  status:         string;
  notes:          string | null;
  operation_date: string;
}

interface Props {
  initialData:     any[];
  initialTodayOps: TodayOp[];
}

export default function PublicFeedClient({ initialData, initialTodayOps }: Props) {
  const { data } = usePublicRealtime(initialData);

  const [activeView,      setActiveView     ] = useState<"dashboard" | "announcements" | "calendar" | "live">("dashboard");
  const [selectedSitio,   setSelectedSitio  ] = useState("Banilad");
  const [issueType,       setIssueType      ] = useState("Missed Collection");
  const [issueLocation,   setIssueLocation  ] = useState("");
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [scheduleOptions, setScheduleOptions] = useState<string[]>([
    "Upper Tayong", "Icy", "Ibahan", "Mahiga", "Tayong Relocation", "Banilad",
  ]);

  // Fetch real sitio names from DB on mount
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("sitios")
      .select("name")
      .order("name", { ascending: true })
      .then(({ data: rows }) => {
        if (rows?.length) {
          const names = rows.map((r: { name: string }) => r.name);
          setScheduleOptions(names);
          setSelectedSitio((curr) => (names.includes(curr) ? curr : (names[0] ?? curr)));
        }
      });
  }, []);

  // Filter the flat realtime array by type
  const announcements = useMemo(() => (data ?? []).filter((item: any) => item.type === "announcement"), [data]);
  const schedules     = useMemo(() => (data ?? []).filter((item: any) => item.type === "schedule"),     [data]);
  const alerts        = useMemo(() => (data ?? []).filter((item: any) => item.type === "alert"),        [data]);

  // Find today's and upcoming collection days for the selected sitio
  const today    = new Date();
  const dayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

  const sitioSchedules = schedules.filter((s: any) => {
    const sitioName = s.sitio?.name ?? "";
    return sitioName === selectedSitio || sitioName.includes(selectedSitio);
  });

  const todayDayName = dayNames[today.getDay()];
  const sitioSchedulesToday = sitioSchedules.filter((s: any) =>
    (s.collection_days ?? []).includes(todayDayName)
  );

  const todayOpsMap = useMemo(() => {
    const map = new Map<string, TodayOp>();
    for (const op of initialTodayOps) {
      map.set(op.schedule_id, op);
    }
    for (const item of data ?? []) {
      if (
        item.type === "live_op" &&
        item.schedule_id &&
        item.operation_date === todayISO()
      ) {
        map.set(item.schedule_id, item as TodayOp);
      }
    }
    return map;
  }, [initialTodayOps, data]);

  const nextCollectionDay = useMemo(() => {
    if (!sitioSchedules.length) return null;
    const allDays = sitioSchedules.flatMap((s: any) => s.collection_days ?? []);
    for (let i = 0; i < 7; i++) {
      const d   = new Date(today);
      d.setDate(today.getDate() + i);
      const dn  = dayNames[d.getDay()];
      if (allDays.includes(dn)) return { date: d, dayName: dn };
    }
    return null;
  }, [sitioSchedules]);

  const handleReportSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setReportSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--color-bg-page)" }}>

      {/* ── Sticky Header ─────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--color-border)]"
        style={{ background: "rgba(245,236,213,0.92)", backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "var(--color-primary)" }}>
              <Trash2 size={14} className="text-white" />
            </div>
            <span className="text-base font-bold text-[var(--color-primary)] tracking-wide">GARBO</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <NavLink href="/">HOME</NavLink>
            <NavLink href="/#about">ABOUT US</NavLink>
            <NavLink href="/feed">FEED</NavLink>
            <NavLink href="/register">SIGN UP</NavLink>
            <NavLink href="/login">LOG IN</NavLink>
          </nav>
        </div>
      </header>

      <main className="flex-grow p-6 lg:p-12" style={{ background: "#e9f0d8" }}>
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">

          {activeView !== "dashboard" && (
            <button onClick={() => setActiveView("dashboard")} className="flex items-center gap-2 text-[#4a5d23] font-bold hover:underline mb-6">
              <ArrowLeft size={20} /> Back to Overview
            </button>
          )}

          {activeView === "dashboard" && (
            <>
              {/* ── Page Header ────────────────────────────────────────────── */}
              <header className="rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-8 shadow-sm mb-10">
                <h1 className="text-4xl font-serif font-bold text-[var(--color-text-primary)]">
                  Barangay Banilad Waste Portal
                </h1>
                <p className="mt-3 max-w-2xl text-sm text-[var(--color-text-muted)]">
                  Access your sitio schedule, community announcements, and report issues to keep Banilad clean.
                </p>
              </header>

              {/* ── Schedule + Announcements ───────────────────────────────── */}
              <div className="grid grid-cols-1 xl:grid-cols-[0.95fr_1.45fr] gap-6 mb-6">

                {/* Sitio Schedule */}
                <section className="card p-8">
                  <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Check My Sitio&apos;s Schedule</h2>
                  <p className="mt-2 text-sm text-[var(--color-text-muted)]">Choose your sitio to view the latest collection status.</p>

                  <div className="mt-8 space-y-6">
                    <div className="relative">
                      <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">Select Sitio</label>
                      <div className="relative">
                        <select
                          value={selectedSitio}
                          onChange={(e) => setSelectedSitio(e.target.value)}
                          className="w-full appearance-none rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-page)] px-4 py-3 pr-12 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-opacity-15 outline-none"
                        >
                          {scheduleOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={18} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-page)] p-5">
                        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-text-muted)]">Status</p>
                        <p className="mt-3 text-base font-semibold text-[var(--color-text-primary)]">
                          {sitioSchedulesToday.length > 0
                            ? `${sitioSchedulesToday.length} route${sitioSchedulesToday.length !== 1 ? "s" : ""} today for ${selectedSitio}`
                            : sitioSchedules.length > 0
                              ? `No routes scheduled today for ${selectedSitio}`
                              : `No active routes found for ${selectedSitio}`}
                        </p>
                      </div>
                      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-page)] p-5">
                        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-text-muted)]">Next Pickup</p>
                        <p className="mt-3 text-base font-semibold text-[var(--color-text-primary)]">
                          {nextCollectionDay
                            ? `${nextCollectionDay.dayName} · ${nextCollectionDay.date.toLocaleDateString("en-PH", { month: "short", day: "numeric" })}`
                            : "No upcoming pickup"}
                        </p>
                      </div>
                    </div>

                    {/* Collection days for selected sitio */}
                    {sitioSchedulesToday.length > 0 && (
                      <div className="space-y-2">
                        {sitioSchedulesToday.map((s: any) => {
                          const op = todayOpsMap.get(s.id);
                          const status = (op?.status ?? "Pending") as OperationStatus;
                          const showNote =
                            Boolean(op?.notes?.trim()) && statusNeedsNotes(status);

                          return (
                            <div
                              key={s.id}
                              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-page)] px-4 py-3"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                                  {s.route_name}
                                </p>
                                <StatusPill status={status} size="sm" />
                              </div>
                              <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                {(s.collection_days ?? []).join(" · ")} &nbsp;·&nbsp; {s.frequency}
                              </p>
                              {(s.pickup_time_start && s.pickup_time_end) ||
                              (s.waste_categories ?? []).length > 0 ? (
                                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                                  {s.pickup_time_start && s.pickup_time_end && (
                                    <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                                      {formatPickupWindow(s.pickup_time_start, s.pickup_time_end)}
                                    </span>
                                  )}
                                  {s.pickup_time_start &&
                                    s.pickup_time_end &&
                                    (s.waste_categories ?? []).length > 0 && (
                                      <span
                                        className="text-xs text-[var(--color-text-muted)]"
                                        aria-hidden="true"
                                      >
                                        ·
                                      </span>
                                    )}
                                  <WasteCategoryPills categories={s.waste_categories ?? []} />
                                </div>
                              ) : null}
                              {showNote && (
                                <p className="mt-2 text-xs text-[var(--color-text-secondary)] italic">
                                  {op!.notes}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                {/* Announcements */}
                <section className="card p-8">
                  <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Active Barangay Announcements</h2>
                  <p className="mt-2 text-sm text-[var(--color-text-muted)]">Latest community notices and reminders for all residents.</p>

                  <div className="mt-8 space-y-4">
                    {announcements.length > 0 ? (
                      announcements.slice(0, 4).map((item: any, i: number) => (
                        <article key={item.id ?? i} className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-page)] p-5">
                          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-text-muted)] mb-2">
                            {item.type_label ?? item.type ?? "Announcement"}
                          </p>
                          <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{item.title ?? "Community Notice"}</h3>
                          <p className="mt-2 text-sm text-[var(--color-text-secondary)] line-clamp-3">
                            {item.body ?? item.content ?? "Please see the barangay office for more details."}
                          </p>
                        </article>
                      ))
                    ) : (
                      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-page)] p-6 text-sm text-[var(--color-text-muted)]">
                        No active announcements right now. Check back soon for updates.
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* ── Report Issue + Impact ──────────────────────────────────── */}
              <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.95fr] gap-6">

                {/* Report form */}
                <section className="card p-8">
                  <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Report an Issue (Keep Banilad Clean)</h2>
                  <p className="mt-2 text-sm text-[var(--color-text-muted)]">Submit a quick report so the barangay can resolve it faster.</p>

                  <form onSubmit={handleReportSubmit} className="mt-6 space-y-5">
                    <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                      Issue Type
                      <select
                        value={issueType}
                        onChange={(e) => setIssueType(e.target.value)}
                        className="mt-2 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-page)] px-4 py-3 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] outline-none"
                      >
                        <option>Missed Collection</option>
                        <option>Illegal Dumping</option>
                        <option>Vehicle Breakdown</option>
                        <option>Other</option>
                      </select>
                    </label>

                    <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                      Location / Sitio
                      <input
                        value={issueLocation}
                        onChange={(e) => setIssueLocation(e.target.value)}
                        placeholder="e.g. Sitio Centro, Block 5"
                        className="mt-2 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-page)] px-4 py-3 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] outline-none"
                      />
                    </label>

                    <button
                      type="submit"
                      className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[var(--color-primary)] text-sm font-semibold text-white transition hover:bg-[var(--color-primary-dark)]"
                    >
                      Submit Report
                    </button>

                    {reportSubmitted && (
                      <div className="rounded-2xl border border-[var(--color-primary)] bg-[var(--color-primary-light)]/20 p-4 text-sm text-[var(--color-text-primary)]">
                        Thank you! Your report has been submitted and will be reviewed by barangay staff.
                      </div>
                    )}
                  </form>
                </section>

                {/* Impact */}
                <section className="card p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] p-4 text-white shadow-sm">
                      <Leaf size={24} />
                    </div>
                    <h2 className="mt-8 text-xl font-semibold text-[var(--color-text-primary)]">Community Impact Milestone</h2>
                    <p className="mt-2 text-sm text-[var(--color-text-muted)]">
                      A look at the savings our community has achieved through responsible waste separation.
                    </p>
                  </div>
                  <div className="mt-8 rounded-[2rem] border border-[var(--color-border)] bg-[var(--color-bg-page)] p-6 text-center">
                    <p className="text-5xl font-bold text-[var(--color-text-primary)]">1,200 kg</p>
                    <p className="mt-3 text-sm text-[var(--color-text-secondary)]">Organic waste diverted this month!</p>
                  </div>
                </section>
              </div>
            </>
          )}

          {activeView !== "dashboard" && (
            <div className="bg-[#fdfcf7] rounded-[2rem] p-12 text-center shadow-sm min-h-[60vh] flex flex-col items-center justify-center">
              <h2 className="text-4xl font-serif font-bold text-[#4a5d23] mb-4 uppercase tracking-tighter">{activeView} Content</h2>
              <p className="text-gray-500 max-w-md">Detailed view for {activeView} is under construction.</p>
            </div>
          )}
        </div>
      </main>

      <footer className="bg-[#4a5d23] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8 text-white/60">
          <div className="flex items-center gap-2">
            <Trash2 size={20} className="text-[#d4e2b0]" />
            <span className="font-bold tracking-widest text-white">GARBO CC</span>
          </div>
          <p className="text-xs">© 2026 Barangay Banilad. Environmental Protection Office.</p>
          <div className="flex gap-6 text-xs font-bold uppercase tracking-widest">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms"   className="hover:text-white transition-colors">Terms</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}