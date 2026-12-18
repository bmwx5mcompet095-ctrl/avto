import React, { useState } from 'react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ConsentCheckbox } from '../components/ConsentCheckbox';
import { ManagerBlock } from '../components/ManagerBlock';
import { Button, FieldInput } from '../components/ui/UiKit';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { trackEvent } from '../utils/analytics';
import {
  buildWhatsAppUrl,
  formatPhoneInput,
  isPhoneValid,
} from '../utils/format';
import { usePageSeo } from '../utils/seo';

export const TradeInPage: React.FC = () => {
  const { submitLead, siteSettings } = useApp();

  usePageSeo({
    title: `Трейд-ин и комиссия — ${SITE_CONFIG.brandName}`,
    description:
      'Оценка вашего автомобиля в трейд-ин в WhatsApp и приём на комиссию в закрытом паркинге на Кутузовском, 48.',
    canonicalPath: '/trade-in',
  });

  const [brandModel, setBrandModel] = useState('');
  const [year, setYear] = useState('');
  const [mileage, setMileage] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!brandModel.trim()) {
      setErrorMsg('Укажите марку и модель вашего автомобиля.');
      return;
    }
    if (!isPhoneValid(phone)) {
      setErrorMsg('Введите номер телефона в формате +7 (999) 000-00-00.');
      return;
    }
    if (!consent) {
      setErrorMsg('Подтвердите согласие на обработку данных.');
      return;
    }

    setSubmitting(true);
    try {
      await submitLead({
        type: 'trade_in',
        phone,
        interest: `Трейд-ин / комиссия: ${brandModel.trim()}, год ${year.trim() || '—'}, пробег ${mileage.trim() || '—'}`,
        carName: brandModel.trim(),
      });
      setSent(true);
    } catch {
      setErrorMsg(`Не удалось отправить. Позвоните: ${SITE_CONFIG.phone}`);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappEstimateUrl = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    `Здравствуйте. Хочу оценить автомобиль для трейд-ин/комиссии: ${brandModel || 'модель'}, год ${year || '—'}, пробег ${mileage || '—'}.`
  );

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-12 sm:py-16 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <Breadcrumbs
            surface="dark"
            items={[{ label: 'Главная', to: '/' }, { label: 'Трейд-ин и комиссия' }]}
          />
          <h1 className="font-display font-extrabold text-[34px] sm:text-[56px] leading-[1.02] tracking-[-0.02em]">
            Трейд-ин и комиссия
          </h1>
          <p className="text-[15px] leading-[1.55] text-[#9AA0A6] max-w-2xl">
            {isDataFilled(SITE_CONFIG.tradeInMinutes)
              ? `Укажите марку, год и пробег — направим предварительную оценку в WhatsApp за ${SITE_CONFIG.tradeInMinutes}\u00A0мин.`
              : 'Заполните параметры автомобиля для оценки в трейд-ин или постановки на комиссию.'}
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start text-left">
          <div className="lg:col-span-7 border-t-2 border-[#0A0A0B] pt-6 space-y-5">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
              Оценить автомобиль
            </h2>

            {sent ? (
              <div className="p-5 border border-[#0A0A0B] bg-[#FFFFFF] space-y-2">
                <p className="font-medium text-[16px]">Данные автомобиля отправлены.</p>
                <p className="text-[14px] text-[#5A5F66]">
                  {isDataFilled(SITE_CONFIG.tradeInMinutes)
                    ? `Расчёт стоимости поступит в течение ${SITE_CONFIG.tradeInMinutes}\u00A0мин.`
                    : 'Специалист свяжется с вами для согласования осмотра.'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <FieldInput
                  label="Марка и модель"
                  placeholder="Например: Porsche Cayenne"
                  value={brandModel}
                  onChange={(e) => setBrandModel(e.target.value)}
                  required
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FieldInput
                    label="Год выпуска"
                    type="text"
                    inputMode="numeric"
                    placeholder="2022"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  />
                  <FieldInput
                    label="Пробег, км"
                    type="text"
                    inputMode="numeric"
                    placeholder="25 000"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                  />
                </div>

                <FieldInput
                  label="Телефон"
                  type="tel"
                  inputMode="tel"
                  placeholder="+7 (999) 000-00-00"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  required
                />

                <ConsentCheckbox
                  checked={consent}
                  onChange={setConsent}
                  id="tradein-consent"
                />

                {errorMsg && <p className="text-[14px] text-[#111317] font-medium">{errorMsg}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Button type="submit" variant="primary" shape="rect" fullWidth disabled={submitting}>
                    {submitting
                      ? 'Отправляем...'
                      : isDataFilled(SITE_CONFIG.tradeInMinutes)
                        ? `Оценить за ${SITE_CONFIG.tradeInMinutes}\u00A0мин`
                        : 'Отправить на оценку'}
                  </Button>

                  <a
                    href={whatsappEstimateUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('click_whatsapp', { source: 'tradein_page' })}
                    className="min-h-[48px] px-5 border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                  >
                    Отправить в WhatsApp
                  </a>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 border-t-2 border-[#0A0A0B] pt-6 space-y-5">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.02em]">
              Условия комиссии
            </h2>
            <dl className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8] text-[15px]">
              {isDataFilled(SITE_CONFIG.commissionPercent) && (
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Комиссия по договору</dt>
                  <dd className="tabular-nums shrink-0">{SITE_CONFIG.commissionPercent}%</dd>
                </div>
              )}
              {isDataFilled(SITE_CONFIG.tradeInMinutes) && (
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-[#5A5F66]">Срок оценки</dt>
                  <dd className="tabular-nums shrink-0">
                    {SITE_CONFIG.tradeInMinutes}{'\u00A0'}мин
                  </dd>
                </div>
              )}
              <div className="py-3 flex items-baseline justify-between gap-4">
                <dt className="text-[#5A5F66] shrink-0">Хранение</dt>
                <dd className="text-right min-w-0">{SITE_CONFIG.parkingInfo}</dd>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <dt className="text-[#5A5F66] shrink-0">Оплата</dt>
                <dd className="text-right min-w-0">Перевод или наличные</dd>
              </div>
            </dl>
            <p className="text-[14px] text-[#5A5F66]">{SITE_CONFIG.returnPolicy}</p>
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
