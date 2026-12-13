import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, CheckCircle2, MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import { Button } from "../../../shared/components/Button";
import { useAuth } from "../hooks/useAuth";
import { otpSchema, type OtpFormValues } from "../utils/auth.schemas";

interface OtpVerificationFormProps {
  email: string;
  initialNotice?: string | null;
  onBackToSignIn: () => void;
}

const OTP_DIGITS_COUNT = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export function OtpVerificationForm({
  email,
  initialNotice = null,
  onBackToSignIn,
}: OtpVerificationFormProps) {
  const { verifyOtp, resendOtp } = useAuth();
  const [digits, setDigits] = useState<string[]>(
    Array(OTP_DIGITS_COUNT).fill(""),
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(
    initialNotice,
  );
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const {
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const syncDigits = (nextDigits: string[]) => {
    setDigits(nextDigits);
    setValue("otp", nextDigits.join(""), { shouldValidate: true });
  };

  const handleChange = (index: number, rawValue: string) => {
    const clean = rawValue.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      syncDigits(next);
      return;
    }

    const next = [...digits];
    const chars = clean.slice(0, OTP_DIGITS_COUNT - index).split("");
    chars.forEach((char, offset) => {
      next[index + offset] = char;
    });
    syncDigits(next);

    const nextFocusIndex = Math.min(index + chars.length, OTP_DIGITS_COUNT - 1);
    inputRefs.current[nextFocusIndex]?.focus();
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_DIGITS_COUNT - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_DIGITS_COUNT);
    if (!pasted) return;

    const next = Array(OTP_DIGITS_COUNT)
      .fill("")
      .map((_, i) => pasted[i] ?? "");
    syncDigits(next);

    const focusIndex = Math.min(pasted.length, OTP_DIGITS_COUNT - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const onSubmit = async (values: OtpFormValues) => {
    setServerError(null);
    setStatusMessage(null);
    try {
      await verifyOtp({ email, otp: values.otp });
    } catch (error) {
      setServerError(
        extractApiErrorMessage(
          error,
          "Verification failed. Please check the code and try again.",
        ),
      );
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setServerError(null);
    setStatusMessage(null);
    setIsResending(true);

    try {
      await resendOtp({ email });
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatusMessage("A new 6-digit verification code has been sent.");
      syncDigits(Array(OTP_DIGITS_COUNT).fill(""));
      inputRefs.current[0]?.focus();
    } catch (error) {
      setServerError(
        extractApiErrorMessage(
          error,
          "Could not resend verification code. Please try again shortly.",
        ),
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
        <MailCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-brand-700"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-semibold">Check your email for a 6-digit code</p>
          <p className="text-xs text-brand-800">
            We sent a verification code to{" "}
            <span className="font-semibold">{email}</span>.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-success-bg px-3.5 py-3 text-sm text-success"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-ink">
            Verification code
          </label>
          <div className="grid grid-cols-6 gap-2 sm:gap-3">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`Digit ${index + 1}`}
                value={digit}
                onChange={(event) => handleChange(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onPaste={handlePaste}
                className={`h-12 w-full rounded-xl border bg-surface-elevated text-center text-lg font-bold tabular-nums text-ink transition-colors focus:outline-none focus:ring-2 sm:h-14 sm:text-xl ${
                  errors.otp
                    ? "border-danger focus:border-danger focus:ring-danger/20"
                    : "border-border hover:border-border-strong focus:border-brand-500 focus:ring-brand-500/20"
                }`}
              />
            ))}
          </div>
          {errors.otp?.message && (
            <p className="text-xs font-medium text-danger">
              {errors.otp.message}
            </p>
          )}
        </div>

        <Button type="submit" fullWidth loading={isSubmitting}>
          {isSubmitting ? "Verifying..." : "Verify & continue"}
        </Button>
      </form>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 text-sm sm:flex-row">
        <button
          type="button"
          onClick={onBackToSignIn}
          className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </button>

        <button
          type="button"
          disabled={cooldown > 0 || isResending}
          onClick={handleResend}
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline disabled:cursor-not-allowed disabled:text-ink-soft disabled:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          {isResending
            ? "Sending code..."
            : cooldown > 0
              ? `Resend code in ${cooldown}s`
              : "Resend code"}
        </button>
      </div>
    </div>
  );
}
