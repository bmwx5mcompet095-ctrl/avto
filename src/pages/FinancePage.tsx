import React, { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { ConsentCheckbox } from '../components/ConsentCheckbox';
import { CreditCalculator } from '../components/CreditCalculator';
import { FaqAccordion } from '../components/FaqAccordion';
import { SegmentedControl } from '../components/SegmentedControl';
import { SubmitButton } from '../components/SubmitButton';
import { useApp } from '../context/AppContext';
import { FINANCE_FAQ } from '../data/config';
import {
  createLeadIdempotencyKey,
  LeadSubmitError,
  uploadResizedImage,
} from '../data/repository';
import { trackEvent } from '../utils/analytics';
import { formatPhoneInput, isPhoneValid } from '../utils/format';
import { usePageSeo } from '../utils/seo';

export const FinancePage: React.FC = () => {
  const { siteSettings, submitLead } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'tradein' ? 'tradein' : 'credit';

  usePageSeo({
    title: `Трейд-ин и кредит — ${siteSettings.salonName}`,
    description: 'Расчёт автокредита по аннуитетной формуле и заявка на трейд-ин с загрузкой фото.',
    canonicalPath: '/finance',
  });

  // Trade-in form state
  const [tiBrand, setTiBrand] = useState('');
  const [tiModel, setTiModel] = useState('');
  const [tiYear, setTiYear] = useState('');
  const [tiMileage, setTiMileage] = useState('');
  const [tiPhone, setTiPhone] = useState('');
  const [tiName, setTiName] = useState('');
  const [tiWebsite, setTiWebsite] = useState('');
  const [tiFiles, setTiFiles] = useState<File[]>([]);
  const [tiConsent, setTiConsent] = useState(false);
  const [tiError, setTiError] = useState('');
  const [tiSubmitting, setTiSubmitting] = useState(false);
  const [tiSent, setTiSent] = useState(false);
  const tiInFlightRef = useRef(false);
  const tiIdempotencyKeyRef = useRef('');

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setTiFiles((prev) => [...prev, ...selected].slice(0, 5));
    e.target.value = '';
  };

  const handleTradeInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tiInFlightRef.current || tiSent) return;

    if (!tiBrand.trim() || !tiModel.trim()) {
      setTiError('Укажите марку и модель автомобиля.');
      return;
    }
    if (!isPhoneValid(tiPhone)) {
      setTiError('Введите корректный номер телефона.');
      return;
    }
    if (!tiConsent) {
      setTiError('Подтвердите согласие на обработку данных.');
      return;
    }

    if (!tiIdempotencyKeyRef.current) {
      tiIdempotencyKeyRef.current = createLeadIdempotencyKey();
    }

    tiInFlightRef.current = true;
    setTiError('');
    setTiSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of tiFiles.slice(0, 5)) {
        try {
          const url = await uploadResizedImage('tradein', file, 1600);
          uploadedUrls.push(url);
        } catch (err) {
          console.warn('[Trade-in] Photo upload skipped:', err);
        }
      }

      const tradeInCar = `${tiBrand.trim()} ${tiModel.trim()}`.trim();
      const tradeInSummary = `Трейд-ин: ${tradeInCar}${tiYear ? `, ${tiYear} г.` : ''}${tiMileage ? `, ${tiMileage} км` : ''}`;
      const page = typeof window !== 'undefined' ? window.location.href : '';

      await submitLead({
        type: 'tradein',
        name: tiName.trim() || 'Клиент трейд-ин',
        phone: tiPhone,
        carName: tradeInCar,
        interest: tradeInSummary,
        comment: tradeInSummary,
        page,
        source: 'finance_tradein',
        photoUrls: uploadedUrls.length > 0 ? uploadedUrls : undefined,
        idempotencyKey: tiIdempotencyKeyRef.current,
        website: tiWebsite,
      });
      trackEvent('lead_tradein');
      tiIdempotencyKeyRef.current = '';
      setTiSent(true);
    } catch (err) {
      setTiError(
        err instanceof LeadSubmitError
          ? err.message
          : 'Не удалось отправить заявку. Попробуйте снова.'
      );
    } finally {
      tiInFlightRef.current = false;
      setTiSubmitting(false);
    }
  };

  const setTab = (tab: 'credit' | 'tradein') => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'tradein') next.set('tab', 'tradein');
    else next.delete('tab');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20">
      <div className="max-w-[1440px] mx-auto px-6 space-y-12 lg:space-y-16">
        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.02em]">
              Трейд-ин и кредит
            </h1>
            <p className="text-[17px] leading-[24px] text-[#5C5A55]">
              Предварительный расчёт платежа и оценка вашего автомобиля
            </p>
          </div>

          <SegmentedControl
            ariaLabel="Раздел финансирования"
            value={activeTab}
            onChange={setTab}
            options={[
              { value: 'credit', label: 'Кредитный калькулятор' },
              { value: 'tradein', label: 'Трейд-ин' },
            ]}
          />
        </div>

        {activeTab === 'credit' ? (
          <div className="pm-fade-in-300">
            <CreditCalculator />
          </div>
        ) : (
          <div className="max-w-[680px] space-y-6 pm-fade-in-300">
            <div className="space-y-2">
              <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
                Оценка вашего автомобиля
              </h2>
              <p className="text-[17px] leading-[24px] text-[#5C5A55]">
                Отправьте параметры и до 5 фото — свяжемся после просмотра
              </p>
            </div>

            {tiSent ? (
              <div className="py-8 border-y border-[rgba(11,11,12,0.14)] space-y-3 pm-fade-in-300">
                <SubmitButton
                  submitting={false}
                  sent={true}
                  idleLabel="Отправить заявку на трейд-ин"
                  sentLabel="Заявка отправлена"
                />
                <p className="text-[14px] text-[#5C5A55]">
                  Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.
                </p>
              </div>
            ) : (
              <form onSubmit={handleTradeInSubmit} className="space-y-6" noValidate>
                <input
                  type="text"
                  name="website"
                  value={tiWebsite}
                  onChange={(e) => setTiWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Марка</span>
                    <input
                      type="text"
                      value={tiBrand}
                      onChange={(e) => setTiBrand(e.target.value)}
                      placeholder="BMW"
                      maxLength={60}
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Модель</span>
                    <input
                      type="text"
                      value={tiModel}
                      onChange={(e) => setTiModel(e.target.value)}
                      placeholder="X5"
                      maxLength={80}
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Год выпуска</span>
                    <input
                      type="number"
                      value={tiYear}
                      onChange={(e) => setTiYear(e.target.value)}
                      placeholder="2022"
                      min={1990}
                      max={2026}
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 tabular-nums outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Пробег, км</span>
                    <input
                      type="number"
                      value={tiMileage}
                      onChange={(e) => setTiMileage(e.target.value)}
                      placeholder="35 000"
                      min={0}
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 tabular-nums outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Ваше имя</span>
                    <input
                      type="text"
                      value={tiName}
                      onChange={(e) => setTiName(e.target.value)}
                      placeholder="Александр"
                      maxLength={80}
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Телефон</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={tiPhone}
                      onChange={(e) => setTiPhone(formatPhoneInput(e.target.value))}
                      placeholder="+7 (999) 000-00-00"
                      className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 tabular-nums outline-none focus:border-[#0B0B0C] transition-colors"
                    />
                  </label>
                </div>

                {/* Photos upload (up to 5) */}
                <div className="space-y-3">
                  <label className="pressable btn-outline-subtle inline-flex items-center gap-2 h-11 px-4 text-[14px] font-medium cursor-pointer">
                    <Upload size={16} strokeWidth={1.5} />
                    <span>Добавить фото ({tiFiles.length}/5)</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFilesChange}
                      className="sr-only"
                    />
                  </label>

                  {tiFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {tiFiles.map((f, idx) => (
                        <span
                          key={`${f.name}-${idx}`}
                          className="inline-flex items-center gap-2 px-3 h-9 rounded-[var(--r-sm)] border border-[rgba(11,11,12,0.14)] text-[12px]"
                        >
                          <span className="truncate max-w-[160px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setTiFiles((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Удалить файл"
                            className="pressable cursor-pointer"
                          >
                            <X size={14} strokeWidth={1.5} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <ConsentCheckbox checked={tiConsent} onChange={setTiConsent} id="tradein-consent" />

                {tiError && <p role="alert" className="text-[13px] text-[#B42318]">{tiError}</p>}

                <SubmitButton
                  submitting={tiSubmitting}
                  sent={tiSent}
                  idleLabel="Отправить заявку на трейд-ин"
                />
              </form>
            )}
          </div>
        )}

        {/* FAQ */}
        <section className="max-w-[760px] pt-12 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
              Частые вопросы
            </h2>
            <p className="text-[17px] leading-[24px] text-[#5C5A55]">
              Условия одобрения, сроки и документы
            </p>
          </div>
          <FaqAccordion items={FINANCE_FAQ} />
        </section>
      </div>
    </div>
  );
};
