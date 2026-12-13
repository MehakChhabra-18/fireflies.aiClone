import Link from "next/link";

import { LandingLogo } from "@/components/landing/LandingLogo";

/**
 * Landing header. It uses the hero's exact `#10082D` background so the two
 * sections read as one continuous dark surface, with no border, shadow or
 * translucent tint at the boundary.
 */
export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 bg-[#10082D]">
      <div className="mx-auto flex h-[82px] w-full max-w-[1390px] items-center justify-between px-6 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-2.5" aria-label="fireflies.ai home">
          <LandingLogo size={28} />
          <span className="text-[16px] font-medium tracking-[-0.01em] text-white">
            fireflies.ai
          </span>
        </Link>
        <Link
          href="/home"
          className="flex h-[42px] items-center rounded-[6px] bg-[#7047F5] px-7 text-[14px] font-semibold text-white transition-colors hover:bg-[#5c35e0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#10082D]"
        >
          Get Started
        </Link>
      </div>
    </header>
  );
}

export default LandingHeader;
