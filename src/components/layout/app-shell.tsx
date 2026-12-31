"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  Landmark,
  LayoutDashboard,
  ListTodo,
  LogOut,
  NotebookPen,
  PiggyBank,
  Repeat,
  Target,
} from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", shortLabel: "Ledger", icon: ArrowLeftRight },
  { href: "/notes", label: "Notes", shortLabel: "Notes", icon: NotebookPen },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", icon: ListTodo },
  { href: "/calendar", label: "Calendar", shortLabel: "Calendar", icon: CalendarDays },
  { href: "/recurring", label: "Recurring", shortLabel: "Auto", icon: Repeat },
  { href: "/savings", label: "Savings", shortLabel: "Save", icon: PiggyBank },
  { href: "/loans", label: "Loans", shortLabel: "Loans", icon: Landmark },
  { href: "/goals", label: "Goals", shortLabel: "Goals", icon: Target },
  { href: "/analytics", label: "Analytics", shortLabel: "Stats", icon: BarChart3 },
] as const;

interface AppShellProps {
  userEmail: string;
  children: ReactNode;
}

export function AppShell({ userEmail, children }: AppShellProps) {
  const pathname = usePathname();

  const initial = userEmail.charAt(0).toUpperCase() || "U";

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-surface md:flex">
        <div className="flex h-14 items-center px-5">
          <Link href="/dashboard" className="focus-visible:outline-none">
            <Logo />
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-3" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-border p-3">
          <ThemeToggle showLabel />

          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-xs font-semibold text-foreground">
              {initial}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs text-muted">
              {userEmail}
            </span>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Sign out</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Content Wrapper */}
      <div className="flex min-w-0 flex-1 flex-col md:pl-60">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md md:hidden">
          <Link href="/dashboard" className="focus-visible:outline-none">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Sign out"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 pb-32 sm:px-6 md:px-8 md:py-8 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex h-12 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  active ? "text-accent" : "text-muted hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
