"use client";

/**
 * GARBO — StatusPill Atom
 * Maps OperationStatus → coloured pill with dot indicator.
 */

import { cn } from "@/lib/utils/cn";
import { OPERATION_STATUSES, type OperationStatus } from "@/types/app.types";

interface StatusPillProps {
  status:     OperationStatus;
  size?:      "sm" | "md";
  showDot?:   boolean;
  className?: string;
}

const STATUS_CONFIG: Record<
  OperationStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  Pending: {
    label:  "Pending",
    bg:     "var(--status-pending-bg)",
    text:   "var(--status-pending-text)",
    border: "var(--status-pending)",
    dot:    "var(--status-pending)",
  },
  Ongoing: {
    label:  "Ongoing",
    bg:     "var(--status-ongoing-bg)",
    text:   "var(--status-ongoing-text)",
    border: "var(--status-ongoing)",
    dot:    "var(--status-ongoing)",
  },
  Delayed: {
    label:  "Delayed",
    bg:     "var(--status-delayed-bg)",
    text:   "var(--status-delayed-text)",
    border: "var(--status-delayed)",
    dot:    "var(--status-delayed)",
  },
  Cancelled: {
    label:  "Cancelled",
    bg:     "var(--status-cancelled-bg)",
    text:   "var(--status-cancelled-text)",
    border: "var(--status-cancelled)",
    dot:    "var(--status-cancelled)",
  },
  Completed: {
    label:  "Completed",
    bg:     "var(--status-completed-bg)",
    text:   "var(--status-completed-text)",
    border: "var(--status-completed)",
    dot:    "var(--status-completed)",
  },
};

export function StatusPill({
  status,
  size    = "md",
  showDot = true,
  className,
}: StatusPillProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold rounded-full whitespace-nowrap border",
        size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-2.5 py-1",
        className
      )}
      style={{
        background:  config.bg,
        color:       config.text,
        borderColor: config.border,
      }}
    >
      {showDot && (
        <span
          className={cn("rounded-full shrink-0", size === "sm" ? "w-1 h-1" : "w-1.5 h-1.5")}
          style={{ background: config.dot }}
          aria-hidden="true"
        />
      )}
      {config.label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Inline select for updating status in a table row
// ─────────────────────────────────────────────────────────────────────────────
interface StatusSelectProps {
  value:      OperationStatus;
  onChange:   (status: OperationStatus) => void;
  disabled?:  boolean;
  className?: string;
}

export function StatusSelect({
  value,
  onChange,
  disabled,
  className,
}: StatusSelectProps) {
  const config = STATUS_CONFIG[value];

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as OperationStatus)}
      disabled={disabled}
      className={cn(
        "text-xs font-semibold rounded-full border px-2.5 py-1",
        "cursor-pointer appearance-none",
        "focus:outline-none focus:ring-2 focus:ring-[var(--color-border-focus)] focus:ring-offset-1",
        "transition-colors duration-150",
        "disabled:opacity-50 disabled:cursor-not-allowed pr-6",
        className
      )}
      style={{
        background:  config.bg,
        color:       config.text,
        borderColor: config.border,
      }}
      aria-label={`Status: ${value}`}
    >
      {OPERATION_STATUSES.map((s) => (
        <option key={s} value={s}>{s}</option>
      ))}
    </select>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Compact button group for one-click status changes
// ─────────────────────────────────────────────────────────────────────────────
interface StatusButtonGroupProps {
  value:      OperationStatus;
  onChange:   (status: OperationStatus) => void;
  disabled?:  boolean;
  className?: string;
}

export function StatusButtonGroup({
  value,
  onChange,
  disabled,
  className,
}: StatusButtonGroupProps) {
  return (
    <div
      className={cn("flex flex-wrap gap-1", className)}
      role="group"
      aria-label="Route status"
    >
      {OPERATION_STATUSES.map((s) => {
        const active = value === s;
        const config = STATUS_CONFIG[s];
        return (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onClick={() => onChange(s)}
            className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-all",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)]",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              active ? "shadow-sm" : "opacity-70 hover:opacity-100"
            )}
            style={{
              background:  active ? config.bg : "var(--color-bg-page)",
              color:       active ? config.text : "var(--color-text-muted)",
              borderColor: active ? config.border : "var(--color-border)",
            }}
            aria-pressed={active}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

export function statusNeedsNotes(status: OperationStatus): boolean {
  return status === "Delayed" || status === "Cancelled";
}
