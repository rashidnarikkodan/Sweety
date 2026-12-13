import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Lock, Mail, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import { Button } from "../../../shared/components/Button";
import { InputField } from "../../../shared/components/InputField";
import { useAuth } from "../hooks/useAuth";
import { signUpSchema, type SignUpFormValues } from "../utils/auth.schemas";

interface SignUpFormProps {
  onSwitchToSignIn: () => void;
  onVerificationRequired: (email: string) => void;
}

export function SignUpForm({
  onSwitchToSignIn,
  onVerificationRequired,
}: SignUpFormProps) {
  const { signUp } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: SignUpFormValues) => {
    setServerError(null);
    try {
      const result = await signUp({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      if (result.requiresVerification) {
        onVerificationRequired(result.user.email);
      }
    } catch (error) {
      setServerError(
        extractApiErrorMessage(
          error,
          "Unable to create account. Please try again.",
        ),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
        label="Full name"
        type="text"
        autoComplete="name"
        placeholder="Alice Smith"
        icon={<User className="h-4 w-4" aria-hidden="true" />}
        error={errors.name?.message}
        {...register("name")}
      />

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
        autoComplete="new-password"
        placeholder="At least 8 characters"
        hint="Must be 8–128 characters."
        icon={<Lock className="h-4 w-4" aria-hidden="true" />}
        error={errors.password?.message}
        {...register("password")}
      />

      <InputField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        icon={<Lock className="h-4 w-4" aria-hidden="true" />}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button type="submit" fullWidth loading={isSubmitting} className="mt-2">
        {isSubmitting ? "Creating account..." : "Create account"}
      </Button>

      <p className="text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <button
          type="button"
          onClick={onSwitchToSignIn}
          className="font-semibold text-brand-700 hover:text-brand-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          Sign in
        </button>
      </p>
    </form>
  );
}
