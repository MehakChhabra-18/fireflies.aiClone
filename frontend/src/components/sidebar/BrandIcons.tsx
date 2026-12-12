/** Small original marks used by the product-style navigation. */

interface BrandIconProps {
  className?: string;
  "aria-hidden"?: boolean;
  strokeWidth?: number;
}

export function DailyBriefIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="5.4" cy="16.6" r="2.1" fill="currentColor" />
      <path
        d="M5.4 10.8a7.9 7.9 0 0 1 7.8 7.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M5.4 5.5A13.1 13.1 0 0 1 18.5 18.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}

export function RobotIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect
        x="5"
        y="8"
        width="14"
        height="10.5"
        rx="4.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M9.2 8V6.5M14.8 8V6.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="9.7" cy="12.7" r="1.15" fill="currentColor" />
      <circle cx="14.3" cy="12.7" r="1.15" fill="currentColor" />
      <path
        d="M9.8 15.7h4.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M4.2 11.6v3.8M19.8 11.6v3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SparkleIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="m12 3.6 1.7 5.7 5.7 1.7-5.7 1.7-1.7 5.7-1.7-5.7L4.6 11l5.7-1.7L12 3.6Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="18.6" cy="5.4" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function GmailIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M2.5 7.1v10.4c0 .8.7 1.5 1.5 1.5h2.3V9.7L2.5 7.1Z" />
      <path fill="#34A853" d="M17.7 19h2.3c.8 0 1.5-.7 1.5-1.5V7.1l-3.8 2.6V19Z" />
      <path fill="#FBBC04" d="M6.3 9.7v9.3h2.2V12l3.5 2.5 3.5-2.5v7H18V9.7L12 14.1 6.3 9.7Z" />
      <path
        fill="#EA4335"
        d="M2.5 7.1 12 14.1l9.5-7v-.2c0-1.9-2.1-3-3.6-1.9L12 9.7 6.1 5c-1.5-1.1-3.6 0-3.6 1.9v.2Z"
      />
    </svg>
  );
}

export function SlackIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="9.7" y="2.2" width="3.1" height="7.1" rx="1.55" fill="#36C5F0" />
      <rect x="14.7" y="9.7" width="7.1" height="3.1" rx="1.55" fill="#2EB67D" />
      <rect x="11.2" y="14.7" width="3.1" height="7.1" rx="1.55" fill="#ECB22E" />
      <rect x="2.2" y="11.2" width="7.1" height="3.1" rx="1.55" fill="#E01E5A" />
      <rect x="9.7" y="5.5" width="3.1" height="3.1" rx="1.55" fill="#36C5F0" opacity="0.7" />
      <rect x="15.4" y="9.7" width="3.1" height="3.1" rx="1.55" fill="#2EB67D" opacity="0.7" />
      <rect x="11.2" y="15.4" width="3.1" height="3.1" rx="1.55" fill="#ECB22E" opacity="0.7" />
      <rect x="5.5" y="11.2" width="3.1" height="3.1" rx="1.55" fill="#E01E5A" opacity="0.7" />
    </svg>
  );
}

export function FredBotsIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="m8.4 7.8-1.2-3.1M15.6 7.8l1.2-3.1"
        stroke="#C4B5FD"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="6.7" cy="4.1" r="1.05" fill="#C4B5FD" />
      <circle cx="17.3" cy="4.1" r="1.05" fill="#C4B5FD" />
      <rect x="4.7" y="7.5" width="14.6" height="11.2" rx="4.6" fill="#8B5CF6" />
      <circle cx="9.3" cy="12.5" r="1.55" fill="#F5F3FF" />
      <circle cx="14.7" cy="12.5" r="1.55" fill="#F5F3FF" />
      <path
        d="M9.3 16h5.4"
        stroke="#1B102B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.2 18.7v1.8M16.8 18.7v1.8"
        stroke="#8B5CF6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NotionIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.4" y="2.4" width="19.2" height="19.2" rx="2.3" fill="#FFFFFF" />
      <path
        d="M7.3 17.6V6.9h2.1l5 6.7V6.9h2v10.7h-2.1l-5-6.7v6.7H7.3Z"
        fill="#111114"
      />
    </svg>
  );
}

export function OutlookIcon({ className }: BrandIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.4" y="3.2" width="19.2" height="17.6" rx="2" fill="#0F6CBD" />
      <rect x="10.6" y="6.6" width="7.8" height="10.8" rx="1" fill="#FFFFFF" opacity="0.95" />
      <path
        d="M6.3 9.1h3.4v5.8H6.3V9.1Zm1.7 1.1c-.8 0-1.3.7-1.3 1.8s.5 1.8 1.3 1.8 1.3-.7 1.3-1.8-.5-1.8-1.3-1.8Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
