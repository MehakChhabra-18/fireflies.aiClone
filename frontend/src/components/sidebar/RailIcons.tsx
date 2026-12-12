import type { ReactNode } from "react";

interface RailIconProps {
  className?: string;
  strokeWidth?: number;
  "aria-hidden"?: boolean;
}

function RailSvg({
  children,
  className,
  strokeWidth = 1.65,
}: RailIconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function RailHomeIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <path d="M4 10.35 12 4l8 6.35" />
      <path d="M6.2 9.25v9a1.6 1.6 0 0 0 1.6 1.6h8.4a1.6 1.6 0 0 0 1.6-1.6v-9" />
      <path d="M9.9 19.85v-5h4.2v5" />
    </RailSvg>
  );
}

export function RailVideoIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <rect x="3.15" y="7" width="11.9" height="10" rx="3" />
      <path d="m15.05 10.35 4.8-2.6v8.5l-4.8-2.6" />
    </RailSvg>
  );
}

export function RailRobotIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <rect x="5" y="8.2" width="14" height="10.1" rx="4.6" />
      <path d="M9 8.2V6.3M15 8.2V6.3" />
      <circle cx="9" cy="5.1" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="15" cy="5.1" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="9.55" cy="12.7" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="14.45" cy="12.7" r="1.15" fill="currentColor" stroke="none" />
      <path d="M9.8 15.6h4.4" />
      <path d="M3.7 11.5v3.5M20.3 11.5v3.5" />
    </RailSvg>
  );
}

export function RailCalendarPlusIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <rect x="4" y="5.5" width="16" height="15" rx="2.5" />
      <path d="M8 3.5v4M16 3.5v4M4 9.5h16" />
      <path d="M12.1 12.4v5.2M9.5 15h5.2" />
    </RailSvg>
  );
}

export function RailSparkleIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <path d="m12 3.5 1.75 6.75L20.5 12l-6.75 1.75L12 20.5l-1.75-6.75L3.5 12l6.75-1.75L12 3.5Z" />
      <circle cx="19.1" cy="4.9" r="1.05" fill="currentColor" stroke="none" />
    </RailSvg>
  );
}

export function RailWaveIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <path d="M4 10.5v3M7.5 7v10M11 9.3v5.4M14.5 6.5v11M18 9v6" />
    </RailSvg>
  );
}

export function RailBriefcaseIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <rect x="3.5" y="8" width="17" height="11" rx="2.5" />
      <path d="M9 8V6.6c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6V8" />
      <path d="M9.4 12.4h5.2" />
    </RailSvg>
  );
}

export function RailBoltIcon(props: RailIconProps) {
  return (
    <RailSvg {...props}>
      <path d="M13.2 3 6.5 13h4.7l-.4 8 6.7-10h-4.7l.4-8Z" />
    </RailSvg>
  );
}
