import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeNextPath } from "@/lib/utils";

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function buildRedirectUrl(request: Request, origin: string, path: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";

  if (isLocalEnv) {
    return `${origin}${path}`;
  }
  if (forwardedHost) {
    return `https://${forwardedHost}${path}`;
  }
  return `${origin}${path}`;
}

function redirectToLoginError(
  request: Request,
  origin: string,
  reason?: string,
) {
  const params = new URLSearchParams({ error: "auth_callback_failed" });
  if (reason) {
    params.set("reason", reason);
  }
  return NextResponse.redirect(
    buildRedirectUrl(request, origin, `/login?${params.toString()}`),
  );
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = getSafeNextPath(searchParams.get("next"));
  const upstreamError = searchParams.get("error");
  const upstreamErrorCode = searchParams.get("error_code");

  if (upstreamError || upstreamErrorCode) {
    console.error("Auth callback upstream error:", {
      error: upstreamError,
      error_code: upstreamErrorCode,
      error_description: searchParams.get("error_description"),
    });
    const reason =
      upstreamErrorCode === "otp_expired" ? "expired" : undefined;
    return redirectToLoginError(request, origin, reason);
  }

  const supabase = await createClient();

  if (tokenHash && type && VALID_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      return NextResponse.redirect(buildRedirectUrl(request, origin, next));
    }

    console.error("Auth callback verifyOtp failed:", {
      code: error.code,
      message: error.message,
    });
    const reason =
      error.code === "otp_expired" ||
      error.message.toLowerCase().includes("expired")
        ? "expired"
        : undefined;
    return redirectToLoginError(request, origin, reason);
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(buildRedirectUrl(request, origin, next));
    }

    console.error("Auth callback exchangeCodeForSession failed:", {
      code: error.code,
      name: error.name,
      message: error.message,
    });

    // If the user already has a valid session (e.g., double-clicked or link
    // was prefetched after confirming), continue into the app instead of
    // showing an error.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      return NextResponse.redirect(buildRedirectUrl(request, origin, next));
    }

    const isMissingVerifier =
      error.code === "pkce_code_verifier_not_found" ||
      error.name === "AuthPKCECodeVerifierMissingError" ||
      error.message.toLowerCase().includes("code verifier");

    const reason = isMissingVerifier
      ? "pkce_verifier_missing"
      : error.code === "otp_expired" ||
          error.message.toLowerCase().includes("expired")
        ? "expired"
        : undefined;
    return redirectToLoginError(request, origin, reason);
  }

  console.error("Auth callback missing code and token_hash params.");
  return redirectToLoginError(request, origin);
}
