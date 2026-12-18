import React from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Icon } from '../components/Icon';
import { ManagerBlock } from '../components/ManagerBlock';
import { Button } from '../components/ui/UiKit';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { buildWhatsAppUrl } from '../utils/format';
import { usePageSeo } from '../utils/seo';

export const ExpertisePage: React.FC = () => {
  const { openLeadModal, siteSettings } = useApp();

  usePageSeo({
    title: `Независимая экспертиза вашим экспертом — ${SITE_CONFIG.brandName}`,
    description:
      'Как проходит проверка автомобиля вашим независимым экспертом в Prestige Motors: подъёмник, свет, OBD-II, чек-лист и условия фиксации авто.',
    canonicalPath: '/ekspertiza',
  });

  const checklistText = [
    `Чек-лист независимой экспертизы (${SITE_CONFIG.brandName}, ${SITE_CONFIG.address}):`,
    ...SITE_CONFIG.expertChecklist.map((item) => `— ${item}`),
  ].join('\n');

  const checklistWhatsAppHref = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    checklistText
  );

  const steps = [
    {
      duration: 'До визита',
      title: 'Выбираете время и формат осмотра',
      text: `При записи отмечаете «Со своим экспертом» или «Нужен эксперт». Мы бронируем пост диагностики на ${SITE_CONFIG.expertSlotMinutes}\u00A0минут.`,
    },
    {
      duration: `${SITE_CONFIG.expertHoldHours}\u00A0ч / ${SITE_CONFIG.priceLockHours}\u00A0ч`,
      title: 'Закрепляем автомобиль и цену',
      text: `Автомобиль удерживается за вами на время экспертизы (${SITE_CONFIG.expertHoldHours}\u00A0ч), а цена фиксируется на ${SITE_CONFIG.priceLockHours}\u00A0ч.`,
    },
    {
      duration: `${SITE_CONFIG.expertSlotMinutes}\u00A0минут`,
      title: 'Проверка без спешки и давления',
      text: 'Ваш специалист работает в закрытом паркинге самостоятельно: доступны подъёмник, свет и диагностический разъём OBD-II.',
    },
    {
      duration: 'В день визита',
      title: 'Решение после отчёта эксперта',
      text: 'Подписываете договор по зафиксированной цене или спокойно отказываетесь, если состояние не устроило.',
    },
  ];

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Экспертиза' }]}
          />
          <div className="space-y-3 max-w-3xl">
            <p className="text-[12px] uppercase tracking-[0.08em] text-[#9AA0A6]">
              Правило 1 · Ваш эксперт
            </p>
            <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
              Независимая экспертиза до сделки
            </h1>
            <p className="text-[15px] leading-[1.55] text-[#9AA0A6]">
              Вы приводите своего эксперта или выбираете независимого диагноста, а мы обеспечиваем подъёмник, бестеневой свет и доступ к OBD-II в закрытом паркинге.
            </p>
          </div>
          <div className="pt-1 flex flex-wrap gap-3">
            <Button
              variant="primary"
              shape="rect"
              surface="dark"
              onClick={() =>
                openLeadModal({
                  type: 'booking',
                  title: 'Записаться на осмотр с экспертом',
                  subtitle: `Пост на ${SITE_CONFIG.expertSlotMinutes} мин · ${SITE_CONFIG.address}`,
                  withExpert: 'own',
                })
              }
            >
              Записаться со своим экспертом
            </Button>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <h2 className="font-display font-extrabold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em]">
            Как проходит экспертиза
          </h2>
          <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
            {steps.map((s) => (
              <div
                key={s.title}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-baseline"
              >
                <span className="md:col-span-2 text-[13px] font-medium text-[#5A5F66] tabular-nums">
                  {s.duration}
                </span>
                <h3 className="md:col-span-4 font-display font-bold text-[19px] leading-snug">
                  {s.title}
                </h3>
                <p className="md:col-span-6 text-[15px] leading-[1.55] text-[#5A5F66]">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start text-left">
          <div className="lg:col-span-6 border-t-2 border-[#0A0A0B] pt-6 space-y-5">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
              Что предоставляет салон
            </h2>
            <ul className="space-y-3 text-[15px]">
              {SITE_CONFIG.expertProvides.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Icon name="check" size={16} className="shrink-0 mt-1 text-[#111317]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-[#5A5F66] pt-3 border-t border-[#E3E5E8] tabular-nums">
              Удержание авто на время проверки: {SITE_CONFIG.expertHoldHours}{'\u00A0'}ч · длительность слота: {SITE_CONFIG.expertSlotMinutes}{'\u00A0'}мин.
            </p>
          </div>

          <div className="lg:col-span-6 border-t-2 border-[#0A0A0B] pt-6 space-y-5">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
              Чек-лист для эксперта
            </h2>
            <ul className="divide-y divide-[#E3E5E8] border-t border-[#E3E5E8] text-[15px]">
              {SITE_CONFIG.expertChecklist.map((point) => (
                <li key={point} className="flex items-start gap-3 py-3">
                  <Icon name="check" size={16} className="shrink-0 mt-1 text-[#111317]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <a
              href={checklistWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('download_checklist', { channel: 'whatsapp' })}
              className="min-h-[48px] w-full px-6 bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
            >
              Отправить список в WhatsApp
            </a>
          </div>
        </div>
      </section>

      {isDataFilled(SITE_CONFIG.findingsPolicy) && (
        <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 text-left">
            <div className="max-w-3xl border-l-2 border-[#0A0A0B] pl-6 py-1 space-y-3">
              <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
                Если эксперт найдёт проблему
              </h2>
              <p className="text-[15px] leading-[1.55] text-[#5A5F66]">
                {SITE_CONFIG.findingsPolicy}
              </p>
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
