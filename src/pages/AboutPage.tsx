import React from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ManagerBlock } from '../components/ManagerBlock';
import { ABOUT_DATA } from '../data/about';
import { SITE_CONFIG, getLegalRequisitesLines, isDataFilled } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { usePageSeo } from '../utils/seo';

export const AboutPage: React.FC = () => {
  usePageSeo({
    title: `О салоне — ${SITE_CONFIG.brandName}`,
    description:
      'Два правила работы, условия приёмки и проверки автомобилей и фотографии постов салона на Кутузовском проспекте, 48.',
    canonicalPath: '/o-salone',
  });

  const legalLines = getLegalRequisitesLines();

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'О салоне' }]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            О салоне {SITE_CONFIG.brandName}
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-4">
              {ABOUT_DATA.story.map((p) => (
                <p key={p.slice(0, 20)} className="text-[15px] leading-[1.6] text-[#9AA0A6]">
                  {p}
                </p>
              ))}
            </div>

            <div className="lg:col-span-5 border-t border-[#2A2D33] pt-5 space-y-3">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#9AA0A6]">
                Условия и документы
              </p>
              <dl className="divide-y divide-[#2A2D33] text-[14px]">
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#9AA0A6]">Проверка со своим экспертом</dt>
                  <dd className="text-[#FFFFFF]">
                    {SITE_CONFIG.expertAllowed ? 'Разрешена' : 'По согласованию'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#9AA0A6]">Фиксация цены по записи</dt>
                  <dd className="tabular-nums text-[#FFFFFF]">
                    {SITE_CONFIG.priceLockHours}{'\u00A0'}ч
                  </dd>
                </div>
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#9AA0A6]">Слот на подъёмнике</dt>
                  <dd className="tabular-nums text-[#FFFFFF]">
                    {SITE_CONFIG.expertSlotMinutes}{'\u00A0'}мин
                  </dd>
                </div>
                {isDataFilled(SITE_CONFIG.foundedYear) && (
                  <div className="py-2.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#9AA0A6]">Год открытия</dt>
                    <dd className="tabular-nums text-[#FFFFFF]">{SITE_CONFIG.foundedYear}</dd>
                  </div>
                )}
              </dl>
              {legalLines.length > 0 && (
                <p className="text-[13px] text-[#9AA0A6] pt-3 border-t border-[#2A2D33] tabular-nums">
                  {legalLines.join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Принципы приёмки — без нумерации 01/02/03 */}
      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
            Принципы приёмки
          </h2>
          <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
            {ABOUT_DATA.principles.map((p) => (
              <div
                key={p.title}
                className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-baseline"
              >
                <div className="lg:col-span-5 space-y-1">
                  <h3 className="font-display font-bold text-[19px] leading-snug">{p.title}</h3>
                  <p className="text-[14px] text-[#5A5F66]">{p.description}</p>
                </div>
                <p className="lg:col-span-7 text-[14px] leading-[1.55] text-[#111317]">
                  {p.example}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Мозаика салона без скруглений (ilusso style) */}
      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-8 text-left">
          <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
            Пространство салона и посты осмотра
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
            {ABOUT_DATA.salonPhotos.slice(0, 4).map((item, idx) => {
              const colSpan = idx === 0 || idx === 3 ? 'md:col-span-7' : 'md:col-span-5';
              return (
                <figure key={item.caption} className={colSpan}>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-none bg-[#E7E6E3]">
                    <img
                      src={item.src}
                      alt={item.caption}
                      width={1000}
                      height={625}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover rounded-none"
                    />
                    {item.isPlaceholder && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 bg-[#0A0A0B]/85 text-[#FFFFFF] font-display text-[10px] font-semibold uppercase tracking-[0.1em] leading-none">
                        ФОТО-ПРИМЕР
                      </span>
                    )}
                  </div>
                  <figcaption className="py-3 pr-4 text-[13px] text-[#5A5F66]">
                    {item.caption}
                  </figcaption>
                </figure>
              );
            })}
          </div>

          <div className="bg-[#0A0A0B] text-[#FFFFFF] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 rounded-none">
            <div className="space-y-2">
              <BrandLogo surface="dark" />
              <p className="text-[14px] text-[#9AA0A6]">
                {SITE_CONFIG.address} · {SITE_CONFIG.workHours}
              </p>
            </div>
            <a
              href={SITE_CONFIG.phoneHref}
              onClick={() => trackEvent('click_call', { source: 'about_page' })}
              className="min-h-[48px] px-7 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 self-start whitespace-nowrap"
            >
              Позвонить · {SITE_CONFIG.phone}
            </a>
          </div>
        </div>
      </section>

      {SITE_CONFIG.reviews.length > 0 && (
        <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
              Отзывы покупателей
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-[#E3E5E8] pt-6">
              {SITE_CONFIG.reviews.map((rev) => (
                <div
                  key={`${rev.author}-${rev.date}`}
                  className="space-y-2 border-b border-[#E3E5E8] pb-5"
                >
                  <p className="text-[15px]">{rev.text}</p>
                  <p className="text-[13px] text-[#5A5F66]">
                    {rev.author} · {rev.carTitle} · {rev.date}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8">
          <ManagerBlock surface="light" />
        </div>
      </section>
    </div>
  );
};
