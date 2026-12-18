import React from 'react';

interface BrandLogoProps {
  surface?: 'light' | 'dark';
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  surface = 'light',
  compact = false,
}) => {
  const isLight = surface === 'light';

  return (
    <span
      className={`font-display inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0 select-none ${
        isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'
      }`}
    >
      <span
        className={`font-extrabold uppercase tracking-[0.04em] leading-none ${
          compact ? 'text-[16px]' : 'text-[18px] sm:text-[20px]'
        }`}
      >
        PRESTIGE
      </span>
      <span
        className={`font-normal uppercase tracking-[0.18em] leading-none ${
          compact ? 'text-[10px]' : 'text-[11px]'
        } ${isLight ? 'text-[#5A5F66]' : 'text-[#FFFFFF]/80'}`}
      >
        MOTORS
      </span>
    </span>
  );
};
