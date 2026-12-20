import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { FaqEntry } from '../types/car';

export const FaqAccordion: React.FC<{ items: FaqEntry[] }> = ({ items }) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  if (!items.length) return null;

  return (
    <div className="border-t border-[rgba(11,11,12,0.14)]">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="border-b border-[rgba(11,11,12,0.14)]">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="pressable w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:opacity-75"
            >
              <span className="text-[16px] leading-[24px] font-medium text-[#0B0B0C]">
                {item.q}
              </span>
              <Plus
                size={18}
                strokeWidth={1.5}
                data-open={isOpen}
                className="shrink-0 pm-plus-icon"
              />
            </button>
            <div className="pm-accordion-panel" data-open={isOpen}>
              <div className="pm-accordion-inner">
                <p className="pb-5 text-[14px] leading-[22px] text-[#5C5A55] max-w-[60ch]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
