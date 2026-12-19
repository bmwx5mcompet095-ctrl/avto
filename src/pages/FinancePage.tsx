import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, X } from 'lucide-react';
import { ConsentCheckbox } from '../components/ConsentCheckbox';
import { CreditCalculator } from '../components/CreditCalculator';
import { FaqAccordion } from '../components/FaqAccordion';
import { useApp } from '../context/AppContext';
import { FINANCE_FAQ } from '../data/config';
import { uploadResizedImage } from '../data/repository';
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
  const [tiFiles, setTiFiles] = useState<File[]>([]);
  const [tiConsent, setTiConsent] = useState(false);
  const [tiError, setTiError] = useState('');
  const [tiSubmitting, setTiSubmitting] = useState(false);
  const [tiSent, setTiSent] = useState(false);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setTiFiles((prev) => [...prev, ...selected].slice(0, 5));
    e.target.value = '';
  };

  const handleTradeInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      await submitLead({
        type: 'tradein',
        name: tiName.trim() || 'Клиент трейд-ин',
        phone: tiPhone,
        interest: `Трейд-ин: ${tiBrand.trim()} ${tiModel.trim()}${tiYear ? `, ${tiYear} г.` : ''}${tiMileage ? `, ${tiMileage} км` : ''}`,
        source: 'finance_tradein',
        photoUrls: uploadedUrls.length > 0 ? uploadedUrls : undefined,
      });
      trackEvent('lead_tradein');
      setTiSent(true);
    } catch {
      setTiError('Не удалось отправить заявку. Попробуйте снова.');
    } finally {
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
        <div className="space-y-4">
          <h1 className="text-[32px] leading-[36px] font-medium">Трейд-ин и кредит</h1>
          <div className="flex gap-8 border-b border-[rgba(11,11,12,0.14)]">
            <button
              type="button"
              onClick={() => setTab('credit')}
              className={`pb-3 text-[15px] font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === 'credit'
                  ? 'border-[#0B0B0C] text-[#0B0B0C]'
                  : 'border-transparent text-[#5C5A55]'
              }`}
            >
              Кредитный калькулятор
            </button>
            <button
              type="button"
              onClick={() => setTab('tradein')}
              className={`pb-3 text-[15px] font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === 'tradein'
                  ? 'border-[#0B0B0C] text-[#0B0B0C]'
                  : 'border-transparent text-[#5C5A55]'
              }`}
            >
              Трейд-ин
            </button>
          </div>
        </div>

        {activeTab === 'credit' ? (
          <CreditCalculator />
        ) : (
          <div className="max-w-[680px] space-y-6">
            <div className="space-y-2">
              <h2 className="text-[26px] leading-[32px] font-medium">Оценка вашего автомобиля</h2>
              <p className="text-[14px] text-[#5C5A55]">
                Отправьте параметры и до 5 фотографий — менеджер свяжется с вами после просмотра данных.
              </p>
            </div>

            {tiSent ? (
              <div className="py-8 border-y border-[rgba(11,11,12,0.14)] space-y-2">
                <p className="text-[16px] font-medium">Заявка на трейд-ин отправлена.</p>
                <p className="text-[14px] text-[#5C5A55]">
                  Мы свяжемся с вами, чтобы обсудить стоимость зачёта и детали сделки.
                </p>
              </div>
            ) : (
              <form onSubmit={handleTradeInSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={tiBrand}
                    onChange={(e) => setTiBrand(e.target.value)}
                    placeholder="Марка"
                    maxLength={60}
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
                  />
                  <input
                    type="text"
                    value={tiModel}
                    onChange={(e) => setTiModel(e.target.value)}
                    placeholder="Модель"
                    maxLength={80}
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
                  />
                  <input
                    type="number"
                    value={tiYear}
                    onChange={(e) => setTiYear(e.target.value)}
                    placeholder="Год выпуска"
                    min={1990}
                    max={2026}
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums outline-none focus:border-[#0B0B0C]"
                  />
                  <input
                    type="number"
                    value={tiMileage}
                    onChange={(e) => setTiMileage(e.target.value)}
                    placeholder="Пробег, км"
                    min={0}
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums outline-none focus:border-[#0B0B0C]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={tiName}
                    onChange={(e) => setTiName(e.target.value)}
                    placeholder="Ваше имя"
                    maxLength={80}
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    value={tiPhone}
                    onChange={(e) => setTiPhone(formatPhoneInput(e.target.value))}
                    placeholder="+7 (999) 000-00-00"
                    className="h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums outline-none focus:border-[#0B0B0C]"
                  />
                </div>

                {/* Photos upload (up to 5) */}
                <div className="space-y-3">
                  <label className="inline-flex items-center gap-2 h-11 px-4 border border-[rgba(11,11,12,0.25)] text-[14px] cursor-pointer hover:border-[#0B0B0C]">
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
                          className="inline-flex items-center gap-2 px-3 h-9 border border-[rgba(11,11,12,0.14)] text-[12px]"
                        >
                          <span className="truncate max-w-[160px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setTiFiles((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Удалить файл"
                            className="cursor-pointer"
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

                <button
                  type="submit"
                  disabled={tiSubmitting}
                  className="h-14 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50"
                >
                  {tiSubmitting ? 'Отправка...' : 'Отправить заявку на трейд-ин'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* FAQ */}
        <section className="max-w-[760px] pt-8 space-y-6">
          <h2 className="text-[26px] leading-[32px] font-medium">Частые вопросы</h2>
          <FaqAccordion items={FINANCE_FAQ} />
        </section>
      </div>
    </div>
  );
};
