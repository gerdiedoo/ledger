import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-hover shadow-xs border border-transparent",
  secondary:
    "bg-surface text-foreground border border-border hover:bg-surface-muted",
  subtle:
    "bg-surface-muted text-foreground border border-transparent hover:border-border",
  ghost:
    "bg-transparent text-muted hover:text-foreground hover:bg-surface-muted border border-transparent",
  danger:
    "bg-red-600 text-white hover:bg-red-700 border border-transparent dark:bg-red-500/90 dark:hover:bg-red-500",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs font-medium gap-1.5 rounded-md",
  md: "h-9 px-3.5 text-sm font-medium gap-2 rounded-lg",
  lg: "h-10 px-4 text-sm font-medium gap-2 rounded-lg",
  icon: "h-8 w-8 rounded-md justify-center",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
