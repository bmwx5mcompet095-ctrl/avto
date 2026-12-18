import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { FaqAccordion } from '../components/FaqAccordion';
import { Icon } from '../components/Icon';
import { ManagerBlock } from '../components/ManagerBlock';
import { Button } from '../components/ui/UiKit';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { usePageSeo } from '../utils/seo';

export const RulesPage: React.FC = () => {
  const { openLeadModal, inStockCount } = useApp();

  usePageSeo({
    title: `Правила сделки: Ваш эксперт и Одна цена — ${SITE_CONFIG.brandName}`,
    description:
      'Открытые правила покупки автомобиля в Prestige Motors: проверка независимым экспертом 90 минут, фиксация цены на 48 часов, состав цены и условия возврата задатка.',
    canonicalPath: '/pravila',
  });

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      {/* Dark Header */}
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Правила сделки' }]}
          />
          <div className="space-y-3 max-w-3xl">
            <p className="text-[12px] uppercase tracking-[0.08em] text-[#9AA0A6]">
              Условия покупки · {SITE_CONFIG.address}
            </p>
            <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
              Два правила сделки
            </h1>
            <p className="text-[15px] leading-[1.55] text-[#9AA0A6]">
              Условия одинаковы для каждого автомобиля от 10 до 40{'\u00A0'}млн{'\u00A0'}₽: независимая проверка до оплаты и цена в договоре как на сайте.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Button
              variant="primary"
              shape="rect"
              surface="dark"
              onClick={() =>
                openLeadModal({
                  type: 'booking',
                  title: 'Записаться на осмотр с экспертом',
                  subtitle: `${SITE_CONFIG.address} · фиксация цены на ${SITE_CONFIG.priceLockHours} ч`,
                  withExpert: 'own',
                })
              }
            >
              Записаться на осмотр
            </Button>
            <Link
              to="/catalog?status=in_stock"
              className="min-h-[48px] px-6 border border-[#FFFFFF]/35 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center transition-colors duration-200 whitespace-nowrap"
            >
              Авто в наличии ({inStockCount})
            </Link>
          </div>
        </div>
      </section>

      {/* Rule 1 & Rule 2 open editorial columns */}
      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 text-left">
          <article className="border-t-2 border-[#0A0A0B] pt-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#5A5F66]">Правило 1</p>
              <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
                Ваш эксперт
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#5A5F66]">
                Проверяйте автомобиль тем специалистом, которому доверяете вы. Если своего диагноста нет, выберите пункт «Нужен эксперт» при записи — пригласим независимого мастера.
              </p>
              <ul className="space-y-2.5 pt-4 border-t border-[#E3E5E8] text-[14px]">
                {SITE_CONFIG.expertProvides.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Icon name="check" size={16} className="shrink-0 mt-0.5 text-[#111317]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/ekspertiza"
                className="min-h-[44px] px-5 bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center transition-colors whitespace-nowrap"
              >
                Чек-лист проверки
              </Link>
            </div>
          </article>

          <article className="border-t-2 border-[#0A0A0B] pt-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#5A5F66]">Правило 2</p>
              <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.02em]">
                Одна цена
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#5A5F66]">
                Стоимость в договоре купли-продажи совпадает с ценой на сайте. Мы не навязываем обязательное страхование, платные пакеты подготовки или комиссии за форму оплаты.
              </p>
              <dl className="space-y-3 pt-4 border-t border-[#E3E5E8] text-[14px]">
                <div>
                  <dt className="text-[#5A5F66]">В цене автомобиля</dt>
                  <dd className="font-medium mt-0.5">{SITE_CONFIG.priceIncludes}</dd>
                </div>
                <div>
                  <dt className="text-[#5A5F66]">Оплачивается отдельно</dt>
                  <dd className="font-medium mt-0.5">{SITE_CONFIG.priceExcludes}</dd>
                </div>
                <div>
                  <dt className="text-[#5A5F66]">Фиксация цены</dt>
                  <dd className="font-medium mt-0.5 tabular-nums">
                    На {SITE_CONFIG.priceLockHours}{'\u00A0'}ч при записи на осмотр
                  </dd>
                </div>
              </dl>
            </div>
            {isDataFilled(SITE_CONFIG.contractSampleUrl) && (
              <div className="pt-2">
                <a
                  href={SITE_CONFIG.contractSampleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-5 border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center transition-colors whitespace-nowrap"
                >
                  Образец договора (PDF)
                </a>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* Deal day timeline with real durations (no numbered steps) */}
      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
            Порядок сделки со сроками
          </h2>
          <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
            {SITE_CONFIG.process.map((step) => (
              <div
                key={step.title}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
              >
                <span className="md:col-span-2 text-[13px] font-medium text-[#5A5F66] tabular-nums">
                  {step.duration || 'Этап сделки'}
                </span>
                <h3 className="md:col-span-4 font-display font-bold text-[19px] leading-snug">
                  {step.title}
                </h3>
                <p className="md:col-span-6 text-[15px] leading-[1.55] text-[#5A5F66]">
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Findings policy */}
      {isDataFilled(SITE_CONFIG.findingsPolicy) && (
        <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 text-left space-y-10">
            <div className="max-w-3xl border-l-2 border-[#0A0A0B] pl-6 py-1 space-y-3">
              <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
                Если эксперт найдёт проблему
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#5A5F66]">
                {SITE_CONFIG.findingsPolicy}
              </p>
              <p className="text-[14px] text-[#111317] pt-1">{SITE_CONFIG.returnPolicy}</p>
            </div>
            <ManagerBlock surface="light" />
          </div>
        </section>
      )}

      {SITE_CONFIG.faq.length > 0 && (
        <section className="py-14 sm:py-20">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
            <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
              Вопросы по правилам сделки
            </h2>
            <FaqAccordion items={SITE_CONFIG.faq} surface="light" />
          </div>
        </section>
      )}
    </div>
  );
};
