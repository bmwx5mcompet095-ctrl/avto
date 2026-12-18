import React from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CreditCalculator } from '../components/CreditCalculator';
import { FaqAccordion } from '../components/FaqAccordion';
import { ManagerBlock } from '../components/ManagerBlock';
import { SITE_CONFIG } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const CreditPage: React.FC = () => {
  usePageSeo({
    title: `Автокредит без скрытых условий — ${SITE_CONFIG.brandName}`,
    description:
      'Аннуитетный калькулятор автокредита: взнос 0–90%, срок 12–84 месяца, ставка, переплата и итоговая сумма.',
    canonicalPath: '/kredit',
  });

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Кредит' }]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            Кредит на автомобиль
          </h1>
          <p className="text-[15px] leading-[1.55] text-[#9AA0A6] max-w-2xl">
            Прямой аннуитетный расчёт: виден ежемесячный платёж, переплата и итоговая сумма. {SITE_CONFIG.creditExtras}.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-12 text-left">
          <CreditCalculator surface="light" />
          <ManagerBlock surface="light" />
        </div>
      </section>

      {SITE_CONFIG.faq.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
              Частые вопросы
            </h2>
            <FaqAccordion items={SITE_CONFIG.faq} surface="light" />
          </div>
        </section>
      )}
    </div>
  );
};
