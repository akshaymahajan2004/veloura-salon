import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border border-white/12 bg-[#141418]/70 px-6 py-14 text-center flex flex-col items-center justify-center",
        className
      )}
    >
      {icon && (
        <div className="mb-4 h-11 w-11 rounded-full border border-white/15 bg-[#19191E] flex items-center justify-center text-[#C6A574]">
          {icon}
        </div>
      )}
      <h3 className="font-display text-2xl text-[#F1EDE5]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[#A5A1A0] leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

