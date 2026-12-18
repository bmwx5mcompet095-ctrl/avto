import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { SITE_CONFIG, defaultSiteSettings, getUnfilledConfigKeys } from '../data/config';
import { catalogRepository } from '../data/repository';
import { Car, ExpertSelectionMode, HeroTone, LeadModalPayload, SiteSettings } from '../types/car';
import { trackEvent } from '../utils/analytics';
import { captureUtmToSession, getStoredUtm } from '../utils/format';

const FAVORITES_STORAGE_KEY = 'prestige_favorites_v3';
const VIEWED_STORAGE_KEY = 'prestige_viewed_v1';

function readIdListFromStorage(key: string, maxItems?: number): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
    return typeof maxItems === 'number' ? cleaned.slice(0, maxItems) : cleaned;
  } catch {
    return [];
  }
}

function writeIdListToStorage(key: string, ids: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage errors in private browsing mode
  }
}

export interface SubmitLeadInput {
  type: 'booking' | 'request' | 'trade_in' | 'credit';
  sku?: string;
  slot?: string;
  withExpert?: ExpertSelectionMode | string;
  partnerExpertName?: string;
  phone: string;
  name?: string;
  page?: string;
  interest?: string;
  carName?: string;
}

interface AppContextValue {
  isCatalogLoading: boolean;
  publicCars: Car[];
  inStockCars: Car[];
  inStockCount: number;
  siteSettings: SiteSettings;
  submitLead: (input: SubmitLeadInput) => Promise<void>;
  favorites: string[];
  favoriteCars: Car[];
  toggleFavorite: (carId: string) => void;
  isFavorite: (carId: string) => boolean;
  viewedIds: string[];
  viewedCars: Car[];
  markCarViewed: (carId: string) => void;
  favoritesOpen: boolean;
  setFavoritesOpen: (open: boolean) => void;
  leadModalOpen: boolean;
  leadPayload: LeadModalPayload;
  openLeadModal: (payload?: LeadModalPayload) => void;
  closeLeadModal: () => void;
  heroHeaderTone: HeroTone;
  setHeroHeaderTone: (tone: HeroTone) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isCatalogLoading] = useState(false);
  const [carsList] = useState<Car[]>(() => catalogRepository.getAllCars());
  const [siteSettings] = useState<SiteSettings>(defaultSiteSettings);

  const [favorites, setFavorites] = useState<string[]>(() =>
    readIdListFromStorage(FAVORITES_STORAGE_KEY)
  );
  const [viewedIds, setViewedIds] = useState<string[]>(() =>
    readIdListFromStorage(VIEWED_STORAGE_KEY, 4)
  );

  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadPayload, setLeadPayload] = useState<LeadModalPayload>({});
  const [heroHeaderTone, setHeroHeaderTone] = useState<HeroTone>('light');

  useEffect(() => {
    captureUtmToSession();
    const unfilled = getUnfilledConfigKeys();
    if (unfilled.length > 0) {
      console.info(
        '[Prestige Motors] Незаполненные поля в data/config.ts (блоки скрыты):',
        unfilled
      );
    }
  }, []);

  useEffect(() => {
    writeIdListToStorage(FAVORITES_STORAGE_KEY, favorites);
  }, [favorites]);

  useEffect(() => {
    writeIdListToStorage(VIEWED_STORAGE_KEY, viewedIds);
  }, [viewedIds]);

  const publicCars = useMemo(() => carsList.filter((c) => !c.hidden), [carsList]);

  const inStockCars = useMemo(
    () => publicCars.filter((c) => c.status === 'in_stock' || c.status === 'reserved'),
    [publicCars]
  );

  const inStockCount = inStockCars.length;

  const submitLead = useCallback(async (input: SubmitLeadInput) => {
    const utm = getStoredUtm();
    const page =
      input.page ?? (typeof window !== 'undefined' ? window.location.pathname : '/');

    const payload = {
      type: input.type,
      sku: input.sku || '',
      slot: input.slot || '',
      withExpert: input.withExpert || 'alone',
      partnerExpertName: input.partnerExpertName || '',
      phone: input.phone,
      name: input.name || '',
      page,
      utm,
      interest: input.interest || '',
      carName: input.carName || '',
      createdAt: new Date().toISOString(),
    };

    await catalogRepository.saveLead(payload);

    if (input.type === 'booking') {
      trackEvent('submit_booking', {
        sku: input.sku,
        slot: input.slot,
        withExpert: String(payload.withExpert),
        page,
      });
    } else {
      trackEvent('submit_request', {
        type: input.type,
        sku: input.sku,
        page,
      });
    }
  }, []);

  const toggleFavorite = useCallback((carId: string) => {
    setFavorites((prev) =>
      prev.includes(carId) ? prev.filter((id) => id !== carId) : [...prev, carId]
    );
  }, []);

  const isFavorite = useCallback(
    (carId: string) => favorites.includes(carId),
    [favorites]
  );

  const favoriteCars = useMemo(
    () => publicCars.filter((car) => favorites.includes(car.id)),
    [publicCars, favorites]
  );

  const markCarViewed = useCallback((carId: string) => {
    setViewedIds((prev) => {
      const next = [carId, ...prev.filter((id) => id !== carId)].slice(0, 4);
      return next;
    });
  }, []);

  const viewedCars = useMemo(
    () =>
      viewedIds
        .map((id) => publicCars.find((c) => c.id === id))
        .filter((c): c is Car => Boolean(c)),
    [publicCars, viewedIds]
  );

  const openLeadModal = useCallback((payload?: LeadModalPayload) => {
    setLeadPayload(payload ?? {});
    setLeadModalOpen(true);
    trackEvent('open_booking', {
      sku: payload?.car?.sku,
      slot: payload?.slot,
    });
  }, []);

  const closeLeadModal = useCallback(() => {
    setLeadModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      isCatalogLoading,
      publicCars,
      inStockCars,
      inStockCount,
      siteSettings,
      submitLead,
      favorites,
      favoriteCars,
      toggleFavorite,
      isFavorite,
      viewedIds,
      viewedCars,
      markCarViewed,
      favoritesOpen,
      setFavoritesOpen,
      leadModalOpen,
      leadPayload,
      openLeadModal,
      closeLeadModal,
      heroHeaderTone,
      setHeroHeaderTone,
    }),
    [
      isCatalogLoading,
      publicCars,
      inStockCars,
      inStockCount,
      siteSettings,
      submitLead,
      favorites,
      favoriteCars,
      toggleFavorite,
      isFavorite,
      viewedIds,
      viewedCars,
      markCarViewed,
      favoritesOpen,
      leadModalOpen,
      leadPayload,
      openLeadModal,
      closeLeadModal,
      heroHeaderTone,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
