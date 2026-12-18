import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { FINANCE_CONFIG, SITE_CONFIG, isDataFilled } from '../data/config';
import { Car } from '../types/car';
import { trackEvent } from '../utils/analytics';
import {
  CAR_PRICE_STEP,
  DEFAULT_DOWN_PERCENT,
  DEFAULT_TERM_MONTHS,
  MAX_DOWN_PERCENT,
  MIN_CAR_PRICE,
  MIN_DOWN_PERCENT,
  TERM_OPTIONS,
  calculateCredit,
  formatRatePercent,
  formatWholeRub,
  getCreditRatePercent,
} from '../utils/credit.js';
import { buildCarWhatsAppText, buildWhatsAppUrl } from '../utils/format';
import { Button, Chip, SurfaceMode } from './ui/UiKit';

interface CreditCalculatorProps {
  initialPrice?: number;
  maxPrice?: number;
  car?: Car;
  surface?: SurfaceMode;
  onAfterAction?: () => void;
}

export const CreditCalculator: React.FC<CreditCalculatorProps> = ({
  initialPrice = 12_400_000,
  maxPrice = 50_000_000,
  car,
  surface = 'light',
  onAfterAction,
}) => {
  const { siteSettings, openLeadModal } = useApp();
  const isLight = surface === 'light';

  const safeInitial = Math.max(MIN_CAR_PRICE, Math.min(maxPrice, Math.round(initialPrice)));
  const [price, setPrice] = useState<number>(safeInitial);
  const [downPercent, setDownPercent] = useState<number>(DEFAULT_DOWN_PERCENT);
  const [termMonths, setTermMonths] = useState<number>(DEFAULT_TERM_MONTHS);

  useEffect(() => {
    setPrice(Math.max(MIN_CAR_PRICE, Math.min(maxPrice, Math.round(initialPrice))));
  }, [initialPrice, maxPrice]);

  const hasRate =
    isDataFilled(siteSettings.creditRatePercent) || isDataFilled(SITE_CONFIG.creditRate);
  const ratePercent = useMemo(() => getCreditRatePercent(siteSettings), [siteSettings]);
  const downPaymentRub = Math.round((price * downPercent) / 100);

  const result = useMemo(
    () =>
      calculateCredit({
        price,
        downPayment: downPaymentRub,
        termMonths,
        ratePercent,
      }),
    [price, downPaymentRub, termMonths, ratePercent]
  );

  const emitCalc = (nextPrice: number, nextDown: number, nextTerm: number) => {
    const calc = calculateCredit({
      price: nextPrice,
      downPayment: Math.round((nextPrice * nextDown) / 100),
      termMonths: nextTerm,
      ratePercent,
    });
    trackEvent('calc_used', {
      price: nextPrice,
      downPercent: nextDown,
      termMonths: nextTerm,
      monthly: calc.monthly,
    });
  };

  const handleBook = () => {
    emitCalc(price, downPercent, termMonths);
    onAfterAction?.();
    openLeadModal({
      type: 'booking',
      title: 'Записаться на осмотр и расчёт кредита',
      subtitle: `${formatWholeRub(result.monthly)}/мес · взнос ${downPercent}% · ${termMonths} мес.`,
      interest: `Кредит: цена ${formatWholeRub(price)}, взнос ${downPercent}%, срок ${termMonths} мес., платёж ${formatWholeRub(result.monthly)}/мес`,
      car,
    });
  };

  const whatsappUrl = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    car
      ? buildCarWhatsAppText({ car }) +
          ` Интересует расчёт кредита: взнос ${downPercent}%, срок ${termMonths} мес.`
      : `Здравствуйте. Интересует автокредит на сумму ${formatWholeRub(price)}, взнос ${downPercent}%, срок ${termMonths} мес.`
  );

  return (
    <div className="space-y-4 text-left">
      <div
        className={`border p-5 sm:p-7 ${
          isLight
            ? 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8]'
            : 'bg-[#0A0A0B] text-[#FFFFFF] border-[#2A2D33]'
        }`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-baseline justify-between gap-4 mb-1.5">
                <label
                  htmlFor="calc-price"
                  className={`text-[13px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}
                >
                  Цена автомобиля
                </label>
                <span className="font-display font-bold text-[24px] sm:text-[26px] tabular-nums">
                  {formatWholeRub(price)}
                </span>
              </div>
              <input
                id="calc-price"
                type="range"
                min={MIN_CAR_PRICE}
                max={maxPrice}
                step={CAR_PRICE_STEP}
                value={price}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPrice(v);
                  emitCalc(v, downPercent, termMonths);
                }}
                className="pm-range"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-4 mb-1.5">
                <label
                  htmlFor="calc-down"
                  className={`text-[13px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}
                >
                  Первый взнос ({downPercent}%)
                </label>
                <span className="font-display font-bold text-[24px] sm:text-[26px] tabular-nums">
                  {formatWholeRub(downPaymentRub)}
                </span>
              </div>
              <input
                id="calc-down"
                type="range"
                min={MIN_DOWN_PERCENT}
                max={MAX_DOWN_PERCENT}
                step={5}
                value={downPercent}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDownPercent(v);
                  emitCalc(price, v, termMonths);
                }}
                className="pm-range"
              />
            </div>

            <div>
              <p className={`text-[13px] mb-2 ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
                Срок (мес.)
              </p>
              <div className="flex flex-wrap gap-2">
                {(TERM_OPTIONS || FINANCE_CONFIG.termOptions).map((m) => (
                  <Chip
                    key={m}
                    surface={surface}
                    active={termMonths === m}
                    onClick={() => {
                      setTermMonths(m);
                      emitCalc(price, downPercent, m);
                    }}
                  >
                    {m} мес
                  </Chip>
                ))}
              </div>
            </div>
          </div>

          <div
            className={`lg:col-span-5 border p-5 space-y-5 ${
              isLight ? 'border-[#E3E5E8] bg-[#E7E6E3]/35' : 'border-[#2A2D33] bg-[#0A0A0B]'
            }`}
          >
            <div>
              <p className={`text-[13px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
                Ежемесячный платёж
              </p>
              <p className="font-display font-bold text-[30px] sm:text-[34px] leading-none mt-1.5 tabular-nums">
                {formatWholeRub(result.monthly)}
              </p>
            </div>

            <dl className="space-y-2.5 text-[14px]">
              <div className="flex items-baseline">
                <dt className={isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}>Сумма кредита</dt>
                <span className="pm-leader-dots" aria-hidden="true" />
                <dd className="text-[14px] tabular-nums shrink-0">
                  {formatWholeRub(result.principal)}
                </dd>
              </div>
              <div className="flex items-baseline">
                <dt className={isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}>Переплата за срок</dt>
                <span className="pm-leader-dots" aria-hidden="true" />
                <dd className="text-[14px] tabular-nums shrink-0">
                  {formatWholeRub(result.overpayment)}
                </dd>
              </div>
              <div className="flex items-baseline">
                <dt className={isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}>Итоговая сумма</dt>
                <span className="pm-leader-dots" aria-hidden="true" />
                <dd className="text-[14px] font-medium tabular-nums shrink-0">
                  {formatWholeRub(result.totalPaid)}
                </dd>
              </div>
              <div className="flex items-baseline">
                <dt className={isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}>Ставка</dt>
                <span className="pm-leader-dots" aria-hidden="true" />
                <dd className="text-[14px] tabular-nums shrink-0">
                  {hasRate ? `${formatRatePercent(ratePercent)}% годовых` : 'По запросу'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5">
              <Button variant="primary" surface={surface} fullWidth onClick={handleBook}>
                Записаться на осмотр
              </Button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('click_whatsapp', {
                    sku: car?.sku,
                    source: 'credit_calc',
                  })
                }
                className={`min-h-[48px] w-full px-5 rounded-full border font-display font-semibold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 ${
                  isLight
                    ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                    : 'border-[#FFFFFF]/40 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B]'
                }`}
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      {isDataFilled(SITE_CONFIG.creditExtras) && (
        <p className={`text-[14px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
          Условия по допам: {SITE_CONFIG.creditExtras}.
        </p>
      )}
    </div>
  );
};
