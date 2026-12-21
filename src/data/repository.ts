import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  BlockedSlot,
  Car,
  LeadKind,
  LeadRecord,
  LeadStatus,
  SiteSettings,
  SubscriptionChannel,
  SubscriptionRecord,
  SubscriptionStatus,
  WorkScheduleDay,
} from '../types/car';
import { resizeImageFile } from '../utils/format';

export interface CreateLeadInput {
  type: LeadKind;
  name: string;
  phone: string;
  interest: string;
  carId?: string;
  carName?: string;
  comment?: string;
  page?: string;
  date?: string;
  time?: string;
  source: string;
  photoUrls?: string[];
  idempotencyKey?: string;
  website?: string;
}

export class LeadSubmitError extends Error {
  code?: string;
  status?: number;

  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'LeadSubmitError';
    this.code = code;
    this.status = status;
  }
}

export function createLeadIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const DEFAULT_API_ERROR =
  'Не удалось отправить заявку. Сервис временно недоступен — попробуйте через минуту.';

interface ApiLeadPayload {
  type: LeadKind | 'subscription';
  name: string;
  phone: string;
  carName?: string;
  comment?: string;
  interest?: string;
  source: string;
  date?: string;
  time?: string;
  photoUrls?: string[];
  idempotencyKey?: string;
  website?: string;
}

async function sendLeadToApi(input: ApiLeadPayload, currentPage: string): Promise<void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        name: input.name.trim(),
        phone: input.phone.trim(),
        car: (input.carName || '').trim(),
        type: input.type,
        comment: (input.comment ?? input.interest ?? '').trim(),
        page: currentPage,
        source: input.source.trim(),
        date: input.date?.trim() || '',
        time: input.time?.trim() || '',
        photoUrls: Array.isArray(input.photoUrls) ? input.photoUrls.slice(0, 5) : [],
        idempotencyKey: input.idempotencyKey || '',
        website: input.website || '',
      }),
    });

    const data = (await response.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      code?: string;
    } | null;

    if (!response.ok || !data?.ok) {
      const msg =
        data && typeof data.error === 'string' && data.error.trim()
          ? data.error.trim()
          : DEFAULT_API_ERROR;
      throw new LeadSubmitError(msg, data?.code, response.status);
    }
  } catch (err) {
    if (err instanceof LeadSubmitError) throw err;
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    throw new LeadSubmitError(
      isTimeout
        ? 'Превышено время ожидания ответа. Проверьте соединение и попробуйте снова.'
        : 'Сервис отправки заявок временно недоступен. Проверьте соединение и попробуйте снова.',
      isTimeout ? 'timeout' : 'network_error'
    );
  } finally {
    clearTimeout(timeout);
  }
}

function makeSafeId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`;
}

export async function fetchPublicVehicles(): Promise<Car[]> {
  const path = 'vehicles';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['in_stock', 'reserved', 'order', 'sold']),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Car);
  } catch (error) {
    console.warn('[Firestore] Vehicles read fallback to local seed:', error);
    return [];
  }
}

export async function fetchAllVehiclesAdmin(): Promise<Car[]> {
  const path = 'vehicles';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Car);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveVehicleAdmin(car: Car): Promise<void> {
  const path = `vehicles/${car.id}`;
  try {
    const clean: Car = {
      ...car,
      id: car.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128),
      brand: car.brand.trim().slice(0, 64),
      model: car.model.trim().slice(0, 80),
      title: car.title.trim().slice(0, 160),
      color: (car.color || 'Не указан').trim().slice(0, 80),
      description: (car.description || '').trim().slice(0, 1000),
      photos: (car.photos || []).slice(0, 20),
    };
    await setDoc(doc(db, 'vehicles', clean.id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteVehicleAdmin(carId: string): Promise<void> {
  const path = `vehicles/${carId}`;
  try {
    await deleteDoc(doc(db, 'vehicles', carId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createLead(input: CreateLeadInput): Promise<string> {
  const currentPage =
    input.page?.trim() ||
    (typeof window !== 'undefined' ? window.location.href : '');

  await sendLeadToApi(input, currentPage);

  const id = makeSafeId('lead');
  const createdAtLabel = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  const payload: Record<string, unknown> = {
    type: input.type,
    name: input.name.trim().slice(0, 80),
    phone: input.phone.trim().slice(0, 32),
    interest: (input.interest || input.comment || '').trim().slice(0, 500),
    source: input.source.trim().slice(0, 80),
    status: 'Новая' as LeadStatus,
    createdAt: serverTimestamp(),
    createdAtLabel,
  };
  if (input.carId) payload.carId = input.carId.slice(0, 128);
  if (input.carName) payload.carName = input.carName.slice(0, 160);
  if (input.date) payload.date = input.date.slice(0, 20);
  if (input.time) payload.time = input.time.slice(0, 40);
  if (Array.isArray(input.photoUrls) && input.photoUrls.length > 0) {
    payload.photoUrls = input.photoUrls.slice(0, 5);
  }

  try {
    await setDoc(doc(db, 'leads', id), payload);
  } catch (error) {
    console.warn('[Firestore] Lead backup save skipped after API delivery:', error);
  }

  return id;
}

export async function fetchLeadsAdmin(): Promise<LeadRecord[]> {
  const path = 'leads';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawTs = data.createdAt as { toDate?: () => Date } | string | undefined;
      const iso =
        rawTs && typeof rawTs === 'object' && typeof rawTs.toDate === 'function'
          ? rawTs.toDate().toISOString()
          : typeof rawTs === 'string'
            ? rawTs
            : '';
      return {
        id: d.id,
        type: (data.type as LeadKind) || 'request',
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        interest: String(data.interest || ''),
        carId: data.carId ? String(data.carId) : undefined,
        carName: data.carName ? String(data.carName) : undefined,
        date: data.date ? String(data.date) : undefined,
        time: data.time ? String(data.time) : undefined,
        source: String(data.source || ''),
        status: (data.status as LeadStatus) || 'Новая',
        createdAt: iso,
        createdAtLabel: data.createdAtLabel ? String(data.createdAtLabel) : undefined,
        photoUrls: Array.isArray(data.photoUrls) ? (data.photoUrls as string[]) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateLeadStatusAdmin(id: string, status: LeadStatus): Promise<void> {
  const path = `leads/${id}`;
  try {
    await updateDoc(doc(db, 'leads', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLeadAdmin(id: string): Promise<void> {
  const path = `leads/${id}`;
  try {
    await deleteDoc(doc(db, 'leads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBlockedSlots(): Promise<BlockedSlot[]> {
  const path = 'blockedSlots';
  try {
    const snap = await getDocs(query(collection(db, path), limit(200)));
    return snap.docs.map((d) => d.data() as BlockedSlot);
  } catch {
    return [];
  }
}

export async function saveBlockedSlotAdmin(slot: Omit<BlockedSlot, 'id'> & { id?: string }): Promise<BlockedSlot> {
  const id = slot.id || makeSafeId('slot');
  const clean: BlockedSlot = {
    id,
    date: slot.date,
    start: slot.start,
    end: slot.end,
    ...(slot.reason ? { reason: slot.reason.trim().slice(0, 120) } : {}),
  };
  try {
    await setDoc(doc(db, 'blockedSlots', id), clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `blockedSlots/${id}`);
  }
}

export async function deleteBlockedSlotAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blockedSlots', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blockedSlots/${id}`);
  }
}

export async function fetchSiteSettings(): Promise<Partial<SiteSettings> | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    return snap.exists() ? (snap.data() as Partial<SiteSettings>) : null;
  } catch {
    return null;
  }
}

export async function saveSiteSettingsAdmin(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'site'), settings);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

export async function fetchWorkSchedule(): Promise<WorkScheduleDay[] | null> {
  try {
    const snap = await getDoc(doc(db, 'schedule', 'work'));
    if (!snap.exists()) return null;
    const data = snap.data() as { days?: WorkScheduleDay[] };
    return Array.isArray(data.days) && data.days.length === 7 ? data.days : null;
  } catch {
    return null;
  }
}

export async function saveWorkScheduleAdmin(days: WorkScheduleDay[]): Promise<void> {
  try {
    await setDoc(doc(db, 'schedule', 'work'), { days });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'schedule/work');
  }
}

export async function uploadResizedImage(
  folder: string,
  file: File,
  maxSide = 1600
): Promise<string> {
  const blob = await resizeImageFile(file, maxSide, 0.82);
  const contentType = blob.type === 'image/webp' ? 'image/webp' : blob.type || 'image/jpeg';
  const ext = contentType === 'image/webp' ? 'webp' : 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storageRef = ref(storage, `${folder}/${safeName}`);
  await uploadBytes(storageRef, blob, { contentType });
  return getDownloadURL(storageRef);
}

export interface CreateSubscriptionInput {
  contact: string;
  channel: SubscriptionChannel;
  filters: Record<string, string>;
  filterSummary: string;
  page?: string;
  idempotencyKey?: string;
  website?: string;
}

export async function createSubscription(input: CreateSubscriptionInput): Promise<string> {
  const currentPage =
    input.page?.trim() ||
    (typeof window !== 'undefined' ? window.location.href : '');
  const summary = (input.filterSummary.trim() || 'Все новые поступления').slice(0, 400);
  const channelLabel = input.channel === 'telegram' ? 'Telegram' : 'Телефон';

  await sendLeadToApi(
    {
      type: 'subscription',
      name: 'Подписчик каталога',
      phone: input.contact.trim(),
      comment: `Подписка (${channelLabel}): ${summary}`,
      interest: summary,
      source: 'catalog_subscription',
      idempotencyKey: input.idempotencyKey,
      website: input.website,
    },
    currentPage
  );

  const id = makeSafeId('sub');
  const createdAtLabel = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  const cleanFilters: Record<string, string> = {};
  Object.entries(input.filters)
    .slice(0, 20)
    .forEach(([k, v]) => {
      const key = k.trim().slice(0, 40);
      const val = String(v ?? '').trim().slice(0, 120);
      if (key && val) cleanFilters[key] = val;
    });

  const payload = {
    contact: input.contact.trim().slice(0, 80),
    channel: input.channel,
    filters: cleanFilters,
    filterSummary: summary,
    status: 'Активна' as SubscriptionStatus,
    createdAt: serverTimestamp(),
    createdAtLabel,
  };

  try {
    await setDoc(doc(db, 'subscriptions', id), payload);
  } catch (error) {
    console.warn('[Firestore] Subscription backup save skipped after API delivery:', error);
  }

  return id;
}

export async function fetchSubscriptionsAdmin(): Promise<SubscriptionRecord[]> {
  const path = 'subscriptions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawTs = data.createdAt as { toDate?: () => Date } | string | undefined;
      const iso =
        rawTs && typeof rawTs === 'object' && typeof rawTs.toDate === 'function'
          ? rawTs.toDate().toISOString()
          : typeof rawTs === 'string'
            ? rawTs
            : '';
      const rawFilters = data.filters;
      const filters: Record<string, string> = {};
      if (rawFilters && typeof rawFilters === 'object') {
        Object.entries(rawFilters as Record<string, unknown>).forEach(([k, v]) => {
          filters[k] = String(v ?? '');
        });
      }
      return {
        id: d.id,
        contact: String(data.contact || ''),
        channel: (data.channel as SubscriptionChannel) || 'phone',
        filters,
        filterSummary: String(data.filterSummary || 'Все новые поступления'),
        status: (data.status as SubscriptionStatus) || 'Активна',
        createdAt: iso,
        createdAtLabel: data.createdAtLabel ? String(data.createdAtLabel) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateSubscriptionStatusAdmin(
  id: string,
  status: SubscriptionStatus
): Promise<void> {
  const path = `subscriptions/${id}`;
  try {
    await updateDoc(doc(db, 'subscriptions', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubscriptionAdmin(id: string): Promise<void> {
  const path = `subscriptions/${id}`;
  try {
    await deleteDoc(doc(db, 'subscriptions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
