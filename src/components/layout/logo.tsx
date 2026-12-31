import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white shadow-xs">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2.5" y="9" width="2.5" height="4.5" rx="0.75" fill="currentColor" />
          <rect x="6.75" y="5.5" width="2.5" height="8" rx="0.75" fill="currentColor" />
          <rect x="11" y="2.5" width="2.5" height="11" rx="0.75" fill="currentColor" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-foreground">
        Ledger
      </span>
    </span>
  );
}
