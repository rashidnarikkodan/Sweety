import { Droplets } from "lucide-react";

interface LogoProps {
  tone?: "dark" | "light";
}

export function Logo({ tone = "dark" }: LogoProps) {
  const titleColor = tone === "light" ? "text-white" : "text-ink";
  const subtitleColor = tone === "light" ? "text-brand-200" : "text-ink-muted";
  const badgeStyle =
    tone === "light"
      ? "bg-white/15 text-brand-100 ring-1 ring-white/20"
      : "bg-brand-600 text-white shadow-soft";

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${badgeStyle}`}
      >
        <Droplets className="h-5 w-5" aria-hidden="true" />
      </div>
      <div>
        <span
          className={`block text-lg font-bold tracking-tight ${titleColor}`}
        >
          Sweety
        </span>
        <span className={`block text-xs font-medium ${subtitleColor}`}>
          Blood Glucose Tracker
        </span>
      </div>
    </div>
  );
}
