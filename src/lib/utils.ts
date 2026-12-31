import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  CURRENCY_UNITS,
  DEFAULT_CURRENCY,
  LONG_MONTHS,
  SHORT_MONTHS,
} from "@/lib/constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency = DEFAULT_CURRENCY,
  options?: { compact?: boolean; signed?: boolean },
): string {
  const safeCurrency = CURRENCY_UNITS.has(currency.toUpperCase())
    ? currency.toUpperCase()
    : DEFAULT_CURRENCY;

  const formatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: safeCurrency,
    notation: options?.compact ? "compact" : "standard",
    minimumFractionDigits: options?.compact ? 0 : 2,
    maximumFractionDigits: options?.compact ? 1 : 2,
    signDisplay: options?.signed ? "exceptZero" : "auto",
  });

  return formatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(value: number, maxFractionDigits = 2): string {
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatGoalValue(value: number, unit: string): string {
  const trimmed = unit.trim();
  const upper = trimmed.toUpperCase();
  if (CURRENCY_UNITS.has(upper)) {
    const hasFraction = Math.abs(value - Math.round(value)) > 0.001;
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: upper,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
  }

  return `${formatNumber(value)} ${trimmed}`;
}

export function formatPercent(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function clampProgress(current: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  const pct = (current / target) * 100;
  return Math.max(0, Math.min(100, pct));
}

export function computeSavingsRate(income: number, expenses: number): number {
  if (!Number.isFinite(income) || income <= 0) return 0;
  return ((income - expenses) / income) * 100;
}

export function getCurrentYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseMonthParam(value?: string | null): string {
  if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    return value;
  }
  return getCurrentYearMonth();
}

export function parseYearParam(value?: string | null): number {
  if (value && /^\d{4}$/.test(value)) {
    const parsed = Number.parseInt(value, 10);
    if (parsed >= 2000 && parsed <= 2100) {
      return parsed;
    }
  }
  return getCurrentYear();
}

export function getMonthRange(yearMonth: string): { start: string; end: string } {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${yearStr}-${monthStr}-01`,
    end: `${yearStr}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function getYearRange(year: number): { start: string; end: string } {
  return {
    start: `${year}-01-01`,
    end: `${year}-12-31`,
  };
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const date = new Date(
    Number.parseInt(yearStr, 10),
    Number.parseInt(monthStr, 10) - 1 + deltaMonths,
    1,
  );
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(yearMonth: string, short = false): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const monthIdx = Number.parseInt(monthStr, 10) - 1;
  const monthName = (short ? SHORT_MONTHS : LONG_MONTHS)[monthIdx] ?? monthStr;
  return `${monthName} ${yearStr}`;
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number.parseInt(parts[0], 10);
  const month = Number.parseInt(parts[1], 10) - 1;
  const day = Number.parseInt(parts[2], 10);
  const monthName = SHORT_MONTHS[month] ?? parts[1];
  return `${monthName} ${day}, ${year}`;
}

export function getSafeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/dashboard";
  }
  return next;
}

export function getQuickIncrementSteps(
  kind: "financial" | "milestone",
  targetValue: number,
): number[] {
  if (kind === "milestone") {
    if (targetValue >= 100) return [1, 5, 10];
    return [1, 2];
  }
  if (targetValue >= 10000) return [100, 500];
  if (targetValue >= 1000) return [50, 100];
  if (targetValue >= 200) return [25, 50];
  return [10, 25];
}
