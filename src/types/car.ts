export type CarStatus = 'in_stock' | 'reserved' | 'order' | 'sold' | 'hidden';

export type CheckStatus = 'ok' | 'checking' | 'none';

export type CarCheckKey = 'pts' | 'service' | 'legal' | 'body';

export type BodyType =
  | 'Седан'
  | 'Внедорожник'
  | 'Купе'
  | 'Купе-кроссовер'
  | 'Лифтбек';

export type FuelType = 'Бензин' | 'Дизель' | 'Гибрид' | 'Электро';
export type TransmissionType = 'Автомат' | 'Робот' | 'Вариатор' | 'Механика' | 'Редуктор';
export type DriveType = 'Полный' | 'Задний' | 'Передний';

export type SalonSegment = 'premium' | 'mid' | 'economy';

export interface CarPhoto {
  src: string;
  isPlaceholder: boolean;
}

export interface CarCheckItem {
  key: CarCheckKey;
  status: CheckStatus;
  date: string;
  note: string;
  docUrl?: string;
}

export interface PriceHistoryPoint {
  date: string;
  price: number;
}

export interface CarOptionsMap {
  безопасность: string[];
  комфорт: string[];
  мультимедиа: string[];
}

export interface Car {
  id: string;
  sku: string;
  slug: string;
  brandSlug: string;
  brand: string;
  model: string;
  generation: string;
  trim: string;
  title: string;
  year: number;
  mileage: number;
  price: number;
  priceOld?: number;
  priceHistory: PriceHistoryPoint[];
  power: number;
  engine: string;
  fuel: FuelType;
  gearbox: TransmissionType;
  drive: DriveType;
  bodyType: BodyType;
  color: string;
  colorHex?: string;
  owners: number;
  ptsType?: string;
  serviceHistory?: string;
  accidents?: string;
  restrictions?: string;
  vinMasked?: string;
  vinReportUrl?: string;
  photos: CarPhoto[];
  description: string;
  options: CarOptionsMap;
  checks: CarCheckItem[];
  status: CarStatus;
  featured?: boolean;
  hidden?: boolean;
  addedAt: string;
}

export interface BrandItem {
  name: string;
  slug: string;
  iconSlug?: string;
}

export interface ManagerProfile {
  name: string;
  role: string;
  photo: string;
  phone?: string;
  telegram?: string;
  whatsapp?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  photo?: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export interface AboutData {
  lead: string;
  howWeWork: string[];
  salonPhotos: Array<{ src: string; alt: string }>;
}

export interface WorkScheduleDay {
  day: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  label: string;
  shortLabel: string;
  open: string; // "10:00"
  close: string; // "21:00"
  closed: boolean;
}

export interface BlockedSlot {
  id: string;
  date: string; // "YYYY-MM-DD"
  start: string; // "14:00"
  end: string; // "15:00"
  reason?: string;
}

export type LeadStatus = 'Новая' | 'В работе' | 'Закрыта';
export type LeadKind = 'testdrive' | 'view' | 'credit' | 'tradein' | 'request';

export interface LeadRecord {
  id: string;
  type: LeadKind;
  name: string;
  phone: string;
  interest: string;
  carId?: string;
  carName?: string;
  date?: string; // "YYYY-MM-DD"
  time?: string; // "17:30 – 18:00"
  source: string;
  status: LeadStatus;
  createdAt: string;
  createdAtLabel?: string;
  photoUrls?: string[];
}

export interface SiteSettings {
  salonName: string;
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  telegramUsername: string;
  address: string;
  hours: string;
  email: string;
  heroTitle: string;
  heroPhoto: string;
  creditRatePercent: number;
  legalName: string;
  inn: string;
  ogrn: string;
  testdriveNote: string;
  brandColor: string;
  metrikaId: string;
}

export type SubscriptionStatus = 'Активна' | 'Обработана';
export type SubscriptionChannel = 'phone' | 'telegram';

export interface SubscriptionRecord {
  id: string;
  contact: string;
  channel: SubscriptionChannel;
  filters: Record<string, string>;
  filterSummary: string;
  status: SubscriptionStatus;
  createdAt: string;
  createdAtLabel?: string;
}

export interface ViewingBookingPayload {
  mode?: 'testdrive' | 'view';
  car?: Car;
  note?: string;
}
