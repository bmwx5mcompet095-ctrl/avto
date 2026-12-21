import { FINANCE_CONFIG, RATE_PERCENT, SALON_NAME } from '../data/config';
import { Car } from '../types/car';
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

export function calculateMonthlyPayment(
  price: number,
  downPaymentPercent = FINANCE_CONFIG.defaultDownPercent,
  termMonths = FINANCE_CONFIG.defaultTermMonths,
  annualRatePercent = RATE_PERCENT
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

export function getCarUrl(car: Pick<Car, 'id'>): string {
  return `/car/${encodeURIComponent(car.id)}`;
}

export function getRealCarPhotos(car: Pick<Car, 'photos'>): Car['photos'] {
  if (!Array.isArray(car.photos)) return [];
  return car.photos.filter(
    (p) => typeof p?.src === 'string' && p.src.trim().length > 0 && !p.isPlaceholder
  );
}

export function hasRealCarPhotos(car: Pick<Car, 'photos'>): boolean {
  return getRealCarPhotos(car).length > 0;
}

export function hasMinCarPhotos(car: Pick<Car, 'photos'>, minCount = 3): boolean {
  return getRealCarPhotos(car).length >= minCount;
}

export function getFirstCarPhoto(car: Pick<Car, 'photos'>): string | null {
  const real = getRealCarPhotos(car);
  return real.length > 0 ? real[0].src : null;
}

export function buildCarShareUrl(car: Pick<Car, 'id'>): string {
  const path = getCarUrl(car);
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export function getStatusLabel(status: Car['status']): string {
  switch (status) {
    case 'in_stock':
      return 'В наличии';
    case 'reserved':
      return 'Бронь';
    case 'order':
      return 'Под заказ';
    case 'sold':
      return 'Продан';
    case 'hidden':
      return 'Скрыт';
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
  if (normalized.length > 1) result += ' (' + normalized.slice(1, 4);
  if (normalized.length >= 4) result += ')';
  if (normalized.length > 4) result += ' ' + normalized.slice(4, 7);
  if (normalized.length > 7) result += '-' + normalized.slice(7, 9);
  if (normalized.length > 9) result += '-' + normalized.slice(9, 11);
  return result;
}

export function isPhoneValid(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  if (digits.length !== 11 || !digits.startsWith('7')) return false;
  const subscriber = digits.slice(1);
  return !/^(\d)\1{9}$/.test(subscriber);
}

export function buildCarMessageText(params: {
  car?: Pick<Car, 'id' | 'title' | 'price'>;
  mode?: 'testdrive' | 'view' | 'inquiry';
  dateLabel?: string;
  timeRange?: string;
  includeUrl?: boolean;
  salonName?: string;
}): string {
  const name = params.salonName || SALON_NAME;
  if (!params.car) {
    return `Здравствуйте. Хочу уточнить наличие автомобилей в ${name}.`;
  }
  const action =
    params.mode === 'inquiry'
      ? 'уточнить детали по автомобилю'
      : params.mode === 'view'
        ? 'посмотреть'
        : 'записаться на тест-драйв';
  const when = params.dateLabel && params.timeRange ? ` (${params.dateLabel}, ${params.timeRange})` : '';
  const urlLine = params.includeUrl ? `\n${buildCarShareUrl(params.car)}` : '';
  return `Здравствуйте. Хочу ${action}: ${params.car.title}, ${formatPrice(params.car.price)}${when}.${urlLine}`;
}

export function buildWhatsAppUrl(whatsappNumber: string, text: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildTelegramUrl(username: string, text: string): string {
  const clean = username.replace(/^@/, '').trim();
  return `https://t.me/${clean}?text=${encodeURIComponent(text)}`;
}

export function minutesToHHMM(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function downloadBookingIcs(params: {
  dateStr: string; // YYYY-MM-DD
  startMinutes: number;
  durationMinutes: number;
  mode: 'testdrive' | 'view';
  carTitle?: string;
  address: string;
  phone: string;
}): void {
  const [year, month, day] = params.dateStr.split('-').map(Number);
  const startH = Math.floor(params.startMinutes / 60);
  const startM = params.startMinutes % 60;
  // Format as Moscow time (+03:00 converted to UTC by subtracting 3 hours)
  const startUtc = new Date(Date.UTC(year, month - 1, day, startH - 3, startM, 0));
  const endUtc = new Date(startUtc.getTime() + params.durationMinutes * 60 * 1000);

  const fmtUtc = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const label = params.mode === 'view' ? 'Просмотр' : 'Тест-драйв';
  const salonSlug = slugifyPart(SALON_NAME) || 'salon';
  const summary = params.carTitle
    ? `${label}: ${params.carTitle} — ${SALON_NAME}`
    : `${label} — ${SALON_NAME}`;
  const descParts: string[] = [];
  if (params.address.trim()) descParts.push(`Адрес: ${params.address.trim()}`);
  if (params.phone.trim()) descParts.push(`Тел.: ${params.phone.trim()}`);
  const description = descParts.join('. ');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${SALON_NAME}//Booking//RU`,
    'BEGIN:VEVENT',
    `UID:${salonSlug}-${Date.now()}@booking.local`,
    `DTSTAMP:${fmtUtc(new Date())}`,
    `DTSTART:${fmtUtc(startUtc)}`,
    `DTEND:${fmtUtc(endUtc)}`,
    `SUMMARY:${summary}`,
  ];
  if (params.address.trim()) lines.push(`LOCATION:${params.address.trim()}`);
  if (description) lines.push(`DESCRIPTION:${description}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  const ics = lines.join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${salonSlug}-visit.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Downscales an image file client-side to maxSide px (WebP with JPEG fallback) before uploading to Storage.
 */
export async function resizeImageFile(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.type === 'image/webp') {
              resolve(webpBlob);
              return;
            }
            canvas.toBlob(
              (jpegBlob) => (jpegBlob ? resolve(jpegBlob) : resolve(file)),
              'image/jpeg',
              quality
            );
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => reject(new Error('Не удалось прочитать изображение'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}

export function getPluralCars(count: number): string {
  const n = Math.abs(Math.round(count));
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} автомобиль`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} автомобиля`;
  return `${n} автомобилей`;
}
