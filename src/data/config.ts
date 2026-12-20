import {
  BrandItem,
  FaqEntry,
  ManagerProfile,
  SalonSegment,
  SiteSettings,
  TeamMember,
  WorkScheduleDay,
} from '../types/car';

export const SALON_NAME = 'Prestige Motors';
export const SALON_CITY = 'Москва';
export const SALON_ADDRESS = '';
export const SALON_PHONE = '';
export const SALON_PHONE_HREF = '';
export const SALON_WHATSAPP = '';
export const SALON_TELEGRAM = '';
export const SALON_EMAIL = '';

export const SEGMENT: SalonSegment = 'premium';
export const BRAND_COLOR = '#0B0B0C';

export const RATE_PERCENT = 17.5;
export const DOWN_MIN_PERCENT = 20;
export const TESTDRIVE_MIN = 30;
export const VIEW_MIN = 45;
export const LEAD_TIME_MIN = 60;
export const BOOKED_SLOTS: string[] = []; // Format: "YYYY-MM-DD HH:MM" — пусто, ничего не выдумано
export const TESTDRIVE_NOTE = 'Для тест-драйва возьмите водительское удостоверение и паспорт.';
export const METRIKA_ID = '';
export const ADMIN_PATH = 'manage-pm-7k9x';

export const SCHEDULE: WorkScheduleDay[] = [
  { day: 1, label: 'Понедельник', shortLabel: 'Пн', open: '10:00', close: '21:00', closed: false },
  { day: 2, label: 'Вторник', shortLabel: 'Вт', open: '10:00', close: '21:00', closed: false },
  { day: 3, label: 'Среда', shortLabel: 'Ср', open: '10:00', close: '21:00', closed: false },
  { day: 4, label: 'Четверг', shortLabel: 'Чт', open: '10:00', close: '21:00', closed: false },
  { day: 5, label: 'Пятница', shortLabel: 'Пт', open: '10:00', close: '21:00', closed: false },
  { day: 6, label: 'Суббота', shortLabel: 'Сб', open: '10:00', close: '21:00', closed: false },
  { day: 0, label: 'Воскресенье', shortLabel: 'Вс', open: '10:00', close: '21:00', closed: false },
];

export const COPY = {
  heroTitle: 'Цена в договоре равна цене на сайте.',
  heroCta: 'Записаться на тест-драйв',
  paymentHeading: 'Какой платёж в месяц вам комфортен?',
  aboutHeading: 'О салоне',
  aboutOneLine:
    'Продаём автомобили с пробегом и под заказ в Москве по открытой цене в договоре и с возможностью проверки до сделки.',
  contactsHeading: 'Контакты',
  notFoundTitle: 'Страница не найдена',
};

export interface RuleFact {
  id: string;
  text: string;
}

/**
 * До 3 коротких фактов на первом экране. Пустые строки автоматически скрываются.
 */
export const RULES: RuleFact[] = [
  { id: 'price', text: 'Фиксированная цена в договоре' },
  { id: 'check', text: 'Проверка до сделки' },
  { id: 'booking', text: 'Тест-драйв по записи' },
];

export function buildPhoneHref(phoneDisplay: string): string {
  const cleaned = phoneDisplay.trim();
  if (!cleaned) return '';
  const digits = cleaned.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return `tel:${digits}`;
  if (digits.length === 11 && digits.startsWith('8')) return `tel:+7${digits.slice(1)}`;
  return `tel:+${digits}`;
}

export interface DynamicMapLinks {
  yandexMaps: string;
  twogis: string;
  route: string;
  yandexReviews: string;
}

export function buildMapLinks(address: string): DynamicMapLinks | null {
  const clean = address.trim();
  if (!clean) return null;
  const enc = encodeURIComponent(clean);
  return {
    yandexMaps: `https://yandex.ru/maps/?text=${enc}`,
    twogis: `https://2gis.ru/moscow/search/${enc}`,
    route: `https://yandex.ru/maps/?rtext=~${enc}`,
    yandexReviews: `https://yandex.ru/maps/?text=${enc}&tab=reviews`,
  };
}

export const LEGAL_REQUISITES = {
  legalName: '',
  inn: '',
  ogrn: '',
};

export function getSalonInitials(name = SALON_NAME): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'PM';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
}

/**
 * Список менеджеров для блока «Ваш менеджер» на странице авто.
 * Если массив пуст — блок не отображается.
 */
export const MANAGERS: ManagerProfile[] = [];

export const TEAM: TeamMember[] = [
  { id: 'sales', name: 'Отдел продаж', role: 'Подбор, показ и сопровождение сделки' },
  { id: 'finance', name: 'Кредит и трейд-ин', role: 'Расчёт финансирования и оценка обмена' },
];

export const FINANCE_CONFIG = {
  creditRatePercent: RATE_PERCENT,
  minDownPercent: DOWN_MIN_PERCENT,
  maxDownPercent: 90,
  defaultDownPercent: 30,
  minTermMonths: 12,
  maxTermMonths: 84,
  defaultTermMonths: 60,
  termOptions: [12, 24, 36, 48, 60, 84],
};

export const FINANCE_FAQ: FaqEntry[] = [
  {
    q: 'Как рассчитывается ежемесячный платёж?',
    a: 'По стандартной аннуитетной формуле от суммы кредита за вычетом первоначального взноса и стоимости трейд-ин. Итоговые условия зависят от одобрения банка.',
  },
  {
    q: 'Можно ли использовать свой автомобиль как первоначальный взнос?',
    a: 'Да. Вы можете заполнить форму трейд-ин на этой странице, и после оценки сумма зачёта войдёт в первоначальный взнос.',
  },
  {
    q: 'Какой минимальный первоначальный взнос?',
    a: `В предварительном расчёте на сайте минимальный взнос составляет ${DOWN_MIN_PERCENT}% от стоимости автомобиля.`,
  },
  {
    q: 'Обязательно ли оформлять дополнительные услуги при покупке в кредит?',
    a: 'Цена автомобиля в договоре остаётся равной цене на сайте. Состав сделки обсуждается заранее до подписания документов.',
  },
];

export const ORDER_STAGES = [
  {
    title: 'Подбор',
    text: 'Ищем автомобиль по вашим параметрам модели, года, пробега и бюджета.',
  },
  {
    title: 'Проверка',
    text: 'Отправляем фото, видео и доступную историю автомобиля до внесения оплаты.',
  },
  {
    title: 'Договор',
    text: 'Фиксируем стоимость автомобиля, логистику, таможенные расходы и условия поставки.',
  },
  {
    title: 'Выдача',
    text: 'Доставляем автомобиль в Москву, оформляем ЭПТС и передаём в салоне.',
  },
];

export const defaultSiteSettings: SiteSettings = {
  salonName: SALON_NAME,
  phoneDisplay: SALON_PHONE,
  phoneHref: SALON_PHONE_HREF,
  whatsappNumber: SALON_WHATSAPP,
  telegramUsername: SALON_TELEGRAM,
  address: SALON_ADDRESS,
  hours: 'Ежедневно, 10:00–21:00',
  email: SALON_EMAIL,
  heroTitle: COPY.heroTitle,
  heroPhoto: '/salon/hero.jpg',
  creditRatePercent: RATE_PERCENT,
  legalName: LEGAL_REQUISITES.legalName,
  inn: LEGAL_REQUISITES.inn,
  ogrn: LEGAL_REQUISITES.ogrn,
  testdriveNote: TESTDRIVE_NOTE,
  brandColor: BRAND_COLOR,
  metrikaId: METRIKA_ID,
};

export const brandCatalog: BrandItem[] = [
  { name: 'Aston Martin', slug: 'aston-martin', iconSlug: 'astonmartin' },
  { name: 'Audi', slug: 'audi', iconSlug: 'audi' },
  { name: 'Bentley', slug: 'bentley', iconSlug: 'bentley' },
  { name: 'BMW', slug: 'bmw', iconSlug: 'bmw' },
  { name: 'Ferrari', slug: 'ferrari', iconSlug: 'ferrari' },
  { name: 'Lamborghini', slug: 'lamborghini', iconSlug: 'lamborghini' },
  { name: 'Land Rover', slug: 'land-rover', iconSlug: 'landrover' },
  { name: 'Lexus', slug: 'lexus', iconSlug: 'lexus' },
  { name: 'Mercedes-Benz', slug: 'mercedes-benz', iconSlug: 'mercedes' },
  { name: 'Porsche', slug: 'porsche', iconSlug: 'porsche' },
];

export const COLOR_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Чёрный', hex: '#18181B' },
  { name: 'Серый', hex: '#6B7280' },
  { name: 'Белый', hex: '#F3F4F6' },
  { name: 'Зелёный', hex: '#1B5E4A' },
  { name: 'Синий', hex: '#1D4ED8' },
  { name: 'Красный', hex: '#B91C1C' },
];

export function getBrandIconUrl(brandName: string): string | null {
  const item = brandCatalog.find((b) => b.name.toLowerCase() === brandName.toLowerCase());
  const slug = item?.iconSlug || brandName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!slug) return null;
  return `https://cdn.simpleicons.org/${slug}/0B0B0C`;
}

export function getLegalRequisitesLines(settings?: Pick<SiteSettings, 'legalName' | 'inn' | 'ogrn'>): string[] {
  const legalName = settings?.legalName ?? LEGAL_REQUISITES.legalName;
  const inn = settings?.inn ?? LEGAL_REQUISITES.inn;
  const ogrn = settings?.ogrn ?? LEGAL_REQUISITES.ogrn;
  const lines: string[] = [];
  if (legalName.trim()) lines.push(legalName.trim());
  if (inn.trim()) lines.push(`ИНН ${inn.trim()}`);
  if (ogrn.trim()) lines.push(`ОГРН ${ogrn.trim()}`);
  return lines;
}

export function getScheduleLabel(schedule: WorkScheduleDay[]): string {
  const openDays = schedule.filter((d) => !d.closed);
  if (openDays.length === 0) return 'По записи';
  const first = openDays[0];
  const allSame =
    openDays.length === 7 &&
    openDays.every((d) => d.open === first.open && d.close === first.close);
  if (allSame) return `Ежедневно, ${first.open}–${first.close}`;
  if (openDays.length === 7) return `Ежедневно`;
  return `${openDays.map((d) => d.shortLabel).join(', ')}, ${first.open}–${first.close}`;
}
