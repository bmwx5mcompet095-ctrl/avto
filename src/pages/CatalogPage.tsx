import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CarCard } from '../components/CarCard';
import { CarFilters, FilterState } from '../components/CarFilters';
import { Icon } from '../components/Icon';
import { LeadForm } from '../components/LeadForm';
import { ManagerBlock } from '../components/ManagerBlock';
import { CatalogSkeletonGrid } from '../components/Skeletons';
import { Button, Chip, Sheet } from '../components/ui/UiKit';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { formatPrice, hasCarPhotos, sortWithPhotosFirst } from '../utils/format';
import { usePageSeo } from '../utils/seo';

type SortOption =
  | 'with_photos'
  | 'price_asc'
  | 'price_desc'
  | 'year_desc'
  | 'mileage_asc';

const SORT_LABELS: Record<SortOption, string> = {
  with_photos: 'Сначала с фото',
  price_asc: 'Дешевле',
  price_desc: 'Дороже',
  year_desc: 'Новее',
  mileage_asc: 'Меньше пробег',
};

export const CatalogPage: React.FC = () => {
  const { publicCars, inStockCount, isCatalogLoading, favorites, setFavoritesOpen } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  usePageSeo({
    title: `Каталог автомобилей — ${SITE_CONFIG.brandName}`,
    description:
      'Каталог автомобилей в Москве от 10 до 40 млн ₽. Открытая цена в договоре и проверка вашим независимым экспертом.',
    canonicalPath: '/catalog',
  });

  const bounds = useMemo(() => {
    if (publicCars.length === 0) return { minPrice: 0, maxPrice: 50_000_000 };
    const prices = publicCars.map((c) => c.price);
    return {
      minPrice: Math.floor(Math.min(...prices) / 500_000) * 500_000,
      maxPrice: Math.ceil(Math.max(...prices) / 500_000) * 500_000,
    };
  }, [publicCars]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('with_photos');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const initialBrandParam = searchParams.get('brand');
  const [filters, setFilters] = useState<FilterState>(() => ({
    search: searchParams.get('q') || '',
    brands: initialBrandParam ? initialBrandParam.split(',').filter(Boolean) : [],
    model: searchParams.get('model') || '',
    fuel: searchParams.get('fuel') || '',
    bodyType: searchParams.get('bodyType') || '',
    status: searchParams.get('status') || '',
    drive: searchParams.get('drive') || '',
    yearMin: searchParams.get('yearMin') || '',
    mileageMax: searchParams.get('mileageMax') || '',
    powerMin: searchParams.get('powerMin') || '',
    priceMin: Number(searchParams.get('priceMin')) || bounds.minPrice,
    priceMax: Number(searchParams.get('priceMax')) || bounds.maxPrice,
  }));

  const safeFilters: FilterState = {
    ...filters,
    priceMin: Math.max(bounds.minPrice, filters.priceMin || bounds.minPrice),
    priceMax: Math.min(bounds.maxPrice, filters.priceMax || bounds.maxPrice),
  };

  const handleReset = () => {
    setFilters({
      search: '',
      brands: [],
      model: '',
      fuel: '',
      bodyType: '',
      status: '',
      drive: '',
      yearMin: '',
      mileageMax: '',
      powerMin: '',
      priceMin: bounds.minPrice,
      priceMax: bounds.maxPrice,
    });
    setSearchParams({});
  };

  const filteredCars = useMemo(() => {
    const q = safeFilters.search.trim().toLowerCase();
    const list = publicCars.filter((car) => {
      if (q) {
        const haystack =
          `${car.sku} ${car.brand} ${car.model} ${car.title} ${car.generation} ${car.color} ${car.trim || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (safeFilters.brands.length > 0 && !safeFilters.brands.includes(car.brand)) {
        return false;
      }
      if (safeFilters.model && car.model !== safeFilters.model) return false;
      if (safeFilters.fuel && car.fuel !== safeFilters.fuel) return false;
      if (safeFilters.bodyType && car.bodyType !== safeFilters.bodyType) return false;
      if (safeFilters.status) {
        if (safeFilters.status === 'in_stock') {
          if (car.status !== 'in_stock' && car.status !== 'reserved') return false;
        } else if (car.status !== safeFilters.status) {
          return false;
        }
      }
      if (safeFilters.drive && car.drive !== safeFilters.drive) return false;
      if (safeFilters.yearMin && car.year < Number(safeFilters.yearMin)) return false;
      if (safeFilters.mileageMax && car.mileage > Number(safeFilters.mileageMax)) return false;
      if (safeFilters.powerMin && car.power < Number(safeFilters.powerMin)) return false;
      if (car.price < safeFilters.priceMin || car.price > safeFilters.priceMax) return false;
      return true;
    });

    const comparator = (a: (typeof list)[number], b: (typeof list)[number]) => {
      const photoDiff = (hasCarPhotos(b) ? 1 : 0) - (hasCarPhotos(a) ? 1 : 0);
      if (photoDiff !== 0) return photoDiff;

      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'year_desc') return b.year - a.year;
      if (sortBy === 'mileage_asc') return a.mileage - b.mileage;
      return 0;
    };

    if (sortBy === 'with_photos') {
      return sortWithPhotosFirst(list);
    }
    return [...list].sort(comparator);
  }, [publicCars, safeFilters, sortBy]);

  const activeFilterTags = useMemo(() => {
    const tags: Array<{ key: string; label: string; clear: () => void }> = [];
    if (safeFilters.search.trim()) {
      tags.push({
        key: 'search',
        label: `Поиск: ${safeFilters.search.trim()}`,
        clear: () => setFilters((f) => ({ ...f, search: '' })),
      });
    }
    for (const b of safeFilters.brands) {
      tags.push({
        key: `brand-${b}`,
        label: b,
        clear: () =>
          setFilters((f) => ({
            ...f,
            brands: f.brands.filter((item) => item !== b),
            model: '',
          })),
      });
    }
    if (safeFilters.model) {
      tags.push({
        key: 'model',
        label: safeFilters.model,
        clear: () => setFilters((f) => ({ ...f, model: '' })),
      });
    }
    if (safeFilters.fuel) {
      tags.push({
        key: 'fuel',
        label: safeFilters.fuel,
        clear: () => setFilters((f) => ({ ...f, fuel: '' })),
      });
    }
    if (safeFilters.bodyType) {
      tags.push({
        key: 'body',
        label: safeFilters.bodyType,
        clear: () => setFilters((f) => ({ ...f, bodyType: '' })),
      });
    }
    if (safeFilters.status) {
      const map: Record<string, string> = {
        in_stock: 'В наличии',
        reserved: 'Бронь',
        order: 'Под заказ',
      };
      tags.push({
        key: 'status',
        label: map[safeFilters.status] || safeFilters.status,
        clear: () => setFilters((f) => ({ ...f, status: '' })),
      });
    }
    if (safeFilters.drive) {
      tags.push({
        key: 'drive',
        label: `${safeFilters.drive} привод`,
        clear: () => setFilters((f) => ({ ...f, drive: '' })),
      });
    }
    if (safeFilters.yearMin) {
      tags.push({
        key: 'year',
        label: `от ${safeFilters.yearMin}`,
        clear: () => setFilters((f) => ({ ...f, yearMin: '' })),
      });
    }
    if (safeFilters.mileageMax) {
      tags.push({
        key: 'mileage',
        label: `до ${safeFilters.mileageMax} км`,
        clear: () => setFilters((f) => ({ ...f, mileageMax: '' })),
      });
    }
    if (safeFilters.powerMin) {
      tags.push({
        key: 'power',
        label: `от ${safeFilters.powerMin} л.с.`,
        clear: () => setFilters((f) => ({ ...f, powerMin: '' })),
      });
    }
    if (safeFilters.priceMin > bounds.minPrice || safeFilters.priceMax < bounds.maxPrice) {
      tags.push({
        key: 'price',
        label: `${formatPrice(safeFilters.priceMin)} — ${formatPrice(safeFilters.priceMax)}`,
        clear: () =>
          setFilters((f) => ({
            ...f,
            priceMin: bounds.minPrice,
            priceMax: bounds.maxPrice,
          })),
      });
    }
    return tags;
  }, [safeFilters, bounds]);

  const headerTitle =
    safeFilters.status === 'in_stock' ? 'В наличии' : 'Автомобили';

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      {/* Шапка каталога */}
      <section className="pt-8 pb-8 sm:pt-12 sm:pb-10 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Каталог' }]} />
            {favorites.length > 0 && (
              <button
                type="button"
                onClick={() => setFavoritesOpen(true)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#111317] underline underline-offset-4 cursor-pointer tabular-nums"
              >
                <Icon name="heart" size={14} filled />
                <span>Сохранённые · {favorites.length}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline gap-3">
                <h1 className="font-display font-extrabold text-[34px] sm:text-[48px] leading-[0.98] tracking-[-0.02em]">
                  {headerTitle}
                </h1>
                <span className="font-display font-medium text-[20px] sm:text-[26px] text-[#5A5F66] tabular-nums">
                  {filteredCars.length}
                </span>
              </div>
              <p className="text-[14px] text-[#5A5F66] tabular-nums">
                В салоне сейчас {inStockCount}{'\u00A0'}авто · одна цена в договоре и проверка вашим экспертом
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => {
                  const active = sortBy === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSortBy(key);
                        trackEvent('filter_used', { filter: 'sort', value: key });
                      }}
                      className={`h-10 px-3.5 rounded-[2px] border text-[13px] cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
                          : 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8] hover:border-[#111317]'
                      }`}
                    >
                      {SORT_LABELS[key]}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:flex items-center gap-1 pl-2 border-l border-[#E3E5E8]">
                <button
                  type="button"
                  aria-label="Сетка"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={`w-10 h-10 rounded-[2px] border inline-flex items-center justify-center cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
                      : 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8] hover:border-[#111317]'
                  }`}
                >
                  <Icon name="grid" size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Список"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`w-10 h-10 rounded-[2px] border inline-flex items-center justify-center cursor-pointer transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
                      : 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8] hover:border-[#111317]'
                  }`}
                >
                  <Icon name="list" size={16} />
                </button>
              </div>
            </div>
          </div>

          {activeFilterTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {activeFilterTags.map((tag) => (
                <Chip key={tag.key} active onClick={tag.clear} className="min-h-[36px] text-[13px]">
                  <span>{tag.label}</span>
                  <Icon name="close" size={14} />
                </Chip>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[36px] px-3 text-[13px] text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 cursor-pointer"
              >
                Сбросить все
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Редакционная сетка: фильтры слева, бесрамочные карточки D справа */}
      <section className="py-10 sm:py-14 min-h-[420px]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-12 text-left">
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-10 items-start">
            <aside className="hidden lg:block sticky top-20 border border-[#E3E5E8] bg-[#FFFFFF] p-5 rounded-none">
              <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#E3E5E8]">
                <span className="inline-flex items-center gap-2 font-display font-bold text-[14px]">
                  <Icon name="filter" size={16} />
                  <span>Фильтры</span>
                </span>
                {activeFilterTags.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[12px] text-[#5A5F66] hover:text-[#111317] underline underline-offset-4 cursor-pointer"
                  >
                    Сбросить
                  </button>
                )}
              </div>

              <CarFilters
                cars={publicCars}
                filters={safeFilters}
                bounds={bounds}
                onChange={setFilters}
                onReset={handleReset}
                hideBottomActions
              />
            </aside>

            <div className="min-w-0 space-y-12">
              {isCatalogLoading ? (
                <CatalogSkeletonGrid />
              ) : filteredCars.length === 0 ? (
                <div className="border border-[#E3E5E8] bg-[#FFFFFF] p-6 sm:p-8 max-w-2xl space-y-6 rounded-none">
                  <div className="space-y-2">
                    <h2 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight">
                      По этим параметрам машин сейчас нет
                    </h2>
                    <p className="text-[15px] text-[#5A5F66]">
                      Сбросьте фильтры или оставьте заявку — сообщим в WhatsApp или Telegram при новом поступлении.
                    </p>
                  </div>
                  <div>
                    <Button variant="secondary" onClick={handleReset}>
                      Сбросить фильтры
                    </Button>
                  </div>
                  <div className="pt-4 border-t border-[#E3E5E8]">
                    <LeadForm
                      type="request"
                      defaultInterest="Запрос из пустого каталога"
                      submitLabel="Отправить запрос на подбор"
                      showWishField
                      showBudgetField
                      showNotifyChannels
                    />
                  </div>
                </div>
              ) : viewMode === 'list' ? (
                <div className="space-y-10">
                  {filteredCars.map((car, index) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      eager={index < 3}
                      variant="list"
                      surface="light"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-10">
                  {filteredCars.map((car, index) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      eager={index < 3}
                      surface="light"
                    />
                  ))}
                </div>
              )}

              <ManagerBlock surface="light" />
            </div>
          </div>
        </div>
      </section>

      {/* Плавающая pill-кнопка «Фильтры» на мобильном экране только в каталоге */}
      <div className="lg:hidden fixed bottom-5 right-4 z-30 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="h-12 px-5 rounded-full bg-[#0A0A0B] text-[#FFFFFF] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center gap-2 cursor-pointer"
        >
          <Icon name="filter" size={16} />
          <span>
            Фильтры{activeFilterTags.length > 0 ? ` (${activeFilterTags.length})` : ''}
          </span>
        </button>
      </div>

      {/* Мобильная шторка фильтров с кнопкой «Показать M авто» */}
      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Фильтры"
        subtitle={`Найдено: ${filteredCars.length}\u00A0авто`}
        footer={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={handleReset} className="shrink-0">
              Сбросить
            </Button>
            <Button variant="primary" fullWidth onClick={() => setFiltersOpen(false)}>
              Показать {filteredCars.length}{'\u00A0'}авто
            </Button>
          </div>
        }
      >
        <CarFilters
          cars={publicCars}
          filters={safeFilters}
          bounds={bounds}
          onChange={setFilters}
          onReset={handleReset}
          hideBottomActions
        />
      </Sheet>
    </div>
  );
};
