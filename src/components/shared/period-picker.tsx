"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthLabel, shiftYearMonth } from "@/lib/utils";

interface MonthPickerProps {
  value: string; // YYYY-MM
  paramName?: string;
}

export function MonthPicker({ value, paramName = "month" }: MonthPickerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateMonth = (nextMonth: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(paramName, nextMonth);
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5">
      <button
        type="button"
        onClick={() => updateMonth(shiftYearMonth(value, -1))}
        aria-label="Previous month"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[8.5rem] px-2 text-center text-xs font-medium tabular-nums text-foreground sm:text-sm">
        {formatMonthLabel(value)}
      </span>
      <button
        type="button"
        onClick={() => updateMonth(shiftYearMonth(value, 1))}
        aria-label="Next month"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

interface YearPickerProps {
  value: number;
  paramName?: string;
}

export function YearPicker({ value, paramName = "year" }: YearPickerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateYear = (nextYear: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(paramName, String(nextYear));
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5">
      <button
        type="button"
        onClick={() => updateYear(value - 1)}
        aria-label="Previous year"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[4.5rem] px-2 text-center text-xs font-medium tabular-nums text-foreground sm:text-sm">
        {value}
      </span>
      <button
        type="button"
        onClick={() => updateYear(value + 1)}
        aria-label="Next year"
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
