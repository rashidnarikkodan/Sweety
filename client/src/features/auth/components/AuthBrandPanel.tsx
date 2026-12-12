import { Activity, BarChart3, ShieldCheck } from "lucide-react";
import { Logo } from "../../../shared/components/Logo";

const HIGHLIGHTS = [
  {
    icon: Activity,
    title: "Four structured daily slots",
    description:
      "Log fasting, after-breakfast, after-lunch, and after-dinner readings with built-in 40–600 mg/dL validation.",
  },
  {
    icon: BarChart3,
    title: "Daily & monthly insights",
    description:
      "Review daily, month-to-date, and previous-month highs, lows, and averages rounded to one decimal place.",
  },
  {
    icon: ShieldCheck,
    title: "Private health records",
    description:
      "Protected with HTTP-only session cookies and strict user-level isolation so your readings stay yours.",
  },
] as const;

export function AuthBrandPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 p-10 text-white lg:flex">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-brand-300/10 blur-3xl"
      />

      <div className="relative z-10">
        <Logo tone="light" />
      </div>

      <div className="relative z-10 space-y-8">
        <div className="space-y-4">
          <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-brand-100 ring-1 ring-white/15">
            Daily Blood Glucose Companion
          </span>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Stay on top of your daily glucose trends.
          </h1>
          <p className="max-w-md text-sm leading-relaxed text-brand-100/85">
            Record up to four daily readings across mealtime slots and spot
            meaningful patterns with clear daily and monthly summaries.
          </p>
        </div>

        <div className="space-y-4">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/25 text-brand-200">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-white">{title}</h2>
                <p className="text-xs leading-relaxed text-brand-100/80">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-brand-200/80">
        <span>Target range reference: 40–600 mg/dL</span>
        <span>4 slots / day</span>
      </div>
    </aside>
  );
}
