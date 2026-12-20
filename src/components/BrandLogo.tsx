import React from 'react';
import { getSalonInitials, SALON_NAME } from '../data/config';

interface BrandLogoProps {
  surface?: 'light' | 'dark';
  label?: string;
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  surface = 'light',
  label = SALON_NAME,
  showWordmark = true,
}) => {
  const effectiveLabel = label.trim() || SALON_NAME;
  const initials = getSalonInitials(effectiveLabel);
  const parts = effectiveLabel.split(/\s+/);
  const first = parts[0] || effectiveLabel;
  const rest = parts.slice(1).join(' ');
  const isDark = surface === 'dark';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${
        isDark ? 'text-[#F4F2EE]' : 'text-[#0B0B0C]'
      }`}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="26"
          height="26"
          fill={isDark ? '#F4F2EE' : '#0B0B0C'}
        />
        <rect
          x="2.5"
          y="2.5"
          width="21"
          height="21"
          stroke={isDark ? '#0B0B0C' : '#F4F2EE'}
          strokeOpacity="0.3"
          strokeWidth="1"
        />
        <text
          x="13"
          y="13.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={isDark ? '#0B0B0C' : '#F4F2EE'}
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="0.04em"
          fontFamily="-apple-system, BlinkMacSystemFont, system-ui, sans-serif"
        >
          {initials}
        </text>
      </svg>

      {showWordmark && (
        <span className="inline-flex items-baseline gap-2">
          <span className="font-semibold uppercase tracking-[0.06em] text-[15px] sm:text-[16px] leading-none">
            {first}
          </span>
          {rest && (
            <span
              className={`font-normal uppercase tracking-[0.12em] text-[12px] leading-none ${
                isDark ? 'text-[#B9B6AF]' : 'text-[#5C5A55]'
              }`}
            >
              {rest}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
