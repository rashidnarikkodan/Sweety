import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { AlertCircle, Lock, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import { Button } from "../../../shared/components/Button";
import { InputField } from "../../../shared/components/InputField";
import { useAuth } from "../hooks/useAuth";
import { signInSchema, type SignInFormValues } from "../utils/auth.schemas";

interface SignInFormProps {
  onSwitchToSignUp: () => void;
  onVerificationRequired: (email: string, notice?: string) => void;
}

export function SignInForm({
  onSwitchToSignUp,
  onVerificationRequired,
}: SignInFormProps) {
  const { signIn } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: SignInFormValues) => {
    setServerError(null);
    try {
      await signIn(values);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        onVerificationRequired(
          values.email.trim().toLowerCase(),
          "Your email is not verified yet. Enter your code or request a new one.",
        );
        return;
      }

      setServerError(
        extractApiErrorMessage(error, "Unable to sign in. Please try again."),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <InputField
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        icon={<Mail className="h-4 w-4" aria-hidden="true" />}
        error={errors.email?.message}
        {...register("email")}
      />

      <InputField
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        icon={<Lock className="h-4 w-4" aria-hidden="true" />}
        error={errors.password?.message}
        {...register("password")}
      />

      <Button type="submit" fullWidth loading={isSubmitting}>
        {isSubmitting ? "Signing in..." : "Sign in"}
      </Button>

      <p className="text-center text-sm text-ink-muted">
        New to Sweety?{" "}
        <button
          type="button"
          onClick={onSwitchToSignUp}
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          Create an account
        </button>
      </p>
    </form>
  );
}
