import React from 'react';
import { useApp } from '../context/AppContext';
import { buildMapLinks } from '../data/config';
import { trackEvent } from '../utils/analytics';

export const LocationMapBlock: React.FC<{ showPhone?: boolean }> = ({ showPhone = true }) => {
  const { siteSettings } = useApp();
  const hasAddress = Boolean(siteSettings.address.trim());
  const hasHours = Boolean(siteSettings.hours.trim());
  const hasPhone = showPhone && Boolean(siteSettings.phoneDisplay.trim() && siteSettings.phoneHref.trim());
  const mapLinks = buildMapLinks(siteSettings.address);

  if (!hasAddress && !hasHours && !hasPhone && !mapLinks) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        {hasAddress && (
          <p className="text-[20px] leading-[28px] font-medium text-[#0B0B0C]">
            {siteSettings.address}
          </p>
        )}
        {hasHours && <p className="text-[14px] text-[#5C5A55]">{siteSettings.hours}</p>}
        {hasPhone && (
          <a
            href={siteSettings.phoneHref}
            onClick={() => trackEvent('call_click', { source: 'contacts_block' })}
            className="inline-block pt-2 text-[20px] font-medium tabular-nums hover:opacity-65 transition-opacity"
          >
            {siteSettings.phoneDisplay}
          </a>
        )}
      </div>

      {mapLinks && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-[14px]">
          <a
            href={mapLinks.yandexMaps}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-65"
          >
            Яндекс Карты →
          </a>
          <a
            href={mapLinks.twogis}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-65"
          >
            2ГИС →
          </a>
          <a
            href={mapLinks.route}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-65"
          >
            Построить маршрут →
          </a>
        </div>
      )}
    </div>
  );
};
