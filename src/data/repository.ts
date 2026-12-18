import { cars as localCars } from './cars';
import { SITE_CONFIG, SiteConfig } from './config';
import { Car, ExpertSelectionMode } from '../types/car';
import { getCarBrandSlug, getCarSlug } from '../utils/format';

export interface LeadRecordPayload {
  type: 'booking' | 'request' | 'trade_in' | 'credit';
  sku: string;
  slot: string;
  withExpert: ExpertSelectionMode | string;
  partnerExpertName?: string;
  phone: string;
  name: string;
  page: string;
  utm: Record<string, string>;
  interest?: string;
  carName?: string;
  createdAt: string;
}

export interface CatalogRepository {
  getAllCars: () => Car[];
  getInStockCars: () => Car[];
  getCarByRoute: (params: { id?: string; brand?: string; slug?: string }) => Car | undefined;
  getSiteConfig: () => SiteConfig;
  saveLead: (payload: LeadRecordPayload) => Promise<void>;
}

/**
 * Единый слой доступа к данным (готов к переключению на Supabase без переписывания интерфейса).
 */
export const catalogRepository: CatalogRepository = {
  getAllCars(): Car[] {
    return localCars.filter((car) => !car.hidden);
  },

  getInStockCars(): Car[] {
    return this.getAllCars().filter(
      (car) => car.status === 'in_stock' || car.status === 'reserved'
    );
  },

  getCarByRoute({ id, brand, slug }): Car | undefined {
    const visible = this.getAllCars();
    if (id) return visible.find((c) => c.id === id);
    if (brand && slug) {
      return visible.find(
        (c) =>
          (getCarBrandSlug(c) === brand && getCarSlug(c) === slug) ||
          c.slug === slug
      );
    }
    return undefined;
  },

  getSiteConfig(): SiteConfig {
    return SITE_CONFIG;
  },

  async saveLead(payload: LeadRecordPayload): Promise<void> {
    const webhookUrl = SITE_CONFIG.leadWebhookUrl.trim();
    if (webhookUrl) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`Webhook responded with ${res.status}`);
      }
      return;
    }

    console.log('[Prestige Motors Lead]', payload);
  },
};
