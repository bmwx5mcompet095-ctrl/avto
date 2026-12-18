export type CarStatus = 'in_stock' | 'reserved' | 'order';

export type CheckStatus = 'ok' | 'checking' | 'none';

export type CarCheckKey = 'pts' | 'service' | 'legal' | 'body';

export type ExpertSelectionMode = 'alone' | 'own' | 'partner';

export type BodyType =
  | 'Седан'
  | 'Внедорожник'
  | 'Купе'
  | 'Купе-кроссовер'
  | 'Лифтбек';

export type FuelType = 'Бензин' | 'Дизель' | 'Гибрид' | 'Электро';
export type TransmissionType = 'Автомат' | 'Робот' | 'Редуктор';
export type DriveType = 'Полный' | 'Задний';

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

export type HeroMode = 'photo' | 'studio';
export type HeroTone = 'light' | 'dark';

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
  priceIncludes: string;
  priceExcludes: string;
  priceHistory: PriceHistoryPoint[];
  priceBasis?: string;
  power: number;
  engine: string;
  fuel: FuelType;
  gearbox: TransmissionType;
  drive: DriveType;
  bodyType: BodyType;
  color: string;
  tint: string;
  owners: number;
  cutout?: string;
  heroMode?: HeroMode;
  heroTone?: HeroTone;
  heroPhoto?: string;
  heroFocus?: { x: number; y: number };
  photos: CarPhoto[];
  video?: string;
  description: string;
  options: CarOptionsMap;
  checks: CarCheckItem[];
  status: CarStatus;
  featured?: boolean;
  hidden?: boolean;
  addedAt: string;
  tags?: string[];
}

export interface BrandItem {
  name: string;
  slug: string;
}

export interface ExpertPartnerItem {
  id: string;
  name: string;
  specialization?: string;
  contact?: string;
}

export interface OfferItem {
  title: string;
  condition: string;
  until: string;
  carSlug: string;
}

export interface ManagerProfile {
  name: string;
  role: string;
  photo: string;
  replyMinutes: number | null;
}

export interface ProcessStepItem {
  title: string;
  text: string;
  duration: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

export interface ReviewItem {
  author: string;
  carTitle: string;
  date: string;
  text: string;
}

export interface SalonPhotoItem {
  src: string;
  caption: string;
  isPlaceholder: boolean;
}

export interface AboutPrinciple {
  title: string;
  description: string;
  example: string;
}

export interface AboutData {
  story: string[];
  principles: AboutPrinciple[];
  salonPhotos: SalonPhotoItem[];
}

export interface SocialLinkItem {
  label: string;
  href: string;
}

export interface CompanyConfig {
  name: string;
  city: string;
  phone: string;
  phoneHref: string;
  whatsapp: string;
  telegram: string;
  email: string;
  address: string;
  workHours: string;
  parkingInfo: string;
  socials: SocialLinkItem[];
  legalName: string;
  inn: string;
  ogrn: string;
}

export interface ServicesToggleConfig {
  sales: boolean;
  selection: boolean;
  tradeIn: boolean;
  commission: boolean;
  customOrder: boolean;
}

export interface SiteSettings {
  phoneDisplay: string;
  phoneHref: string;
  whatsappNumber: string;
  telegramUsername: string;
  address: string;
  hours: string;
  email: string;
  heroPhoto: string;
  creditRatePercent?: number;
}

export interface LeadModalPayload {
  type?: 'booking' | 'request' | 'trade_in' | 'credit';
  title?: string;
  subtitle?: string;
  interest?: string;
  slot?: string;
  withExpert?: ExpertSelectionMode;
  car?: Car;
}
