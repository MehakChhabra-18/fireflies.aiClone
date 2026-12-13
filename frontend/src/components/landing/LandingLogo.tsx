import Image from "next/image";

/** The supplied Fireflies “F” mark, used with the fireflies.ai wordmark. */
export function LandingLogo({ size = 28 }: { size?: number }) {
  return (
    <Image
      src="/landing/fireflies-logo.png"
      alt=""
      width={27}
      height={27}
      className="shrink-0 object-contain"
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}

export default LandingLogo;
