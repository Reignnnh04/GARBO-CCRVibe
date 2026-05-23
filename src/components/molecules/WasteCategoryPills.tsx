/**
 * GARBO — WasteCategoryPills Molecule
 * Colored pill badges for waste category labels.
 */

import { cn } from "@/lib/utils/cn";
import type { WasteCategory } from "@/types/app.types";

const WASTE_PILL_STYLES: Record<WasteCategory, { background: string; color: string }> = {
  Biodegradable:   { background: "#dcfce7", color: "#166534" },
  Recyclable:      { background: "#dbeafe", color: "#1e40af" },
  Residual:        { background: "#f5f5f4", color: "#57534e" },
  "Special Waste": { background: "#fef3c7", color: "#b45309" },
};

interface WasteCategoryPillsProps {
  categories: string[];
  size?: "xs" | "sm";
  max?: number;
  className?: string;
}

export function WasteCategoryPills({
  categories,
  size = "sm",
  max,
  className,
}: WasteCategoryPillsProps) {
  const visible = max ? categories.slice(0, max) : categories;
  const extra   = max ? Math.max(0, categories.length - max) : 0;

  if (categories.length === 0) return null;

  const pillCls =
    size === "xs"
      ? "inline-block px-1 py-px text-[8px] font-semibold rounded leading-tight"
      : "inline-block px-2 py-0.5 text-[10px] font-semibold rounded";

  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {visible.map((cat) => {
        const style =
          WASTE_PILL_STYLES[cat as WasteCategory] ??
          { background: "var(--color-bg-table-stripe)", color: "var(--color-text-secondary)" };

        return (
          <span
            key={cat}
            className={pillCls}
            style={{ background: style.background, color: style.color }}
            title={cat}
          >
            {size === "xs" ? cat.slice(0, 3) : cat}
          </span>
        );
      })}
      {extra > 0 && (
        <span
          className={cn(pillCls, "text-[var(--color-text-muted)]")}
          style={{ background: "var(--color-bg-table-stripe)" }}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}
