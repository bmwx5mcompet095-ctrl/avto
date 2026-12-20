import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogoStrip } from '../components/BrandLogoStrip';
import { CarCard } from '../components/CarCard';
import { LeadForm } from '../components/LeadForm';
import { LocationMapBlock } from '../components/LocationMapBlock';
import { SalonImage } from '../components/SalonImage';
import { useApp } from '../context/AppContext';
import { ABOUT_DATA } from '../data/about';
import { COPY, RULES, SALON_NAME } from '../data/config';
import { useTweenNumber } from '../hooks/useTweenNumber';
import { calculateCredit, formatRatePercent, formatWholeRub, getCreditRatePercent } from '../utils/credit.js';
import { formatPrice, getPluralCars, hasMinCarPhotos } from '../utils/format';
import { getResponsiveImage } from '../utils/responsiveImage';
import { usePageSeo } from '../utils/seo';

const CATEGORY_LINKS = [
  { label: 'Внедорожники', to: '/catalog?body=Внедорожник' },
  { label: 'Купе', to: '/catalog?body=Купе' },
  { label: 'Седаны', to: '/catalog?body=Седан' },
  { label: 'Все авто', to: '/catalog', isAll: true },
];

export const HomePage: React.FC = () => {
  const { publicCars, inStockCars, inStockCount, siteSettings, openBooking } = useApp();
  const ratePercent = getCreditRatePercent(siteSettings);
  const salonName = siteSettings.salonName || SALON_NAME;

  const heroImgData = getResponsiveImage(siteSettings.heroPhoto || '/salon/hero.jpg');
  const [heroLoaded, setHeroLoaded] = useState(false);

  usePageSeo({
    title: `${salonName} — ${siteSettings.heroTitle}`,
    description: siteSettings.address.trim()
      ? `${COPY.aboutOneLine} ${siteSettings.address.trim()}.`
      : COPY.aboutOneLine,
    image: heroImgData.src,
    canonicalPath: '/',
  });

  // Subtle parallax 0.5 on ghost salon name
  const ghostRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const onScroll = () => {
      if (!ghostRef.current) return;
      const y = Math.min(window.scrollY, window.innerHeight);
      ghostRef.current.style.transform = `translate3d(0, ${y * 0.5}px, 0)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibleRules = useMemo(
    () => RULES.filter((r) => r.text.trim().length > 0).slice(0, 3),
    []
  );

  // HomePage shows ONLY cars with >= 3 real non-placeholder photos (zero gray placeholders)
  const homeQualifiedCars = useMemo(
    () => inStockCars.filter((c) => hasMinCarPhotos(c, 3)),
    [inStockCars]
  );

  // Single large carousel: "Новые поступления" (up to 6 cars)
  const newestCars = useMemo(
    () =>
      [...homeQualifiedCars]
        .sort((a, b) => Date.parse(b.addedAt || '0') - Date.parse(a.addedAt || '0'))
        .slice(0, 6),
    [homeQualifiedCars]
  );

  // Payment picker bounds (20% down, 60 months) strictly on qualified cars
  const carPayments = useMemo(() => {
    return homeQualifiedCars
      .map((car) => {
        const downPayment = Math.round((car.price * 20) / 100);
        const res = calculateCredit({
          price: car.price,
          downPayment,
          termMonths: 60,
          ratePercent,
        });
        return { car, monthly: res.monthly };
      })
      .sort((a, b) => a.monthly - b.monthly);
  }, [homeQualifiedCars, ratePercent]);

  const minPayment =
    carPayments.length > 0
      ? Math.floor(carPayments[0].monthly / 10000) * 10000
      : 100000;
  const maxPayment =
    carPayments.length > 0
      ? Math.ceil(carPayments[carPayments.length - 1].monthly / 10000) * 10000
      : 800000;

  const [targetMonthly, setTargetMonthly] = useState<number>(() => {
    const def = 350000;
    return Math.min(Math.max(def, minPayment), maxPayment);
  });
  const [sliderDragging, setSliderDragging] = useState(false);

  const animatedMonthly = useTweenNumber(targetMonthly, 300);

  useEffect(() => {
    setTargetMonthly((prev) => {
      if (prev < minPayment || prev > maxPayment) {
        return Math.round(((minPayment + maxPayment) / 2) / 10000) * 10000;
      }
      return prev;
    });
  }, [minPayment, maxPayment]);

  const matchingByPayment = useMemo(
    () => carPayments.filter((item) => item.monthly <= targetMonthly),
    [carPayments, targetMonthly]
  );

  const paymentPct =
    maxPayment > minPayment
      ? Math.max(0, Math.min(100, ((targetMonthly - minPayment) / (maxPayment - minPayment)) * 100))
      : 0;

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C]">
      {/* 1. FIRST SCREEN (Hero, min-height: 100svh, bg #ECE9E3) */}
      <section className="relative min-h-[100svh] bg-[#ECE9E3] overflow-hidden flex flex-col justify-between">
        {/* 4 thin vertical lines behind content */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 max-w-[1440px] mx-auto grid grid-cols-4 px-4 sm:px-6"
        >
          <div className="border-l border-[rgba(11,11,12,0.10)]" />
          <div className="border-l border-[rgba(11,11,12,0.10)]" />
          <div className="border-l border-[rgba(11,11,12,0.10)]" />
          <div className="border-x border-[rgba(11,11,12,0.10)]" />
        </div>

        {/* Exact spacer: header (68px + safe-area) + 16px gap below header */}
        <div
          aria-hidden="true"
          className="shrink-0"
          style={{ height: 'calc(env(safe-area-inset-top) + 84px)' }}
        />

        {/* Ghost Name + Photo overlap */}
        <div className="relative w-full max-w-[1440px] mx-auto flex-1 flex flex-col justify-start sm:justify-center">
          <div
            ref={ghostRef}
            aria-hidden="true"
            className="px-4 sm:px-6 overflow-hidden select-none pointer-events-none z-0 -mb-[9vw] sm:-mb-[64px] lg:-mb-[80px]"
          >
            <div className="pm-hero-ghost-in font-model text-[#DAD6CE] whitespace-nowrap leading-[0.84] tracking-[-0.02em] text-[clamp(72px,24vw,176px)]">
              {salonName}
            </div>
          </div>

          <div className="relative z-10 w-full px-4 sm:px-6">
            <div className="pm-hero-photo-clip relative w-full aspect-[3/2] max-h-[58svh] overflow-hidden bg-[#E6E3DD] rounded-[var(--r-md)]">
              {!heroLoaded && (
                <span aria-hidden="true" className="absolute inset-0 pm-skeleton" />
              )}
              <img
                src={heroImgData.src}
                srcSet={heroImgData.srcSet}
                sizes="(max-width: 767px) 100vw, (max-width: 1200px) 100vw, 1200px"
                alt={salonName}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setHeroLoaded(true)}
                className={`pm-hero-photo-zoom w-full h-full object-cover object-center transition-opacity duration-300 ${
                  heroLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Copy & Primary CTA (H1 36/40 weight 600 tracking -0.02em, subtitle 17px --muted) */}
        <div
          className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 space-y-5 pm-hero-fade-in"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 56px)' }}
        >
          <div className="space-y-2.5 max-w-[24ch]">
            <h1 className="text-[36px] leading-[40px] sm:text-[44px] sm:leading-[48px] font-semibold tracking-[-0.02em]">
              {siteSettings.heroTitle || COPY.heroTitle}
            </h1>
            <p className="text-[17px] leading-[24px] text-[#5C5A55]">
              Автомобили с пробегом и под заказ в Москве. Проверка до сделки.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => openBooking({ mode: 'testdrive' })}
              className="pressable btn-primary h-14 px-8 text-[15px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <span>{COPY.heroCta}</span>
            </button>
            <Link
              to="/catalog"
              className="link-draw text-[15px] font-medium text-[#0B0B0C] whitespace-nowrap w-fit tabular-nums"
            >
              <span>Смотреть {getPluralCars(inStockCount)}</span>
              <span className="arrow-nudge">→</span>
            </Link>
          </div>

          {visibleRules.length > 0 && (
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide pt-3 border-t border-[rgba(11,11,12,0.14)]">
              {visibleRules.map((rule, idx) => (
                <React.Fragment key={rule.id}>
                  <span className="text-[13px] text-[#5C5A55] whitespace-nowrap shrink-0">
                    {rule.text}
                  </span>
                  {idx < visibleRules.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="w-px h-3.5 bg-[rgba(11,11,12,0.14)] shrink-0"
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content Rhythm: 24px above brand strip, 96px between sections */}
      <div className="pt-6 space-y-24 pb-24">
        {/* 2. Brand logos strip */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6">
          <BrandLogoStrip cars={publicCars} />
        </section>

        {/* 3. Single large carousel: Новые поступления (up to 6 cars with >= 3 photos) + category links */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
          {newestCars.length > 0 && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em] text-[#0B0B0C]">
                    Новые поступления
                  </h2>
                  <p className="text-[17px] leading-[24px] text-[#5C5A55]">
                    Свежие автомобили в наличии с полным комплектом фотографий.
                  </p>
                </div>
                <Link
                  to="/catalog?sort=newest"
                  className="link-draw text-[15px] font-medium text-[#0B0B0C] whitespace-nowrap shrink-0"
                >
                  <span>Все</span>
                  <span className="arrow-nudge">→</span>
                </Link>
              </div>

              <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                {newestCars.map((car, idx) => (
                  <div
                    key={car.id}
                    className="w-[84%] sm:w-[46%] lg:w-[calc((100%-40px)/3)] shrink-0 snap-start"
                  >
                    <CarCard car={car} variant="showcase" revealDelay={idx * 60} />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Part 1 #2: Separator strictly between items, no trailing dot, wraps cleanly by word */}
          <nav
            aria-label="Категории каталога"
            className="flex flex-wrap items-center gap-y-2 pt-5 border-t border-[rgba(11,11,12,0.14)] text-[15px] text-[#0B0B0C]"
          >
            {CATEGORY_LINKS.map((item, idx) => {
              const isLast = idx === CATEGORY_LINKS.length - 1;
              return (
                <span key={item.to} className="inline-flex items-center whitespace-nowrap">
                  <Link
                    to={item.to}
                    className={`link-draw ${item.isAll ? 'font-medium' : ''}`}
                  >
                    <span>{item.label}</span>
                    {item.isAll && <span className="arrow-nudge">→</span>}
                  </Link>
                  {!isLast && (
                    <span aria-hidden="true" className="mx-2.5 text-[#5C5A55] select-none">
                      ·
                    </span>
                  )}
                </span>
              );
            })}
          </nav>
        </section>

        {/* 4. Payment Picker (strictly on cars with >= 3 real photos) */}
        {carPayments.length > 0 && (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[rgba(11,11,12,0.14)] pb-6">
              <div className="space-y-1.5">
                <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em] max-w-[26ch]">
                  {COPY.paymentHeading}
                </h2>
                <p className="text-[17px] leading-[24px] text-[#5C5A55] tabular-nums">
                  Взнос 20%, срок 60 мес, ставка {formatRatePercent(ratePercent)}%.
                </p>
              </div>
              <Link
                to="/finance?down=20&term=60"
                className="link-draw text-[15px] font-medium text-[#0B0B0C] whitespace-nowrap shrink-0"
              >
                <span>Настроить</span>
                <span className="arrow-nudge">→</span>
              </Link>
            </div>

            <div className="max-w-[560px] space-y-2">
              <p className="text-[32px] sm:text-[36px] leading-[40px] font-semibold tabular-nums tracking-[-0.02em]">
                до {formatWholeRub(Math.round(animatedMonthly / 1000) * 1000)}
              </p>

              <div className="relative pt-8">
                {sliderDragging && (
                  <div
                    aria-hidden="true"
                    className="pm-slider-bubble absolute top-0 px-2.5 py-1 bg-[#0B0B0C] text-[#F4F2EE] text-[12px] font-medium rounded-full tabular-nums whitespace-nowrap pointer-events-none"
                    style={{ left: `${paymentPct}%` }}
                  >
                    {formatWholeRub(targetMonthly)}
                  </div>
                )}
                <input
                  type="range"
                  aria-label="Комфортный платёж в месяц"
                  min={minPayment}
                  max={maxPayment}
                  step={10000}
                  value={targetMonthly}
                  data-dragging={sliderDragging ? 'true' : 'false'}
                  onPointerDown={() => setSliderDragging(true)}
                  onPointerUp={() => setSliderDragging(false)}
                  onPointerCancel={() => setSliderDragging(false)}
                  onTouchStart={() => setSliderDragging(true)}
                  onTouchEnd={() => setSliderDragging(false)}
                  onBlur={() => setSliderDragging(false)}
                  onChange={(e) => setTargetMonthly(Number(e.target.value))}
                  className="pm-range"
                />
              </div>
            </div>

            {matchingByPayment.length > 0 ? (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {matchingByPayment.slice(0, 3).map(({ car, monthly }, idx) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      variant="catalog"
                      revealDelay={idx * 60}
                      subtitleOverride={`≈ ${formatWholeRub(monthly)}/мес · ${formatPrice(car.price)}`}
                    />
                  ))}
                </div>
                <Link
                  to={`/catalog?maxPayment=${targetMonthly}`}
                  className="link-draw text-[15px] font-medium tabular-nums"
                >
                  <span>Все подходящие ({matchingByPayment.length})</span>
                  <span className="arrow-nudge">→</span>
                </Link>
              </div>
            ) : (
              <p className="text-[15px] text-[#5C5A55]">
                Увеличьте платёж или настройте первоначальный взнос в разделе кредита.
              </p>
            )}
          </section>
        )}

        {/* 5. Two split cards */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            to="/finance?tab=tradein"
            className="pressable min-h-[42svh] bg-[#0B0B0C] text-[#F4F2EE] p-8 lg:p-12 flex flex-col justify-between rounded-[var(--r-md)]"
          >
            <span className="caption-label text-[#B9B6AF]">Трейд-ин</span>
            <div className="space-y-3">
              <h2 className="text-[28px] sm:text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
                <span>Продать автомобиль </span>
                <span className="arrow-nudge">→</span>
              </h2>
              <p className="text-[15px] text-[#B9B6AF] max-w-[38ch]">
                Зачёт стоимости вашего автомобиля в сделку или первоначальный взнос.
              </p>
            </div>
          </Link>

          <Link
            to="/catalog?status=order"
            className="pressable min-h-[42svh] bg-[#ECE9E3] text-[#0B0B0C] border border-[rgba(11,11,12,0.12)] p-8 lg:p-12 flex flex-col justify-between rounded-[var(--r-md)]"
          >
            <span className="caption-label text-[#5C5A55]">Поставка</span>
            <div className="space-y-3">
              <h2 className="text-[28px] sm:text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
                <span>Привезти под заказ </span>
                <span className="arrow-nudge">→</span>
              </h2>
              <p className="text-[15px] text-[#5C5A55] max-w-[38ch]">
                Подбор и поставка автомобиля по вашим параметрам с фиксацией сметы.
              </p>
            </div>
          </Link>
        </section>

        {/* 6. About salon: 640px photos strictly 2-column 3:2 mosaic (<= 50% width on ALL screens) */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-[60ch]">
              <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
                {COPY.aboutHeading}
              </h2>
              <p className="text-[17px] leading-[24px] text-[#5C5A55]">{ABOUT_DATA.lead}</p>
            </div>
            <Link
              to="/about"
              className="link-draw text-[15px] font-medium whitespace-nowrap shrink-0"
            >
              <span>Подробнее о салоне</span>
              <span className="arrow-nudge">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {ABOUT_DATA.salonPhotos.map((photo) => (
              <SalonImage key={photo.src} src={photo.src} alt={photo.alt} />
            ))}
          </div>
        </section>

        {/* 7. Contacts & Lead Form (no iframe map) */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 pt-10 border-t border-[rgba(11,11,12,0.14)]">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
                {COPY.contactsHeading}
              </h2>
              <p className="text-[17px] leading-[24px] text-[#5C5A55]">
                Приезжайте на осмотр или оставьте заявку на удобное время.
              </p>
            </div>
            <LocationMapBlock />
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-[18px] font-semibold">Оставить заявку</p>
            <LeadForm
              source="home_contacts"
              defaultInterest="Обратный звонок / консультация"
              idPrefix="home"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
