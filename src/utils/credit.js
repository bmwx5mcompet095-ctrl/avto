import { FINANCE_CONFIG, SITE_CONFIG } from '../data/config';

export const DEFAULT_RATE_PERCENT = SITE_CONFIG.creditRate ?? 17.5;
export const MIN_DOWN_PERCENT = FINANCE_CONFIG.minDownPercent;
export const MAX_DOWN_PERCENT = FINANCE_CONFIG.maxDownPercent;
export const DEFAULT_DOWN_PERCENT = FINANCE_CONFIG.defaultDownPercent;
export const DEFAULT_TERM_MONTHS = FINANCE_CONFIG.defaultTermMonths;
export const MIN_CAR_PRICE = 1000000;
export const CAR_PRICE_STEP = 50000;
export const TERM_OPTIONS = FINANCE_CONFIG.termOptions;

export function getCreditRatePercent(siteSettings) {
  const raw = siteSettings?.creditRatePercent;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 100) {
    return raw;
  }
  return DEFAULT_RATE_PERCENT;
}

export function formatWholeRub(amount) {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${new Intl.NumberFormat('ru-RU').format(safe).replace(/\s/g, '\u00A0')}\u00A0₽`;
}

export function formatRatePercent(ratePercent) {
  const num = Number.isFinite(ratePercent) ? ratePercent : DEFAULT_RATE_PERCENT;
  return String(Number(num.toFixed(2))).replace('.', ',');
}

/**
 * Forward annuity formula:
 *   S = max(0, price - downPayment)
 *   r = ratePercent / 100 / 12
 *   P = r === 0 ? S / n : (S * r) / (1 - (1 + r)^-n)
 */
export function calculateCredit({
  price,
  downPayment,
  termMonths,
  ratePercent = DEFAULT_RATE_PERCENT,
}) {
  const cleanPrice = Number(price);
  const cleanDown = Number(downPayment);
  const n = Number(termMonths);
  const cleanRate = Number(ratePercent);

  if (
    !Number.isFinite(cleanPrice) ||
    cleanPrice <= 0 ||
    !Number.isFinite(cleanDown) ||
    cleanDown < 0 ||
    !Number.isFinite(n) ||
    n <= 0 ||
    !Number.isFinite(cleanRate) ||
    cleanRate < 0
  ) {
    return {
      principal: 0,
      monthly: 0,
      overpayment: 0,
      totalPaid: 0,
      ratePercent: DEFAULT_RATE_PERCENT,
    };
  }

  const S = Math.max(0, cleanPrice - cleanDown);
  if (S === 0) {
    return {
      principal: 0,
      monthly: 0,
      overpayment: 0,
      totalPaid: Math.round(cleanPrice),
      ratePercent: cleanRate,
    };
  }

  const r = cleanRate / 100 / 12;
  const P = r === 0 ? S / n : (S * r) / (1 - Math.pow(1 + r, -n));
  const overpayment = Math.max(0, P * n - S);
  const totalPaid = cleanDown + P * n;

  return {
    principal: Math.round(S),
    monthly: Math.round(P),
    overpayment: Math.round(overpayment),
    totalPaid: Math.round(totalPaid),
    ratePercent: cleanRate,
  };
}
