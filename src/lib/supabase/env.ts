export function getSupabaseEnv(): { url: string; publishableKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw new Error(
      "Missing environment variable NEXT_PUBLIC_SUPABASE_URL. Add it to .env.local or your Vercel project settings.",
    );
  }

  if (!publishableKey) {
    throw new Error(
      "Missing environment variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Add it to .env.local or your Vercel project settings.",
    );
  }

  return { url, publishableKey };
}
