import heroShowroomImg from '../assets/images/hero_meridian_showroom_1797256423951.jpg';
import {
  BrandItem,
  CompanyConfig,
  ExpertPartnerItem,
  FaqEntry,
  ManagerProfile,
  OfferItem,
  ProcessStepItem,
  ReviewItem,
  ServicesToggleConfig,
  SiteSettings,
} from '../types/car';

export const PLACEHOLDER_MARKER = '[ЗАПОЛНИТЬ]';
export const DEFAULT_CAR_TINT = '#5A626D';

export function isDataFilled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 && trimmed !== PLACEHOLDER_MARKER;
  }
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.values(value).some(isDataFilled);
  return Boolean(value);
}

export const MAP_COORDS = {
  lat: 55.7308,
  lng: 37.4842,
} as const;

export const MAP_LINKS = {
  yandexMaps: `https://yandex.ru/maps/?pt=${MAP_COORDS.lng},${MAP_COORDS.lat}&z=16&l=map`,
  yandexEmbed: `https://yandex.ru/map-widget/v1/?ll=${MAP_COORDS.lng}%2C${MAP_COORDS.lat}&z=16&pt=${MAP_COORDS.lng}%2C${MAP_COORDS.lat}%2Cpm2rdm`,
  twogis: `https://2gis.ru/moscow/geo/${MAP_COORDS.lng},${MAP_COORDS.lat}`,
  route: `https://yandex.ru/maps/?rtext=~${MAP_COORDS.lat},${MAP_COORDS.lng}`,
};

export interface UpcomingSlotItem {
  iso: string;
  dayLabel: string;
  timeLabel: string;
  fullLabel: string;
}

/**
 * Возвращает ближайшие БУДУЩИЕ слоты по времени Москвы (Europe/Moscow).
 * Формат: «сегодня в 15:30», «завтра в 11:00» — без заглавной буквы в середине фраз.
 */
export function getUpcomingMoscowSlots(
  rawIsoSlots: string[],
  nowMs = Date.now()
): UpcomingSlotItem[] {
  if (!Array.isArray(rawIsoSlots) || rawIsoSlots.length === 0) return [];

  const moscowFmtDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const moscowFmtTime = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
  });

  const todayStr = moscowFmtDate.format(new Date(nowMs));
  const tomorrowStr = moscowFmtDate.format(new Date(nowMs + 86_400_000));

  const parsed = rawIsoSlots
    .map((iso) => {
      const ts = Date.parse(iso);
      return Number.isFinite(ts) ? { iso, ts } : null;
    })
    .filter((item): item is { iso: string; ts: number } => Boolean(item))
    .filter((item) => item.ts > nowMs + 15 * 60 * 1000)
    .sort((a, b) => a.ts - b.ts);

  if (parsed.length === 0) {
    const uniqueHours = Array.from(
      new Set(
        rawIsoSlots
          .map((s) => s.match(/T(\d{2}:\d{2})/)?.[1])
          .filter((t): t is string => Boolean(t))
      )
    ).sort();

    const projected: Array<{ iso: string; ts: number; dateStr: string; timeLabel: string }> = [];
    for (const dateStr of [todayStr, tomorrowStr]) {
      for (const hhmm of uniqueHours) {
        const iso = `${dateStr}T${hhmm}:00+03:00`;
        const ts = Date.parse(iso);
        if (Number.isFinite(ts) && ts > nowMs + 15 * 60 * 1000) {
          projected.push({ iso, ts, dateStr, timeLabel: hhmm });
        }
      }
    }

    const todayFuture = projected.filter((p) => p.dateStr === todayStr);
    const chosen =
      todayFuture.length > 0 ? todayFuture : projected.filter((p) => p.dateStr === tomorrowStr);

    return chosen.map((p) => {
      const dayLabel = p.dateStr === todayStr ? 'сегодня' : 'завтра';
      return {
        iso: p.iso,
        dayLabel,
        timeLabel: p.timeLabel,
        fullLabel: `${dayLabel} в ${p.timeLabel}`,
      };
    });
  }

  const withMeta = parsed.map((p) => {
    const dStr = moscowFmtDate.format(new Date(p.ts));
    const timeLabel = moscowFmtTime.format(new Date(p.ts));
    const dayLabel =
      dStr === todayStr
        ? 'сегодня'
        : dStr === tomorrowStr
          ? 'завтра'
          : new Intl.DateTimeFormat('ru-RU', {
              timeZone: 'Europe/Moscow',
              day: 'numeric',
              month: 'short',
            }).format(new Date(p.ts));
    return {
      iso: p.iso,
      dayLabel,
      timeLabel,
      fullLabel: `${dayLabel} в ${timeLabel}`,
    };
  });

  const todayOnly = withMeta.filter((s) => s.dayLabel === 'сегодня');
  return todayOnly.length > 0
    ? todayOnly
    : withMeta.filter((s) => s.dayLabel !== 'сегодня').slice(0, 4);
}

export interface OrderStageConfig {
  title: string;
  duration: string;
  text: string;
}

export interface EstimateRatesConfig {
  deliveryLabel: string;
  deliveryAmount: number;
  dutyRatePercent: number;
  recyclingFeeAmount: number;
  commissionPercent: number;
}

export interface SiteConfig {
  company: CompanyConfig;
  brandName: string;
  city: string;
  phone: string;
  phoneHref: string;
  whatsapp: string;
  telegram: string;
  email: string;
  address: string;
  workHours: string;
  parkingInfo: string;
  legalName: string;
  inn: string;
  ogrn: string;
  about: string;
  services: ServicesToggleConfig;
  foundedYear: number | null;
  soldCount: number | null;
  creditRate: number | null;
  creditDownDefault: number;
  creditTermDefault: number;
  creditExtras: string;
  tradeInMinutes: number | null;
  commissionPercent: number | null;
  orderDeliveryDays: string;
  returnPolicy: string;
  expertAllowed: boolean;
  expertSlotMinutes: number;
  expertHoldHours: number;
  priceIncludes: string;
  priceExcludes: string;
  priceLockHours: number;
  partnerExperts: ExpertPartnerItem[];
  expertProvides: string[];
  expertChecklist: string[];
  findingsPolicy: string;
  contractSampleUrl: string;
  process: ProcessStepItem[];
  faq: FaqEntry[];
  offers: OfferItem[];
  slots: string[];
  manager: ManagerProfile;
  reviews: ReviewItem[];
  orderStages: OrderStageConfig[];
  estimateDefaults: EstimateRatesConfig;
  heroImage: string;
  leadWebhookUrl: string;
  mapCoords: typeof MAP_COORDS;
  sampleMode: boolean;
}

const companyConfig: CompanyConfig = {
  name: 'Prestige Motors',
  city: 'Москва',
  phone: '+7 (495) 780-48-48',
  phoneHref: 'tel:+74957804848',
  whatsapp: '74957804848',
  telegram: 'prestigemotors_msk',
  email: 'sales@prestigemotors.ru',
  address: 'Москва, Кутузовский проспект, 48',
  workHours: 'Ежедневно с 10:00 до 21:00',
  parkingInfo: 'Крытый паркинг для осмотра автомобилей',
  socials: [
    { label: 'WhatsApp', href: 'https://wa.me/74957804848' },
    { label: 'Telegram', href: 'https://t.me/prestigemotors_msk' },
  ],
  legalName: PLACEHOLDER_MARKER,
  inn: PLACEHOLDER_MARKER,
  ogrn: PLACEHOLDER_MARKER,
};

export const SITE_CONFIG: SiteConfig = {
  sampleMode: true,
  company: companyConfig,
  brandName: companyConfig.name,
  city: companyConfig.city,
  phone: companyConfig.phone,
  phoneHref: companyConfig.phoneHref,
  whatsapp: companyConfig.whatsapp,
  telegram: companyConfig.telegram,
  email: companyConfig.email,
  address: companyConfig.address,
  workHours: companyConfig.workHours,
  parkingInfo: companyConfig.parkingInfo,
  legalName: companyConfig.legalName,
  inn: companyConfig.inn,
  ogrn: companyConfig.ogrn,
  about:
    'Салон на Кутузовском проспекте, 48. Продаём автомобили с пробегом от 10 до 40 млн ₽ и возим под заказ с открытой сметой и правом проверки вашим независимым экспертом до сделки.',
  services: {
    sales: true,
    selection: true,
    tradeIn: true,
    commission: true,
    customOrder: true,
  },
  foundedYear: null,
  soldCount: null,
  creditRate: null,
  creditDownDefault: 30,
  creditTermDefault: 60,
  creditExtras: 'Без обязательных страховок и доплат к цене автомобиля',
  tradeInMinutes: null,
  commissionPercent: 5,
  orderDeliveryDays: PLACEHOLDER_MARKER,
  returnPolicy: 'Возврат задатка по договору при отказе до постановки на учёт.',
  expertAllowed: true,
  expertSlotMinutes: 90,
  expertHoldHours: 24,
  priceIncludes: 'Автомобиль, ЭПТС, договор купли-продажи, время на независимую экспертизу',
  priceExcludes: 'Полис ОСАГО/КАСКО и госпошлина за регистрацию в ГИБДД',
  priceLockHours: 48,
  partnerExperts: [],
  expertProvides: [
    'Двухстоечный подъёмник для осмотра днища, подвески и агрегатов',
    'Бестеневое освещение поста диагностики в закрытом паркинге',
    'Доступ к диагностическому разъёму OBD-II для сканера вашего эксперта',
    'Выделенное время 90 минут без сопровождения и давления менеджера',
  ],
  expertChecklist: [
    'Кузов и следы окраски',
    'Подвеска и рулевое управление',
    'Двигатель и коробка передач',
    'Электроника и память блоков',
    'Салон и работа систем комфорта',
    'Документы, VIN и сверка пробега',
  ],
  findingsPolicy:
    'Если независимый эксперт выявляет существенный дефект, не указанный в описании до осмотра, вы вправе отказаться от покупки с полным возвратом задатка в день обращения или согласовать устранение до выдачи автомобиля.',
  contractSampleUrl: PLACEHOLDER_MARKER,
  process: [
    {
      title: 'Фиксация цены и автомобиля',
      text: 'При записи на осмотр цена закрепляется за вами на 48 часов, а автомобиль удерживается на 24 часа для проверки.',
      duration: '48 часов',
    },
    {
      title: 'Осмотр вашим экспертом в паркинге',
      text: 'Предоставляем подъёмник, освещение и доступ к OBD-II. Ваш специалист работает самостоятельно по чек-листу.',
      duration: '90 минут',
    },
    {
      title: 'Подписание договора и расчёт',
      text: 'Договор купли-продажи оформляется по цене сайта без доплат и комиссий, оплата переводом, наличными, в трейд-ин или кредит.',
      duration: 'В день визита',
    },
  ],
  faq: [
    {
      q: 'Можно ли приехать со своим автоэкспертом?',
      a: 'Да. Мы бронируем пост на 90 минут, закрепляем автомобиль на 24 часа, предоставляем подъёмник, свет и доступ к диагностическому разъёму.',
    },
    {
      q: 'Почему цена в договоре равна цене на сайте?',
      a: 'Мы работаем по правилу «Одна цена»: без торга, скрытых комиссий салона и обязательного дооборудования. Состав цены зафиксирован в карточке авто.',
    },
    {
      q: 'На сколько фиксируется цена после записи на осмотр?',
      a: 'После записи на осмотр цена фиксируется за вами на 48 часов, а автомобиль удерживается на время экспертизы (24 часа).',
    },
    {
      q: 'Что делать, если у меня нет своего эксперта?',
      a: 'В шторке записи выберите пункт «Нужен эксперт» — поможем согласовать визит независимого диагноста или отправим чек-лист проверки в WhatsApp.',
    },
    {
      q: 'Какие условия по автокредиту и трейд-ин?',
      a: 'Кредит рассчитывается по прямой аннуитетной формуле на срок 12–84 месяца со взносом 0–90% без скрытых страховок. Для трейд-ин и комиссии оставьте параметры авто.',
    },
  ],
  offers: [],
  slots: [
    '2026-12-17T10:30:00+03:00',
    '2026-12-17T13:30:00+03:00',
    '2026-12-17T16:00:00+03:00',
    '2026-12-17T18:30:00+03:00',
    '2026-12-18T11:00:00+03:00',
    '2026-12-18T14:00:00+03:00',
    '2026-12-18T17:00:00+03:00',
  ],
  manager: {
    name: PLACEHOLDER_MARKER,
    role: 'Отдел продаж и экспертизы',
    photo: '',
    replyMinutes: null,
  },
  reviews: [],
  orderStages: [
    { title: 'Подбор вариантов', duration: 'По запросу', text: 'Отбираем автомобили по модели, цвету и подтверждённому бюджету.' },
    { title: 'Выездная проверка', duration: 'До выкупа', text: 'Передаём фото, видео и отчёт проверки до оплаты автомобиля.' },
    { title: 'Фиксация сметы', duration: 'В договоре', text: 'Закрепляем цену выкупа, доставку, пошлину, утильсбор и комиссию 5%.' },
    { title: 'Доставка и ЭПТС', duration: PLACEHOLDER_MARKER, text: 'Крытый автовоз, таможенное оформление и выдача на Кутузовском, 48.' },
  ],
  estimateDefaults: {
    deliveryLabel: 'Крытая доставка и страхование',
    deliveryAmount: 480000,
    dutyRatePercent: 48,
    recyclingFeeAmount: 1300000,
    commissionPercent: 5,
  },
  heroImage: heroShowroomImg,
  leadWebhookUrl: '',
  mapCoords: MAP_COORDS,
};

export const FINANCE_CONFIG = {
  creditRatePercent: SITE_CONFIG.creditRate ?? 0,
  minDownPercent: 0,
  maxDownPercent: 90,
  defaultDownPercent: SITE_CONFIG.creditDownDefault,
  minTermMonths: 12,
  maxTermMonths: 84,
  defaultTermMonths: SITE_CONFIG.creditTermDefault,
  termOptions: [12, 24, 36, 48, 60, 84],
};

export const defaultSiteSettings: SiteSettings = {
  phoneDisplay: SITE_CONFIG.phone,
  phoneHref: SITE_CONFIG.phoneHref,
  whatsappNumber: SITE_CONFIG.whatsapp,
  telegramUsername: SITE_CONFIG.telegram,
  address: SITE_CONFIG.address,
  hours: SITE_CONFIG.workHours,
  email: SITE_CONFIG.email,
  heroPhoto: SITE_CONFIG.heroImage,
  creditRatePercent: SITE_CONFIG.creditRate ?? undefined,
};

export const brandCatalog: BrandItem[] = [
  { name: 'Aston Martin', slug: 'aston-martin' },
  { name: 'Audi', slug: 'audi' },
  { name: 'Bentley', slug: 'bentley' },
  { name: 'BMW', slug: 'bmw' },
  { name: 'Ferrari', slug: 'ferrari' },
  { name: 'Lamborghini', slug: 'lamborghini' },
  { name: 'Land Rover', slug: 'land-rover' },
  { name: 'Lexus', slug: 'lexus' },
  { name: 'Mercedes-Benz', slug: 'mercedes-benz' },
  { name: 'Porsche', slug: 'porsche' },
];

export function getLegalRequisitesLines(): string[] {
  const lines: string[] = [];
  if (isDataFilled(SITE_CONFIG.company.legalName)) lines.push(SITE_CONFIG.company.legalName.trim());
  if (isDataFilled(SITE_CONFIG.company.inn)) lines.push(`ИНН ${SITE_CONFIG.company.inn.trim()}`);
  if (isDataFilled(SITE_CONFIG.company.ogrn)) lines.push(`ОГРН ${SITE_CONFIG.company.ogrn.trim()}`);
  return lines;
}

export function getUnfilledConfigKeys(): string[] {
  const checkMap: Array<[string, unknown]> = [
    ['config.company.legalName', SITE_CONFIG.company.legalName],
    ['config.company.inn', SITE_CONFIG.company.inn],
    ['config.company.ogrn', SITE_CONFIG.company.ogrn],
    ['config.foundedYear', SITE_CONFIG.foundedYear],
    ['config.soldCount', SITE_CONFIG.soldCount],
    ['config.creditRate', SITE_CONFIG.creditRate],
    ['config.tradeInMinutes', SITE_CONFIG.tradeInMinutes],
    ['config.partnerExperts', SITE_CONFIG.partnerExperts],
    ['config.contractSampleUrl', SITE_CONFIG.contractSampleUrl],
    ['config.manager.name', SITE_CONFIG.manager.name],
    ['config.manager.photo', SITE_CONFIG.manager.photo],
    ['config.manager.replyMinutes', SITE_CONFIG.manager.replyMinutes],
    ['config.reviews', SITE_CONFIG.reviews],
    ['config.orderDeliveryDays', SITE_CONFIG.orderDeliveryDays],
    ['config.leadWebhookUrl', SITE_CONFIG.leadWebhookUrl],
  ];
  return checkMap.filter(([, value]) => !isDataFilled(value)).map(([key]) => key);
}
