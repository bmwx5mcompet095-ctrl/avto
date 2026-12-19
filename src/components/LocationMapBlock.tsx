import React from 'react';
import { useApp } from '../context/AppContext';
import { MAP_LINKS } from '../data/config';
import { trackEvent } from '../utils/analytics';

export const LocationMapBlock: React.FC<{ showPhone?: boolean }> = ({ showPhone = true }) => {
  const { siteSettings } = useApp();

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-[20px] leading-[28px] font-medium text-[#0B0B0C]">
          {siteSettings.address}
        </p>
        <p className="text-[14px] text-[#5C5A55]">{siteSettings.hours}</p>
        {showPhone && (
          <a
            href={siteSettings.phoneHref}
            onClick={() => trackEvent('call_click', { source: 'contacts_block' })}
            className="inline-block pt-2 text-[20px] font-medium tabular-nums hover:opacity-65 transition-opacity"
          >
            {siteSettings.phoneDisplay}
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-[14px]">
        <a
          href={MAP_LINKS.yandexMaps}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:opacity-65"
        >
          Яндекс Карты →
        </a>
        <a
          href={MAP_LINKS.twogis}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:opacity-65"
        >
          2ГИС →
        </a>
        <a
          href={MAP_LINKS.route}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:opacity-65"
        >
          Построить маршрут →
        </a>
      </div>
    </div>
  );
};
