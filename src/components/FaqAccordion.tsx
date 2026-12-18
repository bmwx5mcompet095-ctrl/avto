import React, { useState } from 'react';
import { FaqEntry } from '../types/car';
import { Icon } from './Icon';
import { SurfaceMode } from './ui/UiKit';

interface FaqAccordionProps {
  items: FaqEntry[];
  surface?: SurfaceMode;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({ items, surface = 'light' }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const isLight = surface === 'light';

  if (!items || items.length === 0) return null;

  return (
    <div
      className={`border-y divide-y text-left ${
        isLight
          ? 'border-[#E3E5E8] divide-[#E3E5E8]'
          : 'border-[#2A2D33] divide-[#2A2D33]'
      }`}
    >
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full min-h-[56px] py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="font-medium text-[17px] leading-[24px]">{item.q}</span>
              <span className="w-11 h-11 shrink-0 inline-flex items-center justify-center">
                <Icon name={isOpen ? 'close' : 'plus'} size={18} />
              </span>
            </button>
            {isOpen && (
              <p
                className={`pb-5 text-[15px] leading-[22px] max-w-3xl ${
                  isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'
                }`}
              >
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};
