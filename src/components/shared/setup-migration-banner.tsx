import { Database } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface SetupMigrationBannerProps {
  migrationFile?: string;
  featureLabel?: string;
}

export function SetupMigrationBanner({
  migrationFile = "supabase/migrations/20270102000000_recurring_and_loans.sql",
  featureLabel = "recurring transactions and loan tracking",
}: SetupMigrationBannerProps) {
  return (
    <Card className="border-amber-500/30 bg-amber-500/5">
      <CardContent className="flex items-start gap-3 p-4">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
          <Database className="h-4 w-4" />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-semibold text-foreground">
            One-time database setup required
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            Run the new migration file{" "}
            <code className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground">
              {migrationFile}
            </code>{" "}
            in your Supabase Dashboard SQL Editor to enable {featureLabel}.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
