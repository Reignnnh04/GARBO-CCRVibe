/**
 * GARBO — Schedule display helpers
 * Format pickup windows and TIME columns for UI.
 */

function parseTimeParts(t: string): { h: number; m: number } {
  const parts = t.split(":");
  return { h: Number(parts[0]), m: Number(parts[1] ?? 0) };
}

/** @example formatTimeOfDay("06:00:00") → "6:00 AM" */
export function formatTimeOfDay(t: string | null | undefined): string {
  if (!t) return "";
  const { h, m } = parseTimeParts(t);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** @example formatPickupWindow("06:00", "10:00") → "6:00 AM – 10:00 AM" */
export function formatPickupWindow(
  start: string | null | undefined,
  end: string | null | undefined
): string {
  if (!start || !end) return "—";
  return `${formatTimeOfDay(start)} – ${formatTimeOfDay(end)}`;
}

/** Compact 12-hour label for calendar cells. @example "06:00" → "6AM" */
export function formatTimeOfDayCompact(t: string | null | undefined): string {
  if (!t) return "";
  const { h, m } = parseTimeParts(t);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  if (m === 0) return `${hour12}${period}`;
  return `${hour12}:${String(m).padStart(2, "0")}${period}`;
}

/** @example formatPickupWindowCompact("06:00", "10:00") → "6AM–10AM" */
export function formatPickupWindowCompact(
  start: string | null | undefined,
  end: string | null | undefined
): string {
  if (!start || !end) return "";
  return `${formatTimeOfDayCompact(start)}–${formatTimeOfDayCompact(end)}`;
}
