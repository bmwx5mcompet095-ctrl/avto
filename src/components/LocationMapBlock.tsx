import React from 'react';
import { MAP_COORDS, MAP_LINKS, SITE_CONFIG } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { Icon } from './Icon';
import { SurfaceMode } from './ui/UiKit';

export const LocationMapBlock: React.FC<{ surface?: SurfaceMode; showPhone?: boolean }> = ({
  surface = 'light',
  showPhone = true,
}) => {
  const isLight = surface === 'light';

  return (
    <div
      className={`border overflow-hidden grid grid-cols-1 lg:grid-cols-12 text-left rounded-none ${
        isLight
          ? 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8]'
          : 'bg-[#0A0A0B] text-[#FFFFFF] border-[#2A2D33]'
      }`}
    >
      <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <p className={`text-[13px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
            Салон и пост диагностики
          </p>
          <h3 className="font-display font-bold text-[24px] sm:text-[26px] leading-[1.12]">
            {SITE_CONFIG.address}
          </h3>
          <p className={`text-[15px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
            {SITE_CONFIG.workHours}
          </p>
          <p className={`text-[14px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
            {SITE_CONFIG.parkingInfo}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <a
            href={MAP_LINKS.yandexMaps}
            target="_blank"
            rel="noopener noreferrer"
            className={`min-h-[48px] px-5 rounded-full font-display font-semibold text-[12px] uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap ${
              isLight
                ? 'bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317]'
                : 'bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3]'
            }`}
          >
            <Icon name="pin" size={16} />
            <span>Открыть на карте</span>
          </a>

          <a
            href={MAP_LINKS.twogis}
            target="_blank"
            rel="noopener noreferrer"
            className={`min-h-[48px] px-4 rounded-full border font-display font-semibold text-[12px] uppercase tracking-[0.06em] inline-flex items-center transition-colors duration-200 whitespace-nowrap ${
              isLight
                ? 'border-[#E3E5E8] text-[#111317] hover:border-[#111317]'
                : 'border-[#2A2D33] text-[#FFFFFF] hover:border-[#FFFFFF]'
            }`}
          >
            2ГИС
          </a>

          {showPhone && (
            <a
              href={SITE_CONFIG.phoneHref}
              onClick={() => trackEvent('click_call', { source: 'location_block' })}
              className={`min-h-[48px] px-4 rounded-full border text-[14px] tabular-nums inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap ${
                isLight
                  ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                  : 'border-[#FFFFFF]/40 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B]'
              }`}
            >
              <Icon name="call" size={16} />
              <span>{SITE_CONFIG.phone}</span>
            </a>
          )}
        </div>
      </div>

      {/* Карта 320px с фолбэком адреса/координат */}
      <div
        className={`lg:col-span-7 relative h-[320px] border-t lg:border-t-0 lg:border-l ${
          isLight ? 'border-[#E3E5E8] bg-[#E7E6E3]' : 'border-[#2A2D33] bg-[#0A0A0B]'
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 p-6 flex flex-col justify-between pointer-events-none select-none"
        >
          <div className="flex items-center justify-between text-[13px] text-[#9AA0A6] tabular-nums">
            <span>{SITE_CONFIG.city} · ЗАО</span>
            <span>
              {MAP_COORDS.lat}° N, {MAP_COORDS.lng}° E
            </span>
          </div>
          <div className="space-y-2">
            <p className="font-display font-bold text-[18px]">{SITE_CONFIG.address}</p>
            <p className="text-[13px] text-[#9AA0A6]">
              Въезд в крытый паркинг со стороны Кутузовского проспекта
            </p>
          </div>
        </div>

        <iframe
          src={MAP_LINKS.yandexEmbed}
          title={`Карта проезда: ${SITE_CONFIG.address}`}
          loading="lazy"
          className="relative z-10 w-full h-full border-0 block"
        />
      </div>
    </div>
  );
};
