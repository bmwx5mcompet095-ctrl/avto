import React from 'react';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useApp();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pm-toast fixed left-1/2 z-50 px-5 py-3 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-medium rounded-full whitespace-nowrap pointer-events-none"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom) + 88px)',
        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.16)',
      }}
    >
      {toastMessage}
    </div>
  );
};
