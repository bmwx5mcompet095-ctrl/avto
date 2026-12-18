import { DEFAULT_CAR_TINT, FINANCE_CONFIG, SITE_CONFIG } from '../data/config';
import { Car, CarCheckKey, ExpertSelectionMode } from '../types/car';
import { calculateCredit } from './credit.js';

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('ru-RU').format(Math.round(num)).replace(/\s/g, '\u00A0');
}

export function formatPrice(price: number): string {
  return `${formatNumber(price)}\u00A0₽`;
}

export function formatMileage(km: number): string {
  return `${formatNumber(km)}\u00A0км`;
}

export function getCarTint(car?: Pick<Car, 'tint'> | null): string {
  if (car?.tint && /^#[0-9a-f]{3,8}$/i.test(car.tint.trim())) {
    return car.tint.trim();
  }
  return DEFAULT_CAR_TINT;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return `rgba(90, 98, 109, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Затемняет hex на указанный коэффициент (по умолчанию 40% для tint-dark)
 * и следит за тем, чтобы белый текст на этом фоне сохранял высокий контраст.
 */
export function darkenHex(hex: string, factor = 0.4): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return '#363B42';
  const mult = Math.max(0.1, Math.min(1, 1 - factor));
  const r = Math.min(110, Math.max(0, Math.round(((num >> 16) & 255) * mult)));
  const g = Math.min(110, Math.max(0, Math.round(((num >> 8) & 255) * mult)));
  const b = Math.min(110, Math.max(0, Math.round((num & 255) * mult)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function calculateMonthlyPayment(
  price: number,
  downPaymentPercent = FINANCE_CONFIG.defaultDownPercent,
  termMonths = FINANCE_CONFIG.defaultTermMonths,
  annualRatePercent = SITE_CONFIG.creditRate ?? 0
): number {
  const downPayment = Math.round((price * downPaymentPercent) / 100);
  const { monthly } = calculateCredit({
    price,
    downPayment,
    termMonths,
    ratePercent: annualRatePercent,
  });
  return monthly;
}

export function slugifyPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/&/g, '-')
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function getCarBrandSlug(car: Pick<Car, 'brand' | 'brandSlug'>): string {
  return car.brandSlug || slugifyPart(car.brand) || 'auto';
}

export function getCarSlug(car: Pick<Car, 'id' | 'slug' | 'model' | 'year'>): string {
  return car.slug || slugifyPart(`${car.model}-${car.year}`) || car.id;
}

export function getCarUrl(
  car: Pick<Car, 'id' | 'brand' | 'brandSlug' | 'slug' | 'model' | 'year'>
): string {
  const bSlug = encodeURIComponent(getCarBrandSlug(car));
  const cSlug = encodeURIComponent(getCarSlug(car));
  return `/catalog/${bSlug}/${cSlug}`;
}

export function hasCarPhotos(car: Pick<Car, 'photos' | 'cutout'>): boolean {
  const hasGallery =
    Array.isArray(car.photos) &&
    car.photos.some((p) => typeof p?.src === 'string' && p.src.trim().length > 0);
  const hasCutout = typeof car.cutout === 'string' && car.cutout.trim().length > 0;
  return hasGallery || hasCutout;
}

export function hasRealCarPhotos(car: Pick<Car, 'photos' | 'heroPhoto'>): boolean {
  if (typeof car.heroPhoto === 'string' && car.heroPhoto.trim().length > 0) return true;
  return (
    Array.isArray(car.photos) &&
    car.photos.some((p) => typeof p?.src === 'string' && p.src.trim().length > 0 && !p.isPlaceholder)
  );
}

export function sortWithPhotosFirst<T extends Pick<Car, 'photos' | 'cutout'>>(list: T[]): T[] {
  const withPhotos: T[] = [];
  const withoutPhotos: T[] = [];
  for (const item of list) {
    if (hasCarPhotos(item)) withPhotos.push(item);
    else withoutPhotos.push(item);
  }
  return [...withPhotos, ...withoutPhotos];
}

export function getStatusLabel(status: Car['status']): string {
  switch (status) {
    case 'in_stock':
      return 'В наличии';
    case 'reserved':
      return 'Бронь';
    case 'order':
      return 'Под заказ';
    default:
      return 'В наличии';
  }
}

export function formatOwnersLabel(owners: number): string {
  const n = Math.abs(Math.round(owners));
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n}\u00A0владелец`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n}\u00A0владельца`;
  return `${n}\u00A0владельцев`;
}

export function getCarCheckTitle(key: CarCheckKey): string {
  switch (key) {
    case 'pts':
      return 'ПТС и владельцы';
    case 'service':
      return 'История обслуживания';
    case 'legal':
      return 'Юридическая чистота';
    case 'body':
      return 'Осмотр кузова';
  }
}

export function getCarVerificationStamp(car: Pick<Car, 'checks' | 'status'>): {
  status: 'ok' | 'checking';
  label: string;
} {
  const anyChecking = car.checks.some((c) => c.status === 'checking' || c.status === 'none');
  if (anyChecking || car.status === 'order') {
    return { status: 'checking', label: 'Проверяем' };
  }
  const latestDate = car.checks[0]?.date || '';
  const shortDate = latestDate.length >= 5 ? latestDate.slice(0, 5) : latestDate;
  return {
    status: 'ok',
    label: shortDate ? `Проверено ${shortDate}` : 'Проверено',
  };
}

export function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '');
  let normalized = digits;
  if (normalized.startsWith('8')) {
    normalized = '7' + normalized.slice(1);
  }
  if (normalized.length > 0 && !normalized.startsWith('7')) {
    normalized = '7' + normalized;
  }
  normalized = normalized.slice(0, 11);

  if (normalized.length === 0) return '';
  let result = '+7';
  if (normalized.length > 1) {
    result += ' (' + normalized.slice(1, 4);
  }
  if (normalized.length >= 4) {
    result += ')';
  }
  if (normalized.length > 4) {
    result += ' ' + normalized.slice(4, 7);
  }
  if (normalized.length > 7) {
    result += '-' + normalized.slice(7, 9);
  }
  if (normalized.length > 9) {
    result += '-' + normalized.slice(9, 11);
  }
  return result;
}

export function isPhoneValid(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 11 && digits.startsWith('7');
}

export function getPriceLockUntilMoscow(
  hours = SITE_CONFIG.priceLockHours,
  nowMs = Date.now()
): string {
  const target = new Date(nowMs + hours * 3600_000);
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(target);
  return `${formatted} (МСК)`;
}

export function buildCarWhatsAppText(params: {
  car?: Pick<Car, 'brand' | 'model' | 'sku' | 'price'>;
  slot?: string;
  withExpert?: ExpertSelectionMode;
}): string {
  if (!params.car) {
    return params.slot
      ? `Здравствуйте. Хочу записаться на осмотр ${params.slot} со своим экспертом.`
      : 'Здравствуйте. Интересует подбор автомобиля в Prestige Motors и условия независимой экспертизы.';
  }

  const slotText = params.slot || 'в ближайшее время';
  const expertSuffix =
    params.withExpert === 'alone'
      ? 'на осмотр'
      : params.withExpert === 'partner'
        ? 'с независимым экспертом'
        : 'со своим экспертом';

  return `Здравствуйте. Интересует ${params.car.brand} ${params.car.model}, арт. ${params.car.sku}, ${formatPrice(params.car.price)}. Хочу приехать ${slotText} ${expertSuffix}.`;
}

export function buildWhatsAppUrl(whatsappNumber: string, text: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function buildTelegramUrl(username: string, text: string): string {
  return `https://t.me/${username}?text=${encodeURIComponent(text)}`;
}

export function downloadInspectionIcs(params: {
  slotIso: string;
  carTitle?: string;
  carPrice?: number;
  priceLockUntil?: string;
  address: string;
  phone: string;
}): void {
  const startMs = Date.parse(params.slotIso);
  const safeStart = Number.isFinite(startMs) ? new Date(startMs) : new Date(Date.now() + 3600_000);
  const safeEnd = new Date(safeStart.getTime() + 90 * 60 * 1000);

  const fmtUtc = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const summary = params.carTitle
    ? `Осмотр ${params.carTitle} — ${SITE_CONFIG.brandName}`
    : `Осмотр автомобиля — ${SITE_CONFIG.brandName}`;

  const lockNote =
    params.carPrice && params.priceLockUntil
      ? ` Цена ${formatPrice(params.carPrice)} зафиксирована до ${params.priceLockUntil}.`
      : '';

  const description = `Салон: ${params.address}. Возьмите паспорт.${lockNote} Тел.: ${params.phone}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Prestige Motors//Booking//RU',
    'BEGIN:VEVENT',
    `UID:pm-${Date.now()}@prestigemotors.ru`,
    `DTSTAMP:${fmtUtc(new Date())}`,
    `DTSTART:${fmtUtc(safeStart)}`,
    `DTEND:${fmtUtc(safeEnd)}`,
    `SUMMARY:${summary}`,
    `LOCATION:${params.address}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'prestige-motors-osmotr.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const UTM_STORAGE_KEY = 'prestige_utm_v1';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

export function captureUtmToSession(): void {
  if (typeof window === 'undefined') return;
  try {
    const sp = new URLSearchParams(window.location.search);
    const collected: Record<string, string> = {};
    for (const k of UTM_KEYS) {
      const val = sp.get(k);
      if (val) collected[k] = val;
    }
    if (Object.keys(collected).length > 0) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(collected));
    }
  } catch {
    // ignore storage restriction
  }
}

export function getStoredUtm(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}
