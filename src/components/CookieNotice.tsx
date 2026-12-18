import React, { useState } from 'react';

const COOKIE_STORAGE_KEY = 'prestige_cookie_consent_v1';

export const CookieNotice: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(COOKIE_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  if (!visible) return null;

  const accept = () => {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Уведомление о cookie"
      className="bg-[#0A0A0B] text-[#9AA0A6] border-b border-[#1E2126]"
    >
      <div className="max-w-[1360px] mx-auto px-4 md:px-8 min-h-[38px] py-1.5 flex items-center justify-between gap-4">
        <p className="text-[12px] leading-tight">
          Используем cookie для работы сайта и сохранения избранного.
        </p>
        <button
          type="button"
          onClick={accept}
          className="text-[12px] font-medium text-[#FFFFFF] underline underline-offset-4 hover:text-[#9AA0A6] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Понятно
        </button>
      </div>
    </div>
  );
};
