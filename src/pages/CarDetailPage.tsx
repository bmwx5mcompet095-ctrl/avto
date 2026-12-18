import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CarCard } from '../components/CarCard';
import { CreditCalculator } from '../components/CreditCalculator';
import { Gallery } from '../components/Gallery';
import { Icon } from '../components/Icon';
import { ManagerBlock } from '../components/ManagerBlock';
import { Button, Sheet, Stamp } from '../components/ui/UiKit';
import { useApp } from '../context/AppContext';
import {
  FINANCE_CONFIG,
  SITE_CONFIG,
  getUpcomingMoscowSlots,
  isDataFilled,
} from '../data/config';
import { trackEvent } from '../utils/analytics';
import {
  buildCarWhatsAppText,
  buildWhatsAppUrl,
  calculateMonthlyPayment,
  formatMileage,
  formatOwnersLabel,
  formatPrice,
  getCarBrandSlug,
  getCarCheckTitle,
  getCarSlug,
  getCarUrl,
  getCarVerificationStamp,
  getStatusLabel,
  hasCarPhotos,
  sortWithPhotosFirst,
} from '../utils/format';
import { getCarProductSchema, usePageSeo } from '../utils/seo';

export const CarDetailPage: React.FC = () => {
  const { brand, slug, id } = useParams<{ brand?: string; slug?: string; id?: string }>();
  const {
    publicCars,
    siteSettings,
    isFavorite,
    toggleFavorite,
    markCarViewed,
    openLeadModal,
  } = useApp();

  const car = useMemo(() => {
    if (id) return publicCars.find((c) => c.id === id);
    if (brand && slug) {
      return publicCars.find(
        (c) =>
          (getCarBrandSlug(c) === brand && getCarSlug(c) === slug) ||
          c.slug === slug
      );
    }
    return undefined;
  }, [publicCars, brand, slug, id]);

  useEffect(() => {
    if (car) markCarViewed(car.id);
  }, [car, markCarViewed]);

  const [openOptionGroup, setOpenOptionGroup] = useState<string | null>(null);
  const [calcSheetOpen, setCalcSheetOpen] = useState(false);

  const carSchema = useMemo(() => (car ? getCarProductSchema(car) : undefined), [car]);

  usePageSeo({
    title: car
      ? `${car.title}, ${car.year} — ${formatPrice(car.price)} | ${SITE_CONFIG.brandName}`
      : `Автомобиль не найден — ${SITE_CONFIG.brandName}`,
    description: car ? car.description : 'Запрошенная карточка автомобиля не найдена.',
    image: car?.photos[0]?.src,
    canonicalPath: car ? getCarUrl(car) : '/catalog',
    noIndex: !car,
    jsonLd: carSchema,
  });

  // Похожие — строго только автомобили с реальными/прикреплёнными фото
  const similarCars = useMemo(() => {
    if (!car) return [];
    const othersWithPhotos = publicCars.filter(
      (c) => c.id !== car.id && hasCarPhotos(c)
    );
    const sameBrand = othersWithPhotos.filter((c) => c.brand === car.brand);
    const sameBody = othersWithPhotos.filter(
      (c) => c.brand !== car.brand && c.bodyType === car.bodyType
    );
    const rest = othersWithPhotos.filter(
      (c) => c.brand !== car.brand && c.bodyType !== car.bodyType
    );
    return sortWithPhotosFirst([...sameBrand, ...sameBody, ...rest]).slice(0, 3);
  }, [publicCars, car]);

  const nextSlot = useMemo(
    () => getUpcomingMoscowSlots(SITE_CONFIG.slots)[0]?.fullLabel,
    []
  );

  if (!car) {
    return (
      <section className="bg-[#FFFFFF] text-[#111317] py-16 text-left">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-5">
          <h1 className="font-display font-extrabold text-[32px] sm:text-[44px] leading-[1.06] tracking-[-0.02em]">
            Автомобиль снят с продажи или ссылка устарела
          </h1>
          <Link
            to="/catalog"
            className="min-h-[48px] px-6 bg-[#0A0A0B] text-[#FFFFFF] inline-flex items-center font-display text-[13px] font-semibold uppercase tracking-[0.06em]"
          >
            Перейти в каталог
          </Link>
        </div>
      </section>
    );
  }

  const fav = isFavorite(car.id);
  const stamp = getCarVerificationStamp(car);
  const downPct = FINANCE_CONFIG.defaultDownPercent;
  const termMo = FINANCE_CONFIG.defaultTermMonths;
  const ratePct = siteSettings.creditRatePercent ?? SITE_CONFIG.creditRate ?? 0;
  const monthly = calculateMonthlyPayment(car.price, downPct, termMo, ratePct);
  const discountRub = car.priceOld && car.priceOld > car.price ? car.priceOld - car.price : 0;

  const trimmedDescription =
    car.description.length > 320
      ? `${car.description.slice(0, 317).trimEnd()}...`
      : car.description;

  const whatsappUrl = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    buildCarWhatsAppText({ car, slot: nextSlot, withExpert: 'own' })
  );

  const specRows = [
    { label: 'Год выпуска', value: String(car.year) },
    { label: 'Пробег', value: formatMileage(car.mileage) },
    { label: 'Двигатель', value: car.engine },
    ...(car.fuel ? [{ label: 'Топливо', value: car.fuel }] : []),
    { label: 'Коробка передач', value: car.gearbox },
    { label: 'Привод', value: car.drive },
    { label: 'Кузов', value: car.bodyType },
    { label: 'Цвет', value: car.color },
    { label: 'Владельцы', value: formatOwnersLabel(car.owners) },
  ];

  const optionEntries = Object.entries(car.options) as Array<[string, string[]]>;

  const history = car.priceHistory || [{ date: 'Сегодня', price: car.price }];
  const prices = history.map((h) => h.price);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const spanP = Math.max(500_000, maxP - minP);
  const stepWidth = history.length > 1 ? 300 / history.length : 300;
  const stepPoints = history.map((pt, i) => {
    const x1 = Math.round(i * stepWidth);
    const x2 = Math.round((i + 1) * stepWidth);
    const y = Math.round(70 - ((pt.price - minP) / spanP) * 44);
    return { x1, x2, y, date: pt.date, price: pt.price };
  });
  const polylinePath = stepPoints
    .map((p, idx) => (idx === 0 ? `M ${p.x1} ${p.y} H ${p.x2}` : `V ${p.y} H ${p.x2}`))
    .join(' ');

  return (
    <div className="pb-20 md:pb-0 bg-[#FFFFFF] text-[#111317]">
      {/* Верхний экран: чистый белый лист без рамок */}
      <section className="py-8 sm:py-12 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-6 text-left">
          <Breadcrumbs
            items={[
              { label: 'Главная', to: '/' },
              { label: 'Каталог', to: '/catalog' },
              { label: car.brand, to: `/catalog?brand=${encodeURIComponent(car.brand)}` },
              { label: car.model },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-7">
              <Gallery
                photos={car.photos}
                video={car.video}
                title={car.title}
                brand={car.brand}
                model={car.model}
              />
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#5A5F66]">
                <span className="tabular-nums">арт. {car.sku}</span>
                <Stamp tone={stamp.status === 'ok' ? 'ok' : 'checking'}>
                  {stamp.label}
                </Stamp>
                <span>{getStatusLabel(car.status)}</span>
                {SITE_CONFIG.sampleMode && car.photos[0]?.isPlaceholder && (
                  <span className="font-display text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5A5F66]">
                    ПРИМЕР ДАННЫХ
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <h1 className="font-display font-extrabold text-[30px] sm:text-[42px] leading-[1.06] tracking-[-0.02em] text-[#111317]">
                    {car.title}
                  </h1>
                  {car.trim && (
                    <p className="text-[14px] text-[#5A5F66]">{car.trim}</p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={fav ? 'Убрать из сохранённых' : 'Сохранить'}
                  aria-pressed={fav}
                  onClick={() => toggleFavorite(car.id)}
                  className={`w-11 h-11 shrink-0 border inline-flex items-center justify-center cursor-pointer transition-colors duration-200 ${
                    fav
                      ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
                      : 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8] hover:border-[#111317]'
                  }`}
                >
                  <Icon name="heart" size={18} filled={fav} />
                </button>
              </div>

              {/* Цена без коробки, только нижняя линия */}
              <div className="pb-5 border-b border-[#E3E5E8] space-y-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-display font-bold text-[30px] sm:text-[36px] leading-none text-[#111317] tabular-nums">
                    {formatPrice(car.price)}
                  </span>
                  {discountRub > 0 && car.priceOld && (
                    <>
                      <span className="text-[15px] text-[#9AA0A6] line-through tabular-nums">
                        {formatPrice(car.priceOld)}
                      </span>
                      <span className="text-[12px] text-[#111317] tabular-nums">
                        Снижена на {formatPrice(discountRub)}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[13px] text-[#5A5F66] tabular-nums">
                  Цена в договоре · зафиксируется на {SITE_CONFIG.priceLockHours}{'\u00A0'}ч при записи
                </p>
              </div>

              {/* 4 ключевых показателя открытой сеткой с разделителями */}
              <dl className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#E3E5E8] pb-5 gap-y-4 gap-x-4 text-left">
                <div>
                  <dt className="text-[12px] text-[#5A5F66]">Год</dt>
                  <dd className="text-[15px] font-medium tabular-nums mt-0.5 text-[#111317]">
                    {car.year}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#5A5F66]">Пробег</dt>
                  <dd className="text-[15px] font-medium tabular-nums mt-0.5 text-[#111317]">
                    {formatMileage(car.mileage)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#5A5F66]">Мощность</dt>
                  <dd className="text-[15px] font-medium tabular-nums mt-0.5 text-[#111317]">
                    {car.power}{'\u00A0'}л.с.
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[#5A5F66]">ПТС</dt>
                  <dd className="text-[15px] font-medium tabular-nums mt-0.5 text-[#111317]">
                    {formatOwnersLabel(car.owners)}
                  </dd>
                </div>
              </dl>

              <div className="space-y-3">
                <Button
                  variant="primary"
                  shape="rect"
                  fullWidth
                  onClick={() =>
                    openLeadModal({
                      type: 'booking',
                      title: 'Записаться на осмотр',
                      subtitle: `${car.title}, арт. ${car.sku}`,
                      slot: nextSlot,
                      car,
                    })
                  }
                >
                  Записаться на осмотр{nextSlot ? ` · ${nextSlot}` : ''}
                </Button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('click_whatsapp', {
                        sku: car.sku,
                        source: 'car_detail',
                      })
                    }
                    className="min-h-[48px] px-5 border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF] font-display text-[12px] font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
                  >
                    Написать в WhatsApp
                  </a>

                  <a
                    href={siteSettings.phoneHref}
                    onClick={() =>
                      trackEvent('click_call', {
                        sku: car.sku,
                        source: 'car_detail',
                      })
                    }
                    className="min-h-[48px] px-5 border border-[#E3E5E8] bg-[#FFFFFF] text-[#111317] hover:border-[#111317] font-display text-[12px] font-semibold uppercase tracking-[0.06em] tabular-nums inline-flex items-center justify-center gap-2 transition-colors duration-200 whitespace-nowrap"
                  >
                    <Icon name="call" size={15} />
                    <span>Позвонить</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setCalcSheetOpen(true)}
                    className="min-h-[40px] text-[13px] font-medium text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 cursor-pointer tabular-nums"
                  >
                    Рассчитать кредит (от{'\u00A0'}{formatPrice(monthly)}/мес)
                  </button>
                  <Link
                    to="/pravila"
                    className="min-h-[40px] inline-flex items-center text-[13px] text-[#5A5F66] hover:text-[#111317] underline underline-offset-4"
                  >
                    Правила сделки
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ЦЕНА В ДОГОВОРЕ И ИСТОРИЯ ЦЕНЫ (#0A0A0B) */}
      <section className="bg-[#0A0A0B] text-[#FFFFFF] py-14 sm:py-20 border-b border-[#2A2D33]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start text-left">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-1.5">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#9AA0A6]">
                Правило 2 · Одна цена
              </p>
              <h2 className="font-display font-extrabold text-[28px] sm:text-[38px] leading-[1.08] tracking-[-0.02em]">
                Цена в договоре
              </h2>
            </div>

            <div className="border-t border-[#2A2D33] pt-5 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-[#2A2D33]">
                <span className="text-[14px] text-[#9AA0A6]">Итоговая сумма по договору</span>
                <span className="font-display font-bold text-[30px] sm:text-[34px] leading-none text-[#FFFFFF] tabular-nums">
                  {formatPrice(car.price)}
                </span>
              </div>

              <dl className="space-y-3.5 text-[14px]">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                  <dt className="sm:col-span-4 text-[#9AA0A6]">В цене</dt>
                  <dd className="sm:col-span-8 text-[#FFFFFF]">{car.priceIncludes}</dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                  <dt className="sm:col-span-4 text-[#9AA0A6]">Отдельно</dt>
                  <dd className="sm:col-span-8 text-[#FFFFFF]">{car.priceExcludes}</dd>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                  <dt className="sm:col-span-4 text-[#9AA0A6]">Фиксация цены</dt>
                  <dd className="sm:col-span-8 text-[#FFFFFF] tabular-nums">
                    Цена зафиксируется на {SITE_CONFIG.priceLockHours}{'\u00A0'}ч при записи на осмотр
                  </dd>
                </div>
                {isDataFilled(car.priceBasis) && (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 pt-3 border-t border-[#2A2D33]">
                    <dt className="sm:col-span-4 text-[#9AA0A6]">Обоснование цены</dt>
                    <dd className="sm:col-span-8 text-[#9AA0A6]">{car.priceBasis}</dd>
                  </div>
                )}
              </dl>

              {isDataFilled(SITE_CONFIG.contractSampleUrl) && (
                <div className="pt-2">
                  <a
                    href={SITE_CONFIG.contractSampleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 border border-[#FFFFFF]/35 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B] inline-flex items-center font-display text-[12px] font-semibold uppercase tracking-[0.06em] transition-colors"
                  >
                    Образец договора (PDF)
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-1.5">
              <p className="text-[12px] uppercase tracking-[0.08em] text-[#9AA0A6]">
                Динамика публикации
              </p>
              <h3 className="font-display font-bold text-[24px] sm:text-[30px] leading-tight">
                История цены
              </h3>
            </div>

            <div className="border-t border-[#2A2D33] pt-5 space-y-4">
              <svg
                viewBox="0 0 300 90"
                className="w-full h-24 overflow-visible"
                role="img"
                aria-label="Ступенчатый график истории цены"
              >
                <line x1="0" y1="80" x2="300" y2="80" stroke="#2A2D33" strokeWidth="1" />
                <path d={polylinePath} fill="none" stroke="#FFFFFF" strokeWidth="2" />
                {stepPoints.map((pt, idx) => (
                  <circle
                    key={`${pt.date}-${idx}`}
                    cx={pt.x1}
                    cy={pt.y}
                    r="3.5"
                    fill="#0A0A0B"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                ))}
              </svg>

              <dl className="divide-y divide-[#2A2D33] border-t border-[#2A2D33] text-[14px]">
                {history.map((item, idx) => (
                  <div
                    key={`${item.date}-${idx}`}
                    className="py-2.5 flex items-baseline justify-between gap-4"
                  >
                    <dt className="text-[#9AA0A6] tabular-nums">{item.date}</dt>
                    <dd
                      className={`font-medium tabular-nums ${
                        idx === history.length - 1 ? 'text-[#FFFFFF]' : 'text-[#9AA0A6]'
                      }`}
                    >
                      {formatPrice(item.price)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Параметры + Что проверено + Экспертиза (открытые таблицы на #FFFFFF) */}
      <section className="bg-[#FFFFFF] text-[#111317] py-14 sm:py-20 border-b border-[#E3E5E8]">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 text-left">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[34px] leading-tight tracking-[-0.02em]">
              Параметры
            </h2>
            <dl className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8] text-[15px]">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="py-3 flex items-baseline justify-between gap-4"
                >
                  <dt className="text-[#5A5F66]">{row.label}</dt>
                  <dd className="tabular-nums text-right text-[#111317]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display font-extrabold text-[26px] sm:text-[34px] leading-tight tracking-[-0.02em]">
                Что проверено
              </h2>
              <Link
                to="/ekspertiza"
                className="min-h-[40px] inline-flex items-center text-[13px] font-medium text-[#111317] underline underline-offset-4"
              >
                Страница экспертизы
              </Link>
            </div>

            <div className="border-l-2 border-[#0A0A0B] pl-5 py-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-[15px]">
                  Правило 1 · Ваш независимый эксперт ({SITE_CONFIG.expertSlotMinutes}{'\u00A0'}мин)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openLeadModal({
                      type: 'booking',
                      title: 'Записаться со своим экспертом',
                      subtitle: `${car.title}, арт. ${car.sku}`,
                      withExpert: 'own',
                      car,
                    })
                  }
                  className="text-[13px] font-medium underline underline-offset-4 cursor-pointer"
                >
                  Забронировать пост
                </button>
              </div>
              <p className="text-[14px] text-[#5A5F66]">
                На время осмотра автомобиль закреплён за вами на {SITE_CONFIG.expertHoldHours}{'\u00A0'}ч: доступны подъёмник, освещение и разъём OBD-II.
              </p>
            </div>

            <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
              {car.checks.map((item) => (
                <div key={item.key} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.status === 'ok' ? (
                        <span className="text-[#111317] inline-flex items-center gap-1.5 text-[14px] font-medium">
                          <Icon name="check" size={14} />
                          <span>{getCarCheckTitle(item.key)}</span>
                        </span>
                      ) : item.status === 'checking' ? (
                        <span className="text-[#111317] text-[14px] font-medium">
                          {getCarCheckTitle(item.key)} · проверяем
                        </span>
                      ) : (
                        <span className="text-[#5A5F66] text-[14px] font-medium">
                          {getCarCheckTitle(item.key)} · ожидается
                        </span>
                      )}
                    </div>
                    <span className="text-[13px] text-[#5A5F66] tabular-nums">{item.date}</span>
                  </div>
                  <p className="text-[14px] text-[#5A5F66]">{item.note}</p>
                  {item.docUrl && (
                    <a
                      href={item.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-[13px] text-[#111317] underline underline-offset-4 pt-1"
                    >
                      Документ проверки
                    </a>
                  )}
                </div>
              ))}
            </div>

            {trimmedDescription && (
              <p className="text-[15px] leading-[1.6] text-[#111317]">{trimmedDescription}</p>
            )}

            {optionEntries.length > 0 && (
              <div className="border-t border-[#E3E5E8] divide-y divide-[#E3E5E8]">
                {optionEntries.map(([group, list]) => {
                  const isOpen = openOptionGroup === group;
                  return (
                    <div key={group}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenOptionGroup(isOpen ? null : group)}
                        className="w-full min-h-[52px] py-3.5 flex items-center justify-between gap-4 cursor-pointer text-left"
                      >
                        <span className="font-display font-semibold text-[16px] leading-tight capitalize">
                          {group}
                        </span>
                        <Icon name={isOpen ? 'close' : 'plus'} size={18} />
                      </button>
                      {isOpen && (
                        <ul className="pb-4 space-y-1.5 text-[14px] text-[#5A5F66]">
                          {list.map((opt) => (
                            <li key={opt}>— {opt}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Блок контакта + Похожие (строго только с фото, D-карточки без рамок) */}
      <section className="bg-[#FFFFFF] text-[#111317] py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto px-4 md:px-8 space-y-14 text-left">
          <ManagerBlock car={car} slotLabel={nextSlot} surface="light" />

          {similarCars.length > 0 && (
            <div className="space-y-8">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#E3E5E8] pb-4">
                <h2 className="font-display font-extrabold text-[26px] sm:text-[34px] leading-tight tracking-[-0.02em]">
                  Похожие автомобили
                </h2>
                <Link
                  to="/catalog"
                  className="font-display text-[12px] font-semibold uppercase tracking-[0.06em] text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 shrink-0"
                >
                  Весь каталог
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
                {similarCars.map((item) => (
                  <CarCard key={item.id} car={item} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <Sheet
        open={calcSheetOpen}
        onClose={() => setCalcSheetOpen(false)}
        title={`Расчёт кредита · ${car.title}`}
        subtitle={`Цена ${formatPrice(car.price)}`}
      >
        <CreditCalculator
          initialPrice={car.price}
          car={car}
          onAfterAction={() => setCalcSheetOpen(false)}
        />
      </Sheet>

      {/* Мобильная липкая панель <= 15% экрана */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[64px] bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E3E5E8] px-4 flex items-center gap-3 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={() =>
            openLeadModal({
              type: 'booking',
              title: 'Записаться на осмотр',
              subtitle: `${car.title}, арт. ${car.sku}`,
              slot: nextSlot,
              car,
            })
          }
          className="h-11 flex-1 rounded-full bg-[#0A0A0B] text-[#FFFFFF] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center cursor-pointer"
        >
          Записаться
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent('click_whatsapp', {
              sku: car.sku,
              source: 'sticky_mobile_bar',
            })
          }
          className="h-11 flex-1 rounded-full border border-[#111317] text-[#111317] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center justify-center"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
};
