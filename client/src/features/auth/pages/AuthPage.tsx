import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Logo } from "../../../shared/components/Logo";
import { AuthBrandPanel } from "../components/AuthBrandPanel";
import { OtpVerificationForm } from "../components/OtpVerificationForm";
import { SignInForm } from "../components/SignInForm";
import { SignUpForm } from "../components/SignUpForm";
import type { AuthMode } from "../types/auth.types";

interface AuthPageProps {
  mode: AuthMode;
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(
    null,
  );
  const isSignIn = mode === "signin";

  const switchMode = (nextMode: AuthMode) => {
    setPendingEmail(null);
    setVerificationNotice(null);
    if (nextMode === mode) return;
    navigate(nextMode === "signin" ? "/login" : "/register");
  };

  const handleVerificationRequired = (email: string, notice?: string) => {
    setPendingEmail(email);
    setVerificationNotice(notice ?? null);
  };

  const handleBackToSignIn = () => {
    setPendingEmail(null);
    setVerificationNotice(null);
    navigate("/login");
  };

  return (
    <main className="min-h-screen bg-surface p-4 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl gap-6 sm:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)] lg:grid-cols-[1.08fr_1fr]">
        <AuthBrandPanel />

        <section className="flex flex-col justify-center rounded-3xl border border-border bg-surface-elevated p-6 shadow-card sm:p-10">
          <div className="mx-auto w-full max-w-md space-y-7">
            <div className="lg:hidden">
              <Logo />
            </div>

            {pendingEmail ? (
              <>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Verify your email
                  </h2>
                  <p className="text-sm text-ink-muted">
                    Enter the 6-digit verification code to activate your Sweety
                    account and sign in.
                  </p>
                </div>

                <OtpVerificationForm
                  email={pendingEmail}
                  initialNotice={verificationNotice}
                  onBackToSignIn={handleBackToSignIn}
                />
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {isSignIn ? "Welcome back" : "Create your account"}
                  </h2>
                  <p className="text-sm text-ink-muted">
                    {isSignIn
                      ? "Sign in to record today's readings and view your glucose reports."
                      : "Start tracking your daily blood glucose readings in seconds."}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 rounded-2xl bg-surface-subtle p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSignIn}
                    onClick={() => switchMode("signin")}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      isSignIn
                        ? "bg-surface-elevated text-ink shadow-soft"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isSignIn}
                    onClick={() => switchMode("signup")}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                      !isSignIn
                        ? "bg-surface-elevated text-ink shadow-soft"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    Sign up
                  </button>
                </div>

                {isSignIn ? (
                  <SignInForm
                    onSwitchToSignUp={() => switchMode("signup")}
                    onVerificationRequired={handleVerificationRequired}
                  />
                ) : (
                  <SignUpForm
                    onSwitchToSignIn={() => switchMode("signin")}
                    onVerificationRequired={handleVerificationRequired}
                  />
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
