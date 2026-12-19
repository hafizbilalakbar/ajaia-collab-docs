import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
          {
            "bg-brand text-white hover:bg-brand-hover shadow-sm": variant === "primary",
            "bg-white text-stone-800 border border-stone-200 hover:bg-stone-50 hover:border-stone-300":
              variant === "secondary" || variant === "outline",
            "bg-transparent text-stone-700 hover:bg-stone-100 hover:text-stone-900":
              variant === "ghost",
            "bg-danger text-white hover:bg-red-700": variant === "danger",
          },
          {
            "h-8 px-3 text-[13px]": size === "sm",
            "h-10 px-4 text-sm": size === "md",
            "h-11 px-5 text-sm": size === "lg",
            "h-9 w-9 p-0": size === "icon",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
