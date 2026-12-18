import React from 'react';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { Car } from '../types/car';
import { trackEvent } from '../utils/analytics';
import { buildCarWhatsAppText, buildWhatsAppUrl } from '../utils/format';
import { Icon } from './Icon';
import { SurfaceMode } from './ui/UiKit';

interface ManagerBlockProps {
  car?: Car;
  slotLabel?: string;
  surface?: SurfaceMode;
}

export const ManagerBlock: React.FC<ManagerBlockProps> = ({
  car,
  slotLabel,
  surface = 'light',
}) => {
  const { siteSettings, openLeadModal } = useApp();
  const isLight = surface === 'light';
  const manager = SITE_CONFIG.manager;

  const hasName = isDataFilled(manager.name);
  const hasPhoto = isDataFilled(manager.photo);

  const whatsappText = buildCarWhatsAppText({
    car,
    slot: slotLabel,
    withExpert: 'own',
  });
  const whatsappUrl = buildWhatsAppUrl(siteSettings.whatsappNumber, whatsappText);

  return (
    <div
      className={`border-y py-6 text-left flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
        isLight
          ? 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8]'
          : 'bg-[#0A0A0B] text-[#FFFFFF] border-[#2A2D33]'
      }`}
    >
      <div className="flex items-start sm:items-center gap-4">
        {hasPhoto && (
          <img
            src={manager.photo}
            alt={hasName ? manager.name : manager.role}
            width={96}
            height={96}
            loading="lazy"
            decoding="async"
            className={`w-16 h-16 sm:w-20 sm:h-20 object-cover object-top shrink-0 border ${
              isLight ? 'border-[#E3E5E8]' : 'border-[#2A2D33]'
            }`}
          />
        )}
        <div className="space-y-1">
          <p className="font-display font-bold text-[19px] leading-tight">
            {hasName ? manager.name : manager.role}
          </p>
          <p className={`text-[14px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
            {hasName ? manager.role : `${SITE_CONFIG.address} · ${SITE_CONFIG.workHours}`}
          </p>
          {isDataFilled(manager.replyMinutes) && (
            <p className={`text-[13px] tabular-nums ${isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'}`}>
              Отвечает в течение {manager.replyMinutes} минут
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() =>
            openLeadModal({
              type: 'booking',
              title: 'Записаться на осмотр',
              subtitle: car ? `${car.title}, арт. ${car.sku}` : SITE_CONFIG.address,
              car,
            })
          }
          className={`min-h-[48px] px-5 rounded-full font-display font-semibold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 cursor-pointer whitespace-nowrap ${
            isLight
              ? 'bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317]'
              : 'bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3]'
          }`}
        >
          Записаться на осмотр
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent('click_whatsapp', {
              sku: car?.sku,
              source: 'manager_block',
            })
          }
          className={`min-h-[48px] px-5 rounded-full border font-display font-semibold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap ${
            isLight
              ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
              : 'border-[#FFFFFF]/40 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B]'
          }`}
        >
          WhatsApp
        </a>

        <a
          href={siteSettings.phoneHref}
          onClick={() =>
            trackEvent('click_call', {
              sku: car?.sku,
              source: 'manager_block',
            })
          }
          className={`min-h-[48px] px-4 rounded-full border text-[14px] tabular-nums inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap ${
            isLight
              ? 'border-[#E3E5E8] text-[#111317] hover:border-[#111317]'
              : 'border-[#2A2D33] text-[#FFFFFF] hover:border-[#FFFFFF]'
          }`}
        >
          <Icon name="call" size={16} />
          <span>{siteSettings.phoneDisplay}</span>
        </a>
      </div>
    </div>
  );
};
