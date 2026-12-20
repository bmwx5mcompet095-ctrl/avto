import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getLegalRequisitesLines } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { BrandLogo } from './BrandLogo';

const FOOTER_LINKS = [
  { label: 'Каталог', to: '/catalog' },
  { label: 'Трейд-ин и кредит', to: '/finance' },
  { label: 'О салоне', to: '/about' },
  { label: 'Контакты', to: '/contacts' },
  { label: 'Политика конфиденциальности', to: '/privacy' },
];

export const Footer: React.FC = () => {
  const { siteSettings } = useApp();
  const legalLines = getLegalRequisitesLines(siteSettings);
  const hasAddress = Boolean(siteSettings.address.trim());
  const hasHours = Boolean(siteSettings.hours.trim());
  const hasPhone = Boolean(siteSettings.phoneDisplay.trim() && siteSettings.phoneHref.trim());
  const hasEmail = Boolean(siteSettings.email.trim());

  return (
    <footer className="border-t border-[rgba(11,11,12,0.14)] bg-[#F4F2EE] text-[#0B0B0C]">
      <div
        className="max-w-[1440px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 48px)' }}
      >
        <div className="md:col-span-4 space-y-3">
          <BrandLogo surface="light" label={siteSettings.salonName} />
          {hasAddress && (
            <p className="text-[14px] text-[#5C5A55] max-w-[40ch] leading-[20px]">
              {siteSettings.address}
            </p>
          )}
          {hasHours && <p className="text-[14px] text-[#5C5A55]">{siteSettings.hours}</p>}
        </div>

        <nav aria-label="Ссылки в подвале" className="md:col-span-4 flex flex-col gap-2">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-[14px] text-[#0B0B0C] hover:opacity-60 transition-opacity w-fit"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="md:col-span-4 space-y-3">
          {hasPhone && (
            <a
              href={siteSettings.phoneHref}
              onClick={() => trackEvent('call_click', { source: 'footer' })}
              className="block text-[20px] font-medium tabular-nums hover:opacity-70 transition-opacity"
            >
              {siteSettings.phoneDisplay}
            </a>
          )}
          {hasEmail && (
            <a
              href={`mailto:${siteSettings.email}`}
              className="block text-[14px] text-[#5C5A55] hover:text-[#0B0B0C] transition-colors"
            >
              {siteSettings.email}
            </a>
          )}
          {legalLines.length > 0 && (
            <p className="text-[12px] text-[#5C5A55] tabular-nums pt-2">
              {legalLines.join(' · ')}
            </p>
          )}
          <p className="text-[12px] text-[#5C5A55] pt-2">
            © {new Date().getFullYear()} {siteSettings.salonName}
          </p>
        </div>
      </div>
    </footer>
  );
};
