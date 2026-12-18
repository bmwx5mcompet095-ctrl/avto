import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { CarCard } from '../components/CarCard';
import { CarPhotoPlaceholder } from '../components/CarPhotoPlaceholder';
import { DualRangeSlider } from '../components/DualRangeSlider';
import { FaqAccordion } from '../components/FaqAccordion';
import { Icon } from '../components/Icon';
import { LeadForm } from '../components/LeadForm';
import { MAP_COORDS, MAP_LINKS, SITE_CONFIG, getUpcomingMoscowSlots, isDataFilled } from '../data/config';
import { ABOUT_DATA } from '../data/about';
import { CarCardSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import { trackEvent } from '../utils/analytics';
import {
  buildCarWhatsAppText,
  buildWhatsAppUrl,
  darkenHex,
  formatPrice,
  getCarTint,
  getCarUrl,
  hasRealCarPhotos,
  hexToRgba,
  sortWithPhotosFirst,
} from '../utils/format';
import { usePageSeo } from '../utils/seo';

type BudgetPresetId = '' | 'under_15' | '15_25' | 'over_25';

const BUDGET_PRESETS: Array<{
  id: Exclude<BudgetPresetId, ''>;
  label: string;
  min: number;
  max: number;
}> = [
  { id: 'under_15', label: 'до\u00A015\u00A0млн', min: 0, max: 15_000_000 },
  { id: '15_25', label: '15–25\u00A0млн', min: 15_000_001, max: 25_000_000 },
  { id: 'over_25', label: 'от\u00A025\u00A0млн', min: 25_000_001, max: Number.MAX_SAFE_INTEGER },
];

export const HomePage: React.FC = () => {
  const {
    publicCars,
    inStockCars,
    inStockCount,
    siteSettings,
    isCatalogLoading,
    viewedCars,
    openLeadModal,
    setHeroHeaderTone,
  } = useApp();

  usePageSeo({
    title: `${SITE_CONFIG.brandName} — Премиальные авто с проверкой вашим экспертом и одной ценой`,
    description:
      'Премиальные автомобили с пробегом и под заказ от 10 до 40 млн ₽ в Москве. Проверка вашим независимым экспертом и одна цена в договоре как на сайте.',
    image: SITE_CONFIG.heroImage,
    canonicalPath: '/',
  });

  // В hero ставим только машины с реальными фото (никаких заглушек)
  const heroCars = useMemo(() => {
    const featuredReal = inStockCars.filter((c) => c.featured && hasRealCarPhotos(c));
    if (featuredReal.length > 0) return featuredReal.slice(0, 3);
    return sortWithPhotosFirst(inStockCars)
      .filter((c) => hasRealCarPhotos(c))
      .slice(0, 3);
  }, [inStockCars]);

  useEffect(() => {
    heroCars.forEach((car) => {
      const src = car.heroPhoto || car.cutout || car.photos[0]?.src;
      if (!src) return;
      const img = new Image();
      img.src = src;
    });
  }, [heroCars]);

  const [heroIdx, setHeroIdx] = useState(0);
  const [heroBroken, setHeroBroken] = useState<Record<string, boolean>>({});
  const heroTouchStartX = useRef<number | null>(null);

  const safeHeroIdx = heroCars.length > 0 ? heroIdx % heroCars.length : 0;
  const activeHeroCar = heroCars[safeHeroIdx];
  const activeTint = getCarTint(activeHeroCar);
  const activeTintDark = darkenHex(activeTint, 0.4);
  const heroMode = activeHeroCar?.heroMode || 'photo';
  const isStudioMode = heroMode === 'studio';

  useEffect(() => {
    if (!activeHeroCar) {
      setHeroHeaderTone('light');
      return;
    }
    setHeroHeaderTone(
      isStudioMode ? 'light' : activeHeroCar.heroTone || 'dark'
    );
    return () => setHeroHeaderTone('light');
  }, [activeHeroCar, isStudioMode, setHeroHeaderTone]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const upcomingSlots = useMemo(
    () => getUpcomingMoscowSlots(SITE_CONFIG.slots, nowMs),
    [nowMs]
  );
  const nextSlot = upcomingSlots[0];

  // Быстрый подбор — считает по точному массиву inStockCars
  const priceBounds = useMemo(() => {
    if (inStockCars.length === 0) return { min: 5_000_000, max: 45_000_000 };
    const prices = inStockCars.map((c) => c.price);
    const min = Math.floor(Math.min(...prices) / 500_000) * 500_000;
    const max = Math.ceil(Math.max(...prices) / 500_000) * 500_000;
    return { min, max };
  }, [inStockCars]);

  const [selBrand, setSelBrand] = useState('');
  const [selModel, setSelModel] = useState('');
  const [budgetPreset, setBudgetPreset] = useState<BudgetPresetId>('');
  const [customBudgetOpen, setCustomBudgetOpen] = useState(false);
  const [customMinPrice, setCustomMinPrice] = useState(priceBounds.min);
  const [customMaxPrice, setCustomMaxPrice] = useState(priceBounds.max);

  const effectiveCustomMin = Math.max(
    priceBounds.min,
    Math.min(customMinPrice, priceBounds.max)
  );
  const effectiveCustomMax = Math.min(
    priceBounds.max,
    Math.max(customMaxPrice, effectiveCustomMin)
  );

  const activeRange = useMemo(() => {
    if (budgetPreset) {
      const preset = BUDGET_PRESETS.find((p) => p.id === budgetPreset);
      if (preset) return { min: preset.min, max: preset.max };
    }
    if (customBudgetOpen) {
      return { min: effectiveCustomMin, max: effectiveCustomMax };
    }
    return { min: 0, max: Number.MAX_SAFE_INTEGER };
  }, [budgetPreset, customBudgetOpen, effectiveCustomMin, effectiveCustomMax]);

  const brandChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of inStockCars) {
      counts.set(c.brand, (counts.get(c.brand) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .sort((a, b) => a[0].localeCompare(b[0], 'ru'))
      .map(([brand, count]) => ({ brand, count }));
  }, [inStockCars]);

  const modelChips = useMemo(() => {
    if (!selBrand) return [];
    const counts = new Map<string, number>();
    for (const c of inStockCars) {
      if (c.brand === selBrand) {
        counts.set(c.model, (counts.get(c.model) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .filter(([, n]) => n > 0)
      .sort((a, b) => a[0].localeCompare(b[0], 'ru'))
      .map(([model, count]) => ({ model, count }));
  }, [inStockCars, selBrand]);

  const scopedCarsByModel = useMemo(
    () =>
      inStockCars.filter((c) => {
        if (selBrand && c.brand !== selBrand) return false;
        if (selModel && c.model !== selModel) return false;
        return true;
      }),
    [inStockCars, selBrand, selModel]
  );

  const budgetPresetsWithCounts = useMemo(
    () =>
      BUDGET_PRESETS.map((preset) => ({
        ...preset,
        count: scopedCarsByModel.filter(
          (c) => c.price >= preset.min && c.price <= preset.max
        ).length,
      })).filter((p) => p.count > 0),
    [scopedCarsByModel]
  );

  const histogramBuckets = useMemo(() => {
    const bucketCount = 14;
    const buckets = new Array<number>(bucketCount).fill(0);
    const span = Math.max(1, priceBounds.max - priceBounds.min);
    for (const c of scopedCarsByModel) {
      const idx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor(((c.price - priceBounds.min) / span) * bucketCount))
      );
      buckets[idx] += 1;
    }
    return buckets;
  }, [scopedCarsByModel, priceBounds]);

  const matchingCarsCount = useMemo(
    () =>
      scopedCarsByModel.filter(
        (c) => c.price >= activeRange.min && c.price <= activeRange.max
      ).length,
    [scopedCarsByModel, activeRange]
  );

  const catalogTargetUrl = useMemo(() => {
    const sp = new URLSearchParams();
    sp.set('status', 'in_stock');
    if (selBrand) sp.set('brand', selBrand);
    if (selModel) sp.set('model', selModel);
    if (budgetPreset || customBudgetOpen) {
      if (activeRange.min > 0 && activeRange.min > priceBounds.min) {
        sp.set('priceMin', String(activeRange.min));
      }
      if (activeRange.max < priceBounds.max) {
        sp.set('priceMax', String(activeRange.max));
      }
    }
    return `/catalog?${sp.toString()}`;
  }, [selBrand, selModel, budgetPreset, customBudgetOpen, activeRange, priceBounds]);

  const selectedCars = useMemo(
    () => sortWithPhotosFirst(inStockCars).slice(0, 6),
    [inStockCars]
  );

  const orderCount = useMemo(
    () => publicCars.filter((c) => c.status === 'order').length,
    [publicCars]
  );

  const enabledServices = useMemo(() => {
    const items: Array<{ key: string; title: string; text: string; to: string }> = [];
    if (SITE_CONFIG.services.sales) {
      items.push({
        key: 'sales',
        title: 'Автомобили с пробегом',
        text: `В наличии ${inStockCount}\u00A0авто с открытой ценой договора и правом осмотра у вашего эксперта.`,
        to: '/catalog?status=in_stock',
      });
    }
    if (SITE_CONFIG.services.selection) {
      items.push({
        key: 'selection',
        title: 'Независимая экспертиза до сделки',
        text: `Выделяем подъёмник, бестеневой свет и OBD-II на ${SITE_CONFIG.expertSlotMinutes}\u00A0минут без сопровождения менеджера.`,
        to: '/ekspertiza',
      });
    }
    if (SITE_CONFIG.services.customOrder) {
      items.push({
        key: 'customOrder',
        title: 'Поставка под заказ',
        text: `Подбор и доставка с фиксированной сметой, пошлиной, утильсбором и комиссией ${SITE_CONFIG.commissionPercent}% (${orderCount}\u00A0предложений).`,
        to: '/pod-zakaz',
      });
    }
    if (SITE_CONFIG.services.tradeIn) {
      items.push({
        key: 'tradeIn',
        title: 'Трейд-ин',
        text: 'Зачёт стоимости вашего автомобиля в цену сделки по договору.',
        to: '/trade-in',
      });
    }
    if (SITE_CONFIG.services.commission) {
      items.push({
        key: 'commission',
        title: 'Комиссионная продажа',
        text: `Размещение, проверка и продажа автомобиля через салон за ${SITE_CONFIG.commissionPercent}% от суммы сделки.`,
        to: '/trade-in',
      });
    }
    items.push({
      key: 'credit',
      title: 'Автокредит по прямой формуле',
      text: 'Расчёт ежемесячного платежа без обязательных страховок и надбавок к цене автомобиля.',
      to: '/kredit',
    });
    return items;
  }, [inStockCount, orderCount]);

  const mosaicPhotos = ABOUT_DATA.salonPhotos;
  const rulesMainPhoto = mosaicPhotos[2] || mosaicPhotos[0];
  const rulesDetailPhoto = heroCars[0]?.photos[2]?.src || mosaicPhotos[3]?.src;
  const aboutPhotos = mosaicPhotos.slice(0, 3);

  const isHeroDarkText = !isStudioMode && activeHeroCar?.heroTone === 'dark';

  return (
    <div className="bg-[#FFFFFF] text-[#111317]">
      {/* 1. HERO: A (Macan GTS полноэкранное фото) и B (Range Rover SV студийный экран) */}
      <section
        aria-label="Главный экран"
        onTouchStart={(e) => {
          heroTouchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (heroTouchStartX.current === null || heroCars.length < 2) return;
          const diff = e.changedTouches[0].clientX - heroTouchStartX.current;
          heroTouchStartX.current = null;
          if (Math.abs(diff) > 40) {
            setHeroIdx((p) =>
              diff < 0
                ? (p + 1) % heroCars.length
                : (p - 1 + heroCars.length) % heroCars.length
            );
          }
        }}
        style={
          isStudioMode
            ? {
                backgroundColor: '#E7E6E3',
                backgroundImage: `linear-gradient(180deg, ${hexToRgba(activeTint, 0.14)} 0%, ${hexToRgba(activeTint, 0.14)} 100%)`,
              }
            : { backgroundColor: '#E7E6E3' }
        }
        className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden transition-colors duration-[400ms]"
      >
        {/* РЕЖИМ А: полноэкранное фото с медленным zoom 1.00 -> 1.04 за 12s */}
        {!isStudioMode && (
          <div className="absolute inset-0 z-0 overflow-hidden bg-[#111317]">
            {heroCars.map((slideCar, idx) => {
              const isCurrent = idx === safeHeroIdx;
              const photoUrl = slideCar.heroPhoto || slideCar.photos[0]?.src;
              const focus = slideCar.heroFocus || { x: 50, y: 62 };
              const slideIsDark = slideCar.heroTone === 'dark';

              return (
                <div
                  key={slideCar.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 transition-opacity duration-[400ms] ${
                    isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {photoUrl && !heroBroken[slideCar.id] ? (
                    <img
                      key={isCurrent ? `zoom-${slideCar.id}-${safeHeroIdx}` : slideCar.id}
                      src={photoUrl}
                      alt={`${slideCar.title}, ${slideCar.year}`}
                      loading="eager"
                      decoding="async"
                      onError={() =>
                        setHeroBroken((prev) => ({ ...prev, [slideCar.id]: true }))
                      }
                      style={{ objectPosition: `${focus.x}% ${focus.y}%` }}
                      className={`w-full h-full object-cover ${isCurrent ? 'pm-hero-zoom' : ''}`}
                    />
                  ) : (
                    <CarPhotoPlaceholder
                      brand={slideCar.brand}
                      model={slideCar.model}
                      tint={getCarTint(slideCar)}
                      surface="light"
                    />
                  )}

                  {/* Подложка в верхней трети только для тёмных/контрастных фото чтобы заголовок читался >= 4.5:1 */}
                  {slideIsDark && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-[#0A0A0B]/75 via-[#0A0A0B]/35 to-transparent pointer-events-none"
                    />
                  )}

                  {/* Аккуратное притемнение только в самом низу под плашку 3 фактов */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[28%] bg-gradient-to-t from-[#0A0A0B]/65 via-[#0A0A0B]/20 to-transparent pointer-events-none"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* РЕЖИМ B (Range Rover SV): 5 тонких вертикальных белых линий 50% + гигантское призрачное слово */}
        {isStudioMode && activeHeroCar && (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 z-0 pointer-events-none grid grid-cols-6 max-w-[1360px] mx-auto"
            >
              <div className="border-r border-[#FFFFFF]/50" />
              <div className="border-r border-[#FFFFFF]/50" />
              <div className="border-r border-[#FFFFFF]/50" />
              <div className="border-r border-[#FFFFFF]/50" />
              <div className="border-r border-[#FFFFFF]/50" />
              <div />
            </div>

            <span
              aria-hidden="true"
              className="absolute top-[14%] left-1/2 -translate-x-1/2 z-0 font-display font-extrabold uppercase text-[34vw] leading-none tracking-[-0.04em] text-[#FFFFFF]/60 whitespace-nowrap select-none pointer-events-none"
            >
              {activeHeroCar.brand}
            </span>
          </>
        )}

        {/* Верхний заголовок (в чистом верхнем пространстве 35% экрана) */}
        {activeHeroCar && (
          <div className="relative z-10 max-w-[1360px] w-full mx-auto px-4 md:px-8 pt-20 sm:pt-24 flex flex-col items-center text-center">
            <h1
              className={`font-display text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.2em] mb-2 ${
                isHeroDarkText ? 'text-[#FFFFFF]/80' : 'text-[#5A5F66]'
              }`}
            >
              Премиальные авто с пробегом в Москве
            </h1>

            {isStudioMode ? (
              <div className="inline-flex flex-col items-center gap-2">
                <p
                  style={{ color: activeTintDark }}
                  className="font-display font-extrabold uppercase text-[40px] sm:text-[58px] lg:text-[70px] leading-[0.95] tracking-[-0.02em]"
                >
                  {activeHeroCar.brand} {activeHeroCar.model}
                </p>
                {activeHeroCar.generation && (
                  <span
                    style={{ backgroundColor: activeTintDark }}
                    className="px-3 py-1 text-[#FFFFFF] font-display font-bold text-[13px] tracking-[0.12em] uppercase"
                  >
                    {activeHeroCar.generation}
                  </span>
                )}
              </div>
            ) : (
              <>
                <p
                  className={`font-display font-medium text-[38px] sm:text-[54px] lg:text-[66px] leading-[1.05] tracking-[0.06em] ${
                    isHeroDarkText ? 'text-[#FFFFFF]' : 'text-[#111317]'
                  }`}
                >
                  {activeHeroCar.brand} {activeHeroCar.model}
                </p>
                <p
                  className={`mt-2 font-display text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.24em] ${
                    isHeroDarkText ? 'text-[#FFFFFF]/85' : 'text-[#111317]/75'
                  }`}
                >
                  {activeHeroCar.trim || activeHeroCar.generation}
                </p>
              </>
            )}
          </div>
        )}

        {/* Центр для режима B (studio cutout / контурная заглушка) */}
        {isStudioMode && activeHeroCar && (
          <div className="relative z-10 max-w-4xl w-full mx-auto px-4 my-auto flex items-center justify-center py-4">
            {activeHeroCar.cutout && !heroBroken[activeHeroCar.id] ? (
              <img
                src={activeHeroCar.cutout}
                alt={activeHeroCar.title}
                onError={() =>
                  setHeroBroken((prev) => ({ ...prev, [activeHeroCar.id]: true }))
                }
                className="w-full max-h-[42svh] object-contain drop-shadow-[0_24px_30px_rgba(10,10,11,0.22)]"
              />
            ) : (
              <div className="w-full max-w-xl aspect-[16/9]">
                <CarPhotoPlaceholder
                  brand={activeHeroCar.brand}
                  model={activeHeroCar.model}
                  label="Фото готовится"
                  tint={activeTint}
                  surface="light"
                />
              </div>
            )}
          </div>
        )}

        {/* Нижняя часть Hero: 3 линии-индикатора, белая кнопка 6px и 3 равных блока фактов высотой 56px */}
        {activeHeroCar && (
          <div className="relative z-10 max-w-[1360px] w-full mx-auto px-4 md:px-8 pb-6 sm:pb-8 mt-auto flex flex-col items-center gap-5">
            {heroCars.length > 1 && (
              <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Выбор автомобиля на первом экране">
                {heroCars.map((slideCar, idx) => {
                  const active = idx === safeHeroIdx;
                  return (
                    <button
                      key={slideCar.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Показать ${slideCar.title}`}
                      onClick={() => setHeroIdx(idx)}
                      className={`h-[2px] cursor-pointer transition-all duration-300 ${
                        active ? 'w-10 bg-[#FFFFFF]' : 'w-6 bg-[#FFFFFF]/45 hover:bg-[#FFFFFF]/75'
                      }`}
                    />
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                openLeadModal({
                  type: 'booking',
                  title: 'Записаться на осмотр',
                  subtitle: `${activeHeroCar.title}, арт. ${activeHeroCar.sku}`,
                  slot: nextSlot?.fullLabel,
                  car: activeHeroCar,
                })
              }
              className="h-12 px-7 rounded-[6px] bg-[#FFFFFF] text-[#111317] hover:bg-[#E7E6E3] font-display text-[14px] font-semibold shadow-[0_8px_24px_rgba(10,10,11,0.18)] inline-flex items-center justify-center cursor-pointer transition-colors duration-200 whitespace-nowrap"
            >
              Записаться на осмотр
            </button>

            <div className="w-full max-w-4xl grid grid-cols-3 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  openLeadModal({
                    type: 'booking',
                    title: 'Записаться на осмотр',
                    subtitle: `${activeHeroCar.title}, арт. ${activeHeroCar.sku}`,
                    slot: nextSlot?.fullLabel,
                    car: activeHeroCar,
                  })
                }
                style={{ backgroundColor: activeTintDark }}
                className="min-h-[56px] px-2 sm:px-4 text-[#FFFFFF] text-[11px] sm:text-[12px] font-semibold leading-tight text-center flex items-center justify-center cursor-pointer transition-opacity duration-200 hover:opacity-90 tabular-nums"
              >
                {formatPrice(activeHeroCar.price)} · цена в договоре
              </button>

              <button
                type="button"
                onClick={() =>
                  openLeadModal({
                    type: 'booking',
                    title: 'Осмотр с вашим экспертом',
                    subtitle: `${activeHeroCar.title}, арт. ${activeHeroCar.sku}`,
                    slot: nextSlot?.fullLabel,
                    withExpert: 'own',
                    car: activeHeroCar,
                  })
                }
                className={`min-h-[56px] px-2 sm:px-4 border text-[11px] sm:text-[12px] font-semibold leading-tight text-center flex items-center justify-center cursor-pointer transition-colors duration-200 ${
                  isStudioMode
                    ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                    : 'border-[#FFFFFF] text-[#FFFFFF] bg-[#0A0A0B]/30 hover:bg-[#FFFFFF] hover:text-[#111317]'
                }`}
              >
                Ваш эксперт на осмотре
              </button>

              <button
                type="button"
                onClick={() =>
                  openLeadModal({
                    type: 'booking',
                    title: 'Выбрать окно осмотра',
                    subtitle: `${activeHeroCar.title}, арт. ${activeHeroCar.sku}`,
                    slot: nextSlot?.fullLabel,
                    car: activeHeroCar,
                  })
                }
                className={`min-h-[56px] px-2 sm:px-4 border text-[11px] sm:text-[12px] font-semibold leading-tight text-center flex items-center justify-center cursor-pointer transition-colors duration-200 tabular-nums ${
                  isStudioMode
                    ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                    : 'border-[#FFFFFF] text-[#FFFFFF] bg-[#0A0A0B]/30 hover:bg-[#FFFFFF] hover:text-[#111317]'
                }`}
              >
                {nextSlot ? `Осмотр: ${nextSlot.fullLabel}` : 'Окно осмотра'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. ПРАВИЛА (мозаика ilusso: gap-0, 0px радиусы, огромные тяжёлые заголовки + узкий 13px текст + чёрный блок) */}
      <section aria-label="Правила сделки" className="bg-[#FFFFFF] text-[#111317]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-0 text-left">
          {/* Ряд 1 слева: «Проверьте у своего эксперта.» + 13px текст + ссылка */}
          <div className="lg:col-span-5 p-6 sm:p-12 lg:p-16 flex flex-col justify-between gap-8 bg-[#FFFFFF]">
            <div className="space-y-6">
              <h2 className="font-display font-extrabold text-[44px] sm:text-[56px] lg:text-[68px] leading-[0.95] tracking-[-0.02em] text-[#111317]">
                Проверьте
                <br />
                у своего
                <br />
                эксперта.
              </h2>
              <p className="text-[13px] sm:text-[14px] leading-[1.45] text-[#5A5F66] max-w-[34ch]">
                Приезжайте со своим автоэкспертом или выберите независимого диагноста в записи. Выделяем подъёмник, освещение и доступ к OBD-II на {SITE_CONFIG.expertSlotMinutes}{'\u00A0'}минут без менеджера.
              </p>
            </div>
            <div>
              <Link
                to="/ekspertiza"
                className="text-[13px] font-semibold text-[#111317] underline underline-offset-4 hover:text-[#5A5F66]"
              >
                Как проходит проверка
              </Link>
            </div>
          </div>

          {/* Ряд 1 справа / Ряд 2: полноширинное фото 4:3 без скругления */}
          {mosaicPhotos[0] && (
            <div className="lg:col-span-7 aspect-[4/3] w-full overflow-hidden rounded-none bg-[#E7E6E3]">
              <img
                src={mosaicPhotos[0].src}
                alt={mosaicPhotos[0].caption}
                width={1200}
                height={900}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover rounded-none"
              />
            </div>
          )}

          {/* Левая нижняя колонка: крупное фото 4:3 поста осмотра без зазоров */}
          {rulesMainPhoto && (
            <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:min-h-[520px] overflow-hidden rounded-none bg-[#E7E6E3]">
              <img
                src={rulesMainPhoto.src}
                alt={rulesMainPhoto.caption}
                width={1000}
                height={750}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover rounded-none"
              />
            </div>
          )}

          {/* Правая нижняя колонка: чёрный блок + квадратное фото деталей, затем блок «Цена в договоре» */}
          <div className="lg:col-span-6 flex flex-col gap-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
              <div className="bg-[#0A0A0B] text-[#FFFFFF] p-7 sm:p-8 flex flex-col justify-between gap-6 rounded-none min-h-[260px]">
                <div className="space-y-4">
                  <BrandLogo surface="dark" compact />
                  <p className="text-[13px] leading-[1.45] text-[#9AA0A6] max-w-[30ch]">
                    Удерживаем автомобиль на {SITE_CONFIG.expertHoldHours}{'\u00A0'}часа на время проверки.
                    <br />
                    Фиксируем цену договора на {SITE_CONFIG.priceLockHours}{'\u00A0'}часов после записи.
                  </p>
                </div>
                <div>
                  <Link
                    to="/pravila"
                    className="min-h-[44px] px-6 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                  >
                    Правила сделки
                  </Link>
                </div>
              </div>

              {rulesDetailPhoto && (
                <div className="aspect-square w-full overflow-hidden rounded-none bg-[#E7E6E3]">
                  <img
                    src={rulesDetailPhoto}
                    alt="Деталь кузова и тормозная система в закрытом паркинге"
                    width={720}
                    height={720}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover rounded-none"
                  />
                </div>
              )}
            </div>

            <div className="p-6 sm:p-12 lg:p-14 bg-[#FFFFFF] flex flex-col justify-between gap-6 flex-1">
              <div className="space-y-5">
                <h2 className="font-display font-extrabold text-[38px] sm:text-[50px] lg:text-[58px] leading-[0.95] tracking-[-0.02em] text-[#111317]">
                  Цена в договоре равна цене на сайте.
                </h2>
                <div className="space-y-2 text-[13px] leading-[1.45] text-[#5A5F66] max-w-[36ch]">
                  <p>В цену входит: {SITE_CONFIG.priceIncludes}.</p>
                  <p>Отдельно: {SITE_CONFIG.priceExcludes}.</p>
                </div>
              </div>
              {isDataFilled(SITE_CONFIG.contractSampleUrl) && (
                <div>
                  <a
                    href={SITE_CONFIG.contractSampleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] font-semibold text-[#111317] underline underline-offset-4 hover:text-[#5A5F66]"
                  >
                    Образец договора (PDF)
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. АВТОМОБИЛИ В НАЛИЧИИ (редакционный формат D без карточек и рамок) */}
      {(isCatalogLoading || selectedCars.length > 0) && (
        <section className="bg-[#FFFFFF] text-[#111317] py-16 sm:py-24 border-t border-[#E3E5E8]">
          <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-10 text-left">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="font-display font-extrabold text-[40px] sm:text-[60px] leading-[0.95] tracking-[-0.02em]">
                  В наличии
                </h2>
                <p className="text-[14px] text-[#5A5F66] tabular-nums">
                  {inStockCount}{'\u00A0'}автомобилей в Москве · открытая цена договора
                </p>
              </div>
              <Link
                to="/catalog?status=in_stock"
                className="min-h-[44px] inline-flex items-center gap-2 font-display font-bold text-[13px] uppercase tracking-[0.06em] text-[#111317] underline underline-offset-4 hover:text-[#5A5F66] whitespace-nowrap"
              >
                <span>Все авто {inStockCount}</span>
                <Icon name="arrow-up-right" size={16} />
              </Link>
            </div>

            {isCatalogLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <CarCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                {selectedCars.map((car, index) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    eager={index < 3}
                    surface="light"
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. ПОДБОР: подчёркнутые текстовые чипы без коробок + одна чёрная pill-кнопка */}
      <section className="bg-[#FFFFFF] text-[#111317] py-16 sm:py-24 border-t border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-10 text-left">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-display font-extrabold text-[40px] sm:text-[60px] leading-[0.95] tracking-[-0.02em]">
                Подбор
              </h2>
              <p className="text-[14px] text-[#5A5F66] tabular-nums">
                В наличии сейчас {inStockCount}{'\u00A0'}авто · ещё {orderCount} под заказ
              </p>
            </div>
            <Link
              to="/catalog"
              className="text-[13px] font-medium text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 whitespace-nowrap"
            >
              Расширенный фильтр
            </Link>
          </div>

          <div className="space-y-7">
            <div className="space-y-2">
              <p className="text-[12px] uppercase tracking-[0.12em] text-[#5A5F66]">Марка</p>
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                {brandChips.map(({ brand, count }) => {
                  const active = selBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => {
                        trackEvent('filter_used', { filter: 'home_brand', value: brand });
                        setSelBrand(active ? '' : brand);
                        setSelModel('');
                      }}
                      className={`min-h-[40px] py-1 border-b-2 text-[15px] tabular-nums whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                        active
                          ? 'border-[#111317] text-[#111317] font-semibold'
                          : 'border-transparent text-[#5A5F66] hover:text-[#111317]'
                      }`}
                    >
                      {brand} · {count}
                    </button>
                  );
                })}
              </div>
            </div>

            {selBrand && modelChips.length > 0 && (
              <div className="space-y-2">
                <p className="text-[12px] uppercase tracking-[0.12em] text-[#5A5F66]">
                  Модель {selBrand}
                </p>
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                  {modelChips.map(({ model, count }) => {
                    const active = selModel === model;
                    return (
                      <button
                        key={model}
                        type="button"
                        onClick={() => {
                          trackEvent('filter_used', { filter: 'home_model', value: model });
                          setSelModel(active ? '' : model);
                        }}
                        className={`min-h-[40px] py-1 border-b-2 text-[15px] tabular-nums whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                          active
                            ? 'border-[#111317] text-[#111317] font-semibold'
                            : 'border-transparent text-[#5A5F66] hover:text-[#111317]'
                        }`}
                      >
                        {model} · {count}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-[12px] uppercase tracking-[0.12em] text-[#5A5F66]">Бюджет</p>
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                {budgetPresetsWithCounts.map((preset) => {
                  const active = budgetPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        trackEvent('filter_used', { filter: 'home_budget', value: preset.id });
                        setBudgetPreset(active ? '' : preset.id);
                        setCustomBudgetOpen(false);
                      }}
                      className={`min-h-[40px] py-1 border-b-2 text-[15px] tabular-nums whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                        active
                          ? 'border-[#111317] text-[#111317] font-semibold'
                          : 'border-transparent text-[#5A5F66] hover:text-[#111317]'
                      }`}
                    >
                      {preset.label} · {preset.count}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextOpen = !customBudgetOpen;
                    setCustomBudgetOpen(nextOpen);
                    if (nextOpen) setBudgetPreset('');
                  }}
                  className="min-h-[40px] inline-flex items-center text-[13px] text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 cursor-pointer"
                >
                  {customBudgetOpen ? 'Скрыть свой диапазон' : 'Свой диапазон цены'}
                </button>

                {(selBrand || selModel || budgetPreset || customBudgetOpen) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelBrand('');
                      setSelModel('');
                      setBudgetPreset('');
                      setCustomBudgetOpen(false);
                      setCustomMinPrice(priceBounds.min);
                      setCustomMaxPrice(priceBounds.max);
                    }}
                    className="min-h-[40px] inline-flex items-center text-[13px] text-[#5A5F66] hover:text-[#111317] cursor-pointer"
                  >
                    Сбросить
                  </button>
                )}
              </div>

              {customBudgetOpen && (
                <div className="pt-2 pb-1 max-w-2xl">
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <span className="text-[13px] text-[#5A5F66]">Диапазон</span>
                    <span className="text-[14px] text-[#111317] tabular-nums">
                      {formatPrice(effectiveCustomMin)} — {formatPrice(effectiveCustomMax)}
                    </span>
                  </div>
                  <DualRangeSlider
                    minBound={priceBounds.min}
                    maxBound={priceBounds.max}
                    step={500_000}
                    minVal={effectiveCustomMin}
                    maxVal={effectiveCustomMax}
                    histogramBuckets={histogramBuckets}
                    surface="light"
                    onChange={(nextMin, nextMax) => {
                      trackEvent('filter_used', { filter: 'home_custom_budget' });
                      setBudgetPreset('');
                      setCustomMinPrice(nextMin);
                      setCustomMaxPrice(nextMax);
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {matchingCarsCount > 0 ? (
            <div>
              <Link
                to={catalogTargetUrl}
                className="min-h-[52px] px-8 rounded-full bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2.5 transition-colors duration-200 tabular-nums whitespace-nowrap"
              >
                <span>Показать {matchingCarsCount}{'\u00A0'}авто</span>
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          ) : (
            <div className="p-6 border border-[#E3E5E8] bg-[#FFFFFF] space-y-4">
              <p className="text-[15px] text-[#111317]">
                В выбранных параметрах сейчас нет свободных машин. Оставьте запрос — сообщим в WhatsApp или Telegram, как только появится вариант.
              </p>
              <LeadForm
                type="request"
                defaultInterest={`Подбор: ${selBrand || 'любая марка'} ${selModel || ''}`}
                submitLabel="Отправить запрос на подбор"
                showWishField
                showBudgetField
                showNotifyChannels
              />
            </div>
          )}

          {/* Вы смотрели */}
          {viewedCars.length > 0 && (
            <div className="pt-8 border-t border-[#E3E5E8] space-y-4">
              <p className="text-[12px] uppercase tracking-[0.12em] text-[#5A5F66]">Вы смотрели</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {viewedCars.slice(0, 4).map((vCar) => {
                  const thumb = vCar.photos[0];
                  const tint = getCarTint(vCar);
                  return (
                    <Link
                      key={vCar.id}
                      to={getCarUrl(vCar)}
                      className="flex items-center gap-3.5 group"
                    >
                      <div className="w-24 aspect-[4/3] shrink-0 overflow-hidden rounded-none bg-[#E7E6E3]">
                        {thumb?.src ? (
                          <img
                            src={thumb.src}
                            alt={vCar.title}
                            width={192}
                            height={144}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <CarPhotoPlaceholder
                            brand={vCar.brand}
                            model={vCar.model}
                            tint={tint}
                            label=""
                            surface="light"
                          />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="font-display font-bold text-[14px] leading-tight text-[#111317] group-hover:text-[#5A5F66]">
                          {vCar.title}
                        </p>
                        <p className="font-display font-bold text-[14px] text-[#5A5F66] tabular-nums">
                          {formatPrice(vCar.price)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. О САЛОНЕ (мозаика ilusso: gap-0, 0px радиус, чёткие фото или фолбэк < 3 фото) */}
      <section className="bg-[#FFFFFF] text-[#111317] border-t border-[#E3E5E8]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-0 text-left">
          <div className="lg:col-span-5 p-6 sm:p-12 lg:p-16 flex flex-col justify-between gap-8 bg-[#FFFFFF]">
            <div className="space-y-6">
              <h2 className="font-display font-extrabold text-[44px] sm:text-[56px] lg:text-[68px] leading-[0.95] tracking-[-0.02em] text-[#111317]">
                О салоне
                <br />
                Prestige
                <br />
                Motors
              </h2>
              <p className="text-[13px] sm:text-[14px] leading-[1.45] text-[#5A5F66] max-w-[34ch]">
                {SITE_CONFIG.about}
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-display font-bold text-[14px] text-[#111317]">
                {SITE_CONFIG.company.address}
              </p>
              <p className="text-[13px] text-[#5A5F66]">{SITE_CONFIG.workHours}</p>
              <div className="pt-2">
                <Link
                  to="/o-salone"
                  className="text-[13px] font-semibold text-[#111317] underline underline-offset-4 hover:text-[#5A5F66]"
                >
                  Посты диагностики и условия
                </Link>
              </div>
            </div>
          </div>

          {aboutPhotos.length < 3 ? (
            <div className="lg:col-span-7 flex flex-col">
              {aboutPhotos[0] && (
                <div className="aspect-[4/3] w-full overflow-hidden rounded-none bg-[#E7E6E3]">
                  <img
                    src={aboutPhotos[0].src}
                    alt={aboutPhotos[0].caption}
                    width={1200}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover rounded-none"
                  />
                </div>
              )}
              <div className="bg-[#0A0A0B] text-[#FFFFFF] p-8 flex flex-wrap items-center justify-between gap-6">
                <BrandLogo surface="dark" compact />
                <a
                  href={siteSettings.phoneHref}
                  onClick={() => trackEvent('click_call', { source: 'about_mosaic' })}
                  className="min-h-[44px] px-6 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                >
                  Позвонить
                </a>
              </div>
            </div>
          ) : (
            <>
              <div className="lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[440px] overflow-hidden rounded-none bg-[#E7E6E3]">
                <img
                  src={aboutPhotos[0].src}
                  alt={aboutPhotos[0].caption}
                  width={1200}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-none"
                />
              </div>

              <div className="lg:col-span-6 aspect-[4/3] lg:min-h-[380px] overflow-hidden rounded-none bg-[#E7E6E3]">
                <img
                  src={aboutPhotos[1].src}
                  alt={aboutPhotos[1].caption}
                  width={1000}
                  height={750}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-none"
                />
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-0">
                <div className="bg-[#0A0A0B] text-[#FFFFFF] p-7 sm:p-8 flex flex-col justify-between gap-6 rounded-none">
                  <div className="space-y-4">
                    <BrandLogo surface="dark" compact />
                    <p className="text-[13px] leading-[1.45] text-[#9AA0A6] max-w-[30ch]">
                      Прямой номер отдела продаж и бронирования поста осмотра.
                      <br />
                      {SITE_CONFIG.parkingInfo}.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <p className="font-display font-bold text-[16px] tabular-nums">
                      {siteSettings.phoneDisplay}
                    </p>
                    <a
                      href={siteSettings.phoneHref}
                      onClick={() => trackEvent('click_call', { source: 'about_mosaic' })}
                      className="min-h-[44px] px-6 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                    >
                      Позвонить
                    </a>
                  </div>
                </div>

                <div className="aspect-square sm:aspect-auto overflow-hidden rounded-none bg-[#E7E6E3]">
                  <img
                    src={aboutPhotos[2].src}
                    alt={aboutPhotos[2].caption}
                    width={800}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover rounded-none"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* 6. УСЛУГИ (простой типографический список строк без коробок с иконками) */}
      <section id="uslugi" className="bg-[#FFFFFF] text-[#111317] py-16 sm:py-24 border-t border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-10 text-left">
          <div className="space-y-2">
            <h2 className="font-display font-extrabold text-[40px] sm:text-[60px] leading-[0.95] tracking-[-0.02em]">
              Услуги
            </h2>
            <p className="text-[14px] text-[#5A5F66]">
              Условия сделки без скрытых комиссий и обязательного дооборудования.
            </p>
          </div>

          <div className="border-y border-[#E3E5E8] divide-y divide-[#E3E5E8]">
            {enabledServices.map((service) => (
              <Link
                key={service.key}
                to={service.to}
                className="py-6 sm:py-7 flex items-center justify-between gap-6 group transition-colors duration-200"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <h3 className="font-display font-bold text-[20px] sm:text-[26px] leading-[1.12] text-[#111317] group-hover:text-[#5A5F66] transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-[14px] text-[#5A5F66] leading-[1.45]">{service.text}</p>
                </div>
                <span className="w-11 h-11 shrink-0 inline-flex items-center justify-center text-[#111317] group-hover:text-[#5A5F66]">
                  <Icon name="plus" size={20} />
                </span>
              </Link>
            ))}
          </div>

          {SITE_CONFIG.faq.length > 0 && (
            <div className="pt-8 space-y-6">
              <h2 className="font-display font-extrabold text-[30px] sm:text-[44px] leading-[0.98] tracking-[-0.02em]">
                Частые вопросы
              </h2>
              <FaqAccordion items={SITE_CONFIG.faq} surface="light" />
            </div>
          )}
        </div>
      </section>

      {/* 7. КОНТАКТЫ (на чёрном #0A0A0B + карта 320px с фолбэком) */}
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-16 sm:py-24">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-10 text-left">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-display font-extrabold text-[40px] sm:text-[60px] leading-[0.95] tracking-[-0.02em]">
                Контакты
              </h2>

              <div className="space-y-2">
                <a
                  href={siteSettings.phoneHref}
                  onClick={() => trackEvent('click_call', { source: 'home_contacts' })}
                  className="block font-display font-bold text-[26px] sm:text-[34px] leading-tight tabular-nums text-[#FFFFFF] hover:text-[#9AA0A6] transition-colors duration-200"
                >
                  {siteSettings.phoneDisplay}
                </a>
                <p className="text-[14px] text-[#9AA0A6]">{SITE_CONFIG.address}</p>
                <p className="text-[14px] text-[#9AA0A6]">{SITE_CONFIG.workHours}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href={buildWhatsAppUrl(
                    siteSettings.whatsappNumber,
                    buildCarWhatsAppText({})
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('click_whatsapp', { source: 'home_contacts' })}
                  className="min-h-[48px] px-6 rounded-full bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                >
                  WhatsApp
                </a>
                <a
                  href={MAP_LINKS.yandexMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-6 rounded-full border border-[#FFFFFF]/35 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B] font-display font-bold text-[12px] uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap"
                >
                  <Icon name="pin" size={16} />
                  <span>Открыть на карте</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 relative h-[320px] border border-[#2A2D33] bg-[#0A0A0B] overflow-hidden rounded-none">
              <div
                aria-hidden="true"
                className="absolute inset-0 z-0 p-6 flex flex-col justify-between pointer-events-none select-none"
              >
                <div className="flex items-center justify-between text-[13px] text-[#9AA0A6] tabular-nums">
                  <span>{SITE_CONFIG.city} · ЗАО</span>
                  <span>
                    {MAP_COORDS.lat}° N, {MAP_COORDS.lng}° E
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="font-display font-bold text-[18px] text-[#FFFFFF]">
                    {SITE_CONFIG.address}
                  </p>
                  <p className="text-[13px] text-[#9AA0A6]">
                    Крытый паркинг и пост диагностики со стороны Кутузовского проспекта
                  </p>
                </div>
              </div>

              <iframe
                src={MAP_LINKS.yandexEmbed}
                title={`Карта проезда: ${SITE_CONFIG.address}`}
                loading="lazy"
                className="relative z-10 w-full h-full border-0 block"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
