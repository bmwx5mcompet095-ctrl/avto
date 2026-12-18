import React from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { SITE_CONFIG, getLegalRequisitesLines } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const PrivacyPage: React.FC = () => {
  usePageSeo({
    title: `Политика конфиденциальности — ${SITE_CONFIG.brandName}`,
    description:
      'Порядок обработки и хранения персональных данных при обращении на сайт Prestige Motors.',
    canonicalPath: '/politika',
  });

  const legalLines = getLegalRequisitesLines();

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[
              { label: 'Главная', to: '/' },
              { label: 'Политика обработки данных' },
            ]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            Политика обработки данных
          </h1>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 text-left">
          <div className="max-w-3xl space-y-6 text-[15px] leading-[1.6]">
            <p>
              Настоящая политика определяет порядок обработки и защиты персональных данных пользователей сайта {SITE_CONFIG.brandName}.
            </p>
            <div className="space-y-2 border-t border-[#E3E5E8] pt-5">
              <h2 className="font-display font-bold text-[20px] sm:text-[24px] leading-tight">
                Какие данные собираются
              </h2>
              <p className="text-[#5A5F66]">
                Номер телефона, имя и параметры запроса, которые вы передаёте при записи на осмотр, экспертизу, оценке автомобиля или запросе подбора. Избранные автомобили и история просмотров сохраняются локально в вашем браузере.
              </p>
            </div>
            <div className="space-y-2 border-t border-[#E3E5E8] pt-5">
              <h2 className="font-display font-bold text-[20px] sm:text-[24px] leading-tight">
                Цель обработки
              </h2>
              <p className="text-[#5A5F66]">
                Согласование времени осмотра в салоне ({SITE_CONFIG.address}), фиксация цены на автомобиль, расчёт кредита или оценки и подготовка договора.
              </p>
            </div>
            <div className="space-y-2 border-t border-[#E3E5E8] pt-5">
              <h2 className="font-display font-bold text-[20px] sm:text-[24px] leading-tight">
                Отзыв согласия
              </h2>
              <p className="text-[#5A5F66]">
                Запрос на удаление данных направляйте на {SITE_CONFIG.email} или по телефону {SITE_CONFIG.phone}.
              </p>
              {legalLines.length > 0 && (
                <p className="text-[13px] text-[#111317] pt-2 tabular-nums">
                  {legalLines.join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
