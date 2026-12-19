"use client";

import { Toaster as Sonner, toast } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-right"
      toastOptions={{
        classNames: {
          toast:
            "rounded-xl border border-stone-200 bg-white text-stone-900 shadow-sm",
          title: "text-sm font-medium",
          description: "text-sm text-stone-500",
          success: "border-emerald-200",
          error: "border-red-200",
        },
      }}
    />
  );
}

export { toast };
