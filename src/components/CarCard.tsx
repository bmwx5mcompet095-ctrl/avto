import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, getUpcomingMoscowSlots } from '../data/config';
import { Car } from '../types/car';
import {
  formatMileage,
  formatPrice,
  getCarTint,
  getCarUrl,
  getStatusLabel,
  hasCarPhotos,
} from '../utils/format';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';
import { Icon } from './Icon';

interface CarCardProps {
  car: Car;
  eager?: boolean;
  variant?: 'grid' | 'list';
  surface?: 'light' | 'dark';
}

export const CarCard: React.FC<CarCardProps> = ({
  car,
  eager = false,
  variant = 'grid',
  surface = 'light',
}) => {
  const { isFavorite, toggleFavorite, openLeadModal } = useApp();
  const [imgBroken, setImgBroken] = useState(false);

  const isLight = surface === 'light';
  const fav = isFavorite(car.id);
  const tint = getCarTint(car);
  const cover = car.photos[0];
  const hasCutout = Boolean(car.cutout && car.cutout.trim().length > 0) && !imgBroken;
  const hasPhoto = hasCarPhotos(car) && (hasCutout || Boolean(cover?.src)) && !imgBroken;
  const isOrderOrReserved = car.status === 'order' || car.status === 'reserved';

  const nextSlot = useMemo(
    () => getUpcomingMoscowSlots(SITE_CONFIG.slots)[0]?.fullLabel,
    []
  );

  const isList = variant === 'list';

  return (
    <article
      className={`pb-8 border-b text-left flex flex-col gap-4 ${
        isLight ? 'border-[#E3E5E8] text-[#111317]' : 'border-[#2A2D33] text-[#FFFFFF]'
      }`}
    >
      <div className={isList ? 'grid grid-cols-1 md:grid-cols-12 gap-6 items-start' : 'space-y-4'}>
        {/* Фото 4:3, 0px радиус, сердце в правом верхнем углу */}
        <div className={isList ? 'md:col-span-5 relative' : 'relative'}>
          <Link
            to={getCarUrl(car)}
            aria-label={car.title}
            className="block relative aspect-[4/3] w-full overflow-hidden rounded-none bg-[#E7E6E3]"
          >
            {hasCutout && car.cutout ? (
              <div className="w-full h-full relative flex items-center justify-center p-4 bg-[#E7E6E3]">
                <img
                  src={car.cutout}
                  alt={`${car.title}, ${car.year}`}
                  width={800}
                  height={600}
                  loading={eager ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={() => setImgBroken(true)}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : hasPhoto && cover ? (
              <>
                <img
                  src={cover.src}
                  alt={`${car.title}, ${car.year}`}
                  width={800}
                  height={600}
                  loading={eager ? 'eager' : 'lazy'}
                  decoding="async"
                  onError={() => setImgBroken(true)}
                  className="w-full h-full object-cover"
                />
                {cover.isPlaceholder && (
                  <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 bg-[#0A0A0B]/85 text-[#FFFFFF] font-display text-[10px] font-semibold uppercase tracking-[0.1em] leading-none">
                    ФОТО-ПРИМЕР
                  </span>
                )}
              </>
            ) : (
              <CarPhotoPlaceholder
                brand={car.brand}
                model={car.model}
                label="Фото готовится"
                tint={tint}
                surface={surface}
              />
            )}
          </Link>

          <button
            type="button"
            aria-label={fav ? 'Убрать из сохранённых' : 'Сохранить в избранное'}
            aria-pressed={fav}
            onClick={() => toggleFavorite(car.id)}
            className={`absolute top-2.5 right-2.5 z-10 w-10 h-10 inline-flex items-center justify-center cursor-pointer transition-colors duration-200 ${
              fav
                ? 'bg-[#0A0A0B] text-[#FFFFFF]'
                : 'bg-[#FFFFFF]/88 text-[#111317] hover:bg-[#FFFFFF]'
            }`}
          >
            <Icon name="heart" size={18} filled={fav} />
          </button>
        </div>

        {/* Редакционное описание под фото: полное название без обрезки, строка характеристик, цена, слот */}
        <div className={isList ? 'md:col-span-7 flex flex-col justify-between gap-3 pt-1' : 'space-y-2'}>
          {isOrderOrReserved && (
            <p className={`text-[12px] font-medium ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
              {getStatusLabel(car.status)}
            </p>
          )}

          <h3 className="font-display font-bold text-[21px] sm:text-[22px] leading-[1.18] tracking-[-0.01em]">
            <Link
              to={getCarUrl(car)}
              className={`transition-colors duration-200 ${
                isLight ? 'hover:text-[#5A5F66]' : 'hover:text-[#9AA0A6]'
              }`}
            >
              {car.title}
            </Link>
          </h3>

          <p
            className={`text-[14px] leading-[1.4] tabular-nums ${
              isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'
            }`}
          >
            {car.year} · {formatMileage(car.mileage)} · {car.power}{'\u00A0'}л.с.
          </p>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 pt-1">
            <span className="font-display font-bold text-[22px] leading-none tabular-nums whitespace-nowrap">
              {formatPrice(car.price)}
            </span>
            <span className={`text-[12px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
              Цена в договоре
            </span>
          </div>

          <div className="pt-1">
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
              className={`min-h-[36px] inline-flex items-center text-[13px] font-medium underline underline-offset-4 cursor-pointer transition-colors duration-200 text-left tabular-nums ${
                isLight
                  ? 'text-[#111317] hover:text-[#5A5F66]'
                  : 'text-[#FFFFFF] hover:text-[#9AA0A6]'
              }`}
            >
              {nextSlot ? `Записаться: ${nextSlot}` : 'Записаться на осмотр'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
