import React, { useId } from 'react';

interface AnStayLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
} as const;

const TITLE_SIZES = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
} as const;

/**
 * Custom vector logo for AnStay:
 * - Bold capital letter "A" fused seamlessly with an A-frame homestay house
 * - Glowing 4-pane attic window and welcoming arched doorway in warm terracotta
 * - Deep pine-green rounded squircle background
 */
export function AnStayMark({
  className = 'h-10 w-10',
}: {
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const bgGradientId = `anstay-bg-${uid}`;
  const accentGradientId = `anstay-accent-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={bgGradientId}
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#265f47" />
          <stop offset="100%" stopColor="#16392a" />
        </linearGradient>
        <linearGradient
          id={accentGradientId}
          x1="28"
          y1="27"
          x2="36"
          y2="51"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f4b98a" />
          <stop offset="100%" stopColor="#d96b43" />
        </linearGradient>
      </defs>

      {/* Rounded squircle emblem */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill={`url(#${bgGradientId})`}
      />

      {/* Subtle inner frame */}
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="13.5"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="1.2"
      />

      {/* Subtle horizon curve grounding the homestay */}
      <path
        d="M10.5 51.5C18 49.5 25 49 32 49C39 49 46 49.5 53.5 51.5"
        stroke="#95d5b2"
        strokeOpacity="0.35"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Bold capital letter "A" forming the A-frame homestay silhouette */}
      <path
        d="M15 49L31.1 14.4C31.45 13.65 32.55 13.65 32.9 14.4L49 49"
        stroke="#faf8f5"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Horizontal crossbar of the letter "A" */}
      <path
        d="M21 38.2H43"
        stroke="#faf8f5"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Cozy 4-pane attic window nestled inside the upper triangle of "A" */}
      <rect x="28.6" y="27.2" width="2.8" height="2.8" rx="0.6" fill={`url(#${accentGradientId})`} />
      <rect x="32.6" y="27.2" width="2.8" height="2.8" rx="0.6" fill={`url(#${accentGradientId})`} />
      <rect x="28.6" y="31.2" width="2.8" height="2.8" rx="0.6" fill={`url(#${accentGradientId})`} />
      <rect x="32.6" y="31.2" width="2.8" height="2.8" rx="0.6" fill={`url(#${accentGradientId})`} />

      {/* Welcoming arched doorway centered under the crossbar of "A" */}
      <path
        d="M28 50.2V44.8C28 42.6 29.8 40.8 32 40.8C34.2 40.8 36 42.6 36 44.8V50.2H28Z"
        fill={`url(#${accentGradientId})`}
      />
    </svg>
  );
}

export function AnStayLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  inverted = false,
  className = '',
}: AnStayLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <AnStayMark className={`${ICON_SIZES[size]} shrink-0 drop-shadow-xs`} />
      {showWordmark && (
        <span className="leading-tight text-left">
          <span
            className={`block font-extrabold tracking-tight ${TITLE_SIZES[size]}`}
          >
            <span className={inverted ? 'text-white' : 'text-[#1f4d3a]'}>An</span>
            <span className={inverted ? 'text-[#f3b283]' : 'text-[#d96b43] dark:text-[#e57c54]'}>
              Stay
            </span>
          </span>
          {showTagline && (
            <span
              className={`block text-[10.5px] font-medium ${
                inverted ? 'text-emerald-100/80' : 'text-stone-500'
              }`}
            >
              Chốn dừng chân bình yên
            </span>
          )}
        </span>
      )}
    </span>
  );
}
