import React, { useMemo } from 'react';
import { Car } from '../types/car';
import { trackEvent } from '../utils/analytics';
import { formatNumber } from '../utils/format';
import { Button, Chip, RangeField } from './ui/UiKit';

export interface FilterState {
  search: string;
  brands: string[];
  model: string;
  fuel: string;
  bodyType: string;
  status: string;
  drive: string;
  yearMin: string;
  mileageMax: string;
  powerMin: string;
  priceMin: number;
  priceMax: number;
}

interface CarFiltersProps {
  cars: Car[];
  filters: FilterState;
  bounds: { minPrice: number; maxPrice: number };
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onApply?: () => void;
  hideBottomActions?: boolean;
}

export const CarFilters: React.FC<CarFiltersProps> = ({
  cars,
  filters,
  bounds,
  onChange,
  onReset,
  onApply,
  hideBottomActions = false,
}) => {
  const emitChange = (next: FilterState, key: string) => {
    trackEvent('filter_used', { filter: key });
    onChange(next);
  };

  const statusFiltered = useMemo(
    () => (filters.status ? cars.filter((c) => c.status === filters.status) : cars),
    [cars, filters.status]
  );

  const histogramBuckets = useMemo(() => {
    const count = 14;
    const buckets = new Array(count).fill(0);
    const span = Math.max(1, bounds.maxPrice - bounds.minPrice);
    for (const c of statusFiltered) {
      const idx = Math.min(
        count - 1,
        Math.max(0, Math.floor(((c.price - bounds.minPrice) / span) * count))
      );
      buckets[idx] += 1;
    }
    return buckets;
  }, [statusFiltered, bounds]);

  const fuelOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of statusFiltered) {
      if (c.fuel) counts.set(c.fuel, (counts.get(c.fuel) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .map(([value, n]) => ({ value, count: n }));
  }, [statusFiltered]);

  const brandOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of statusFiltered) {
      counts.set(c.brand, (counts.get(c.brand) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .sort(([a], [b]) => a.localeCompare(b, 'ru'))
      .map(([brand, count]) => ({
        value: brand,
        count,
        models: Array.from(
          new Set(statusFiltered.filter((c) => c.brand === brand).map((c) => c.model))
        )
          .sort((a, b) => a.localeCompare(b, 'ru'))
          .map((m) => ({
            value: m,
            count: statusFiltered.filter((c) => c.brand === brand && c.model === m).length,
          }))
          .filter((m) => m.count > 0),
      }));
  }, [statusFiltered]);

  const brandScoped = useMemo(
    () =>
      filters.brands.length > 0
        ? statusFiltered.filter((c) => filters.brands.includes(c.brand))
        : statusFiltered,
    [statusFiltered, filters.brands]
  );

  const bodyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of brandScoped) {
      counts.set(c.bodyType, (counts.get(c.bodyType) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .sort(([a], [b]) => a.localeCompare(b, 'ru'))
      .map(([value, count]) => ({ value, count }));
  }, [brandScoped]);

  const driveOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of brandScoped) {
      counts.set(c.drive, (counts.get(c.drive) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .map(([value, count]) => ({ value, count }));
  }, [brandScoped]);

  const yearOptions = useMemo(() => {
    return Array.from(new Set(brandScoped.map((c) => c.year)))
      .sort((a, b) => b - a)
      .slice(0, 5)
      .map((y) => ({ value: String(y), label: `от ${y}` }));
  }, [brandScoped]);

  const statusOptions = useMemo(
    () =>
      [
        { value: '', label: 'Все', count: cars.length },
        { value: 'in_stock', label: 'В наличии', count: cars.filter((c) => c.status === 'in_stock').length },
        { value: 'reserved', label: 'Бронь', count: cars.filter((c) => c.status === 'reserved').length },
        { value: 'order', label: 'Под заказ', count: cars.filter((c) => c.status === 'order').length },
      ].filter((s) => s.value === '' || s.count > 0),
    [cars]
  );

  const toggleBrand = (brand: string) => {
    const exists = filters.brands.includes(brand);
    const nextBrands = exists
      ? filters.brands.filter((b) => b !== brand)
      : [...filters.brands, brand];
    emitChange({ ...filters, brands: nextBrands, model: '' }, 'brand');
  };

  const handlePriceInput = (kind: 'min' | 'max', rawValue: string) => {
    const digits = rawValue.replace(/\D/g, '');
    if (!digits) {
      emitChange(
        {
          ...filters,
          priceMin: kind === 'min' ? bounds.minPrice : filters.priceMin,
          priceMax: kind === 'max' ? bounds.maxPrice : filters.priceMax,
        },
        'price'
      );
      return;
    }
    const num = Number(digits);
    if (!Number.isFinite(num)) return;
    if (kind === 'min') {
      const clamped = Math.max(bounds.minPrice, Math.min(num, filters.priceMax));
      emitChange({ ...filters, priceMin: clamped }, 'price');
    } else {
      const clamped = Math.min(bounds.maxPrice, Math.max(num, filters.priceMin));
      emitChange({ ...filters, priceMax: clamped }, 'price');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <label htmlFor="catalog-search" className="block text-[13px] text-[#5A5F66] mb-2">
          Поиск
        </label>
        <input
          id="catalog-search"
          type="search"
          value={filters.search}
          onChange={(e) => emitChange({ ...filters, search: e.target.value }, 'search')}
          placeholder="Марка, модель, арт."
          className="w-full h-11 px-3.5 text-[14px] rounded-[2px] bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] placeholder:text-[#9AA0A6] focus:outline-none focus:border-[#111317]"
        />
      </div>

      {statusOptions.length > 1 && (
        <div>
          <p className="text-[13px] text-[#5A5F66] mb-2">Наличие</p>
          <div className="flex flex-wrap gap-1.5">
            {statusOptions.map((st) => (
              <Chip
                key={st.value || 'all'}
                active={filters.status === st.value}
                className="min-h-[36px] px-3 text-[13px]"
                onClick={() => emitChange({ ...filters, status: st.value }, 'status')}
              >
                <span>{st.label}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}

      {fuelOptions.length > 0 && (
        <div>
          <p className="text-[13px] text-[#5A5F66] mb-2">Двигатель</p>
          <div className="flex flex-wrap gap-1.5">
            {fuelOptions.map((f) => (
              <Chip
                key={f.value}
                active={filters.fuel === f.value}
                className="min-h-[36px] px-3 text-[13px]"
                onClick={() =>
                  emitChange(
                    { ...filters, fuel: filters.fuel === f.value ? '' : f.value },
                    'fuel'
                  )
                }
              >
                <span>{f.value}</span>
                <span className="tabular-nums opacity-65">{f.count}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <RangeField
          label="Цена"
          minBound={bounds.minPrice}
          maxBound={bounds.maxPrice}
          step={500_000}
          minVal={filters.priceMin}
          maxVal={filters.priceMax}
          histogramBuckets={histogramBuckets}
          onChange={(priceMin, priceMax) =>
            emitChange({ ...filters, priceMin, priceMax }, 'price')
          }
        />
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-[#5A5F66] pointer-events-none">
              от
            </span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Цена от"
              value={formatNumber(filters.priceMin)}
              onChange={(e) => handlePriceInput('min', e.target.value)}
              className="w-full h-10 pl-8 pr-2.5 text-[13px] tabular-nums rounded-[2px] bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] focus:outline-none focus:border-[#111317]"
            />
          </div>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-[#5A5F66] pointer-events-none">
              до
            </span>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Цена до"
              value={formatNumber(filters.priceMax)}
              onChange={(e) => handlePriceInput('max', e.target.value)}
              className="w-full h-10 pl-8 pr-2.5 text-[13px] tabular-nums rounded-[2px] bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] focus:outline-none focus:border-[#111317]"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[13px] text-[#5A5F66]">Марка</p>
          {filters.brands.length > 0 && (
            <button
              type="button"
              onClick={() => emitChange({ ...filters, brands: [], model: '' }, 'brand')}
              className="text-[12px] text-[#5A5F66] hover:text-[#111317] underline underline-offset-4 cursor-pointer"
            >
              Сбросить
            </button>
          )}
        </div>
        <div className="space-y-1">
          {brandOptions.map((b) => {
            const checked = filters.brands.includes(b.value);
            return (
              <div key={b.value} className="space-y-1">
                <label className="min-h-[36px] flex items-center justify-between gap-2 text-[14px] cursor-pointer select-none">
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBrand(b.value)}
                      className="w-4 h-4 accent-[#0A0A0B] rounded-[2px] border border-[#E3E5E8] cursor-pointer shrink-0"
                    />
                    <span className={`truncate ${checked ? 'font-medium text-[#111317]' : 'text-[#111317]'}`}>
                      {b.value}
                    </span>
                  </span>
                  <span className="text-[13px] text-[#5A5F66] tabular-nums shrink-0">
                    {b.count}
                  </span>
                </label>

                {checked && b.models.length > 0 && (
                  <div className="pl-6 pb-1.5 flex flex-wrap gap-1.5">
                    {b.models.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() =>
                          emitChange(
                            { ...filters, model: filters.model === m.value ? '' : m.value },
                            'model'
                          )
                        }
                        className={`px-2.5 py-1 rounded-[2px] text-[12px] border cursor-pointer transition-colors ${
                          filters.model === m.value
                            ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
                            : 'bg-[#FFFFFF] text-[#5A5F66] border-[#E3E5E8] hover:border-[#111317] hover:text-[#111317]'
                        }`}
                      >
                        {m.value} · {m.count}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {bodyOptions.length > 0 && (
        <div>
          <p className="text-[13px] text-[#5A5F66] mb-2">Кузов</p>
          <div className="flex flex-wrap gap-1.5">
            {bodyOptions.map((b) => (
              <Chip
                key={b.value}
                active={filters.bodyType === b.value}
                className="min-h-[36px] px-3 text-[13px]"
                onClick={() =>
                  emitChange(
                    { ...filters, bodyType: filters.bodyType === b.value ? '' : b.value },
                    'bodyType'
                  )
                }
              >
                <span>{b.value}</span>
                <span className="tabular-nums opacity-65">{b.count}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}

      {driveOptions.length > 1 && (
        <div>
          <p className="text-[13px] text-[#5A5F66] mb-2">Привод</p>
          <div className="flex flex-wrap gap-1.5">
            {driveOptions.map((dr) => (
              <Chip
                key={dr.value}
                active={filters.drive === dr.value}
                className="min-h-[36px] px-3 text-[13px]"
                onClick={() =>
                  emitChange(
                    { ...filters, drive: filters.drive === dr.value ? '' : dr.value },
                    'drive'
                  )
                }
              >
                <span>{dr.value}</span>
                <span className="tabular-nums opacity-65">{dr.count}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}

      {yearOptions.length > 1 && (
        <div>
          <p className="text-[13px] text-[#5A5F66] mb-2">Год выпуска</p>
          <div className="flex flex-wrap gap-1.5">
            {yearOptions.map((y) => (
              <Chip
                key={y.value}
                active={filters.yearMin === y.value}
                className="min-h-[36px] px-3 text-[13px]"
                onClick={() =>
                  emitChange(
                    { ...filters, yearMin: filters.yearMin === y.value ? '' : y.value },
                    'yearMin'
                  )
                }
              >
                {y.label}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-mileage-max" className="block text-[12px] text-[#5A5F66] mb-1">
            Пробег до, км
          </label>
          <input
            id="filter-mileage-max"
            type="number"
            min={0}
            step={5000}
            placeholder="Любой"
            value={filters.mileageMax}
            onChange={(e) => emitChange({ ...filters, mileageMax: e.target.value }, 'mileage')}
            className="w-full h-10 px-3 text-[13px] tabular-nums rounded-[2px] bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] focus:outline-none focus:border-[#111317]"
          />
        </div>
        <div>
          <label htmlFor="filter-power-min" className="block text-[12px] text-[#5A5F66] mb-1">
            От, л.с.
          </label>
          <input
            id="filter-power-min"
            type="number"
            min={0}
            step={50}
            placeholder="Любая"
            value={filters.powerMin}
            onChange={(e) => emitChange({ ...filters, powerMin: e.target.value }, 'power')}
            className="w-full h-10 px-3 text-[13px] tabular-nums rounded-[2px] bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] focus:outline-none focus:border-[#111317]"
          />
        </div>
      </div>

      {!hideBottomActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#E3E5E8]">
          <Button variant="secondary" onClick={onReset} className="min-h-[44px] px-4 text-[12px]">
            Сбросить
          </Button>
          {onApply && (
            <Button variant="primary" onClick={onApply} className="min-h-[44px] px-5 text-[12px]">
              Применить
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
