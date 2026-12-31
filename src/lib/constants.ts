import type { RecurringFrequency, TransactionType } from "@/types/database";

export const EXPENSE_CATEGORIES = [
  "Housing",
  "Food & Dining",
  "Transportation",
  "Utilities",
  "Health",
  "Subscriptions",
  "Debt & Loans",
  "Savings",
  "Shopping",
  "Travel",
  "Education",
  "Entertainment",
  "Taxes",
  "Other",
] as const;

export const RECURRING_FREQUENCIES: {
  value: RecurringFrequency;
  label: string;
  shortLabel: string;
  monthlyMultiplier: number;
}[] = [
  { value: "weekly", label: "Weekly", shortLabel: "/wk", monthlyMultiplier: 52 / 12 },
  { value: "biweekly", label: "Every 2 weeks", shortLabel: "/2wk", monthlyMultiplier: 26 / 12 },
  { value: "semimonthly", label: "Twice a month", shortLabel: "/half-mo", monthlyMultiplier: 2 },
  { value: "monthly", label: "Monthly", shortLabel: "/mo", monthlyMultiplier: 1 },
  { value: "yearly", label: "Yearly", shortLabel: "/yr", monthlyMultiplier: 1 / 12 },
];

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Bonus",
  "Investments",
  "Rental",
  "Refund",
  "Gift",
  "Other",
] as const;

export const ALL_CATEGORIES = Array.from(
  new Set<string>([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]),
).sort((a, b) => a.localeCompare(b));

export function getCategoriesForType(type: TransactionType): readonly string[] {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export const DEFAULT_CURRENCY = "PHP";

export const CURRENCY_UNITS = new Set([
  "PHP",
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "JPY",
  "SGD",
]);

export const SUGGESTED_FINANCIAL_UNITS = ["PHP", "USD", "EUR", "GBP"] as const;

export const SUGGESTED_MILESTONE_UNITS = [
  "books",
  "workouts",
  "hours",
  "days",
  "projects",
  "lessons",
  "miles",
  "steps",
] as const;

export const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const CHART_CATEGORY_COLORS = [
  "#4f46e5",
  "#6366f1",
  "#818cf8",
  "#334155",
  "#64748b",
  "#94a3b8",
  "#0f766e",
  "#14b8a6",
  "#cbd5e1",
] as const;
