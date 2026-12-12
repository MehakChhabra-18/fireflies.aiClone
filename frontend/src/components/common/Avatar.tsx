import { cn } from "@/lib/cn";

export interface AvatarProps {
  /** Fallback initials, e.g. "MK". */
  name: string;
  size?: "sm" | "md";
  className?: string;
}

const sizeClasses = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-xs",
};

/** Initials-based avatar (no external image service). */
export function Avatar({ name, size = "md", className }: AvatarProps) {
  const initials = name
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-medium text-accent-ink ring-1 ring-accent/30",
        sizeClasses[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}

export default Avatar;
