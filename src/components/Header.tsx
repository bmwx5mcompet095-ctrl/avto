import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SALON_NAME } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { BrandLogo } from './BrandLogo';

const MENU_ITEMS = [
  { label: 'Каталог', to: '/catalog' },
  { label: 'Трейд-ин и кредит', to: '/finance' },
  { label: 'О салоне', to: '/about' },
  { label: 'Контакты', to: '/contacts' },
];

export const Header: React.FC = () => {
  const { siteSettings, favorites, compareIds } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const salonName = siteSettings.salonName || SALON_NAME;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY >= 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const showBrand = !isHome || scrolled;
  const solidBg = !isHome || scrolled;

  return (
    <>
      <header
        className={`w-full z-40 transition-colors duration-200 ${
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } ${
          solidBg
            ? 'bg-[#F4F2EE] border-b border-[rgba(11,11,12,0.14)]'
            : 'bg-transparent border-b border-transparent'
        }`}
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 12px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between gap-4">
          {showBrand ? (
            <Link
              to="/"
              aria-label={salonName}
              className="min-h-[44px] inline-flex items-center shrink-0 transition-opacity duration-200"
            >
              <BrandLogo surface="light" label={salonName} />
            </Link>
          ) : (
            <span className="min-h-[44px] shrink-0" aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Открыть меню"
            className="min-h-[44px] px-1 text-[14px] font-medium text-[#0B0B0C] hover:opacity-65 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            Меню
          </button>
        </div>
      </header>

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Меню навигации"
          className="fixed inset-0 z-50 bg-[#F4F2EE] text-[#0B0B0C] flex flex-col justify-between overflow-y-auto"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top) + 12px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)',
          }}
        >
          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between border-b border-[rgba(11,11,12,0.14)]">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] inline-flex items-center"
            >
              <BrandLogo surface="light" label={salonName} />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Закрыть меню"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-end gap-2 text-[14px] font-medium cursor-pointer"
            >
              <span>Закрыть</span>
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>

          <nav
            aria-label="Основное меню"
            className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-10 flex flex-col gap-2"
          >
            {MENU_ITEMS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className={`py-3 border-b border-[rgba(11,11,12,0.14)] text-[28px] sm:text-[36px] leading-[1.15] font-medium tracking-[-0.01em] transition-opacity ${
                    active ? 'text-[#0B0B0C]' : 'text-[#5C5A55] hover:text-[#0B0B0C]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {(favorites.length > 0 || compareIds.length > 0) && (
              <div className="pt-6 flex flex-wrap gap-6 text-[14px]">
                {favorites.length > 0 && (
                  <Link
                    to="/favorites"
                    onClick={() => setMenuOpen(false)}
                    className="underline underline-offset-4 hover:opacity-70"
                  >
                    Избранное ({favorites.length})
                  </Link>
                )}
                {compareIds.length > 0 && (
                  <Link
                    to="/compare"
                    onClick={() => setMenuOpen(false)}
                    className="underline underline-offset-4 hover:opacity-70"
                  >
                    Сравнение ({compareIds.length})
                  </Link>
                )}
              </div>
            )}
          </nav>

          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 border-t border-[rgba(11,11,12,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[14px] text-[#0B0B0C]">{siteSettings.address}</p>
              <p className="text-[14px] text-[#5C5A55]">{siteSettings.hours}</p>
            </div>
            <a
              href={siteSettings.phoneHref}
              onClick={() => trackEvent('call_click', { source: 'menu' })}
              className="h-14 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold inline-flex items-center justify-center tabular-nums whitespace-nowrap hover:opacity-90 transition-opacity"
            >
              {siteSettings.phoneDisplay}
            </a>
          </div>
        </div>
      )}
    </>
  );
};
