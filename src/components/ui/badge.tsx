import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeVariant =
  | "default"
  | "copper"
  | "champagne"
  | "success"
  | "warning"
  | "error";

const badgeStyles: Record<BadgeVariant, string> = {
  default: "bg-white/[0.06] text-[#F1EDE5] border-white/15",
  copper: "bg-[#C87940]/15 text-[#E8A574] border-[#C87940]/40",
  champagne: "bg-[#C6A574]/12 text-[#DEC195] border-[#C6A574]/35",
  success: "bg-[#45A373]/15 text-[#6ED29D] border-[#45A373]/35",
  warning: "bg-[#D69E4E]/15 text-[#ECC078] border-[#D69E4E]/35",
  error: "bg-[#D95D5B]/15 text-[#EE8886] border-[#D95D5B]/35",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.18em] font-medium border rounded-[2px]",
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}

