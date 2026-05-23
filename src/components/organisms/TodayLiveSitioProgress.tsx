"use client";

import { useMemo, useState } from "react";
import { StatusPill } from "@/components/atoms/StatusPill";
import { formatPickupWindow } from "@/lib/utils/schedule-display";
import { cn } from "@/lib/utils/cn";
import type { TodaySitioProgressRow } from "@/services/dashboard.service";
import { OPERATION_STATUSES, type OperationStatus } from "@/types/app.types";

interface TodayLiveSitioProgressProps {
  rows: TodaySitioProgressRow[];
}

type StatusFilter = "all" | OperationStatus;

const COUNTER_STATUSES = OPERATION_STATUSES;

export function TodayLiveSitioProgress({ rows }: TodayLiveSitioProgressProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const counts = useMemo(() => {
    const acc = Object.fromEntries(
      COUNTER_STATUSES.map((s) => [s, 0])
    ) as Record<OperationStatus, number>;
    for (const row of rows) acc[row.status]++;
    return acc;
  }, [rows]);

  const visible = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <FilterChip
          label="All"
          count={rows.length}
          active={filter === "all"}
          onClick={() => setFilter("all")}
        />
        {COUNTER_STATUSES.map((status) => (
          <FilterChip
            key={status}
            label={status}
            count={counts[status]}
            active={filter === status}
            onClick={() => setFilter(status)}
          />
        ))}
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--color-border)]">
        {visible.length === 0 ? (
          <p className="px-4 py-8 text-sm text-center text-[var(--color-text-muted)]">
            No routes match this filter.
          </p>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-[var(--color-bg-table-stripe)]">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Sitio</th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Route</th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Time Window</th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-[var(--color-text-secondary)]">Notes</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={row.scheduleId} className="border-t border-[var(--color-border)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                    {row.sitioName}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {row.routeName}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)] whitespace-nowrap">
                    {formatPickupWindow(row.pickupTimeStart, row.pickupTimeEnd)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={row.status} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-muted)] text-xs max-w-[200px]">
                    {row.notes?.trim() ? row.notes : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-2 text-xs transition-colors",
        active
          ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-text-on-primary)]"
          : "border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
      )}
    >
      <span className="block font-semibold">{count}</span>
      {label}
    </button>
  );
}
