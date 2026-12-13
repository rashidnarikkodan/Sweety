import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  icon?: ReactNode;
}

export function StatCard({
  label,
  value,
  unit,
  sublabel,
  icon,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface-elevated p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {label}
        </span>
        {icon && <span className="text-brand-600">{icon}</span>}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tabular-nums text-ink">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-semibold text-ink-muted">{unit}</span>
        )}
      </div>
      {sublabel && <p className="mt-1.5 text-xs text-ink-soft">{sublabel}</p>}
    </div>
  );
}
