import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Minus, Phone, Plus, Send, Share2 } from 'lucide-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CarCard } from '../components/CarCard';
import { Gallery } from '../components/Gallery';
import { useApp } from '../context/AppContext';
import { MANAGERS, SALON_NAME } from '../data/config';
import { trackEvent } from '../utils/analytics';
import { calculateCredit, formatRatePercent, formatWholeRub, getCreditRatePercent } from '../utils/credit.js';
import {
  buildCarMessageText,
  buildCarShareUrl,
  buildTelegramUrl,
  buildWhatsAppUrl,
  formatMileage,
  formatOwnersLabel,
  formatPrice,
  getCarBrandSlug,
  getCarSlug,
  getFirstCarPhoto,
} from '../utils/format';
import { getCarProductSchema, usePageSeo } from '../utils/seo';
import { NotFoundPage } from './NotFoundPage';

export const CarDetailPage: React.FC = () => {
  const { id, brand, slug } = useParams();
  const { publicCars, siteSettings, openBooking } = useApp();
  const [specsOpen, setSpecsOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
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
    image: car ? getFirstCarPhoto(car) || '/salon/hero.jpg' : '/salon/hero.jpg',
    canonicalPath: car ? `/car/${car.id}` : '/catalog',
    jsonLd: car ? getCarProductSchema(car) : undefined,
  });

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
  const whatsappUrl = buildWhatsAppUrl(siteSettings.whatsappNumber, messageText);
  const telegramUrl = buildTelegramUrl(siteSettings.telegramUsername, messageText);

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
        // User cancelled or share unsupported for payload — fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Ссылка скопирована');
    } catch {
      setShareFeedback(shareUrl);
    }
    window.setTimeout(() => setShareFeedback(''), 2800);
  };

  const activeManager = MANAGERS.find((m) => m.name.trim().length > 0);

  const similarCars = publicCars
    .filter((c) => c.id !== car.id)
    .sort((a, b) => {
      const sameBodyA = a.bodyType === car.bodyType ? -1 : 0;
      const sameBodyB = b.bodyType === car.bodyType ? -1 : 0;
      if (sameBodyA !== sameBodyB) return sameBodyA - sameBodyB;
      return Math.abs(a.price - car.price) - Math.abs(b.price - car.price);
    })
    .slice(0, 3);

  const conditionRows: Array<{ label: string; value: string; href?: string }> = [];
  if (car.owners > 0) conditionRows.push({ label: 'Владельцы', value: formatOwnersLabel(car.owners) });
  if (car.ptsType) conditionRows.push({ label: 'ПТС', value: car.ptsType });
  if (car.serviceHistory) conditionRows.push({ label: 'Обслуживание', value: car.serviceHistory });
  if (car.accidents) conditionRows.push({ label: 'Кузов / ДТП', value: car.accidents });
  if (car.restrictions) conditionRows.push({ label: 'Ограничения', value: car.restrictions });
  if (car.vinReportUrl) conditionRows.push({ label: 'Отчёт по VIN', value: 'Открыть отчёт →', href: car.vinReportUrl });

  const allOptions = [
    ...(car.options?.безопасность || []),
    ...(car.options?.комфорт || []),
    ...(car.options?.мультимедиа || []),
  ];

  const showPriceHistory = Array.isArray(car.priceHistory) && car.priceHistory.length >= 3;

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] pb-[104px] pm-fade-in-300">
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
        {/* Title, 28px Price & Share */}
        <section className="space-y-3 border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-[28px] sm:text-[36px] leading-[1.15] font-medium min-w-0">
              {car.title}
            </h1>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Поделиться"
              className="h-11 px-3 border border-[rgba(11,11,12,0.2)] inline-flex items-center gap-2 text-[13px] font-medium shrink-0 cursor-pointer hover:border-[#0B0B0C] transition-colors"
            >
              <Share2 size={15} strokeWidth={1.5} />
              <span className="hidden sm:inline">Поделиться</span>
            </button>
          </div>

          {shareFeedback && (
            <p role="status" className="text-[12px] text-[#5C5A55]">
              {shareFeedback}
            </p>
          )}

          <p className="text-[28px] leading-[34px] font-medium tabular-nums">
            {formatPrice(car.price)}
          </p>

          <p className="text-[14px] text-[#5C5A55] tabular-nums">
            от {formatWholeRub(monthly30)}/мес · взнос 30%, 60 мес, ставка {formatRatePercent(ratePercent)}%{' '}
            <Link
              to={`/finance?price=${car.price}&down=30&term=60`}
              className="underline underline-offset-4 text-[#0B0B0C]"
            >
              Рассчитать
            </Link>
          </p>
        </section>

        {/* 4-metric row */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-b border-[rgba(11,11,12,0.14)] pb-8">
          <div>
            <p className="caption-label text-[#5C5A55]">Год</p>
            <p className="text-[20px] font-medium tabular-nums mt-1">{car.year}</p>
          </div>
          <div>
            <p className="caption-label text-[#5C5A55]">Пробег</p>
            <p className="text-[20px] font-medium tabular-nums mt-1">{formatMileage(car.mileage)}</p>
          </div>
          <div>
            <p className="caption-label text-[#5C5A55]">Мощность</p>
            <p className="text-[20px] font-medium tabular-nums mt-1">{car.power} л.с.</p>
          </div>
          <div>
            <p className="caption-label text-[#5C5A55]">Привод</p>
            <p className="text-[20px] font-medium mt-1">{car.drive}</p>
          </div>
        </section>

        {/* Write about this car (WhatsApp / Telegram with prefilled text + car URL) */}
        <section className="max-w-[760px] space-y-4">
          <h2 className="text-[20px] font-medium">Написать по этому авто</h2>
          <div className="flex flex-wrap gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('wa_click', { carId: car.id, source: 'car_inquiry' })}
              className="h-11 px-5 border border-[#0B0B0C] text-[14px] font-medium inline-flex items-center gap-2 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors"
            >
              <MessageCircle size={16} strokeWidth={1.5} />
              <span>WhatsApp</span>
            </a>
            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('tg_click', { carId: car.id, source: 'car_inquiry' })}
              className="h-11 px-5 border border-[#0B0B0C] text-[14px] font-medium inline-flex items-center gap-2 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors"
            >
              <Send size={16} strokeWidth={1.5} />
              <span>Telegram</span>
            </a>
            <button
              type="button"
              onClick={handleShare}
              className="h-11 px-5 border border-[rgba(11,11,12,0.22)] text-[14px] font-medium inline-flex items-center gap-2 hover:border-[#0B0B0C] transition-colors cursor-pointer sm:hidden"
            >
              <Share2 size={16} strokeWidth={1.5} />
              <span>Поделиться</span>
            </button>
          </div>
        </section>

        {/* Condition (only filled fields) */}
        {conditionRows.length > 0 && (
          <section className="space-y-4 max-w-[760px]">
            <h2 className="text-[26px] leading-[32px] font-medium">Состояние</h2>
            <dl className="divide-y divide-[rgba(11,11,12,0.14)] border-y border-[rgba(11,11,12,0.14)]">
              {conditionRows.map((row) => (
                <div key={row.label} className="py-4 flex flex-col sm:flex-row sm:justify-between gap-2 text-[14px]">
                  <dt className="text-[#5C5A55] shrink-0">{row.label}</dt>
                  <dd className="text-[#0B0B0C] sm:text-right max-w-[52ch] tabular-nums">
                    {row.href ? (
                      <a
                        href={row.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline underline-offset-4"
                      >
                        {row.value}
                      </a>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Short description (<= 2 sentences) */}
        {car.description && (
          <p className="text-[16px] leading-[26px] text-[#0B0B0C] max-w-[60ch]">
            {car.description}
          </p>
        )}

        {/* Price history ONLY if 3+ real values */}
        {showPriceHistory && (
          <section className="space-y-4 max-w-[560px]">
            <h2 className="text-[20px] font-medium">История цены</h2>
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

        {/* Closed accordions: Specs & Options */}
        <section className="max-w-[760px] border-t border-[rgba(11,11,12,0.14)]">
          <div className="border-b border-[rgba(11,11,12,0.14)]">
            <button
              type="button"
              onClick={() => setSpecsOpen((v) => !v)}
              aria-expanded={specsOpen}
              className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[20px] font-medium">Характеристики</span>
              {specsOpen ? <Minus size={18} strokeWidth={1.5} /> : <Plus size={18} strokeWidth={1.5} />}
            </button>
            {specsOpen && (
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
            )}
          </div>

          {allOptions.length > 0 && (
            <div className="border-b border-[rgba(11,11,12,0.14)]">
              <button
                type="button"
                onClick={() => setOptionsOpen((v) => !v)}
                aria-expanded={optionsOpen}
                className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[20px] font-medium">Комплектация</span>
                {optionsOpen ? <Minus size={18} strokeWidth={1.5} /> : <Plus size={18} strokeWidth={1.5} />}
              </button>
              {optionsOpen && (
                <ul className="pb-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-[14px] text-[#0B0B0C]">
                  {allOptions.map((opt) => (
                    <li key={opt} className="text-[#5C5A55]">— {opt}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Manager block: rendered strictly from MANAGERS[], hidden if empty */}
        {activeManager && (
          <section className="max-w-[760px] py-6 border-y border-[rgba(11,11,12,0.14)] flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {activeManager.photo && (
                <div className="w-12 h-12 bg-[#ECE9E3] border border-[rgba(11,11,12,0.14)] overflow-hidden shrink-0">
                  <img
                    src={activeManager.photo}
                    alt={activeManager.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              )}
              <div className="min-w-0">
                <p className="caption-label text-[#5C5A55]">Ваш менеджер</p>
                <p className="text-[16px] font-medium truncate">{activeManager.name}</p>
                {activeManager.role && (
                  <p className="text-[13px] text-[#5C5A55] truncate">{activeManager.role}</p>
                )}
              </div>
            </div>
            <a
              href={activeManager.phone ? `tel:${activeManager.phone.replace(/\D/g, '').replace(/^8/, '7')}` : siteSettings.phoneHref}
              onClick={() => trackEvent('call_click', { source: 'car_manager' })}
              className="text-[14px] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Позвонить
            </a>
          </section>
        )}

        {/* Similar (3) */}
        {similarCars.length > 0 && (
          <section className="space-y-8 pt-6">
            <h2 className="text-[26px] leading-[32px] font-medium">Похожие</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarCars.map((s) => (
                <CarCard key={s.id} car={s} variant="catalog" />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky Bottom Bar: flex-1 primary CTA + 3 round 44px buttons, 8px gap, 16px side padding (fits 320px cleanly) */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 bg-[#F4F2EE] border-t border-[rgba(11,11,12,0.14)]"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
      >
        <div className="max-w-[1440px] mx-auto px-4 pt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openBooking({ mode: 'testdrive', car })}
            className="flex-1 min-w-0 h-11 sm:h-12 px-3 sm:px-5 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] sm:text-[15px] font-semibold cursor-pointer hover:opacity-90 truncate"
          >
            <span className="sm:hidden">Записаться</span>
            <span className="hidden sm:inline">Записаться на тест-драйв</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            onClick={() => trackEvent('wa_click', { carId: car.id })}
            className="w-11 h-11 rounded-full border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors"
          >
            <MessageCircle size={18} strokeWidth={1.5} />
          </a>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram"
            onClick={() => trackEvent('tg_click', { carId: car.id })}
            className="w-11 h-11 rounded-full border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors"
          >
            <Send size={18} strokeWidth={1.5} />
          </a>

          <a
            href={siteSettings.phoneHref}
            aria-label="Позвонить"
            onClick={() => trackEvent('call_click', { carId: car.id })}
            className="w-11 h-11 rounded-full border border-[#0B0B0C] text-[#0B0B0C] inline-flex items-center justify-center shrink-0 hover:bg-[#0B0B0C] hover:text-[#F4F2EE] transition-colors"
          >
            <Phone size={18} strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </div>
  );
};
