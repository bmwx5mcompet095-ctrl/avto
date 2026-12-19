import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const COOKIE_STORAGE_KEY = 'prestige_cookie_consent_v2';

export const CookieNotice: React.FC = () => {
  const [accepted, setAccepted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(COOKIE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    if (accepted) return;
    const onScroll = () => {
      const threshold = Math.max(window.innerHeight * 0.9, 520);
      if (window.scrollY > threshold) {
        setScrolledPastHero(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [accepted]);

  if (accepted || !scrolledPastHero) return null;

  const accept = () => {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setAccepted(true);
  };

  return (
    <div
      role="region"
      aria-label="Уведомление о cookie"
      className="fixed left-3 sm:left-6 z-30 max-w-[calc(100vw-24px)] sm:max-w-[340px] bg-[#F4F2EE] text-[#0B0B0C] border border-[rgba(11,11,12,0.18)] px-4 py-3 pm-fade-in-300"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
    >
      <div className="flex items-center justify-between gap-4">
        <p className="text-[12px] leading-[17px] text-[#0B0B0C]">
          Используем cookie.{' '}
          <Link to="/privacy" className="underline underline-offset-2 text-[#5C5A55] hover:text-[#0B0B0C]">
            Подробнее
          </Link>
        </p>
        <button
          type="button"
          onClick={accept}
          className="text-[12px] font-medium text-[#0B0B0C] border border-[#0B0B0C] px-2.5 py-1 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Понятно
        </button>
      </div>
    </div>
  );
};
