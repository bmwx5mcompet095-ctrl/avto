import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DOWN_MIN_PERCENT, FINANCE_CONFIG } from '../data/config';
import { createLeadIdempotencyKey, LeadSubmitError } from '../data/repository';
import { trackEvent } from '../utils/analytics';
import {
  calculateCredit,
  formatRatePercent,
  formatWholeRub,
  getCreditRatePercent,
  MIN_CAR_PRICE,
  TERM_OPTIONS,
} from '../utils/credit.js';
import { useTweenNumber } from '../hooks/useTweenNumber';
import { formatPhoneInput, formatPrice, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';
import { SubmitButton } from './SubmitButton';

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
  const [draggingSlider, setDraggingSlider] = useState<'price' | 'down' | null>(null);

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

  const tweenMonthly = useTweenNumber(calc.monthly, 300);
  const tweenPrincipal = useTweenNumber(calc.principal, 300);
  const tweenDown = useTweenNumber(totalDownPayment, 300);
  const tweenOverpayment = useTweenNumber(calc.overpayment, 300);
  const tweenTotalPaid = useTweenNumber(calc.totalPaid, 300);

  const pricePct = ((price - 1000000) / (45000000 - 1000000)) * 100;
  const downPctPos = ((downPercent - DOWN_MIN_PERCENT) / (90 - DOWN_MIN_PERCENT)) * 100;

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || sent) return;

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

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createLeadIdempotencyKey();
    }

    const creditSummary = `Кредит: цена ${formatPrice(price)}, взнос ${formatPrice(totalDownPayment)}, срок ${termMonths} мес, платёж ≈ ${formatWholeRub(calc.monthly)}/мес (ставка ${formatRatePercent(ratePercent)}%)`;
    const page = typeof window !== 'undefined' ? window.location.href : '';

    inFlightRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      await submitLead({
        type: 'credit',
        name: name.trim(),
        phone,
        carName: initialCarName,
        interest: creditSummary,
        comment: creditSummary,
        page,
        source: 'credit_calculator',
        idempotencyKey: idempotencyKeyRef.current,
        website,
      });
      trackEvent('lead_credit');
      idempotencyKeyRef.current = '';
      setSent(true);
    } catch (err) {
      setError(
        err instanceof LeadSubmitError
          ? err.message
          : 'Не удалось отправить заявку. Попробуйте позже.'
      );
    } finally {
      inFlightRef.current = false;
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
              <span className="text-[20px] font-semibold tabular-nums">
                {formatPrice(price)}
              </span>
            </div>
            <div className="relative">
              {draggingSlider === 'price' && (
                <span
                  aria-hidden="true"
                  className="pm-slider-bubble pointer-events-none absolute -top-7 px-2.5 py-0.5 bg-[#0B0B0C] text-[#F4F2EE] text-[12px] font-medium rounded-[8px] whitespace-nowrap tabular-nums z-10"
                  style={{ left: `${Math.min(86, Math.max(14, pricePct))}%` }}
                >
                  {formatPrice(price)}
                </span>
              )}
              <input
                id="calc-price"
                type="range"
                min={1000000}
                max={45000000}
                step={100000}
                value={price}
                data-dragging={draggingSlider === 'price'}
                onPointerDown={() => setDraggingSlider('price')}
                onPointerUp={() => setDraggingSlider(null)}
                onPointerCancel={() => setDraggingSlider(null)}
                onBlur={() => setDraggingSlider(null)}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="pm-range"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="calc-down" className="text-[14px] text-[#5C5A55]">
                Первоначальный взнос (от {DOWN_MIN_PERCENT}%)
              </label>
              <span className="text-[20px] font-semibold tabular-nums">
                {downPercent}% · {formatPrice(cashDown)}
              </span>
            </div>
            <div className="relative">
              {draggingSlider === 'down' && (
                <span
                  aria-hidden="true"
                  className="pm-slider-bubble pointer-events-none absolute -top-7 px-2.5 py-0.5 bg-[#0B0B0C] text-[#F4F2EE] text-[12px] font-medium rounded-[8px] whitespace-nowrap tabular-nums z-10"
                  style={{ left: `${Math.min(86, Math.max(14, downPctPos))}%` }}
                >
                  {downPercent}%
                </span>
              )}
              <input
                id="calc-down"
                type="range"
                min={DOWN_MIN_PERCENT}
                max={90}
                step={5}
                value={downPercent}
                data-dragging={draggingSlider === 'down'}
                onPointerDown={() => setDraggingSlider('down')}
                onPointerUp={() => setDraggingSlider(null)}
                onPointerCancel={() => setDraggingSlider(null)}
                onBlur={() => setDraggingSlider(null)}
                onChange={(e) => setDownPercent(Number(e.target.value))}
                className="pm-range"
              />
            </div>
          </div>

          <label htmlFor="calc-tradein" className="block space-y-1.5">
            <span className="block text-[12px] leading-[16px] text-[#5C5A55]">
              Зачёт трейд-ин (необязательно, включается в взнос)
            </span>
            <input
              id="calc-tradein"
              type="number"
              min={0}
              step={100000}
              value={tradeInValue || ''}
              placeholder="0"
              onChange={(e) => setTradeInValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] tabular-nums focus:border-[#0B0B0C] outline-none transition-colors"
            />
          </label>

          <div className="space-y-2.5">
            <p className="text-[14px] text-[#5C5A55]">Срок кредита</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {TERM_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTermMonths(t)}
                  className={`pressable h-11 text-[14px] font-medium tabular-nums cursor-pointer ${
                    termMonths === t ? 'btn-primary' : 'btn-outline-subtle'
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
            <p className="text-[36px] leading-[42px] font-semibold tracking-[-0.02em] tabular-nums mt-2">
              ≈ {formatWholeRub(tweenMonthly)}/мес
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-2">
              Предварительный расчёт по ставке {formatRatePercent(ratePercent)}% годовых.
            </p>
          </div>

          <dl className="space-y-3 text-[14px] border-t border-[rgba(11,11,12,0.14)] pt-5">
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Сумма кредита</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(tweenPrincipal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Первоначальный взнос всего</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(tweenDown)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Переплата</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(tweenOverpayment)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#5C5A55]">Общая сумма выплат</dt>
              <dd className="font-medium tabular-nums">{formatWholeRub(tweenTotalPaid)}</dd>
            </div>
          </dl>

          {sent ? (
            <div className="pt-4 border-t border-[rgba(11,11,12,0.14)] space-y-3 pm-fade-in-300">
              <SubmitButton submitting={false} sent={true} idleLabel="Отправить заявку" sentLabel="Заявка отправлена" />
              <p className="text-[14px] text-[#5C5A55]">
                Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.
              </p>
            </div>
          ) : showForm ? (
            <form onSubmit={handleSubmit} className="space-y-4 pt-3 border-t border-[rgba(11,11,12,0.14)] pm-fade-in-300" noValidate>
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />
              <label className="block space-y-1.5">
                <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Имя</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Алексей"
                  maxLength={80}
                  className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] outline-none focus:border-[#0B0B0C] transition-colors"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Телефон</span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  placeholder="+7 (999) 000-00-00"
                  className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] tabular-nums outline-none focus:border-[#0B0B0C] transition-colors"
                />
              </label>
              <ConsentCheckbox checked={consent} onChange={setConsent} id="credit-consent" />
              {error && <p className="text-[13px] text-[#B42318]">{error}</p>}
              <SubmitButton submitting={submitting} sent={sent} fullWidth idleLabel="Отправить заявку" />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="pressable btn-primary w-full h-14 text-[15px] font-semibold cursor-pointer"
            >
              Заявка на кредит
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
