import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { buildCarWhatsAppText, buildWhatsAppUrl } from '../utils/format';
import { BrandLogo } from './BrandLogo';
import { Icon } from './Icon';

const DESKTOP_NAV_LINKS = [
  { label: 'Каталог', to: '/catalog' },
  { label: 'Правила', to: '/pravila' },
  { label: 'Экспертиза', to: '/ekspertiza' },
  { label: 'О салоне', to: '/o-salone' },
  { label: 'Контакты', to: '/kontakty' },
];

const MOBILE_NAV_LINKS = [
  { label: 'Автомобили', to: '/catalog' },
  { label: 'Правила сделки', to: '/pravila' },
  { label: 'Независимая экспертиза', to: '/ekspertiza' },
  { label: 'Кредит', to: '/kredit' },
  { label: 'Под заказ', to: '/pod-zakaz' },
  { label: 'Трейд-ин и комиссия', to: '/trade-in' },
  { label: 'О салоне', to: '/o-salone' },
  { label: 'Контакты', to: '/kontakty' },
];

export const Header: React.FC = () => {
  const { favorites, setFavoritesOpen, siteSettings, heroHeaderTone } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  const isHomeHeroOverlay = pathname === '/';
  const isHeroDark = isHomeHeroOverlay && heroHeaderTone === 'dark';

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const whatsappHref = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    buildCarWhatsAppText({})
  );

  return (
    <>
      <header
        className={
          isHomeHeroOverlay
            ? 'absolute top-0 inset-x-0 z-40 bg-transparent'
            : 'sticky top-0 z-40 bg-[#FFFFFF] text-[#111317] border-b border-[#E3E5E8]'
        }
      >
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            aria-label={SITE_CONFIG.brandName}
            className="min-h-[44px] inline-flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo surface={isHeroDark ? 'dark' : 'light'} />
          </Link>

          <nav
            aria-label="Основная навигация"
            className="hidden lg:flex items-center gap-7"
          >
            {DESKTOP_NAV_LINKS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`font-display text-[11px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    isHeroDark
                      ? active
                        ? 'text-[#FFFFFF]'
                        : 'text-[#FFFFFF]/80 hover:text-[#FFFFFF]'
                      : active
                        ? 'text-[#111317]'
                        : 'text-[#5A5F66] hover:text-[#111317]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={siteSettings.phoneHref}
              onClick={() => trackEvent('click_call', { source: 'header_pill' })}
              className="hidden lg:inline-flex h-10 px-5 rounded-full bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] border border-[#FFFFFF]/15 font-display text-[11px] font-bold uppercase tracking-[0.08em] items-center transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              Позвонить
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Открыть меню"
              className={`lg:hidden w-11 h-11 inline-flex items-center justify-center cursor-pointer transition-colors duration-200 shrink-0 ${
                isHeroDark ? 'text-[#FFFFFF]' : 'text-[#111317]'
              }`}
            >
              <Icon name="menu" size={24} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Навигация"
          className="fixed inset-0 z-50 bg-[#0A0A0B] text-[#FFFFFF] flex flex-col justify-between p-5 sm:p-8 overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] inline-flex items-center"
            >
              <BrandLogo surface="dark" />
            </Link>
            <button
              type="button"
              aria-label="Закрыть меню"
              onClick={() => setMenuOpen(false)}
              className="w-11 h-11 border border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF] inline-flex items-center justify-center cursor-pointer transition-colors duration-200"
            >
              <Icon name="close" size={20} />
            </button>
          </div>

          <nav aria-label="Мобильное меню" className="py-8 flex flex-col gap-3 text-left">
            {MOBILE_NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={`font-display font-bold text-[22px] sm:text-[26px] leading-[1.2] py-1.5 transition-colors duration-200 ${
                  pathname === item.to ? 'text-[#FFFFFF]' : 'text-[#9AA0A6] hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </Link>
            ))}

            {favorites.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setFavoritesOpen(true);
                }}
                className="mt-3 min-h-[48px] px-5 border border-[#2A2D33] hover:border-[#FFFFFF] flex items-center justify-between text-[14px] text-[#FFFFFF] cursor-pointer"
              >
                <span>Сохранённые автомобили</span>
                <span className="tabular-nums font-medium">{favorites.length}</span>
              </button>
            )}
          </nav>

          <div className="space-y-3 pt-4 border-t border-[#2A2D33] pb-[env(safe-area-inset-bottom)]">
            <p className="text-[13px] text-[#9AA0A6]">{SITE_CONFIG.address}</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={siteSettings.phoneHref}
                onClick={() => trackEvent('click_call', { source: 'header_menu' })}
                className="min-h-[48px] flex-1 px-5 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors duration-200"
              >
                <Icon name="call" size={16} />
                <span className="tabular-nums">{siteSettings.phoneDisplay}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('click_whatsapp', { source: 'header_menu' })}
                className="min-h-[48px] flex-1 px-5 rounded-full border border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
