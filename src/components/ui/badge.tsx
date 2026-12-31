import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "accent" | "positive" | "negative" | "outline";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-muted border-transparent",
  accent: "bg-accent-soft text-accent border-transparent",
  positive:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-transparent",
  negative: "bg-red-500/10 text-red-700 dark:text-red-400 border-transparent",
  outline: "bg-transparent text-muted border-border",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4",
        badgeClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
