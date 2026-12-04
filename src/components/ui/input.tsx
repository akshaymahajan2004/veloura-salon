import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function Label({ className, children, required, ...props }: LabelProps) {
  return (
    <label
      className={cn(
        "block text-[11px] uppercase tracking-[0.18em] text-[#A5A1A0] mb-2 font-medium",
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-[#C87940] ml-1" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={error ? "true" : undefined}
        className={cn(
          "w-full h-11 px-3.5 bg-[#141418] text-[#F1EDE5] text-sm placeholder:text-[#726E6D]",
          "border border-white/15 rounded-[2px] transition-colors duration-200",
          "hover:border-white/25 focus:border-[#C87940] focus:outline-none",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          error && "border-[#D95D5B] focus:border-[#D95D5B]",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={error ? "true" : undefined}
        className={cn(
          "w-full min-h-[112px] p-3.5 bg-[#141418] text-[#F1EDE5] text-sm placeholder:text-[#726E6D]",
          "border border-white/15 rounded-[2px] transition-colors duration-200 resize-y",
          "hover:border-white/25 focus:border-[#C87940] focus:outline-none",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          error && "border-[#D95D5B] focus:border-[#D95D5B]",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        aria-invalid={error ? "true" : undefined}
        className={cn(
          "w-full h-11 px-3.5 bg-[#141418] text-[#F1EDE5] text-sm",
          "border border-white/15 rounded-[2px] transition-colors duration-200",
          "hover:border-white/25 focus:border-[#C87940] focus:outline-none",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          error && "border-[#D95D5B] focus:border-[#D95D5B]",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs text-[#E57B79]">
      {message}
    </p>
  );
}

