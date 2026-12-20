import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Phone, Plus, Send, Share2 } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CarCard } from '../components/CarCard';
import { Gallery } from '../components/Gallery';
import { useApp } from '../context/AppContext';
import { MANAGERS, SALON_NAME } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { calculateCredit, formatWholeRub, getCreditRatePercent } from '../utils/credit.js';
import {
  buildCarMessageText,
  buildCarShareUrl,
  buildTelegramUrl,
  buildWhatsAppUrl,
  formatMileage,
  formatNumber,
  formatPrice,
  getCarBrandSlug,
  getCarSlug,
  getFirstCarPhoto,
  hasRealCarPhotos,
} from '../utils/format';
import { getResponsiveImage } from '../utils/responsiveImage';
import { getCarProductSchema, usePageSeo } from '../utils/seo';
import { NotFoundPage } from './NotFoundPage';

function shortenValue(raw: string, fallback: string): string {
  const clean = raw.trim();
  if (!clean) return fallback;
  const lower = clean.toLowerCase();
  if (lower.includes('эптс')) return 'ЭПТС';
  if (lower.includes('оригинал')) return 'оригинал';
  if (lower.includes('дилер')) return 'у дилера';
  if (lower.includes('без окрас') || lower.includes('без перекрас') || lower.includes('заводск') || lower.includes('без дтп')) {
    return 'без перекраса';
  }
  if (lower.includes('нет') || lower.includes('чист') || lower.includes('отсутств')) return 'нет';
  const firstPart = clean.split(/[.,;]/)[0]?.trim() || clean;
  return firstPart.length > 26 ? `${firstPart.slice(0, 24).trim()}…` : firstPart;
}

export const CarDetailPage: React.FC = () => {
  const { id, brand, slug } = useParams();
  const { publicCars, siteSettings, openBooking, showToast } = useApp();
  const [specsOpen, setSpecsOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [conditionExpanded, setConditionExpanded] = useState(false);
  const [showCompactBar, setShowCompactBar] = useState(false);
  const [bottomBarHeight, setBottomBarHeight] = useState(80);

  const titleBlockRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const salonName = siteSettings.salonName || SALON_NAME;

  const car = useMemo(() => {
    if (id) return publicCars.find((c) => c.id === id);
    if (brand && slug) {
      return publicCars.find(
        (c) => (getCarBrandSlug(c) === brand && getCarSlug(c) === slug) || c.slug === slug
      );
    }
    return undefined;
  }, [publicCars, id, brand, slug]);

  const ratePercent = getCreditRatePercent(siteSettings);

  usePageSeo({
    title: car ? `${car.title}, ${car.year} — ${salonName}` : salonName,
    description: car ? `${car.title}, ${car.year}, ${formatMileage(car.mileage)}, ${formatPrice(car.price)}.` : '',
    image: car ? getResponsiveImage(getFirstCarPhoto(car) || '/salon/hero.jpg').src : '/salon/hero-1200.webp',
    canonicalPath: car ? `/car/${car.id}` : '/catalog',
    jsonLd: car ? getCarProductSchema(car) : undefined,
  });

  // Measure sticky bottom bar height so page paddingBottom = barHeight + 24px
  useEffect(() => {
    const el = bottomBarRef.current;
    if (!el) return;
    const update = () => setBottomBarHeight(el.getBoundingClientRect().height);
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [car]);

  // Show compact sticky bar (title + price) when main title leaves viewport
  useEffect(() => {
    const target = titleBlockRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setShowCompactBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    io.observe(target);
    return () => io.disconnect();
  }, [car]);

  if (!car) return <NotFoundPage />;

  const down30 = Math.round((car.price * 30) / 100);
  const monthly30 = calculateCredit({
    price: car.price,
    downPayment: down30,
    termMonths: 60,
    ratePercent,
  }).monthly;

  const shareUrl = buildCarShareUrl(car);
  const messageText = buildCarMessageText({
    car,
    mode: 'inquiry',
    includeUrl: true,
    salonName,
  });
  const hasWhatsApp = Boolean(siteSettings.whatsappNumber.trim());
  const hasTelegram = Boolean(siteSettings.telegramUsername.trim());
  const hasPhone = Boolean(siteSettings.phoneHref.trim());
  const whatsappUrl = hasWhatsApp ? buildWhatsAppUrl(siteSettings.whatsappNumber, messageText) : '';
  const telegramUrl = hasTelegram ? buildTelegramUrl(siteSettings.telegramUsername, messageText) : '';

  const handleShare = async () => {
    const shareData = {
      title: `${car.title}, ${car.year} — ${salonName}`,
      text: `${car.title}, ${formatPrice(car.price)}`,
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Ссылка скопирована');
    } catch {
      showToast('Скопируйте ссылку из адресной строки');
    }
  };

  const activeManager = MANAGERS.find((m) => m.name.trim().length > 0);

  const similarCars = publicCars
    .filter((c) => c.id !== car.id && hasRealCarPhotos(c))
    .sort((a, b) => {
      const sameBodyA = a.bodyType === car.bodyType ? -1 : 0;
      const sameBodyB = b.bodyType === car.bodyType ? -1 : 0;
      if (sameBodyA !== sameBodyB) return sameBodyA - sameBodyB;
      return Math.abs(a.price - car.price) - Math.abs(b.price - car.price);
    })
    .slice(0, 3);

  // Part 1 #6: 4–6 short lines "Название — значение", full text via "Подробнее"
  const shortConditionRows: Array<{ label: string; value: string; full?: string; href?: string }> = [];
  if (car.owners > 0) {
    shortConditionRows.push({ label: 'Владельцы', value: String(car.owners) });
  }
  if (car.ptsType) {
    shortConditionRows.push({
      label: 'ПТС',
      value: shortenValue(car.ptsType, car.ptsType),
      full: car.ptsType,
    });
  }
  if (car.serviceHistory) {
    shortConditionRows.push({
      label: 'ТО',
      value: shortenValue(car.serviceHistory, car.serviceHistory),
      full: car.serviceHistory,
    });
  }
  if (car.accidents) {
    shortConditionRows.push({
      label: 'Кузов',
      value: shortenValue(car.accidents, car.accidents),
      full: car.accidents,
    });
  }
  if (car.restrictions) {
    shortConditionRows.push({
      label: 'Ограничения',
      value: shortenValue(car.restrictions, car.restrictions),
      full: car.restrictions,
    });
  }
  if (car.vinReportUrl) {
    shortConditionRows.push({
      label: 'VIN-отчёт',
      value: 'открыть',
      href: car.vinReportUrl,
    });
  }
  const hasFullConditionDetails = shortConditionRows.some(
    (r) => r.full && r.full.trim().toLowerCase() !== r.value.trim().toLowerCase()
  );

  const allOptions = [
    ...(car.options?.безопасность || []),
    ...(car.options?.комфорт || []),
    ...(car.options?.мультимедиа || []),
  ];

  const showPriceHistory = Array.isArray(car.priceHistory) && car.priceHistory.length >= 3;

  return (
    <div
      className="bg-[#F4F2EE] text-[#0B0B0C] pm-fade-in-300"
      style={{ paddingBottom: `${bottomBarHeight + 24}px` }}
    >
      {/* Compact sticky summary bar under Header when main title scrolls away */}
      <div
        aria-hidden={!showCompactBar}
        className={`fixed inset-x-0 z-30 pm-header-glass ${
          showCompactBar ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          top: 'calc(env(safe-area-inset-top) + var(--header-offset, 68px))',
          opacity: showCompactBar ? 1 : 0,
          transform: showCompactBar ? 'translate3d(0, 0, 0)' : 'translate3d(0, -10px, 0)',
          transition: 'opacity 240ms var(--ease-ios), transform 280ms var(--ease-ios), top 280ms var(--ease-ios)',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
          <p className="text-[14px] font-semibold truncate">{car.title}</p>
          <p className="text-[14px] font-semibold tabular-nums shrink-0">
            {formatPrice(car.price)}
          </p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">
        <Breadcrumbs
          items={[
            { label: 'Главная', to: '/' },
            { label: 'Каталог', to: '/catalog' },
            { label: car.brand, to: `/catalog?brand=${encodeURIComponent(car.brand)}` },
            { label: car.model },
          ]}
        />
      </div>

      {/* Full-width 3:2 Gallery with thumbnail strip */}
      <div className="max-w-[1440px] mx-auto md:px-6">
        <Gallery carId={car.id} photos={car.photos} title={car.title} />
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-8 space-y-12 lg:space-y-16">
        {/* Title, 28px Price, Payment link (15px --ink, 8px gap), Share icon-only */}
        <section ref={titleBlockRef} className="border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[28px] sm:text-[36px] leading-[1.12] font-semibold tracking-[-0.02em] min-w-0">
              {car.title}
            </h1>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Поделиться"
              className="pressable btn-circle w-11 h-11 border border-[rgba(11,11,12,0.2)] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Share2 size={18} strokeWidth={1.6} />
            </button>
          </div>

          <p className="mt-3 text-[28px] leading-[34px] font-semibold tabular-nums tracking-[-0.015em]">
            {formatPrice(car.price)}
          </p>

          <Link
            to={`/finance?price=${car.price}&down=30&term=60`}
            className="link-draw mt-2 text-[15px] leading-[22px] font-medium text-[#0B0B0C] tabular-nums w-fit"
          >
            <span>Платёж от {formatWholeRub(monthly30)}/мес · взнос 30%, 60 мес</span>
            <span className="arrow-nudge">→</span>
          </Link>
        </section>

        {/* 4-metric row: 40px/600 value, 14px unit, 12px label */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-8 border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div>
            <p className="flex items-baseline gap-1.5">
              <span className="text-[36px] sm:text-[40px] leading-[42px] font-semibold tabular-nums tracking-[-0.025em]">
                {car.year}
              </span>
              <span className="text-[14px] text-[#5C5A55]">г.</span>
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-1">Год выпуска</p>
          </div>

          <div>
            <p className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-[36px] sm:text-[40px] leading-[42px] font-semibold tabular-nums tracking-[-0.025em]">
                {formatNumber(car.mileage)}
              </span>
              <span className="text-[14px] text-[#5C5A55] shrink-0">км</span>
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-1">Пробег</p>
          </div>

          <div>
            <p className="flex items-baseline gap-1.5">
              <span className="text-[36px] sm:text-[40px] leading-[42px] font-semibold tabular-nums tracking-[-0.025em]">
                {car.power}
              </span>
              <span className="text-[14px] text-[#5C5A55]">л.с.</span>
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-1">Мощность</p>
          </div>

          <div>
            <p className="flex items-baseline gap-1.5">
              <span className="text-[28px] sm:text-[34px] leading-[42px] font-semibold tracking-[-0.02em]">
                {car.drive}
              </span>
            </p>
            <p className="text-[12px] text-[#5C5A55] mt-1">Привод</p>
          </div>
        </section>

        {/* Part 1 #3: Write about this car — 50/50 WhatsApp and Telegram buttons, h-12 (48px), NO duplicate Share */}
        {(hasWhatsApp || hasTelegram) && (
          <section className="max-w-[760px] space-y-4">
            <h2 className="text-[20px] font-semibold">Написать по этому авто</h2>
            <div className={`grid gap-3 ${hasWhatsApp && hasTelegram ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {hasWhatsApp && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('wa_click', { carId: car.id, source: 'car_inquiry' })}
                  className="pressable btn-outline h-12 px-4 text-[15px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <MessageCircle size={18} strokeWidth={1.6} />
                  <span>WhatsApp</span>
                </a>
              )}
              {hasTelegram && (
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('tg_click', { carId: car.id, source: 'car_inquiry' })}
                  className="pressable btn-outline h-12 px-4 text-[15px] font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Send size={18} strokeWidth={1.6} />
                  <span>Telegram</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* Part 1 #6: Condition — 4–6 short lines "название — значение", full text under "Подробнее" */}
        {shortConditionRows.length > 0 && (
          <section className="space-y-4 max-w-[760px]">
            <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
              Состояние
            </h2>
            <ul className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)] text-[15px]">
              {shortConditionRows.slice(0, 6).map((row) => (
                <li key={row.label} className="py-3.5 flex items-baseline justify-between gap-4">
                  <span className="text-[#5C5A55] shrink-0">{row.label}</span>
                  {row.href ? (
                    <a
                      href={row.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-draw font-medium text-right"
                    >
                      <span>{row.value}</span>
                      <span className="arrow-nudge">→</span>
                    </a>
                  ) : (
                    <span className="font-medium text-right tabular-nums">{row.value}</span>
                  )}
                </li>
              ))}
            </ul>

            {hasFullConditionDetails && (
              <div>
                <button
                  type="button"
                  onClick={() => setConditionExpanded((v) => !v)}
                  aria-expanded={conditionExpanded}
                  className="link-draw text-[14px] font-medium cursor-pointer"
                >
                  <span>{conditionExpanded ? 'Скрыть детали' : 'Подробнее'}</span>
                </button>
                <div className="pm-accordion-panel" data-open={conditionExpanded ? 'true' : 'false'}>
                  <div className="pm-accordion-inner">
                    <dl className="pt-4 space-y-2.5 text-[14px] text-[#5C5A55]">
                      {shortConditionRows
                        .filter((r) => r.full)
                        .map((r) => (
                          <div key={`full-${r.label}`}>
                            <dt className="font-medium text-[#0B0B0C] inline">{r.label}: </dt>
                            <dd className="inline">{r.full}</dd>
                          </div>
                        ))}
                    </dl>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Short description */}
        {car.description && (
          <p className="text-[17px] leading-[26px] text-[#0B0B0C] max-w-[60ch]">
            {car.description}
          </p>
        )}

        {/* Price history ONLY if 3+ real values */}
        {showPriceHistory && (
          <section className="space-y-4 max-w-[560px]">
            <h2 className="text-[20px] font-semibold">История цены</h2>
            <dl className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)] text-[14px] tabular-nums">
              {car.priceHistory.map((pt, i) => (
                <div key={`${pt.date}-${i}`} className="py-3 flex justify-between">
                  <dt className="text-[#5C5A55]">{pt.date}</dt>
                  <dd className="font-medium tabular-nums">{formatPrice(pt.price)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Smooth CSS grid-template-rows accordions: Specs & Options */}
        <section className="max-w-[760px] border-t border-[rgba(11,11,12,0.14)]">
          <div className="border-b border-[rgba(11,11,12,0.14)]">
            <button
              type="button"
              onClick={() => setSpecsOpen((v) => !v)}
              aria-expanded={specsOpen}
              className="pressable w-full py-5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[20px] font-semibold">Характеристики</span>
              <Plus
                size={20}
                strokeWidth={1.6}
                className="pm-plus-icon shrink-0"
                data-open={specsOpen ? 'true' : 'false'}
              />
            </button>
            <div className="pm-accordion-panel" data-open={specsOpen ? 'true' : 'false'}>
              <div className="pm-accordion-inner">
                <dl className="pb-6 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 text-[14px] tabular-nums">
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Двигатель</dt>
                    <dd className="tabular-nums">{car.engine}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Топливо</dt>
                    <dd>{car.fuel}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Коробка</dt>
                    <dd>{car.gearbox}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Привод</dt>
                    <dd>{car.drive}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Кузов</dt>
                    <dd>{car.bodyType}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[rgba(11,11,12,0.08)] pb-2">
                    <dt className="text-[#5C5A55]">Цвет</dt>
                    <dd>{car.color}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {allOptions.length > 0 && (
            <div className="border-b border-[rgba(11,11,12,0.14)]">
              <button
                type="button"
                onClick={() => setOptionsOpen((v) => !v)}
                aria-expanded={optionsOpen}
                className="pressable w-full py-5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[20px] font-semibold">Комплектация</span>
                <Plus
                  size={20}
                  strokeWidth={1.6}
                  className="pm-plus-icon shrink-0"
                  data-open={optionsOpen ? 'true' : 'false'}
                />
              </button>
              <div className="pm-accordion-panel" data-open={optionsOpen ? 'true' : 'false'}>
                <div className="pm-accordion-inner">
                  <ul className="pb-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-[14px]">
                    {allOptions.map((opt) => (
                      <li key={opt} className="text-[#5C5A55]">— {opt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Manager block: rendered strictly from MANAGERS[], hidden if empty */}
        {activeManager && (
          <section className="max-w-[760px] py-6 border-y border-[rgba(11,11,12,0.14)] flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {activeManager.photo && (
                <div className="w-12 h-12 rounded-full bg-[#ECE9E3] border border-[rgba(11,11,12,0.14)] overflow-hidden shrink-0">
                  <img
                    src={activeManager.photo}
                    alt={activeManager.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="caption-label text-[#5C5A55]">Ваш менеджер</p>
                <p className="text-[16px] font-semibold truncate">{activeManager.name}</p>
                {activeManager.role && (
                  <p className="text-[13px] text-[#5C5A55] truncate">{activeManager.role}</p>
                )}
              </div>
            </div>
            <a
              href={activeManager.phone ? `tel:${activeManager.phone.replace(/\D/g, '').replace(/^8/, '7')}` : siteSettings.phoneHref}
              onClick={() => trackEvent('call_click', { source: 'car_manager' })}
              className="link-draw text-[14px] font-medium whitespace-nowrap shrink-0"
            >
              Позвонить
            </a>
          </section>
        )}

        {/* Similar (3) */}
        {similarCars.length > 0 && (
          <section className="space-y-8 pt-6">
            <h2 className="text-[32px] leading-[36px] font-semibold tracking-[-0.015em]">
              Похожие
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarCars.map((s, idx) => (
                <CarCard key={s.id} car={s} variant="catalog" revealDelay={idx * 60} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom Bar: flex-1 primary CTA + 3 round 44px buttons, 8px gap, 16px side padding */}
      <div
        ref={bottomBarRef}
        className="fixed bottom-0 inset-x-0 z-30 pm-header-glass border-t border-[rgba(11,11,12,0.14)] !border-b-0"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-4 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openBooking({ mode: 'testdrive', car })}
            className="pressable btn-primary flex-1 min-w-0 h-11 sm:h-12 px-3 sm:px-5 text-[14px] sm:text-[15px] font-semibold cursor-pointer truncate"
          >
            <span className="sm:hidden">Записаться</span>
            <span className="hidden sm:inline">Записаться на тест-драйв</span>
          </button>

          {hasWhatsApp && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              onClick={() => trackEvent('wa_click', { carId: car.id })}
              className="pressable btn-circle w-11 h-11 border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0"
            >
              <MessageCircle size={18} strokeWidth={1.6} />
            </a>
          )}

          {hasTelegram && (
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Telegram"
              onClick={() => trackEvent('tg_click', { carId: car.id })}
              className="pressable btn-circle w-11 h-11 border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0"
            >
              <Send size={18} strokeWidth={1.6} />
            </a>
          )}

          {hasPhone && (
            <a
              href={siteSettings.phoneHref}
              aria-label="Позвонить"
              onClick={() => trackEvent('call_click', { carId: car.id })}
              className="pressable btn-circle w-11 h-11 border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0"
            >
              <Phone size={18} strokeWidth={1.6} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
