import React from 'react';
import { SalonImage } from '../components/SalonImage';
import { useApp } from '../context/AppContext';
import { ABOUT_DATA } from '../data/about';
import { buildMapLinks, getLegalRequisitesLines, TEAM } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const AboutPage: React.FC = () => {
  const { siteSettings } = useApp();
  const legalLines = getLegalRequisitesLines(siteSettings);
  const mapLinks = buildMapLinks(siteSettings.address);

  usePageSeo({
    title: `О салоне — ${siteSettings.salonName}`,
    description: ABOUT_DATA.lead,
    canonicalPath: '/about',
  });

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20 pm-fade-in-300">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-24">
        <section className="space-y-2 max-w-[60ch]">
          <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.02em]">О салоне</h1>
          <p className="text-[17px] leading-[24px] text-[#5C5A55]">{ABOUT_DATA.lead}</p>
        </section>

        {/* salon-1.webp & salon-2.webp (<= 50% width 3:2 mosaic on all viewports) */}
        <section className="grid grid-cols-2 gap-3 sm:gap-6">
          {ABOUT_DATA.salonPhotos.map((photo) => (
            <SalonImage key={photo.src} src={photo.src} alt={photo.alt} />
          ))}
        </section>

        {/* How we work (4 lines) */}
        <section className="max-w-[760px] space-y-6">
          <h2 className="text-[26px] leading-[32px] font-medium">Как мы работаем</h2>
          <ol className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)]">
            {ABOUT_DATA.howWeWork.map((line, idx) => (
              <li key={line} className="py-5 flex items-baseline gap-6 text-[16px] leading-[24px]">
                <span className="text-[12px] text-[#5C5A55] tabular-nums shrink-0">
                  0{idx + 1}
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Team (no AI portraits; initials fallback) */}
        {TEAM.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-[26px] leading-[32px] font-medium">Команда</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {TEAM.map((member) => {
                const initials = member.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase();
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-4 py-4 border-t border-[rgba(11,11,12,0.14)]"
                  >
                    <div className="w-14 h-14 bg-[#ECE9E3] border border-[rgba(11,11,12,0.14)] flex items-center justify-center shrink-0 text-[14px] font-medium">
                      {member.photo ? (
                        <img src={member.photo} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        initials
                      )}
                    </div>
                    <div>
                      <p className="text-[16px] font-medium">{member.name}</p>
                      <p className="text-[14px] text-[#5C5A55]">{member.role}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Reviews link (only when address is set) & Legal requisites */}
        {(mapLinks || legalLines.length > 0) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-10 pt-8 border-t border-[rgba(11,11,12,0.14)]">
            {mapLinks && (
              <div className="space-y-3">
                <h2 className="text-[20px] font-medium">Отзывы клиентов</h2>
                <p className="text-[14px] text-[#5C5A55] max-w-[46ch]">
                  Актуальные отзывы о работе салона доступны на внешней площадке без редактирования.
                </p>
                <a
                  href={mapLinks.yandexReviews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[14px] underline underline-offset-4"
                >
                  Открыть отзывы на Яндекс Картах →
                </a>
              </div>
            )}

            {legalLines.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-[20px] font-medium">Реквизиты</h2>
                <div className="text-[14px] text-[#5C5A55] space-y-1 tabular-nums">
                  {legalLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
