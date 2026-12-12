import { Loader2 } from "lucide-react";
import { Logo } from "./Logo";

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-surface px-4">
      <Logo />
      <div className="flex items-center gap-2 text-sm font-medium text-ink-muted">
        <Loader2
          className="h-4 w-4 animate-spin text-brand-600"
          aria-hidden="true"
        />
        <span>Checking your session...</span>
      </div>
    </div>
  );
}
