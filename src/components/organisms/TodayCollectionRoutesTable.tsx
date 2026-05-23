"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { StatusPill, StatusButtonGroup, statusNeedsNotes } from "@/components/atoms/StatusPill";
import { WasteCategoryPills } from "@/components/molecules/WasteCategoryPills";
import { formatPickupWindow } from "@/lib/utils/schedule-display";
import { todayISO } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";
import type { TodayCollectionRoute } from "@/services/dashboard.service";
import type { OperationStatus } from "@/types/app.types";

interface TodayCollectionRoutesTableProps {
  routes: TodayCollectionRoute[];
}

export function TodayCollectionRoutesTable({ routes }: TodayCollectionRoutesTableProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [savingId, setSavingId]     = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [pendingStatus, setPendingStatus] = useState<Record<string, OperationStatus>>({});

  async function upsertStatus(
    route: TodayCollectionRoute,
    status: OperationStatus,
    notes?: string | null
  ) {
    setSavingId(route.scheduleId);
    try {
      const res = await fetch("/api/operations/upsert", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          schedule_id:    route.scheduleId,
          sitio_id:       route.sitioId,
          operation_date: todayISO(),
          status,
          notes:          notes ?? null,
        }),
      });
      if (!res.ok) throw new Error("Failed to save status");
      startTransition(() => router.refresh());
    } catch (err) {
      console.error("[TodayCollectionRoutesTable]", err);
    } finally {
      setSavingId(null);
    }
  }

  function handleStatusChange(route: TodayCollectionRoute, status: OperationStatus) {
    setPendingStatus((prev) => ({ ...prev, [route.scheduleId]: status }));
    const notes = statusNeedsNotes(status)
      ? (draftNotes[route.scheduleId] ?? route.notes ?? "")
      : null;
    void upsertStatus(route, status, notes);
  }

  function handleNotesBlur(route: TodayCollectionRoute) {
    const currentStatus = pendingStatus[route.scheduleId] ?? route.status;
    if (!statusNeedsNotes(currentStatus)) return;
    const notes = draftNotes[route.scheduleId] ?? route.notes ?? "";
    if (notes === (route.notes ?? "")) return;
    void upsertStatus(route, currentStatus, notes);
  }

  if (routes.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-muted)]">
        No collection routes are scheduled for today.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
      <table className="min-w-full text-sm">
        <thead className="bg-[var(--color-bg-table-stripe)]">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Sitio</th>
            <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Route</th>
            <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Time Window</th>
            <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Waste Category</th>
            <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Status</th>
          </tr>
        </thead>
        <tbody>
          {routes.map((route) => {
            const isSaving = savingId === route.scheduleId;
            const displayStatus = pendingStatus[route.scheduleId] ?? route.status;
            const showNotes = statusNeedsNotes(displayStatus);
            const notesValue = draftNotes[route.scheduleId] ?? route.notes ?? "";

            return (
              <tr
                key={route.scheduleId}
                className={cn(
                  "border-t border-[var(--color-border)] align-top",
                  isSaving && "opacity-60"
                )}
              >
                <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                  {route.sitioName}
                </td>
                <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                  {route.routeName}
                </td>
                <td className="px-4 py-3 text-[var(--color-text-secondary)] whitespace-nowrap">
                  {formatPickupWindow(route.pickupTimeStart, route.pickupTimeEnd)}
                </td>
                <td className="px-4 py-3">
                  {route.wasteCategories.length > 0 ? (
                    <WasteCategoryPills categories={route.wasteCategories} />
                  ) : (
                    <span className="text-[var(--color-text-muted)]">—</span>
                  )}
                </td>
                <td className="px-4 py-3 min-w-[280px]">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={displayStatus} size="sm" />
                      <StatusButtonGroup
                        value={displayStatus}
                        onChange={(s) => handleStatusChange(route, s)}
                        disabled={isSaving}
                      />
                    </div>
                    {showNotes && (
                      <input
                        type="text"
                        value={notesValue}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({
                            ...prev,
                            [route.scheduleId]: e.target.value,
                          }))
                        }
                        onBlur={() => handleNotesBlur(route)}
                        placeholder="Reason (optional)…"
                        disabled={isSaving}
                        className="w-full max-w-xs h-8 px-2.5 text-xs rounded-md border border-[var(--color-border)] bg-[var(--color-bg-page)] text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none"
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
