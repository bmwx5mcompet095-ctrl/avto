import React, { useEffect, useRef, useState } from 'react';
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
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const salonName = siteSettings.salonName || SALON_NAME;

  useEffect(() => {
    setMenuOpen(false);
    setHidden(false);
    lastScrollY.current = window.scrollY;
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setScrolled(y >= 80);

      if (menuOpen) {
        setHidden(false);
        lastScrollY.current = y;
        return;
      }

      const delta = y - lastScrollY.current;
      if (y <= 120) {
        setHidden(false);
      } else if (delta > 8) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, menuOpen]);

  // Share current visible header height with sticky sub-bars
  useEffect(() => {
    const visible = !hidden || menuOpen;
    document.documentElement.style.setProperty('--header-offset', visible ? '68px' : '0px');
  }, [hidden, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const showBrand = !isHome || scrolled;
  const glassActive = scrolled || !isHome;

  return (
    <>
      <header
        className={`w-full z-40 ${
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } ${
          isHome && !glassActive
            ? 'bg-transparent border-b border-transparent'
            : glassActive && scrolled
              ? 'pm-header-glass'
              : 'bg-[#F4F2EE] border-b border-[rgba(11,11,12,0.12)]'
        }`}
        style={{
          paddingTop: 'calc(env(safe-area-inset-top) + 12px)',
          transform: hidden ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
          transition:
            'transform 280ms var(--ease-ios), background-color 280ms var(--ease-ios), border-color 280ms var(--ease-ios), backdrop-filter 280ms var(--ease-ios)',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between gap-4">
          {showBrand ? (
            <Link
              to="/"
              aria-label={salonName}
              className="pressable min-h-[44px] inline-flex items-center shrink-0 pm-fade-in-300"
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
            className="pressable link-draw min-h-[44px] px-1 text-[14px] font-medium text-[#0B0B0C] cursor-pointer whitespace-nowrap shrink-0"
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
          className="fixed inset-0 z-50 bg-[#F4F2EE] text-[#0B0B0C] flex flex-col justify-between overflow-y-auto pm-backdrop-enter"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top) + 12px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)',
          }}
        >
          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pb-3 flex items-center justify-between border-b border-[rgba(11,11,12,0.14)]">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="pressable min-h-[44px] inline-flex items-center"
            >
              <BrandLogo surface="light" label={salonName} />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Закрыть меню"
              className="pressable min-h-[44px] min-w-[44px] inline-flex items-center justify-end gap-2 text-[14px] font-medium cursor-pointer"
            >
              <span>Закрыть</span>
              <X size={20} strokeWidth={1.5} className="pm-close-x" />
            </button>
          </div>

          <nav
            aria-label="Основное меню"
            className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-10 flex flex-col gap-2"
          >
            {MENU_ITEMS.map((item, idx) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  style={{ animationDelay: `${idx * 60}ms` }}
                  className={`pm-menu-item-in pressable py-3.5 border-b border-[rgba(11,11,12,0.14)] text-[28px] sm:text-[36px] leading-[1.15] font-semibold tracking-[-0.02em] ${
                    active ? 'text-[#0B0B0C]' : 'text-[#5C5A55] hover:text-[#0B0B0C]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {(favorites.length > 0 || compareIds.length > 0) && (
              <div
                className="pm-menu-item-in pt-6 flex flex-wrap gap-6 text-[15px]"
                style={{ animationDelay: `${MENU_ITEMS.length * 60}ms` }}
              >
                {favorites.length > 0 && (
                  <Link
                    to="/favorites"
                    onClick={() => setMenuOpen(false)}
                    className="link-draw tabular-nums"
                  >
                    Избранное ({favorites.length})
                  </Link>
                )}
                {compareIds.length > 0 && (
                  <Link
                    to="/compare"
                    onClick={() => setMenuOpen(false)}
                    className="link-draw tabular-nums"
                  >
                    Сравнение ({compareIds.length})
                  </Link>
                )}
              </div>
            )}
          </nav>

          {(siteSettings.address.trim() || siteSettings.hours.trim() || (siteSettings.phoneDisplay.trim() && siteSettings.phoneHref.trim())) && (
            <div
              className="pm-menu-item-in max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 border-t border-[rgba(11,11,12,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{ animationDelay: `${(MENU_ITEMS.length + 1) * 60}ms` }}
            >
              {(siteSettings.address.trim() || siteSettings.hours.trim()) && (
                <div className="space-y-1">
                  {siteSettings.address.trim() && (
                    <p className="text-[14px] text-[#0B0B0C]">{siteSettings.address}</p>
                  )}
                  {siteSettings.hours.trim() && (
                    <p className="text-[14px] text-[#5C5A55]">{siteSettings.hours}</p>
                  )}
                </div>
              )}
              {siteSettings.phoneDisplay.trim() && siteSettings.phoneHref.trim() && (
                <a
                  href={siteSettings.phoneHref}
                  onClick={() => trackEvent('call_click', { source: 'menu' })}
                  className="pressable btn-primary h-14 px-8 text-[15px] font-semibold inline-flex items-center justify-center tabular-nums whitespace-nowrap"
                >
                  {siteSettings.phoneDisplay}
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
