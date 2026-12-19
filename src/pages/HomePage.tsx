import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogoStrip } from '../components/BrandLogoStrip';
import { CarCard } from '../components/CarCard';
import { LeadForm } from '../components/LeadForm';
import { LocationMapBlock } from '../components/LocationMapBlock';
import { useApp } from '../context/AppContext';
import { ABOUT_DATA } from '../data/about';
import { COPY, RULES, SALON_NAME } from '../data/config';
import { calculateCredit, formatRatePercent, formatWholeRub, getCreditRatePercent } from '../utils/credit.js';
import { formatPrice, getPluralCars, hasMinCarPhotos } from '../utils/format';
import { usePageSeo } from '../utils/seo';

export const HomePage: React.FC = () => {
  const { publicCars, inStockCars, inStockCount, siteSettings, openBooking } = useApp();
  const ratePercent = getCreditRatePercent(siteSettings);
  const salonName = siteSettings.salonName || SALON_NAME;

  usePageSeo({
    title: `${salonName} — ${siteSettings.heroTitle}`,
    description: `${COPY.aboutOneLine} ${siteSettings.address}.`,
    image: siteSettings.heroPhoto || '/salon/hero.jpg',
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

          <div className="relative z-10 w-full md:px-6">
            <div className="pm-hero-photo-clip w-full aspect-[3/2] max-h-[58svh] overflow-hidden bg-[#E6E3DD]">
              <img
                src={siteSettings.heroPhoto || '/salon/hero.jpg'}
                alt={salonName}
                className="pm-hero-photo-zoom w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Copy & Primary CTA */}
        <div
          className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 space-y-6 pm-hero-fade-in"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 64px)' }}
        >
          <h1 className="text-[30px] sm:text-[40px] lg:text-[48px] leading-[1.12] font-medium tracking-[-0.01em] max-w-[18ch]">
            {siteSettings.heroTitle || COPY.heroTitle}
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => openBooking({ mode: 'testdrive' })}
              className="h-14 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              {COPY.heroCta}
            </button>
            <Link
              to="/catalog"
              className="text-[15px] font-medium text-[#0B0B0C] underline underline-offset-4 hover:opacity-65 transition-opacity whitespace-nowrap w-fit tabular-nums"
            >
              Смотреть {getPluralCars(inStockCount)} →
            </Link>
          </div>

          {visibleRules.length > 0 && (
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide pt-2 border-t border-[rgba(11,11,12,0.14)]">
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

      {/* Main Content Rhythm: 96px mobile / 144px desktop air */}
      <div className="pt-24 lg:pt-36 space-y-24 lg:space-y-36 pb-24 lg:pb-36">
        {/* 2. Brand logos strip */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6">
          <BrandLogoStrip cars={publicCars} />
        </section>

        {/* 3. Single large carousel: Новые поступления (up to 6 cars with >= 3 photos) + category links row */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
          {newestCars.length > 0 && (
            <>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-[26px] leading-[32px] font-medium text-[#0B0B0C]">
                  Новые поступления
                </h2>
                <Link
                  to="/catalog?sort=newest"
                  className="text-[14px] text-[#0B0B0C] underline underline-offset-4 whitespace-nowrap shrink-0 hover:opacity-65"
                >
                  Все →
                </Link>
              </div>

              <div className="flex gap-6 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
                {newestCars.map((car) => (
                  <div
                    key={car.id}
                    className="w-[84%] sm:w-[46%] lg:w-[calc((100%-48px)/3)] shrink-0 snap-start"
                  >
                    <CarCard car={car} variant="showcase" />
                  </div>
                ))}
              </div>
            </>
          )}

          <nav
            aria-label="Категории каталога"
            className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 border-t border-[rgba(11,11,12,0.14)] text-[15px] text-[#0B0B0C]"
          >
            <Link to="/catalog?body=Внедорожник" className="hover:opacity-65 transition-opacity">
              Внедорожники
            </Link>
            <span aria-hidden="true" className="text-[#5C5A55]">·</span>
            <Link to="/catalog?body=Купе" className="hover:opacity-65 transition-opacity">
              Купе
            </Link>
            <span aria-hidden="true" className="text-[#5C5A55]">·</span>
            <Link to="/catalog?body=Седан" className="hover:opacity-65 transition-opacity">
              Седаны
            </Link>
            <span aria-hidden="true" className="text-[#5C5A55]">·</span>
            <Link to="/catalog" className="font-medium underline underline-offset-4 hover:opacity-65 transition-opacity">
              Все авто →
            </Link>
          </nav>
        </section>

        {/* 4. Payment Picker (strictly on cars with >= 3 real photos) */}
        {carPayments.length > 0 && (
          <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[rgba(11,11,12,0.14)] pb-8">
              <div className="space-y-2">
                <h2 className="text-[26px] leading-[32px] font-medium max-w-[26ch]">
                  {COPY.paymentHeading}
                </h2>
                <p className="text-[14px] text-[#5C5A55] tabular-nums">
                  Предварительный расчёт: взнос 20%, срок 60 мес, ставка {formatRatePercent(ratePercent)}%.
                </p>
              </div>
              <Link
                to="/finance?down=20&term=60"
                className="text-[14px] text-[#0B0B0C] underline underline-offset-4 whitespace-nowrap shrink-0 hover:opacity-65"
              >
                Настроить →
              </Link>
            </div>

            <div className="max-w-[560px] space-y-2">
              <p className="text-[32px] sm:text-[36px] leading-[40px] font-medium tabular-nums">
                до {formatWholeRub(targetMonthly)}
              </p>
              <input
                type="range"
                aria-label="Комфортный платёж в месяц"
                min={minPayment}
                max={maxPayment}
                step={10000}
                value={targetMonthly}
                onChange={(e) => setTargetMonthly(Number(e.target.value))}
                className="pm-range"
              />
            </div>

            {matchingByPayment.length > 0 ? (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {matchingByPayment.slice(0, 3).map(({ car, monthly }) => (
                    <CarCard
                      key={car.id}
                      car={car}
                      variant="catalog"
                      subtitleOverride={`≈ ${formatWholeRub(monthly)}/мес · ${formatPrice(car.price)}`}
                    />
                  ))}
                </div>
                <Link
                  to={`/catalog?maxPayment=${targetMonthly}`}
                  className="inline-block text-[14px] underline underline-offset-4 hover:opacity-65 tabular-nums"
                >
                  Все подходящие ({matchingByPayment.length}) →
                </Link>
              </div>
            ) : (
              <p className="text-[14px] text-[#5C5A55]">
                Увеличьте платёж или настройте первоначальный взнос в разделе кредита.
              </p>
            )}
          </section>
        )}

        {/* 5. Two 50svh split screens (max 1 solid black block per page) */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2">
          <Link
            to="/finance?tab=tradein"
            className="min-h-[45svh] bg-[#0B0B0C] text-[#F4F2EE] p-8 lg:p-12 flex flex-col justify-between hover:opacity-95 transition-opacity"
          >
            <span className="caption-label text-[#B9B6AF]">Трейд-ин</span>
            <div className="space-y-3">
              <h2 className="text-[26px] sm:text-[32px] leading-[36px] font-medium">
                Продать автомобиль →
              </h2>
              <p className="text-[14px] text-[#B9B6AF] max-w-[38ch]">
                Зачёт стоимости вашего автомобиля в сделку или первоначальный взнос.
              </p>
            </div>
          </Link>

          <Link
            to="/catalog?status=order"
            className="min-h-[45svh] bg-[#ECE9E3] text-[#0B0B0C] border border-[rgba(11,11,12,0.14)] md:border-l-0 p-8 lg:p-12 flex flex-col justify-between hover:bg-[#E6E3DD] transition-colors"
          >
            <span className="caption-label text-[#5C5A55]">Поставка</span>
            <div className="space-y-3">
              <h2 className="text-[26px] sm:text-[32px] leading-[36px] font-medium">
                Привезти под заказ →
              </h2>
              <p className="text-[14px] text-[#5C5A55] max-w-[38ch]">
                Подбор и поставка автомобиля по вашим параметрам с фиксацией сметы.
              </p>
            </div>
          </Link>
        </section>

        {/* 6. About salon (salon-1.webp and salon-2.webp <= 50% width!) */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-[60ch]">
              <h2 className="text-[26px] leading-[32px] font-medium">{COPY.aboutHeading}</h2>
              <p className="text-[16px] leading-[26px] text-[#5C5A55]">{ABOUT_DATA.lead}</p>
            </div>
            <Link
              to="/about"
              className="text-[14px] underline underline-offset-4 whitespace-nowrap shrink-0 hover:opacity-65"
            >
              Подробнее о салоне →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ABOUT_DATA.salonPhotos.map((photo) => (
              <div key={photo.src} className="w-full aspect-[4/3] overflow-hidden bg-[#E6E3DD]">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </section>

        {/* 7. Contacts & Lead Form (no iframe map) */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 pt-8 border-t border-[rgba(11,11,12,0.14)]">
          <div className="lg:col-span-5 space-y-6">
            <h2 className="text-[26px] leading-[32px] font-medium">{COPY.contactsHeading}</h2>
            <LocationMapBlock />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <p className="text-[16px] font-medium">Оставить заявку</p>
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
