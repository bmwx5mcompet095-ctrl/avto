import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Bell, Check, Columns2, Rows2, SlidersHorizontal, X } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { BrandLogoStrip } from '../components/BrandLogoStrip';
import { CarCard } from '../components/CarCard';
import { DualRangeSlider } from '../components/DualRangeSlider';
import { LeadForm } from '../components/LeadForm';
import { SegmentedControl } from '../components/SegmentedControl';
import { SubscriptionForm } from '../components/SubscriptionForm';
import { useApp } from '../context/AppContext';
import { COLOR_SWATCHES, SALON_NAME } from '../data/config';
import { BodyType, DriveType, FuelType, TransmissionType } from '../types/car';
import { calculateCredit, getCreditRatePercent } from '../utils/credit.js';
import { formatMileage, formatPrice, hasRealCarPhotos } from '../utils/format';
import { usePageSeo } from '../utils/seo';

const BODY_OPTIONS: BodyType[] = ['Внедорожник', 'Купе-кроссовер', 'Купе', 'Седан', 'Лифтбек'];
const GEARBOX_OPTIONS: TransmissionType[] = ['Автомат', 'Робот', 'Вариатор', 'Механика'];
const DRIVE_OPTIONS: DriveType[] = ['Полный', 'Задний', 'Передний'];
const FUEL_OPTIONS: FuelType[] = ['Бензин', 'Дизель', 'Гибрид', 'Электро'];

const SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'newest', label: 'Сначала новые' },
  { value: 'price_asc', label: 'Цена ↑' },
  { value: 'price_desc', label: 'Цена ↓' },
  { value: 'year_desc', label: 'Год новее' },
  { value: 'mileage_asc', label: 'Меньше пробег' },
];

function buildHistogram(values: number[], min: number, max: number, bins = 18): number[] {
  const counts = new Array(bins).fill(0);
  const span = Math.max(1, max - min);
  for (const v of values) {
    const idx = Math.min(bins - 1, Math.max(0, Math.floor(((v - min) / span) * bins)));
    counts[idx] += 1;
  }
  return counts;
}

export const CatalogPage: React.FC = () => {
  const { publicCars, inStockCars, orderCars, compareIds, siteSettings } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [columns, setColumns] = useState<1 | 2>(1);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);
  const sortWrapRef = useRef<HTMLDivElement>(null);
  const ratePercent = getCreditRatePercent(siteSettings);
  const salonName = siteSettings.salonName || SALON_NAME;

  usePageSeo({
    title: `Каталог автомобилей — ${salonName}`,
    description: `В наличии ${inStockCars.length} автомобилей. Удобный подбор по марке, цене, пробегу и кузову.`,
    canonicalPath: '/catalog',
  });

  useEffect(() => {
    if (!sortOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (sortWrapRef.current && !sortWrapRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [sortOpen]);

  // Catalog bounds
  const bounds = useMemo(() => {
    const prices = publicCars.map((c) => c.price);
    const years = publicCars.map((c) => c.year);
    const mileages = publicCars.map((c) => c.mileage);
    return {
      minPrice: prices.length ? Math.floor(Math.min(...prices) / 500000) * 500000 : 0,
      maxPrice: prices.length ? Math.ceil(Math.max(...prices) / 500000) * 500000 : 40000000,
      minYear: years.length ? Math.min(...years) : 2020,
      maxYear: years.length ? Math.max(...years) : 2025,
      maxMileage: mileages.length ? Math.max(100000, Math.ceil(Math.max(...mileages) / 5000) * 5000) : 100000,
    };
  }, [publicCars]);

  // URL-synced filters
  const q = searchParams.get('q') || '';
  const status = searchParams.get('status') || '';
  const brand = searchParams.get('brand') || '';
  const model = searchParams.get('model') || '';
  const generation = searchParams.get('generation') || '';
  const bodyParam = searchParams.get('body') || '';
  const bodies = bodyParam ? bodyParam.split(',').filter(Boolean) : [];
  const gearbox = searchParams.get('gearbox') || '';
  const drive = searchParams.get('drive') || '';
  const fuel = searchParams.get('fuel') || '';
  const color = searchParams.get('color') || '';
  const minPrice = Number(searchParams.get('minPrice')) || bounds.minPrice;
  const maxPrice = Number(searchParams.get('maxPrice')) || bounds.maxPrice;
  const minYear = Number(searchParams.get('minYear')) || bounds.minYear;
  const maxYear = Number(searchParams.get('maxYear')) || bounds.maxYear;
  const maxMileage = Number(searchParams.get('maxMileage')) || bounds.maxMileage;
  const minPower = Number(searchParams.get('minPower')) || 0;
  const maxPayment = Number(searchParams.get('maxPayment')) || 0;
  const sort = searchParams.get('sort') || 'newest';

  const currentSortLabel =
    SORT_OPTIONS.find((o) => o.value === sort)?.label || 'Сортировка';

  const updateParam = (patch: Record<string, string | number | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === 0) next.delete(k);
      else next.set(k, String(v));
    }
    setSearchParams(next, { replace: true });
    setVisibleCount(24);
  };

  const resetAll = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
    setVisibleCount(24);
  };

  // Dependent Brand -> Model -> Generation options
  const modelOptions = useMemo(() => {
    if (!brand) return [];
    const set = new Set<string>();
    publicCars.filter((c) => c.brand === brand).forEach((c) => set.add(c.model));
    return Array.from(set).sort();
  }, [publicCars, brand]);

  const generationOptions = useMemo(() => {
    if (!brand || !model) return [];
    const set = new Set<string>();
    publicCars
      .filter((c) => c.brand === brand && c.model === model && c.generation)
      .forEach((c) => set.add(c.generation));
    return Array.from(set).sort();
  }, [publicCars, brand, model]);

  const priceHistogram = useMemo(
    () => buildHistogram(publicCars.map((c) => c.price), bounds.minPrice, bounds.maxPrice, 20),
    [publicCars, bounds.minPrice, bounds.maxPrice]
  );

  const mileageHistogram = useMemo(
    () => buildHistogram(publicCars.map((c) => c.mileage), 0, bounds.maxMileage, 20),
    [publicCars, bounds.maxMileage]
  );

  const filteredCars = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = publicCars.filter((car) => {
      if (status === 'in_stock' && car.status !== 'in_stock' && car.status !== 'reserved') return false;
      if (status === 'order' && car.status !== 'order') return false;
      if (needle && !car.title.toLowerCase().includes(needle)) return false;
      if (brand && car.brand !== brand) return false;
      if (model && car.model !== model) return false;
      if (generation && car.generation !== generation) return false;
      if (bodies.length > 0 && !bodies.includes(car.bodyType)) return false;
      if (gearbox && car.gearbox !== gearbox) return false;
      if (drive && car.drive !== drive) return false;
      if (fuel && car.fuel !== fuel) return false;
      if (color && !car.color.toLowerCase().includes(color.toLowerCase())) return false;
      if (car.price < minPrice || car.price > maxPrice) return false;
      if (car.year < minYear || car.year > maxYear) return false;
      if (car.mileage > maxMileage) return false;
      if (minPower > 0 && car.power < minPower) return false;
      if (maxPayment > 0) {
        const down = Math.round((car.price * 20) / 100);
        const monthly = calculateCredit({ price: car.price, downPayment: down, termMonths: 60, ratePercent }).monthly;
        if (monthly > maxPayment) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aHasPhoto = hasRealCarPhotos(a) ? 1 : 0;
      const bHasPhoto = hasRealCarPhotos(b) ? 1 : 0;
      if (aHasPhoto !== bHasPhoto) return bHasPhoto - aHasPhoto;

      switch (sort) {
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'year_desc':
          return b.year - a.year;
        case 'mileage_asc':
          return a.mileage - b.mileage;
        case 'newest':
        default:
          return Date.parse(b.addedAt || '0') - Date.parse(a.addedAt || '0');
      }
    });
  }, [
    publicCars, q, status, brand, model, generation, bodies, gearbox, drive, fuel, color,
    minPrice, maxPrice, minYear, maxYear, maxMileage, minPower, maxPayment, sort, ratePercent,
  ]);

  // Active filter tags & serialized map for subscriptions
  const activeTags: Array<{ label: string; clear: () => void }> = [];
  const activeFiltersMap: Record<string, string> = {};

  if (q.trim()) activeFiltersMap.q = q.trim();
  if (status === 'in_stock') {
    activeTags.push({ label: 'В наличии', clear: () => updateParam({ status: null }) });
    activeFiltersMap.status = 'in_stock';
  }
  if (status === 'order') {
    activeTags.push({ label: 'Под заказ', clear: () => updateParam({ status: null }) });
    activeFiltersMap.status = 'order';
  }
  if (brand) {
    activeTags.push({ label: brand, clear: () => updateParam({ brand: null, model: null, generation: null }) });
    activeFiltersMap.brand = brand;
  }
  if (model) {
    activeTags.push({ label: model, clear: () => updateParam({ model: null, generation: null }) });
    activeFiltersMap.model = model;
  }
  if (generation) {
    activeTags.push({ label: generation, clear: () => updateParam({ generation: null }) });
    activeFiltersMap.generation = generation;
  }
  for (const b of bodies) {
    activeTags.push({
      label: b,
      clear: () => updateParam({ body: bodies.filter((x) => x !== b).join(',') || null }),
    });
  }
  if (bodies.length > 0) activeFiltersMap.body = bodies.join(',');
  if (gearbox) {
    activeTags.push({ label: gearbox, clear: () => updateParam({ gearbox: null }) });
    activeFiltersMap.gearbox = gearbox;
  }
  if (drive) {
    activeTags.push({ label: `${drive} привод`, clear: () => updateParam({ drive: null }) });
    activeFiltersMap.drive = drive;
  }
  if (fuel) {
    activeTags.push({ label: fuel, clear: () => updateParam({ fuel: null }) });
    activeFiltersMap.fuel = fuel;
  }
  if (color) {
    activeTags.push({ label: color, clear: () => updateParam({ color: null }) });
    activeFiltersMap.color = color;
  }
  if (minPrice > bounds.minPrice || maxPrice < bounds.maxPrice) {
    activeTags.push({
      label: `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`,
      clear: () => updateParam({ minPrice: null, maxPrice: null }),
    });
    if (minPrice > bounds.minPrice) activeFiltersMap.minPrice = String(minPrice);
    if (maxPrice < bounds.maxPrice) activeFiltersMap.maxPrice = String(maxPrice);
  }
  if (minYear > bounds.minYear || maxYear < bounds.maxYear) {
    activeTags.push({
      label: `${minYear}–${maxYear} г.`,
      clear: () => updateParam({ minYear: null, maxYear: null }),
    });
    if (minYear > bounds.minYear) activeFiltersMap.minYear = String(minYear);
    if (maxYear < bounds.maxYear) activeFiltersMap.maxYear = String(maxYear);
  }
  if (maxMileage < bounds.maxMileage) {
    activeTags.push({
      label: `до ${formatMileage(maxMileage)}`,
      clear: () => updateParam({ maxMileage: null }),
    });
    activeFiltersMap.maxMileage = String(maxMileage);
  }
  if (minPower > 0) {
    activeTags.push({ label: `от ${minPower} л.с.`, clear: () => updateParam({ minPower: null }) });
    activeFiltersMap.minPower = String(minPower);
  }
  if (maxPayment > 0) {
    activeTags.push({ label: `до ${formatPrice(maxPayment)}/мес`, clear: () => updateParam({ maxPayment: null }) });
    activeFiltersMap.maxPayment = String(maxPayment);
  }

  const filterSummary =
    activeTags.length > 0
      ? activeTags.map((t) => t.label).join(', ')
      : q.trim()
        ? `Поиск: ${q.trim()}`
        : 'Все новые поступления';

  const toggleBody = (b: BodyType) => {
    const next = bodies.includes(b) ? bodies.filter((x) => x !== b) : [...bodies, b];
    updateParam({ body: next.join(',') || null });
  };

  const visibleCars = filteredCars.slice(0, visibleCount);
  const inStockShown = filteredCars.filter((c) => c.status === 'in_stock' || c.status === 'reserved').length;
  const headingCount = status === 'order' ? 0 : inStockShown || inStockCars.length;

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] min-h-[70svh]">
      {/* Page Title */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-10 pb-6 space-y-2">
        <h1 className="text-[36px] leading-[40px] font-semibold tracking-[-0.02em] tabular-nums">
          В наличии {headingCount}
        </h1>
        {orderCars.length > 0 && (
          <p className="text-[17px] leading-[24px] text-[#5C5A55] tabular-nums">
            Под заказ:{' '}
            <button
              type="button"
              onClick={() => updateParam({ status: status === 'order' ? null : 'order' })}
              className="link-draw text-[#0B0B0C] cursor-pointer"
            >
              <span>{orderCars.length}</span>
            </button>
          </p>
        )}
      </div>

      {/* Sticky Toolbar: Row 1 = Filters + Sort two buttons; Row 2 = Search + 1/2 column segmented control */}
      <div
        className="sticky z-20 bg-[#F4F2EE]/85 backdrop-blur-md border-y border-[rgba(11,11,12,0.12)] transition-[top] duration-300"
        style={{ top: 'var(--header-offset, 68px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 space-y-2.5">
          {/* Row 1: Two buttons side-by-side */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="pressable btn-outline h-11 px-3 text-[14px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0 cursor-pointer tabular-nums"
            >
              <SlidersHorizontal size={16} strokeWidth={1.5} className="shrink-0" />
              <span className="truncate">
                Фильтры{activeTags.length > 0 ? ` (${activeTags.length})` : ''}
              </span>
            </button>

            <div ref={sortWrapRef} className="relative">
              <button
                type="button"
                onClick={() => setSortOpen((v) => !v)}
                aria-expanded={sortOpen}
                aria-haspopup="listbox"
                className="pressable btn-outline-subtle w-full h-11 px-3 text-[14px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0 cursor-pointer"
              >
                <ArrowUpDown size={15} strokeWidth={1.5} className="shrink-0" />
                <span className="truncate">{sort === 'newest' ? 'Сортировка' : currentSortLabel}</span>
              </button>

              {sortOpen && (
                <ul
                  role="listbox"
                  aria-label="Варианты сортировки"
                  className="absolute right-0 top-[calc(100%+6px)] w-full min-w-[200px] bg-[#F4F2EE]/95 backdrop-blur-md border border-[rgba(11,11,12,0.16)] rounded-[var(--r-sm)] z-30 py-1 pm-fade-in-300 overflow-hidden"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const active = opt.value === sort;
                    return (
                      <li key={opt.value} role="option" aria-selected={active}>
                        <button
                          type="button"
                          onClick={() => {
                            updateParam({ sort: opt.value });
                            setSortOpen(false);
                          }}
                          className={`pressable w-full px-3.5 py-2.5 text-left text-[14px] flex items-center justify-between gap-3 cursor-pointer hover:bg-[#ECE9E3] ${
                            active ? 'font-medium text-[#0B0B0C]' : 'text-[#5C5A55]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check size={14} strokeWidth={1.8} className="shrink-0" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Row 2: Search on its own line + 1/2 column segmented control */}
          <div className="flex items-center gap-2.5">
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam({ q: e.target.value || null })}
              placeholder="Поиск по названию"
              aria-label="Поиск по названию"
              className="flex-1 min-w-0 h-11 px-3.5 bg-transparent border border-[rgba(11,11,12,0.18)] rounded-[var(--r-sm)] text-[14px] outline-none focus:border-[#0B0B0C] transition-colors"
            />

            <div className="shrink-0 lg:hidden">
              <SegmentedControl
                size="sm"
                ariaLabel="Количество колонок"
                value={columns}
                onChange={setColumns}
                options={[
                  {
                    value: 1,
                    ariaLabel: '1 колонка',
                    label: <Rows2 size={15} strokeWidth={1.5} />,
                  },
                  {
                    value: 2,
                    ariaLabel: '2 колонки',
                    label: <Columns2 size={15} strokeWidth={1.5} />,
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Active filter tags + Subscribe trigger */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[13px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {activeTags.map((tag) => (
            <button
              key={tag.label}
              type="button"
              onClick={tag.clear}
              className="link-draw cursor-pointer inline-flex items-center gap-1 tabular-nums"
            >
              <span>{tag.label}</span>
              <X size={13} strokeWidth={1.5} />
            </button>
          ))}
          {activeTags.length > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="pressable text-[#5C5A55] hover:text-[#0B0B0C] cursor-pointer"
            >
              Сбросить
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setSubscribeOpen((v) => !v)}
          className="link-draw inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0B0B0C] cursor-pointer ml-auto"
        >
          <Bell size={14} strokeWidth={1.5} />
          <span>Сообщать о новых поступлениях</span>
        </button>
      </div>

      {/* Expandable Subscription Card */}
      {subscribeOpen && (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 pm-fade-in-300">
          <div className="border border-[rgba(11,11,12,0.14)] rounded-[var(--r-md)] bg-[#ECE9E3]/60 p-5 sm:p-6 max-w-[680px] space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-[18px] font-semibold">Сообщать о новых поступлениях</h2>
              <button
                type="button"
                onClick={() => setSubscribeOpen(false)}
                aria-label="Закрыть форму подписки"
                className="pressable btn-circle w-9 h-9 inline-flex items-center justify-center cursor-pointer shrink-0 -mr-1 -mt-1"
              >
                <X size={18} strokeWidth={1.5} className="pm-close-x" />
              </button>
            </div>
            <SubscriptionForm
              filters={activeFiltersMap}
              filterSummary={filterSummary}
              idPrefix="catalog-sub"
            />
          </div>
        </div>
      )}

      {/* Results Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 pb-24">
        {visibleCars.length === 0 ? (
          <div className="max-w-[560px] py-12 space-y-8">
            <div className="space-y-2">
              <h2 className="text-[26px] leading-[32px] font-medium">
                По вашим параметрам ничего нет
              </h2>
              <p className="text-[14px] text-[#5C5A55]">
                Подпишитесь на поступления по текущим фильтрам или оставьте запрос на подбор.
              </p>
            </div>

            <div className="border-y border-[rgba(11,11,12,0.14)] py-6 space-y-4">
              <h3 className="text-[18px] font-medium">Сообщать о новых поступлениях</h3>
              <SubscriptionForm
                filters={activeFiltersMap}
                filterSummary={filterSummary}
                idPrefix="empty-sub"
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-[18px] font-medium">Запрос на подбор</h3>
              <LeadForm
                source="catalog_empty"
                defaultInterest={`Подбор: ${filterSummary}`}
                submitLabel="Оставить запрос на подбор"
                idPrefix="empty"
              />
            </div>

            <button
              type="button"
              onClick={resetAll}
              className="link-draw text-[14px] cursor-pointer"
            >
              <span>Сбросить фильтры</span>
            </button>
          </div>
        ) : (
          <>
            <div
              className={`grid ${
                columns === 2
                  ? 'grid-cols-2 gap-x-3 sm:gap-x-6 gap-y-6 sm:gap-y-10'
                  : 'grid-cols-1 gap-x-6 gap-y-10'
              } md:grid-cols-2 lg:grid-cols-3`}
            >
              {visibleCars.map((car, idx) => (
                <CarCard
                  key={car.id}
                  car={car}
                  variant="catalog"
                  compact={columns === 2}
                  revealDelay={(idx % 6) * 60}
                />
              ))}
            </div>

            {filteredCars.length > visibleCount && (
              <div className="pt-12 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 24)}
                  className="pressable btn-outline h-14 px-10 text-[15px] font-medium cursor-pointer"
                >
                  Показать ещё 24
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Compare Bar */}
      {compareIds.length > 0 && (
        <div
          className="fixed bottom-0 inset-x-0 z-30 bg-[#0B0B0C]/92 backdrop-blur-md text-[#F4F2EE] border-t border-[rgba(244,242,238,0.16)] pm-fade-in-300"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <span className="text-[14px] tabular-nums">
              Сравнение: {compareIds.length} из 3
            </span>
            <Link
              to="/compare"
              className="link-draw text-[14px] font-medium whitespace-nowrap tabular-nums"
            >
              <span>Сравнить ({compareIds.length})</span>
              <span className="arrow-nudge">→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Filters Bottom Sheet */}
      <BottomSheet
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        ariaLabel="Фильтры каталога"
        maxWidthClass="sm:max-w-[780px]"
        fullHeight
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-[rgba(11,11,12,0.14)] flex items-center justify-between shrink-0">
          <h2 className="text-[20px] font-semibold">Фильтры</h2>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={resetAll}
              className="pressable text-[14px] text-[#5C5A55] hover:text-[#0B0B0C] cursor-pointer"
            >
              Сбросить
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Закрыть фильтры"
              className="pressable btn-circle w-10 h-10 inline-flex items-center justify-center cursor-pointer -mr-1"
            >
              <X size={20} strokeWidth={1.5} className="pm-close-x" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="max-w-[760px] mx-auto space-y-8">
            {/* Status */}
            <div className="space-y-3">
              <p className="caption-label text-[#5C5A55]">Статус</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: '', label: 'Все' },
                  { value: 'in_stock', label: 'В наличии' },
                  { value: 'order', label: 'Под заказ' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateParam({ status: opt.value || null })}
                    className={`pressable h-10 px-4 text-[14px] font-medium cursor-pointer ${
                      status === opt.value ? 'btn-primary' : 'btn-outline-subtle'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand -> Model -> Generation */}
            <div className="space-y-4">
              <p className="caption-label text-[#5C5A55]">Марка</p>
              <BrandLogoStrip
                cars={publicCars}
                activeBrand={brand}
                onSelectBrand={(b) =>
                  updateParam({ brand: b === brand ? null : b, model: null, generation: null })
                }
              />

              {modelOptions.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[12px] text-[#5C5A55]">Модель</p>
                  <div className="flex flex-wrap gap-2">
                    {modelOptions.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateParam({ model: m === model ? null : m, generation: null })}
                        className={`pressable h-9 px-3.5 text-[13px] font-medium cursor-pointer ${
                          model === m ? 'btn-primary' : 'btn-outline-subtle'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {generationOptions.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[12px] text-[#5C5A55]">Поколение</p>
                  <div className="flex flex-wrap gap-2">
                    {generationOptions.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => updateParam({ generation: g === generation ? null : g })}
                        className={`pressable h-9 px-3.5 text-[13px] font-medium cursor-pointer ${
                          generation === g ? 'btn-primary' : 'btn-outline-subtle'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Price Slider + Histogram */}
            <div className="space-y-2">
              <div className="flex justify-between text-[14px] tabular-nums">
                <span className="caption-label text-[#5C5A55]">Цена</span>
                <span>
                  {formatPrice(minPrice)} — {formatPrice(maxPrice)}
                </span>
              </div>
              <DualRangeSlider
                label="Цена"
                min={bounds.minPrice}
                max={bounds.maxPrice}
                step={500000}
                valueMin={minPrice}
                valueMax={maxPrice}
                histogram={priceHistogram}
                formatValue={formatPrice}
                onChange={(lo, hi) =>
                  updateParam({
                    minPrice: lo > bounds.minPrice ? lo : null,
                    maxPrice: hi < bounds.maxPrice ? hi : null,
                  })
                }
              />
            </div>

            {/* Year from-to */}
            <div className="grid grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="caption-label text-[#5C5A55]">Год от</span>
                <input
                  type="number"
                  min={bounds.minYear}
                  max={maxYear}
                  value={minYear}
                  onChange={(e) => updateParam({ minYear: Number(e.target.value) || null })}
                  className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] tabular-nums outline-none focus:border-[#0B0B0C]"
                />
              </label>
              <label className="space-y-1">
                <span className="caption-label text-[#5C5A55]">Год до</span>
                <input
                  type="number"
                  min={minYear}
                  max={bounds.maxYear}
                  value={maxYear}
                  onChange={(e) => updateParam({ maxYear: Number(e.target.value) || null })}
                  className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] tabular-nums outline-none focus:border-[#0B0B0C]"
                />
              </label>
            </div>

            {/* Mileage Slider + Histogram + Quick steps */}
            <div className="space-y-3">
              <div className="flex justify-between text-[14px] tabular-nums">
                <span className="caption-label text-[#5C5A55]">Пробег</span>
                <span>до {formatMileage(maxMileage)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[10000, 50000, 100000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateParam({ maxMileage: val })}
                    className={`pressable h-9 px-3.5 text-[13px] font-medium tabular-nums cursor-pointer ${
                      maxMileage === val ? 'btn-primary' : 'btn-outline-subtle'
                    }`}
                  >
                    до {val.toLocaleString('ru-RU')} км
                  </button>
                ))}
              </div>
              <DualRangeSlider
                label="Пробег"
                min={0}
                max={bounds.maxMileage}
                step={5000}
                valueMin={0}
                valueMax={maxMileage}
                histogram={mileageHistogram}
                formatValue={formatMileage}
                onChange={(_, hi) => updateParam({ maxMileage: hi < bounds.maxMileage ? hi : null })}
              />
            </div>

            {/* Min power */}
            <label className="block space-y-2 max-w-[240px]">
              <span className="caption-label text-[#5C5A55]">Мощность от, л.с.</span>
              <input
                type="number"
                min={0}
                step={50}
                value={minPower || ''}
                placeholder="Любая"
                onChange={(e) => updateParam({ minPower: Number(e.target.value) || null })}
                className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] tabular-nums outline-none focus:border-[#0B0B0C]"
              />
            </label>

            {/* Body (multi) */}
            <div className="space-y-3">
              <p className="caption-label text-[#5C5A55]">Кузов</p>
              <div className="flex flex-wrap gap-2">
                {BODY_OPTIONS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBody(b)}
                    className={`pressable h-10 px-4 text-[14px] font-medium cursor-pointer ${
                      bodies.includes(b) ? 'btn-primary' : 'btn-outline-subtle'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Gearbox / Drive / Fuel */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <p className="caption-label text-[#5C5A55]">Коробка</p>
                <select
                  value={gearbox}
                  onChange={(e) => updateParam({ gearbox: e.target.value || null })}
                  className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] outline-none focus:border-[#0B0B0C]"
                >
                  <option value="">Любая</option>
                  {GEARBOX_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <p className="caption-label text-[#5C5A55]">Привод</p>
                <select
                  value={drive}
                  onChange={(e) => updateParam({ drive: e.target.value || null })}
                  className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] outline-none focus:border-[#0B0B0C]"
                >
                  <option value="">Любой</option>
                  {DRIVE_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <p className="caption-label text-[#5C5A55]">Топливо</p>
                <select
                  value={fuel}
                  onChange={(e) => updateParam({ fuel: e.target.value || null })}
                  className="w-full h-11 px-3 bg-transparent border border-[rgba(11,11,12,0.22)] rounded-[var(--r-sm)] text-[14px] outline-none focus:border-[#0B0B0C]"
                >
                  <option value="">Любое</option>
                  {FUEL_OPTIONS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>

            {/* Color swatches */}
            <div className="space-y-3">
              <p className="caption-label text-[#5C5A55]">Цвет</p>
              <div className="flex flex-wrap gap-3">
                {COLOR_SWATCHES.map((sw) => {
                  const active = color === sw.name;
                  return (
                    <button
                      key={sw.name}
                      type="button"
                      onClick={() => updateParam({ color: active ? null : sw.name })}
                      className={`pressable inline-flex items-center gap-2 h-10 px-3.5 rounded-[var(--r-sm)] border text-[13px] cursor-pointer ${
                        active
                          ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#F4F2EE] font-medium'
                          : 'border-[rgba(11,11,12,0.18)] text-[#0B0B0C]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-[rgba(11,11,12,0.2)]"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Sheet Footer */}
        <div
          className="px-4 sm:px-6 py-4 border-t border-[rgba(11,11,12,0.14)] bg-[#F4F2EE] flex items-center justify-between gap-4 shrink-0"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)' }}
        >
          <button
            type="button"
            onClick={resetAll}
            className="link-draw text-[14px] text-[#5C5A55] hover:text-[#0B0B0C] cursor-pointer"
          >
            <span>Сбросить</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="pressable btn-primary h-14 px-6 sm:px-8 text-[15px] font-semibold cursor-pointer tabular-nums"
          >
            Показать {filteredCars.length}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
