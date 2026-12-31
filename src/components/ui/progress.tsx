import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  barClassName?: string;
  completed?: boolean;
}

export function ProgressBar({
  value,
  className,
  barClassName,
  completed = false,
}: ProgressBarProps) {
  const safeValue = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(safeValue)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-surface-muted",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-300",
          completed ? "bg-emerald-500" : "bg-accent",
          barClassName,
        )}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
