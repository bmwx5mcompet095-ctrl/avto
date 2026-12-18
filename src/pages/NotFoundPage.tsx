import React from 'react';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const NotFoundPage: React.FC = () => {
  usePageSeo({
    title: `Страница не найдена — ${SITE_CONFIG.brandName}`,
    description: 'Запрошенный адрес отсутствует.',
    noIndex: true,
  });

  return (
    <section className="bg-[#FFFFFF] text-[#111317] py-16 sm:py-24">
      <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
        <p className="text-[12px] uppercase tracking-[0.08em] tabular-nums text-[#5A5F66]">
          Ошибка 404
        </p>
        <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
          Страница не найдена
        </h1>
        <p className="text-[15px] text-[#5A5F66] max-w-lg">
          Адрес устарел или введён с ошибкой. Перейдите в каталог или вернитесь на главную страницу.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/catalog"
            className="min-h-[48px] px-6 bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center whitespace-nowrap"
          >
            Открыть каталог
          </Link>
          <Link
            to="/"
            className="min-h-[48px] px-6 border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center whitespace-nowrap"
          >
            На главную
          </Link>
        </div>
      </div>
    </section>
  );
};
