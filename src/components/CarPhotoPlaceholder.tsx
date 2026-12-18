import React from 'react';
import { DEFAULT_CAR_TINT } from '../data/config';
import { SurfaceMode } from './ui/UiKit';

interface CarPhotoPlaceholderProps {
  brand?: string;
  model?: string;
  label?: string;
  tint?: string;
  surface?: SurfaceMode;
}

export const CarPhotoPlaceholder: React.FC<CarPhotoPlaceholderProps> = ({
  brand = 'Prestige Motors',
  model,
  label = 'Фото готовится',
  tint = DEFAULT_CAR_TINT,
  surface = 'light',
}) => {
  const isLight = surface === 'light';
  const bg = isLight ? '#E7E6E3' : '#0A0A0B';

  return (
    <div
      style={{ backgroundColor: bg }}
      className={`w-full h-full relative flex flex-col items-center justify-center p-6 text-center select-none overflow-hidden rounded-none ${
        isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'
      }`}
    >
      {model && (
        <span
          aria-hidden="true"
          className="font-display font-extrabold uppercase text-[28px] md:text-[36px] leading-none tracking-[-0.02em] pointer-events-none select-none opacity-15 max-w-full mb-2"
        >
          {model}
        </span>
      )}
      <svg
        width="104"
        height="40"
        viewBox="0 0 120 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="mb-3 opacity-70"
      >
        <path d="M8 31H18L24 37H38L44 31H76L82 37H96L102 31H112V24L100 20L82 10H40L22 20L8 24V31Z" />
        <path d="M29 20H90" />
        <circle cx="30" cy="34" r="5" />
        <circle cx="88" cy="34" r="5" />
      </svg>
      <p
        className={`text-[13px] font-medium ${
          isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'
        }`}
      >
        {brand}
      </p>
      {label && <p className="text-[12px] mt-1">{label}</p>}
    </div>
  );
};
