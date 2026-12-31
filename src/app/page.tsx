import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Target,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-16 sm:px-6 sm:py-24">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
            Private by design · Row Level Security enabled
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Clarity over your money and your goals.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-muted">
            Ledger is a focused workspace for tracking monthly income, expenses,
            savings rate, and monthly or yearly goals—without spreadsheet sprawl.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/register">
              <Button variant="primary" size="lg">
                <span>Start tracking free</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="lg">
                Sign in
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Wallet className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">
              Monthly Cashflow
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Log income and expenses with categories and notes. Filter by type,
              category, period, or keyword in seconds.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Target className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">
              Monthly &amp; Yearly Goals
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Track savings targets and personal milestones side by side with
              one-click increments and automatic completion status.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <BarChart3 className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">
              Actionable Analytics
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Compare monthly income vs. expenses, break down spending by
              category, and watch your net savings rate trend over the year.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
