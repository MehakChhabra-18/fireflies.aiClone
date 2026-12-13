import { cn } from "@/lib/cn";

/**
 * Product mark: a dark tile with a bright blue rim and a traced M.
 * It is an original geometric mark, not a copy of another company's asset.
 */
export function Logo({
  size = 32,
  className,
  ringOffsetClassName = "ring-offset-shell",
}: {
  size?: number;
  className?: string;
  ringOffsetClassName?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-[8px]",
        "border-[1.5px] border-[#4f7dff] bg-[#0b1020]",
        "ring-1 ring-[#a855f7]/75 ring-offset-1",
        ringOffsetClassName,
        "shadow-[0_0_0_1px_rgba(79,125,255,0.18)_inset,0_0_12px_rgba(59,91,252,0.38)]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_32%_18%,rgba(79,125,255,0.22),transparent_55%)]" />
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.67)}
        height={Math.round(size * 0.67)}
        fill="none"
        className="relative"
      >
        <path
          d="M7.2 18V7.2l4.8 4.4 4.8-4.4V18"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default Logo;
