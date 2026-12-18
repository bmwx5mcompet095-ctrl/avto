import React, { useMemo, useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { LeadForm } from '../components/LeadForm';
import { ManagerBlock } from '../components/ManagerBlock';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { formatPrice } from '../utils/format';
import { usePageSeo } from '../utils/seo';

export const CustomOrderPage: React.FC = () => {
  usePageSeo({
    title: `Автомобили под заказ — ${SITE_CONFIG.brandName}`,
    description:
      'Поставка автомобиля под заказ: открытая смета с ценой выкупа, доставкой, пошлиной, утильсбором и комиссией по договору.',
    canonicalPath: '/pod-zakaz',
  });

  const [baseCarPrice, setBaseCarPrice] = useState(14_000_000);
  const est = SITE_CONFIG.estimateDefaults;
  const commissionPct = SITE_CONFIG.commissionPercent ?? est.commissionPercent;

  const breakdown = useMemo(() => {
    const duty = Math.round((baseCarPrice * est.dutyRatePercent) / 100);
    const commission = Math.round((baseCarPrice * commissionPct) / 100);
    const total =
      baseCarPrice + est.deliveryAmount + duty + est.recyclingFeeAmount + commission;
    return { duty, commission, total };
  }, [baseCarPrice, est, commissionPct]);

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Под заказ' }]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            Автомобили под заказ
          </h1>
          <p className="text-[15px] leading-[1.55] text-[#9AA0A6] max-w-2xl">
            Стоимость выкупа, доставка, таможенные платежи и комиссия салона фиксируются в договоре до оплаты задатка.
            {isDataFilled(SITE_CONFIG.orderDeliveryDays) &&
              ` Срок поставки: ${SITE_CONFIG.orderDeliveryDays}.`}
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start text-left">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
              Смета поставки
            </h2>

            <div className="border-t-2 border-[#0A0A0B] pt-5 space-y-5">
              <div>
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <label htmlFor="order-price" className="text-[13px] text-[#5A5F66]">
                    Цена выкупа за рубежом
                  </label>
                  <span className="font-display font-bold text-[24px] sm:text-[26px] leading-none tabular-nums text-[#111317]">
                    {formatPrice(baseCarPrice)}
                  </span>
                </div>
                <input
                  id="order-price"
                  type="range"
                  min={7_000_000}
                  max={35_000_000}
                  step={500_000}
                  value={baseCarPrice}
                  onChange={(e) => setBaseCarPrice(Number(e.target.value))}
                  className="pm-range"
                />
              </div>

              <dl className="divide-y divide-[#E3E5E8] border-t border-[#E3E5E8] text-[15px]">
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Цена автомобиля</dt>
                  <dd className="tabular-nums shrink-0">{formatPrice(baseCarPrice)}</dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">{est.deliveryLabel}</dt>
                  <dd className="tabular-nums shrink-0">{formatPrice(est.deliveryAmount)}</dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Пошлина ({est.dutyRatePercent}%)</dt>
                  <dd className="tabular-nums shrink-0">{formatPrice(breakdown.duty)}</dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Утильсбор (коммерческий)</dt>
                  <dd className="tabular-nums shrink-0">
                    {formatPrice(est.recyclingFeeAmount)}
                  </dd>
                </div>
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Комиссия салона ({commissionPct}%)</dt>
                  <dd className="tabular-nums shrink-0">{formatPrice(breakdown.commission)}</dd>
                </div>
              </dl>

              <div className="pt-4 border-t-2 border-[#0A0A0B] flex items-baseline justify-between gap-4">
                <span className="text-[15px] font-medium">Итого ориентировочно</span>
                <span className="font-display font-bold text-[28px] sm:text-[32px] leading-none tabular-nums text-[#111317]">
                  {formatPrice(breakdown.total)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
              Запрос под вашу модель
            </h2>
            <div className="border-t-2 border-[#0A0A0B] pt-5">
              <LeadForm
                type="request"
                defaultInterest={`Заказ из-за рубежа (ориентир цены выкупа ${formatPrice(baseCarPrice)})`}
                submitLabel="Рассчитать поставку"
                showWishField
                wishLabel="Какую модель ищете"
                wishPlaceholder="Например: Porsche Cayenne Coupe 2024"
                showBudgetField
                budgetLabel="Ориентир бюджета в Москве"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
            Этапы поставки
          </h2>
          <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
            {SITE_CONFIG.orderStages.map((stage) => (
              <div
                key={stage.title}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
              >
                <h3 className="md:col-span-4 font-display font-bold text-[19px] leading-snug">
                  {stage.title}
                </h3>
                <p className="md:col-span-6 text-[15px] leading-[1.55] text-[#5A5F66]">
                  {stage.text}
                </p>
                <div className="md:col-span-2 md:text-right text-[13px] tabular-nums text-[#111317]">
                  {isDataFilled(stage.duration) ? stage.duration : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8">
          <ManagerBlock surface="light" />
        </div>
      </section>
    </div>
  );
};
