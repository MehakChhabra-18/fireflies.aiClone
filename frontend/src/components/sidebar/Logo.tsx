import { cn } from "@/lib/cn";

/**
 * Original placeholder mark for Fireflies.ai Clone — an audio-level glyph.
 * Deliberately not derived from any existing product logo.
 */
export function Logo({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md bg-accent text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        fill="currentColor"
      >
        <rect x="3" y="9" width="3.4" height="6" rx="1.7" />
        <rect x="8.4" y="5" width="3.4" height="14" rx="1.7" />
        <rect x="13.8" y="7.5" width="3.4" height="9" rx="1.7" />
        <rect x="19.2" y="10" width="3.4" height="4" rx="1.7" opacity="0.7" />
      </svg>
    </span>
  );
}

export default Logo;
