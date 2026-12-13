"use client";

import { useId } from "react";

export interface BotAvatarProps {
  color: string;
  background: string;
  outfit?: string;
  className?: string;
}

/** Stylised local bot illustration used by the Bots wizard. */
export function BotAvatar({ color, background, outfit = "Classic", className }: BotAvatarProps) {
  const id = useId().replace(/:/g, "");
  const initials = outfit.replace(/\s+/g, "").slice(0, 2).toUpperCase();

  return (
    <div
      className={className}
      style={{
        background: `radial-gradient(circle at 50% 36%, ${background}, #08080c 76%)`,
      }}
    >
      <svg viewBox="0 0 240 320" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-head`} x1="0.18" y1="0" x2="0.86" y2="1">
            <stop offset="0%" stopColor="#f2edff" />
            <stop offset="34%" stopColor={color} />
            <stop offset="100%" stopColor="#3b1d73" />
          </linearGradient>
          <linearGradient id={`${id}-body`} x1="0.2" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#e9e2ff" stopOpacity="0.9" />
            <stop offset="30%" stopColor={color} />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#241a38" />
            <stop offset="100%" stopColor="#0c0814" />
          </linearGradient>
          <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={color} stopOpacity="0.42" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-tip`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor={color} />
          </radialGradient>
        </defs>

        <ellipse cx="120" cy="184" rx="108" ry="128" fill={`url(#${id}-glow)`} />
        <ellipse cx="120" cy="291" rx="66" ry="13" fill="#000000" opacity="0.42" />

        {/* Antennae */}
        <path d="M95 74V42" stroke={color} strokeWidth="8" strokeLinecap="round" />
        <path d="M145 74V42" stroke={color} strokeWidth="8" strokeLinecap="round" />
        <circle cx="95" cy="36" r="11" fill={`url(#${id}-tip)`} />
        <circle cx="145" cy="36" r="11" fill={`url(#${id}-tip)`} />
        <circle cx="91.5" cy="32.5" r="3" fill="#ffffff" opacity="0.75" />
        <circle cx="141.5" cy="32.5" r="3" fill="#ffffff" opacity="0.75" />

        {/* Head */}
        <rect x="52" y="64" width="136" height="116" rx="58" fill={`url(#${id}-head)`} />
        <rect x="52" y="64" width="136" height="116" rx="58" fill={`url(#${id}-shine)`} opacity="0.55" />
        <ellipse cx="92" cy="91" rx="34" ry="17" fill="#ffffff" opacity="0.24" transform="rotate(-16 92 91)" />

        {/* Side pods */}
        <rect x="43" y="108" width="13" height="30" rx="6.5" fill={color} />
        <rect x="184" y="108" width="13" height="30" rx="6.5" fill={color} />
        <rect x="46" y="113" width="4" height="20" rx="2" fill="#ffffff" opacity="0.25" />
        <rect x="187" y="113" width="4" height="20" rx="2" fill="#ffffff" opacity="0.25" />

        {/* Face screen */}
        <rect x="75" y="91" width="90" height="65" rx="31" fill={`url(#${id}-screen)`} />
        <rect x="75" y="91" width="90" height="65" rx="31" fill="none" stroke="#ffffff" strokeOpacity="0.08" />

        {/* Eyes */}
        <ellipse cx="102" cy="120" rx="10" ry="12" fill="#ffffff" />
        <ellipse cx="138" cy="120" rx="10" ry="12" fill="#ffffff" />
        <circle cx="104.5" cy="123" r="4.2" fill="#1b102b" />
        <circle cx="140.5" cy="123" r="4.2" fill="#1b102b" />
        <circle cx="99.5" cy="115.5" r="2.6" fill="#ffffff" opacity="0.95" />
        <circle cx="135.5" cy="115.5" r="2.6" fill="#ffffff" opacity="0.95" />

        {/* Smile + cheeks */}
        <path
          d="M111 139c4.5 4.2 13.5 4.2 18 0"
          stroke="#c4b5fd"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="84" cy="134" r="3" fill="#f9a8d4" opacity="0.5" />
        <circle cx="156" cy="134" r="3" fill="#f9a8d4" opacity="0.5" />

        {/* Neck */}
        <rect x="108" y="170" width="24" height="14" rx="7" fill="#2a1740" />

        {/* Body */}
        <path
          d="M85 180h70l18 55c2.6 8-3.4 15-11.8 15H78.8c-8.4 0-14.4-7-11.8-15l18-55Z"
          fill={`url(#${id}-body)`}
        />
        <path
          d="M85 180h70l18 55c2.6 8-3.4 15-11.8 15H78.8c-8.4 0-14.4-7-11.8-15l18-55Z"
          fill={`url(#${id}-shine)`}
          opacity="0.45"
        />
        <path d="M94 180h52v7c0 5-4 9-9 9H103c-5 0-9-4-9-9v-7Z" fill="#1b102b" opacity="0.5" />
        <path d="M89 184h28l-11 60H75l14-60Z" fill="#ffffff" opacity="0.08" />

        {/* Chest badge */}
        <rect x="107" y="200" width="26" height="22" rx="7" fill="#1b102b" opacity="0.92" />
        <text
          x="120"
          y="215.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#ffffff"
          letterSpacing="0.4"
        >
          {initials || "M"}
        </text>

        {/* Feet */}
        <rect x="84" y="248" width="32" height="30" rx="15" fill={color} />
        <rect x="124" y="248" width="32" height="30" rx="15" fill={color} />
        <rect x="84" y="248" width="32" height="30" rx="15" fill={`url(#${id}-shine)`} opacity="0.4" />
        <rect x="124" y="248" width="32" height="30" rx="15" fill={`url(#${id}-shine)`} opacity="0.4" />
        <path d="M88 270h24M128 270h24" stroke="#2a1740" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      </svg>
    </div>
  );
}

export default BotAvatar;
