import React, { useCallback, useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { Copy, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cars as seedCars } from '../data/cars';
import { buildPhoneHref } from '../data/config';
import {
  deleteBlockedSlotAdmin,
  deleteLeadAdmin,
  deleteSubscriptionAdmin,
  deleteVehicleAdmin,
  fetchAllVehiclesAdmin,
  fetchLeadsAdmin,
  fetchSubscriptionsAdmin,
  saveBlockedSlotAdmin,
  saveSiteSettingsAdmin,
  saveVehicleAdmin,
  saveWorkScheduleAdmin,
  updateLeadStatusAdmin,
  updateSubscriptionStatusAdmin,
  uploadResizedImage,
} from '../data/repository';
import { auth } from '../firebase';
import {
  BodyType,
  Car,
  CarStatus,
  DriveType,
  FuelType,
  LeadRecord,
  LeadStatus,
  SiteSettings,
  SubscriptionRecord,
  SubscriptionStatus,
  TransmissionType,
  WorkScheduleDay,
} from '../types/car';
import {
  buildWhatsAppUrl,
  formatPrice,
  getStatusLabel,
  slugifyPart,
} from '../utils/format';
import { usePageSeo } from '../utils/seo';

type AdminTab = 'cars' | 'leads' | 'subscriptions' | 'slots' | 'settings';

function createEmptyCar(): Car {
  const id = `car-${Date.now().toString(36)}`;
  return {
    id,
    sku: `PM-${Math.floor(1000 + Math.random() * 9000)}`,
    slug: id,
    brandSlug: 'brand',
    brand: '',
    model: '',
    generation: '',
    trim: '',
    title: '',
    year: new Date().getFullYear(),
    mileage: 0,
    price: 0,
    priceHistory: [],
    power: 0,
    engine: '',
    fuel: 'Бензин',
    gearbox: 'Автомат',
    drive: 'Полный',
    bodyType: 'Внедорожник',
    color: '',
    owners: 1,
    photos: [],
    description: '',
    options: { безопасность: [], комфорт: [], мультимедиа: [] },
    checks: [],
    status: 'in_stock',
    hidden: false,
    addedAt: new Date().toISOString(),
  };
}

export const AdminPage: React.FC = () => {
  const {
    authReady,
    user,
    siteSettings,
    schedule,
    blockedSlots,
    refreshCatalog,
    refreshScheduleAndSlots,
  } = useApp();

  usePageSeo({
    title: `Управление — ${siteSettings.salonName}`,
    description: 'Панель управления каталогом и заявками.',
    noIndex: true,
  });

  // Auth form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Admin state
  const [tab, setTab] = useState<AdminTab>('cars');
  const [cars, setCars] = useState<Car[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Cars editing
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<CarStatus>('in_stock');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Slots editing
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotStart, setSlotStart] = useState('14:00');
  const [slotEnd, setSlotEnd] = useState('15:00');
  const [slotReason, setSlotReason] = useState('');

  // Schedule & Settings drafts
  const [scheduleDraft, setScheduleDraft] = useState<WorkScheduleDay[]>(schedule);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);

  useEffect(() => {
    setScheduleDraft(schedule);
  }, [schedule]);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const loadAdminData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setErrorMsg('');
    try {
      const [remoteCars, remoteLeads, remoteSubs] = await Promise.all([
        fetchAllVehiclesAdmin(),
        fetchLeadsAdmin(),
        fetchSubscriptionsAdmin(),
      ]);
      setCars(remoteCars);
      setLeads(remoteLeads);
      setSubscriptions(remoteSubs);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? 'Нет доступа или ошибка загрузки данных из Firestore. Проверьте права администратора.'
          : 'Ошибка загрузки данных.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadAdminData();
    }
  }, [authReady, user, loadAdminData]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code.includes('invalid-credential') || code.includes('wrong-password')) {
        setAuthError('Неверный email или пароль.');
      } else if (code.includes('operation-not-allowed')) {
        setAuthError('Вход по Email/паролю не включён в Firebase Console (Authentication → Sign-in method).');
      } else {
        setAuthError('Не удалось войти. Проверьте данные и настройки Firebase Auth.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSeedCars = async () => {
    setErrorMsg('');
    try {
      for (const c of seedCars) {
        await saveVehicleAdmin(c);
      }
      await loadAdminData();
      await refreshCatalog();
      showToast(`Загружено ${seedCars.length} авто в Firestore`);
    } catch {
      setErrorMsg('Ошибка импорта стартовых данных.');
    }
  };

  const handleSaveCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCar) return;
    if (!editingCar.brand.trim() || !editingCar.model.trim()) {
      setErrorMsg('Заполните марку и модель.');
      return;
    }
    const prepared: Car = {
      ...editingCar,
      brandSlug: slugifyPart(editingCar.brand),
      slug: editingCar.slug || slugifyPart(`${editingCar.model}-${editingCar.year}`),
      title: editingCar.title.trim() || `${editingCar.brand.trim()} ${editingCar.model.trim()} ${editingCar.generation.trim()}`.trim(),
      hidden: editingCar.status === 'hidden',
    };
    try {
      await saveVehicleAdmin(prepared);
      setEditingCar(null);
      await loadAdminData();
      await refreshCatalog();
      showToast('Автомобиль сохранён');
    } catch {
      setErrorMsg('Не удалось сохранить автомобиль.');
    }
  };

  const handleDeleteCar = async (carId: string) => {
    try {
      await deleteVehicleAdmin(carId);
      await loadAdminData();
      await refreshCatalog();
      showToast('Автомобиль удалён');
    } catch {
      setErrorMsg('Не удалось удалить автомобиль.');
    }
  };

  const handleDuplicateCar = async (car: Car) => {
    const copyId = `${car.id}-copy-${Date.now().toString(36).slice(-4)}`;
    const copy: Car = {
      ...car,
      id: copyId,
      slug: copyId,
      title: `${car.title} (копия)`,
      status: 'hidden',
      hidden: true,
      addedAt: new Date().toISOString(),
    };
    try {
      await saveVehicleAdmin(copy);
      await loadAdminData();
      showToast('Создана скрытая копия');
    } catch {
      setErrorMsg('Не удалось дублировать.');
    }
  };

  const handleBulkStatus = async () => {
    if (selectedIds.length === 0) return;
    try {
      for (const cid of selectedIds) {
        const car = cars.find((c) => c.id === cid);
        if (!car) continue;
        await saveVehicleAdmin({ ...car, status: bulkStatus, hidden: bulkStatus === 'hidden' });
      }
      setSelectedIds([]);
      await loadAdminData();
      await refreshCatalog();
      showToast('Статусы обновлены');
    } catch {
      setErrorMsg('Не удалось обновить статусы.');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingCar) return;
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const nextPhotos = [...editingCar.photos];
      for (const file of files) {
        const url = await uploadResizedImage(`cars/${editingCar.id}`, file, 1600);
        nextPhotos.push({ src: url, isPlaceholder: false });
      }
      setEditingCar({ ...editingCar, photos: nextPhotos.slice(0, 20) });
      showToast('Фото загружены и сжаты');
    } catch {
      setErrorMsg('Ошибка загрузки фото в Firebase Storage.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setErrorMsg('CSV должен содержать заголовок и минимум одну строку.');
        return;
      }
      const headers = lines[0].split(';').length > 1 ? lines[0].split(';') : lines[0].split(',');
      const delim = lines[0].includes(';') ? ';' : ',';
      let imported = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(delim).map((s) => s.trim().replace(/^"|"$/g, ''));
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h.trim().replace(/^"|"$/g, '').toLowerCase()] = cols[idx] || '';
        });
        if (!row.brand || !row.model) continue;
        const id = row.id || slugifyPart(`${row.brand}-${row.model}-${row.year || i}-${Date.now().toString(36).slice(-3)}`);
        const car: Car = {
          ...createEmptyCar(),
          id,
          slug: id,
          brandSlug: slugifyPart(row.brand),
          brand: row.brand,
          model: row.model,
          generation: row.generation || '',
          title: `${row.brand} ${row.model} ${row.generation || ''}`.trim(),
          year: Number(row.year) || 2024,
          price: Number(row.price) || 0,
          mileage: Number(row.mileage) || 0,
          power: Number(row.power) || 0,
          engine: row.engine || '',
          fuel: (row.fuel as FuelType) || 'Бензин',
          gearbox: (row.gearbox as TransmissionType) || 'Автомат',
          drive: (row.drive as DriveType) || 'Полный',
          bodyType: (row.bodytype as BodyType) || 'Внедорожник',
          color: row.color || 'Не указан',
          status: (['in_stock', 'reserved', 'order', 'sold', 'hidden'].includes(row.status)
            ? (row.status as CarStatus)
            : 'in_stock'),
        };
        await saveVehicleAdmin(car);
        imported += 1;
      }
      await loadAdminData();
      await refreshCatalog();
      showToast(`Импортировано из CSV: ${imported}`);
    } catch {
      setErrorMsg('Ошибка разбора CSV.');
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-[420px] mx-auto px-6 py-24 text-[14px] text-[#5C5A55]">
        Загрузка...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[420px] mx-auto px-6 py-20 space-y-6">
        <h1 className="text-[26px] leading-[32px] font-medium">Вход в панель управления</h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-[12px] text-[#5C5A55]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[12px] text-[#5C5A55]">Пароль</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
            />
          </label>
          {authError && <p className="text-[13px] text-[#B42318]">{authError}</p>}
          <button
            type="submit"
            disabled={authLoading}
            className="w-full h-14 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold cursor-pointer"
          >
            {authLoading ? 'Вход...' : 'Войти'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(11,11,12,0.14)] pb-6">
        <div>
          <h1 className="text-[26px] leading-[32px] font-medium">Панель управления</h1>
          <p className="text-[13px] text-[#5C5A55] mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => signOut(auth)}
          className="h-10 px-4 border border-[rgba(11,11,12,0.25)] text-[13px] cursor-pointer hover:border-[#0B0B0C] w-fit"
        >
          Выйти
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-6 border-b border-[rgba(11,11,12,0.14)]">
        {(
          [
            ['cars', `Автомобили (${cars.length})`],
            ['leads', `Заявки (${leads.length})`],
            ['subscriptions', `Подписки (${subscriptions.length})`],
            ['slots', `Слоты и график`],
            ['settings', 'Настройки'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`pb-3 text-[14px] font-medium border-b-2 cursor-pointer ${
              tab === id ? 'border-[#0B0B0C] text-[#0B0B0C]' : 'border-transparent text-[#5C5A55]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && <p className="text-[14px] text-[#0B0B0C] py-2 border-b border-[#0B0B0C]">{feedback}</p>}
      {errorMsg && <p className="text-[14px] text-[#B42318]">{errorMsg}</p>}
      {loadingData && <p className="text-[14px] text-[#5C5A55]">Загрузка данных...</p>}

      {/* TAB: CARS */}
      {tab === 'cars' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setEditingCar(createEmptyCar())}
              className="h-11 px-5 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus size={16} strokeWidth={1.5} />
              <span>Добавить авто</span>
            </button>

            <label className="h-11 px-4 border border-[rgba(11,11,12,0.25)] text-[14px] inline-flex items-center gap-2 cursor-pointer hover:border-[#0B0B0C]">
              <Upload size={16} strokeWidth={1.5} />
              <span>Импорт CSV</span>
              <input type="file" accept=".csv" onChange={handleCsvImport} className="sr-only" />
            </label>

            {cars.length === 0 && (
              <button
                type="button"
                onClick={handleSeedCars}
                className="h-11 px-4 border border-[#0B0B0C] text-[14px] cursor-pointer"
              >
                Загрузить базовый каталог ({seedCars.length})
              </button>
            )}

            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 ml-auto">
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as CarStatus)}
                  className="h-10 px-3 border border-[rgba(11,11,12,0.25)] text-[13px] bg-transparent"
                >
                  <option value="in_stock">В наличии</option>
                  <option value="reserved">Бронь</option>
                  <option value="order">Под заказ</option>
                  <option value="sold">Продан</option>
                  <option value="hidden">Скрыт</option>
                </select>
                <button
                  type="button"
                  onClick={handleBulkStatus}
                  className="h-10 px-4 bg-[#0B0B0C] text-[#F4F2EE] text-[13px] cursor-pointer"
                >
                  Применить ({selectedIds.length})
                </button>
              </div>
            )}
          </div>

          {editingCar && (
            <form
              onSubmit={handleSaveCar}
              className="border border-[#0B0B0C] p-6 space-y-5 bg-[#ECE9E3]/50"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[20px] font-medium">
                  {editingCar.title || 'Новый автомобиль'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingCar(null)}
                  className="text-[13px] underline cursor-pointer"
                >
                  Отмена
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  placeholder="Марка *"
                  value={editingCar.brand}
                  onChange={(e) => setEditingCar({ ...editingCar, brand: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <input
                  placeholder="Модель *"
                  value={editingCar.model}
                  onChange={(e) => setEditingCar({ ...editingCar, model: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <input
                  placeholder="Поколение"
                  value={editingCar.generation}
                  onChange={(e) => setEditingCar({ ...editingCar, generation: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <select
                  value={editingCar.status}
                  onChange={(e) => setEditingCar({ ...editingCar, status: e.target.value as CarStatus })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                >
                  <option value="in_stock">В наличии</option>
                  <option value="reserved">Бронь</option>
                  <option value="order">Под заказ</option>
                  <option value="sold">Продан</option>
                  <option value="hidden">Скрыт</option>
                </select>
                <input
                  type="number"
                  placeholder="Цена ₽"
                  value={editingCar.price || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, price: Number(e.target.value) || 0 })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px] tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Год"
                  value={editingCar.year || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, year: Number(e.target.value) || 2024 })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px] tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Пробег км"
                  value={editingCar.mileage || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, mileage: Number(e.target.value) || 0 })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px] tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Мощность л.с."
                  value={editingCar.power || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, power: Number(e.target.value) || 0 })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px] tabular-nums"
                />
                <input
                  placeholder="Двигатель"
                  value={editingCar.engine}
                  onChange={(e) => setEditingCar({ ...editingCar, engine: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <select
                  value={editingCar.bodyType}
                  onChange={(e) => setEditingCar({ ...editingCar, bodyType: e.target.value as BodyType })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                >
                  {['Внедорожник', 'Купе-кроссовер', 'Купе', 'Седан', 'Лифтбек'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <select
                  value={editingCar.gearbox}
                  onChange={(e) => setEditingCar({ ...editingCar, gearbox: e.target.value as TransmissionType })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                >
                  {['Автомат', 'Робот', 'Вариатор', 'Механика'].map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <select
                  value={editingCar.drive}
                  onChange={(e) => setEditingCar({ ...editingCar, drive: e.target.value as DriveType })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                >
                  {['Полный', 'Задний', 'Передний'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <input
                  placeholder="Цвет"
                  value={editingCar.color}
                  onChange={(e) => setEditingCar({ ...editingCar, color: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <input
                  placeholder="ПТС (ЭПТС / Оригинал)"
                  value={editingCar.ptsType || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, ptsType: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
                <input
                  placeholder="Ссылка на отчёт VIN"
                  value={editingCar.vinReportUrl || ''}
                  onChange={(e) => setEditingCar({ ...editingCar, vinReportUrl: e.target.value })}
                  className="h-11 px-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
                />
              </div>

              <textarea
                placeholder="Описание (до 2 предложений)"
                rows={2}
                value={editingCar.description}
                onChange={(e) => setEditingCar({ ...editingCar, description: e.target.value })}
                className="w-full p-3 bg-[#F4F2EE] border border-[rgba(11,11,12,0.2)] text-[14px]"
              />

              {/* Photos upload */}
              <div className="space-y-3">
                <label className="inline-flex items-center gap-2 h-10 px-4 border border-[#0B0B0C] text-[13px] cursor-pointer">
                  <Upload size={15} strokeWidth={1.5} />
                  <span>{uploadingPhoto ? 'Загрузка...' : 'Загрузить фото (WebP ≤1600px)'}</span>
                  <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="sr-only" />
                </label>

                {editingCar.photos.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {editingCar.photos.map((p, idx) => (
                      <div key={`${p.src}-${idx}`} className="relative w-24 h-16 bg-[#E6E3DD] overflow-hidden">
                        <img
                          src={p.src}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCar({
                              ...editingCar,
                              photos: editingCar.photos.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute top-1 right-1 bg-[#0B0B0C] text-[#F4F2EE] w-5 h-5 text-[12px] leading-none cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="h-12 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-semibold cursor-pointer"
              >
                Сохранить автомобиль
              </button>
            </form>
          )}

          {/* Cars table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[rgba(11,11,12,0.14)] text-[#5C5A55]">
                  <th className="py-3 pr-3 w-8" />
                  <th className="py-3 pr-4 font-normal">Автомобиль</th>
                  <th className="py-3 pr-4 font-normal">Цена</th>
                  <th className="py-3 pr-4 font-normal">Статус</th>
                  <th className="py-3 font-normal text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,11,12,0.14)]">
                {cars.map((car) => (
                  <tr key={car.id}>
                    <td className="py-3 pr-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(car.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, car.id] : prev.filter((id) => id !== car.id)
                          )
                        }
                        className="accent-[#0B0B0C]"
                      />
                    </td>
                    <td className="py-3 pr-4 font-medium">{car.title}</td>
                    <td className="py-3 pr-4 tabular-nums">{formatPrice(car.price)}</td>
                    <td className="py-3 pr-4 text-[#5C5A55]">{getStatusLabel(car.status)}</td>
                    <td className="py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => setEditingCar(car)}
                        className="underline underline-offset-4 cursor-pointer"
                      >
                        Ред.
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateCar(car)}
                        aria-label="Дублировать"
                        className="inline-flex align-middle cursor-pointer hover:opacity-60"
                      >
                        <Copy size={15} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCar(car.id)}
                        aria-label="Удалить"
                        className="inline-flex align-middle cursor-pointer hover:text-[#B42318]"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: LEADS */}
      {tab === 'leads' && (
        <div className="overflow-x-auto">
          {leads.length === 0 ? (
            <p className="text-[14px] text-[#5C5A55] py-6">Заявок пока нет.</p>
          ) : (
            <table className="w-full text-left border-collapse text-[14px] min-w-[760px]">
              <thead>
                <tr className="border-b border-[rgba(11,11,12,0.14)] text-[#5C5A55]">
                  <th className="py-3 pr-4 font-normal">Дата</th>
                  <th className="py-3 pr-4 font-normal">Клиент</th>
                  <th className="py-3 pr-4 font-normal">Запрос</th>
                  <th className="py-3 pr-4 font-normal">Статус</th>
                  <th className="py-3 font-normal text-right">Связь</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,11,12,0.14)] align-top">
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td className="py-3 pr-4 text-[12px] text-[#5C5A55] tabular-nums whitespace-nowrap">
                      {lead.createdAtLabel || lead.createdAt.slice(0, 16)}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium">{lead.name}</p>
                      <p className="text-[13px] text-[#5C5A55] tabular-nums">{lead.phone}</p>
                    </td>
                    <td className="py-3 pr-4 max-w-[340px]">
                      {lead.carName && <p className="font-medium">{lead.carName}</p>}
                      <p className="text-[13px] text-[#5C5A55]">{lead.interest}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={lead.status}
                        onChange={async (e) => {
                          const nextStatus = e.target.value as LeadStatus;
                          await updateLeadStatusAdmin(lead.id, nextStatus);
                          setLeads((prev) =>
                            prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l))
                          );
                        }}
                        className="h-9 px-2 bg-transparent border border-[rgba(11,11,12,0.2)] text-[13px]"
                      >
                        <option value="Новая">Новая</option>
                        <option value="В работе">В работе</option>
                        <option value="Закрыта">Закрыта</option>
                      </select>
                    </td>
                    <td className="py-3 text-right whitespace-nowrap space-x-3 text-[13px]">
                      <a
                        href={`tel:${lead.phone.replace(/\D/g, '').replace(/^8/, '7')}`}
                        className="underline underline-offset-4"
                      >
                        Позвонить
                      </a>
                      <a
                        href={buildWhatsAppUrl(lead.phone, `Здравствуйте, ${lead.name}. По вашей заявке в ${siteSettings.salonName}:`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4"
                      >
                        Написать
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteLeadAdmin(lead.id);
                          setLeads((prev) => prev.filter((l) => l.id !== lead.id));
                        }}
                        className="text-[#5C5A55] hover:text-[#B42318] cursor-pointer"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB: SUBSCRIPTIONS */}
      {tab === 'subscriptions' && (
        <div className="overflow-x-auto">
          {subscriptions.length === 0 ? (
            <p className="text-[14px] text-[#5C5A55] py-6">Подписок на новые поступления пока нет.</p>
          ) : (
            <table className="w-full text-left border-collapse text-[14px] min-w-[720px]">
              <thead>
                <tr className="border-b border-[rgba(11,11,12,0.14)] text-[#5C5A55]">
                  <th className="py-3 pr-4 font-normal">Дата</th>
                  <th className="py-3 pr-4 font-normal">Контакт</th>
                  <th className="py-3 pr-4 font-normal">Фильтры</th>
                  <th className="py-3 pr-4 font-normal">Статус</th>
                  <th className="py-3 font-normal text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,11,12,0.14)] align-top">
                {subscriptions.map((sub) => {
                  const href =
                    sub.channel === 'telegram'
                      ? `https://t.me/${sub.contact.replace(/^@/, '')}`
                      : `tel:${sub.contact.replace(/\D/g, '').replace(/^8/, '7')}`;
                  return (
                    <tr key={sub.id}>
                      <td className="py-3 pr-4 text-[12px] text-[#5C5A55] tabular-nums whitespace-nowrap">
                        {sub.createdAtLabel || sub.createdAt.slice(0, 16)}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium tabular-nums">{sub.contact}</p>
                        <p className="text-[12px] text-[#5C5A55]">
                          {sub.channel === 'telegram' ? 'Telegram' : 'Телефон'}
                        </p>
                      </td>
                      <td className="py-3 pr-4 max-w-[360px] text-[13px] text-[#5C5A55] tabular-nums">
                        {sub.filterSummary}
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={sub.status}
                          onChange={async (e) => {
                            const nextStatus = e.target.value as SubscriptionStatus;
                            await updateSubscriptionStatusAdmin(sub.id, nextStatus);
                            setSubscriptions((prev) =>
                              prev.map((item) =>
                                item.id === sub.id ? { ...item, status: nextStatus } : item
                              )
                            );
                          }}
                          className="h-9 px-2 bg-transparent border border-[rgba(11,11,12,0.2)] text-[13px]"
                        >
                          <option value="Активна">Активна</option>
                          <option value="Обработана">Обработана</option>
                        </select>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-3 text-[13px]">
                        <a
                          href={href}
                          target={sub.channel === 'telegram' ? '_blank' : undefined}
                          rel={sub.channel === 'telegram' ? 'noopener noreferrer' : undefined}
                          className="underline underline-offset-4"
                        >
                          {sub.channel === 'telegram' ? 'Открыть' : 'Позвонить'}
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSubscriptionAdmin(sub.id);
                            setSubscriptions((prev) => prev.filter((item) => item.id !== sub.id));
                          }}
                          className="text-[#5C5A55] hover:text-[#B42318] cursor-pointer"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* TAB: SLOTS & SCHEDULE */}
      {tab === 'slots' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Blocked slots */}
          <div className="space-y-6">
            <h2 className="text-[20px] font-medium">Занятые слоты</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveBlockedSlotAdmin({
                  date: slotDate,
                  start: slotStart,
                  end: slotEnd,
                  reason: slotReason,
                });
                setSlotReason('');
                await refreshScheduleAndSlots();
                showToast('Слот закрыт');
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="date"
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px]"
              />
              <input
                type="time"
                value={slotStart}
                onChange={(e) => setSlotStart(e.target.value)}
                className="h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px]"
              />
              <input
                type="time"
                value={slotEnd}
                onChange={(e) => setSlotEnd(e.target.value)}
                className="h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px]"
              />
              <input
                placeholder="Причина (необязательно)"
                value={slotReason}
                onChange={(e) => setSlotReason(e.target.value)}
                className="sm:col-span-2 h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px]"
              />
              <button
                type="submit"
                className="h-11 px-4 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] cursor-pointer"
              >
                Закрыть слот
              </button>
            </form>

            <ul className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)] text-[14px]">
              {blockedSlots.map((slot) => (
                <li key={slot.id} className="py-3 flex items-center justify-between gap-4">
                  <span className="tabular-nums">
                    {slot.date} · {slot.start}–{slot.end}
                    {slot.reason ? ` (${slot.reason})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteBlockedSlotAdmin(slot.id);
                      await refreshScheduleAndSlots();
                    }}
                    className="text-[13px] underline cursor-pointer"
                  >
                    Удалить
                  </button>
                </li>
              ))}
              {blockedSlots.length === 0 && (
                <li className="py-4 text-[#5C5A55]">Закрытых слотов нет.</li>
              )}
            </ul>
          </div>

          {/* Schedule editor */}
          <div className="space-y-6">
            <h2 className="text-[20px] font-medium">График работы</h2>
            <div className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)]">
              {scheduleDraft.map((day, idx) => (
                <div key={day.day} className="py-3 flex flex-wrap items-center gap-3 text-[14px]">
                  <span className="w-28">{day.label}</span>
                  <label className="inline-flex items-center gap-1.5 text-[13px]">
                    <input
                      type="checkbox"
                      checked={day.closed}
                      onChange={(e) => {
                        const next = [...scheduleDraft];
                        next[idx] = { ...day, closed: e.target.checked };
                        setScheduleDraft(next);
                      }}
                      className="accent-[#0B0B0C]"
                    />
                    Выходной
                  </label>
                  {!day.closed && (
                    <>
                      <input
                        type="time"
                        value={day.open}
                        onChange={(e) => {
                          const next = [...scheduleDraft];
                          next[idx] = { ...day, open: e.target.value };
                          setScheduleDraft(next);
                        }}
                        className="h-9 px-2 bg-transparent border border-[rgba(11,11,12,0.2)]"
                      />
                      <span>—</span>
                      <input
                        type="time"
                        value={day.close}
                        onChange={(e) => {
                          const next = [...scheduleDraft];
                          next[idx] = { ...day, close: e.target.value };
                          setScheduleDraft(next);
                        }}
                        className="h-9 px-2 bg-transparent border border-[rgba(11,11,12,0.2)]"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={async () => {
                await saveWorkScheduleAdmin(scheduleDraft);
                await refreshScheduleAndSlots();
                showToast('График сохранён');
              }}
              className="h-12 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-semibold cursor-pointer"
            >
              Сохранить график
            </button>
          </div>
        </div>
      )}

      {/* TAB: SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const phoneDisplay = settingsDraft.phoneDisplay.trim();
            const normalized: SiteSettings = {
              ...settingsDraft,
              salonName: settingsDraft.salonName.trim(),
              heroTitle: settingsDraft.heroTitle.trim(),
              address: settingsDraft.address.trim(),
              phoneDisplay,
              phoneHref: buildPhoneHref(phoneDisplay),
              whatsappNumber: settingsDraft.whatsappNumber.replace(/\D/g, ''),
              telegramUsername: settingsDraft.telegramUsername.trim().replace(/^@/, ''),
              email: settingsDraft.email.trim(),
              testdriveNote: settingsDraft.testdriveNote.trim(),
              legalName: settingsDraft.legalName.trim(),
              inn: settingsDraft.inn.trim(),
              ogrn: settingsDraft.ogrn.trim(),
              brandColor: settingsDraft.brandColor.trim(),
              metrikaId: settingsDraft.metrikaId.trim(),
            };
            await saveSiteSettingsAdmin(normalized);
            setSettingsDraft(normalized);
            await refreshCatalog();
            showToast('Настройки сохранены');
          }}
          className="max-w-[680px] space-y-4"
        >
          {(
            [
              ['salonName', 'Название салона'],
              ['heroTitle', 'Заголовок первого экрана'],
              ['address', 'Адрес'],
              ['phoneDisplay', 'Телефон (отображение)'],
              ['whatsappNumber', 'WhatsApp (цифры)'],
              ['telegramUsername', 'Telegram (без @)'],
              ['email', 'Email'],
              ['testdriveNote', 'Примечание к тест-драйву'],
              ['legalName', 'Юрлицо (ООО)'],
              ['inn', 'ИНН'],
              ['ogrn', 'ОГРН'],
              ['brandColor', 'Акцентный цвет (hex)'],
              ['metrikaId', 'ID Яндекс Метрики'],
            ] as Array<[keyof SiteSettings, string]>
          ).map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className="text-[12px] text-[#5C5A55]">{label}</span>
              <input
                type="text"
                value={String(settingsDraft[key] ?? '')}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, [key]: e.target.value })}
                className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px]"
              />
            </label>
          ))}

          <label className="block space-y-1">
            <span className="text-[12px] text-[#5C5A55]">Ставка кредита, % годовых</span>
            <input
              type="number"
              step="0.1"
              value={settingsDraft.creditRatePercent}
              onChange={(e) =>
                setSettingsDraft({
                  ...settingsDraft,
                  creditRatePercent: Number(e.target.value) || 0,
                })
              }
              className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[14px] tabular-nums"
            />
          </label>

          <button
            type="submit"
            className="h-12 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-semibold cursor-pointer"
          >
            Сохранить настройки
          </button>
        </form>
      )}
    </div>
  );
};
