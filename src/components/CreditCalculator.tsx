import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DOWN_MIN_PERCENT, FINANCE_CONFIG } from '../data/config';
import { trackEvent } from '../utils/analytics';
import {
  calculateCredit,
  formatRatePercent,
  formatWholeRub,
  getCreditRatePercent,
  MIN_CAR_PRICE,
  TERM_OPTIONS,
} from '../utils/credit.js';
import { formatPhoneInput, formatPrice, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';

interface CreditCalculatorProps {
  initialPrice?: number;
  initialCarName?: string;
}

export const CreditCalculator: React.FC<CreditCalculatorProps> = ({
  initialPrice,
  initialCarName,
}) => {
  const { siteSettings, submitLead } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const ratePercent = getCreditRatePercent(siteSettings);

  const paramPrice = Number(searchParams.get('price'));
  const paramDownPct = Number(searchParams.get('down'));
  const paramTerm = Number(searchParams.get('term'));
  const paramTradeIn = Number(searchParams.get('tradein'));

  const [price, setPrice] = useState<number>(
    Number.isFinite(initialPrice) && (initialPrice || 0) >= MIN_CAR_PRICE
      ? Number(initialPrice)
      : Number.isFinite(paramPrice) && paramPrice >= MIN_CAR_PRICE
        ? paramPrice
        : 15000000
  );
  const [downPercent, setDownPercent] = useState<number>(
    Number.isFinite(paramDownPct) && paramDownPct >= DOWN_MIN_PERCENT && paramDownPct <= 90
      ? paramDownPct
      : FINANCE_CONFIG.defaultDownPercent
  );
  const [tradeInValue, setTradeInValue] = useState<number>(
    Number.isFinite(paramTradeIn) && paramTradeIn >= 0 ? paramTradeIn : 0
  );
  const [termMonths, setTermMonths] = useState<number>(
    TERM_OPTIONS.includes(paramTerm) ? paramTerm : FINANCE_CONFIG.defaultTermMonths
  );

  // Sync URL params gently
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    next.set('price', String(Math.round(price)));
    next.set('down', String(Math.round(downPercent)));
    next.set('term', String(termMonths));
    if (tradeInValue > 0) next.set('tradein', String(Math.round(tradeInValue)));
    else next.delete('tradein');
    setSearchParams(next, { replace: true });
  }, [price, downPercent, termMonths, tradeInValue]);

  const cashDown = Math.round((price * downPercent) / 100);
  const totalDownPayment = Math.min(price, cashDown + tradeInValue);

  const calc = useMemo(
    () =>
      calculateCredit({
        price,
        downPayment: totalDownPayment,
        termMonths,
        ratePercent,
      }),
    [price, totalDownPayment, termMonths, ratePercent]
  );

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Укажите имя.');
      return;
    }
    if (!isPhoneValid(phone)) {
      setError('Введите корректный номер телефона.');
      return;
    }
    if (!consent) {
      setError('Подтвердите согласие на обработку данных.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await submitLead({
        type: 'credit',
        name: name.trim(),
        phone,
        carName: initialCarName,
        interest: `Кредит: цена ${formatPrice(price)}, взнос ${formatPrice(totalDownPayment)}, срок ${termMonths} мес, платёж ≈ ${formatWholeRub(calc.monthly)}/мес (ставка ${formatRatePercent(ratePercent)}%)`,
        source: 'credit_calculator',
      });
      trackEvent('lead_credit');
      setSent(true);
    } catch {
      setError('Не удалось отправить заявку. Попробуйте позже.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Controls */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="calc-price" className="text-[14px] text-[#5C5A55]">
                Стоимость автомобиля
              </label>
              <span className="text-[20px] font-medium tabular-nums">
                {formatPrice(price)}
              </span>
            </div>
            <input
              id="calc-price"
              type="range"
              min={1000000}
              max={45000000}
              step={100000}
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="pm-range"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="calc-down" className="text-[14px] text-[#5C5A55]">
                Первоначальный взнос (от {DOWN_MIN_PERCENT}%)
              </label>
              <span className="text-[20px] font-medium tabular-nums">
                {downPercent}% · {formatPrice(cashDown)}
              </span>
            </div>
            <input
              id="calc-down"
              type="range"
              min={DOWN_MIN_PERCENT}
              max={90}
              step={5}
              value={downPercent}
              onChange={(e) => setDownPercent(Number(e.target.value))}
              className="pm-range"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="calc-tradein" className="block text-[14px] text-[#5C5A55]">
              Зачёт трейд-ин (необязательно, включается в взнос)
            </label>
            <input
              id="calc-tradein"
              type="number"
              min={0}
              step={100000}
              value={tradeInValue || ''}
              placeholder="0"
              onChange={(e) => setTradeInValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums focus:border-[#0B0B0C] outline-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-[14px] text-[#5C5A55]">Срок кредита</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {TERM_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTermMonths(t)}
                  className={`h-11 text-[14px] tabular-nums border transition-colors cursor-pointer ${
                    termMonths === t
                      ? 'bg-[#0B0B0C] text-[#F4F2EE] border-[#0B0B0C]'
                      : 'border-[rgba(11,11,12,0.2)] text-[#0B0B0C] hover:border-[#0B0B0C]'
                  }`}
                >
                  {t} мес
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[rgba(11,11,12,0.14)] pt-6 lg:pt-0 lg:pl-10 space-y-6">
          <div>
            <p className="caption-label text-[#5C5A55]">Ежемесячный платёж</p>
            <p className="text-[36px] leading-[42px] font-medium tabular-nums mt-2">
              ≈ {formatWholeRub(calc.monthly)}/мес
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-2">
              Предварительный расчёт по ставке {formatRatePercent(ratePercent)}% годовых.
            </p>
          </div>

          <dl className="space-y-3 text-[14px] border-t border-[rgba(11,11,12,0.14)] pt-5">
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Сумма кредита</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(calc.principal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Первоначальный взнос всего</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(totalDownPayment)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Переплата</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(calc.overpayment)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Общая сумма выплат</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(calc.totalPaid)}</dd>
            </div>
          </dl>

          {sent ? (
            <p className="text-[14px] text-[#0B0B0C] py-3 border-t border-[rgba(11,11,12,0.14)]">
              Заявка на кредит отправлена. Менеджер свяжется с вами для уточнения условий банков.
            </p>
          ) : showForm ? (
            <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-[rgba(11,11,12,0.14)]" noValidate>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Имя"
                maxLength={80}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
              />
              <input
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                placeholder="+7 (999) 000-00-00"
                className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums outline-none focus:border-[#0B0B0C]"
              />
              <ConsentCheckbox checked={consent} onChange={setConsent} id="credit-consent" />
              {error && <p className="text-[13px] text-[#B42318]">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold cursor-pointer hover:opacity-90"
              >
                {submitting ? 'Отправка...' : 'Отправить заявку'}
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="w-full h-14 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold cursor-pointer hover:opacity-90"
            >
              Заявка на кредит
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
