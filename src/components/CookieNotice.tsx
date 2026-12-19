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
      const threshold = Math.max(window.innerHeight * 0.85, 480);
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
      className="fixed bottom-0 inset-x-0 z-30 bg-[#0B0B0C] text-[#F4F2EE] h-[40px] border-t border-[rgba(244,242,238,0.16)]"
    >
      <div className="max-w-[1440px] mx-auto px-6 h-full flex items-center justify-between gap-4">
        <p className="text-[12px] leading-none truncate">
          Используем cookie.{' '}
          <Link to="/privacy" className="underline underline-offset-2 text-[#B9B6AF] hover:text-[#F4F2EE]">
            Подробнее
          </Link>
        </p>
        <button
          type="button"
          onClick={accept}
          className="text-[12px] font-medium text-[#F4F2EE] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Понятно
        </button>
      </div>
    </div>
  );
};
