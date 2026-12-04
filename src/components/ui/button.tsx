import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "icon";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#C87940] text-[#0A0A0C] hover:bg-[#D88A50] active:bg-[#B86A32] border border-[#C87940] font-medium tracking-[0.08em] uppercase",
  secondary:
    "bg-[#19191E] text-[#F1EDE5] hover:bg-[#23232A] active:bg-[#141418] border border-white/15 font-medium tracking-[0.06em] uppercase",
  outline:
    "bg-transparent text-[#F1EDE5] hover:bg-white/[0.06] hover:border-[#C6A574]/60 active:bg-white/[0.03] border border-white/20 font-medium tracking-[0.08em] uppercase",
  ghost:
    "bg-transparent text-[#F1EDE5] hover:bg-white/[0.06] active:bg-white/[0.03] border border-transparent",
  icon:
    "bg-[#19191E]/90 text-[#F1EDE5] hover:bg-[#24242B] hover:border-[#C6A574]/50 border border-white/15 rounded-full",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-11 px-6 text-xs",
  lg: "h-13 px-8 text-xs",
  icon: "h-10 w-10 p-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = variant === "icon" ? "icon" : "md",
      isLoading = false,
      loadingText,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={isLoading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2.5 whitespace-nowrap transition-all duration-200 cursor-pointer select-none",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C87940]",
          "disabled:opacity-45 disabled:pointer-events-none active:scale-[0.985]",
          variant !== "icon" && "rounded-[2px]",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>{loadingText ?? children}</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

