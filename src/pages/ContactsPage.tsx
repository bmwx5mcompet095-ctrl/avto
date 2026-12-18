import React from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { LeadForm } from '../components/LeadForm';
import { LocationMapBlock } from '../components/LocationMapBlock';
import { ManagerBlock } from '../components/ManagerBlock';
import { SITE_CONFIG, getLegalRequisitesLines } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const ContactsPage: React.FC = () => {
  usePageSeo({
    title: `Контакты — ${SITE_CONFIG.brandName}`,
    description: `${SITE_CONFIG.address}, график работы ${SITE_CONFIG.workHours}, телефон ${SITE_CONFIG.phone}.`,
    canonicalPath: '/kontakty',
  });

  const legalLines = getLegalRequisitesLines();

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Контакты' }]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            Контакты
          </h1>
          <ManagerBlock surface="dark" />
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-8 text-left">
          <LocationMapBlock surface="light" showPhone={false} />

          {legalLines.length > 0 && (
            <div className="border-t border-[#E3E5E8] pt-5 space-y-1">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#5A5F66]">Реквизиты</p>
              <p className="text-[14px] tabular-nums">{legalLines.join(' · ')}</p>
            </div>
          )}
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 text-left">
          <div className="max-w-3xl space-y-5">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
              Обратная связь
            </h2>
            <div className="border-t-2 border-[#0A0A0B] pt-6">
              <LeadForm
                type="request"
                defaultInterest="Запрос со страницы контактов"
                submitLabel="Отправить запрос"
                showWishField
                wishLabel="Вопрос"
                wishPlaceholder="Например: уточнить документы или время осмотра"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
