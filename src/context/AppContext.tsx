import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { cars as seedCars } from '../data/cars';
import {
  BRAND_COLOR,
  buildPhoneHref,
  defaultSiteSettings,
  getScheduleLabel,
  SCHEDULE,
} from '../data/config';
import {
  createLead,
  CreateLeadInput,
  fetchBlockedSlots,
  fetchPublicVehicles,
  fetchSiteSettings,
  fetchWorkSchedule,
} from '../data/repository';
import { auth, testConnection } from '../firebase';
import {
  BlockedSlot,
  Car,
  SiteSettings,
  ViewingBookingPayload,
  WorkScheduleDay,
} from '../types/car';

const FAVORITES_STORAGE_KEY = 'prestige_favorites_v4';
const COMPARE_STORAGE_KEY = 'prestige_compare_v1';

function readIdList(key: string, maxItems?: number): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((x): x is string => typeof x === 'string' && x.length > 0);
    return typeof maxItems === 'number' ? cleaned.slice(0, maxItems) : cleaned;
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota / private mode
  }
}

interface AppContextValue {
  authReady: boolean;
  user: User | null;
  allCars: Car[];
  publicCars: Car[];
  inStockCars: Car[];
  orderCars: Car[];
  inStockCount: number;
  siteSettings: SiteSettings;
  schedule: WorkScheduleDay[];
  blockedSlots: BlockedSlot[];
  refreshCatalog: () => Promise<void>;
  refreshScheduleAndSlots: () => Promise<void>;
  submitLead: (input: CreateLeadInput) => Promise<string>;
  favorites: string[];
  favoriteCars: Car[];
  toggleFavorite: (carId: string) => void;
  isFavorite: (carId: string) => boolean;
  compareIds: string[];
  compareCars: Car[];
  toggleCompare: (carId: string) => void;
  clearCompare: () => void;
  isCompared: (carId: string) => boolean;
  bookingOpen: boolean;
  bookingPayload: ViewingBookingPayload;
  openBooking: (payload?: ViewingBookingPayload) => void;
  closeBooking: () => void;
  toastMessage: string;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [carsList, setCarsList] = useState<Car[]>(seedCars);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(defaultSiteSettings);
  const [schedule, setSchedule] = useState<WorkScheduleDay[]>(SCHEDULE);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);

  const [favorites, setFavorites] = useState<string[]>(() => readIdList(FAVORITES_STORAGE_KEY));
  const [compareIds, setCompareIds] = useState<string[]>(() => readIdList(COMPARE_STORAGE_KEY, 3));

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPayload, setBookingPayload] = useState<ViewingBookingPayload>({});
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = React.useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
    }, 2200);
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [remoteCars, remoteSettings] = await Promise.all([
      fetchPublicVehicles(),
      fetchSiteSettings(),
    ]);
    if (remoteCars.length > 0) {
      setCarsList(remoteCars);
    }
    if (remoteSettings) {
      setSiteSettings((prev) => {
        const merged = {
          ...prev,
          ...remoteSettings,
        };
        const displayPhone = (merged.phoneDisplay || '').trim();
        return {
          ...merged,
          phoneDisplay: displayPhone,
          phoneHref: buildPhoneHref(displayPhone),
          address: (merged.address || '').trim(),
          email: (merged.email || '').trim(),
          whatsappNumber: (merged.whatsappNumber || '').trim(),
          telegramUsername: (merged.telegramUsername || '').trim(),
          legalName: (merged.legalName || '').trim(),
          inn: (merged.inn || '').trim(),
          ogrn: (merged.ogrn || '').trim(),
        };
      });
    }
  }, []);

  const refreshScheduleAndSlots = useCallback(async () => {
    const [remoteSchedule, remoteSlots] = await Promise.all([
      fetchWorkSchedule(),
      fetchBlockedSlots(),
    ]);
    if (remoteSchedule) {
      setSchedule(remoteSchedule);
      setSiteSettings((prev) => ({
        ...prev,
        hours: getScheduleLabel(remoteSchedule),
      }));
    }
    setBlockedSlots(remoteSlots);
  }, []);

  useEffect(() => {
    void refreshCatalog();
    void refreshScheduleAndSlots();
  }, [refreshCatalog, refreshScheduleAndSlots]);

  useEffect(() => {
    const accent = siteSettings.brandColor || BRAND_COLOR;
    document.documentElement.style.setProperty('--accent', accent);
  }, [siteSettings.brandColor]);

  useEffect(() => {
    writeIdList(FAVORITES_STORAGE_KEY, favorites);
  }, [favorites]);

  useEffect(() => {
    writeIdList(COMPARE_STORAGE_KEY, compareIds);
  }, [compareIds]);

  const publicCars = useMemo(
    () => carsList.filter((c) => !c.hidden && c.status !== 'hidden' && c.status !== 'sold'),
    [carsList]
  );

  const inStockCars = useMemo(
    () => publicCars.filter((c) => c.status === 'in_stock' || c.status === 'reserved'),
    [publicCars]
  );

  const orderCars = useMemo(
    () => publicCars.filter((c) => c.status === 'order'),
    [publicCars]
  );

  const inStockCount = inStockCars.length;

  const submitLead = useCallback(async (input: CreateLeadInput) => {
    return createLead(input);
  }, []);

  const toggleFavorite = useCallback((carId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(carId);
      showToast(exists ? 'Убрано из избранного' : 'Добавлено в избранное');
      return exists ? prev.filter((id) => id !== carId) : [...prev, carId];
    });
  }, [showToast]);

  const isFavorite = useCallback((carId: string) => favorites.includes(carId), [favorites]);

  const favoriteCars = useMemo(
    () => publicCars.filter((c) => favorites.includes(c.id)),
    [publicCars, favorites]
  );

  const toggleCompare = useCallback((carId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(carId)) return prev.filter((id) => id !== carId);
      if (prev.length >= 3) return [...prev.slice(1), carId];
      return [...prev, carId];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);
  const isCompared = useCallback((carId: string) => compareIds.includes(carId), [compareIds]);

  const compareCars = useMemo(
    () => compareIds.map((id) => publicCars.find((c) => c.id === id)).filter((c): c is Car => Boolean(c)),
    [publicCars, compareIds]
  );

  const openBooking = useCallback((payload?: ViewingBookingPayload) => {
    setBookingPayload(payload ?? {});
    setBookingOpen(true);
  }, []);

  const closeBooking = useCallback(() => {
    setBookingOpen(false);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      authReady,
      user,
      allCars: carsList,
      publicCars,
      inStockCars,
      orderCars,
      inStockCount,
      siteSettings,
      schedule,
      blockedSlots,
      refreshCatalog,
      refreshScheduleAndSlots,
      submitLead,
      favorites,
      favoriteCars,
      toggleFavorite,
      isFavorite,
      compareIds,
      compareCars,
      toggleCompare,
      clearCompare,
      isCompared,
      bookingOpen,
      bookingPayload,
      openBooking,
      closeBooking,
      toastMessage,
      showToast,
    }),
    [
      authReady,
      user,
      carsList,
      publicCars,
      inStockCars,
      orderCars,
      inStockCount,
      siteSettings,
      schedule,
      blockedSlots,
      refreshCatalog,
      refreshScheduleAndSlots,
      submitLead,
      favorites,
      favoriteCars,
      toggleFavorite,
      isFavorite,
      compareIds,
      compareCars,
      toggleCompare,
      clearCompare,
      isCompared,
      bookingOpen,
      bookingPayload,
      openBooking,
      closeBooking,
      toastMessage,
      showToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
