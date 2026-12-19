import React from 'react';
import { SALON_NAME } from '../data/config';

interface BrandLogoProps {
  surface?: 'light' | 'dark';
  label?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  surface = 'light',
  label = SALON_NAME,
}) => {
  const parts = label.trim().split(/\s+/);
  const first = parts[0] || label;
  const rest = parts.slice(1).join(' ');

  return (
    <span
      className={`inline-flex items-baseline gap-2 whitespace-nowrap shrink-0 select-none ${
        surface === 'dark' ? 'text-[#F4F2EE]' : 'text-[#0B0B0C]'
      }`}
    >
      <span className="font-semibold uppercase tracking-[0.06em] text-[15px] sm:text-[16px] leading-none">
        {first}
      </span>
      {rest && (
        <span
          className={`font-normal uppercase tracking-[0.12em] text-[12px] leading-none ${
            surface === 'dark' ? 'text-[#B9B6AF]' : 'text-[#5C5A55]'
          }`}
        >
          {rest}
        </span>
      )}
    </span>
  );
};
