import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const NotFoundPage: React.FC = () => {
  const { siteSettings } = useApp();

  usePageSeo({
    title: `404 — ${siteSettings.salonName}`,
    description: COPY.notFoundTitle,
    noIndex: true,
  });

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-24 max-w-[1440px] mx-auto px-6 space-y-6">
      <p className="caption-label text-[#5C5A55]">404</p>
      <h1 className="text-[32px] leading-[36px] font-medium">{COPY.notFoundTitle}</h1>
      <div className="flex gap-6 text-[14px]">
        <Link to="/" className="underline underline-offset-4">На главную →</Link>
        <Link to="/catalog" className="underline underline-offset-4">В каталог →</Link>
      </div>
    </div>
  );
};
