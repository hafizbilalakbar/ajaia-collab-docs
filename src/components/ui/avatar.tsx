import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";

export function Avatar({
  name,
  email,
  size = "md",
  className,
}: {
  name?: string | null;
  email?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = getInitials(name, email);
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-stone-200 text-stone-700 font-medium select-none shrink-0",
        {
          "h-7 w-7 text-[11px]": size === "sm",
          "h-9 w-9 text-xs": size === "md",
          "h-11 w-11 text-sm": size === "lg",
        },
        className
      )}
      aria-label={name || email || "User"}
      title={name || email || undefined}
    >
      {initials}
    </div>
  );
}
