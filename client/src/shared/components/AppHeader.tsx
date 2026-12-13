import { useState } from "react";
import { BarChart3, LayoutDashboard, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { Button } from "./Button";
import { Logo } from "./Logo";

export function AppHeader() {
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

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200"
        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface-elevated/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo />
          <nav aria-label="Primary" className="flex items-center gap-1.5">
            <NavLink to="/dashboard" className={navLinkClass}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Readings</span>
            </NavLink>
            <NavLink to="/reports" className={navLinkClass}>
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Reports</span>
            </NavLink>
          </nav>
        </div>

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
  );
}
