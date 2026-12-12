import { useState } from "react";
import { Activity, Calendar, LogOut } from "lucide-react";
import { Button } from "../../../shared/components/Button";
import { Logo } from "../../../shared/components/Logo";
import { useAuth } from "../../auth/hooks/useAuth";

const DAILY_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
] as const;

export function DashboardPage() {
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-ink">{user?.name}</p>
              <p className="text-xs text-ink-muted">{user?.email}</p>
            </div>
            <Button
              variant="secondary"
              loading={signingOut}
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                Welcome, {user?.name}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Your session is active. Track up to four blood glucose readings
                each day across your mealtime slots.
              </p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>Daily limit: 4 readings</span>
            </span>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DAILY_SLOTS.map((slot) => (
            <div
              key={slot}
              className="rounded-2xl border border-border bg-surface-elevated p-5 shadow-soft"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">{slot}</span>
                <Activity
                  className="h-4 w-4 text-brand-600"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-4 text-2xl font-bold tabular-nums text-ink-soft">
                — mg/dL
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                No reading logged yet
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
