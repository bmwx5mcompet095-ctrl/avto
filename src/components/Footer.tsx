import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, getLegalRequisitesLines } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { buildCarWhatsAppText, buildWhatsAppUrl } from '../utils/format';
import { BrandLogo } from './BrandLogo';

const FOOTER_LINKS = [
  { label: 'Автомобили', to: '/catalog' },
  { label: 'Правила сделки', to: '/pravila' },
  { label: 'Экспертиза', to: '/ekspertiza' },
  { label: 'Кредит', to: '/kredit' },
  { label: 'Под заказ', to: '/pod-zakaz' },
  { label: 'Трейд-ин и комиссия', to: '/trade-in' },
  { label: 'О салоне', to: '/o-salone' },
  { label: 'Контакты', to: '/kontakty' },
  { label: 'Политика данных', to: '/politika' },
];

export const Footer: React.FC = () => {
  const { siteSettings } = useApp();
  const legalLines = getLegalRequisitesLines();

  return (
    <footer className="bg-[#0A0A0B] text-[#FFFFFF] border-t border-[#1E2126]">
      <div className="max-w-[1360px] mx-auto px-4 md:px-8 pt-12 pb-16 sm:py-16 text-left">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 space-y-3">
            <BrandLogo surface="dark" />
          </div>

          <div className="md:col-span-3">
            <ul className="space-y-1.5">
              {FOOTER_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="font-display text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2">
            <a
              href={siteSettings.phoneHref}
              onClick={() => trackEvent('click_call', { source: 'footer' })}
              className="block font-display font-bold text-[15px] tabular-nums text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200"
            >
              {siteSettings.phoneDisplay}
            </a>
            <p className="text-[13px] text-[#9AA0A6] leading-snug">{SITE_CONFIG.address}</p>
            <p className="text-[13px] text-[#9AA0A6]">{SITE_CONFIG.workHours}</p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[12px] text-[#9AA0A6] leading-relaxed">
              © {SITE_CONFIG.brandName}, {SITE_CONFIG.city}. Автомобили с пробегом и под заказ. Проверка вашим независимым экспертом и одна цена в договоре.
            </p>
            {legalLines.length > 0 && (
              <p className="text-[12px] text-[#9AA0A6] tabular-nums">{legalLines.join(' · ')}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[12px] font-display font-semibold uppercase tracking-[0.06em]">
              <a
                href={buildWhatsAppUrl(
                  siteSettings.whatsappNumber,
                  buildCarWhatsAppText({})
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('click_whatsapp', { source: 'footer' })}
                className="text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200"
              >
                WhatsApp
              </a>
              {SITE_CONFIG.company.socials
                .filter((s) => s.label.toLowerCase() !== 'whatsapp')
                .map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200"
                  >
                    {s.label}
                  </a>
                ))}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200 lowercase font-body font-normal tracking-normal"
              >
                {SITE_CONFIG.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
