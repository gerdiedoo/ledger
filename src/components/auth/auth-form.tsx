"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import { signInAction, signUpAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
  initialError?: string | null;
}

export function AuthForm({
  mode,
  nextPath = "/dashboard",
  initialError = null,
}: AuthFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(initialError);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const isRegister = mode === "register";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    if (!isRegister) {
      formData.set("next", nextPath);
    }

    startTransition(async () => {
      if (isRegister) {
        const result = await signUpAction(formData);
        if (!result.success) {
          setError(result.error ?? "Unable to create account.");
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        if (result.data?.needsEmailConfirmation) {
          setConfirmationEmail(result.data.email);
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } else {
        const result = await signInAction(formData);
        if (!result.success) {
          setError(result.error ?? "Unable to sign in.");
          setFieldErrors(result.fieldErrors ?? {});
          return;
        }
        router.push(result.data?.redirectTo ?? "/dashboard");
        router.refresh();
      }
    });
  };

  if (confirmationEmail) {
    return (
      <Card>
        <CardContent className="space-y-4 py-8 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Check your inbox
            </h1>
            <p className="text-xs leading-relaxed text-muted">
              We sent a confirmation link to{" "}
              <span className="font-medium text-foreground">
                {confirmationEmail}
              </span>
              . Open it to activate your account and continue to Ledger.
            </p>
          </div>
          <Link href="/login" className="block">
            <Button variant="secondary" className="w-full">
              Back to sign in
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {isRegister ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-sm text-muted">
          {isRegister
            ? "Start tracking your income, expenses, and goals."
            : "Sign in to your Ledger workspace."}
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
              >
                {error}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                aria-invalid={Boolean(fieldErrors.email?.length)}
              />
              {fieldErrors.email?.[0] ? (
                <p className="text-xs text-negative">{fieldErrors.email[0]}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                required
                aria-invalid={Boolean(fieldErrors.password?.length)}
              />
              {fieldErrors.password?.[0] ? (
                <p className="text-xs text-negative">
                  {fieldErrors.password[0]}
                </p>
              ) : null}
            </div>

            {isRegister ? (
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  required
                  aria-invalid={Boolean(fieldErrors.confirmPassword?.length)}
                />
                {fieldErrors.confirmPassword?.[0] ? (
                  <p className="text-xs text-negative">
                    {fieldErrors.confirmPassword[0]}
                  </p>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              size="lg"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isRegister ? "Creating account..." : "Signing in..."}</span>
                </>
              ) : isRegister ? (
                "Create account"
              ) : (
                "Sign in"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted">
        {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-medium text-accent underline-offset-4 hover:underline"
        >
          {isRegister ? "Sign in" : "Create one"}
        </Link>
      </p>
    </div>
  );
}
