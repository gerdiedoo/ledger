import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { getSafeNextPath } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sign in",
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string; reason?: string }>;
}

function getAuthErrorMessage(error?: string, reason?: string): string | null {
  if (error !== "auth_callback_failed") {
    return null;
  }
  switch (reason) {
    case "pkce_verifier_missing":
      return "Please open the verification link in the same browser where you signed up, or sign in with your email and password.";
    case "expired":
      return "That verification link has expired or was already used. If your account is already confirmed, sign in below.";
    default:
      return "Email verification link expired or was invalid. Please sign in or try again.";
  }
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);
  const initialError = getAuthErrorMessage(params.error, params.reason);

  return (
    <AuthForm mode="login" nextPath={nextPath} initialError={initialError} />
  );
}
