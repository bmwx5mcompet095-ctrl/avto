import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Car } from '../types/car';
import { formatMileage, formatPrice, getCarUrl, getFirstCarPhoto } from '../utils/format';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';

interface CarCardProps {
  car: Car;
  variant?: 'showcase' | 'catalog';
  subtitleOverride?: string;
}

export const CarCard: React.FC<CarCardProps> = ({
  car,
  variant = 'catalog',
  subtitleOverride,
}) => {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare } = useApp();
  const fav = isFavorite(car.id);
  const compared = isCompared(car.id);
  const photo = getFirstCarPhoto(car);
  const url = getCarUrl(car);

  const metaLine =
    subtitleOverride ||
    (variant === 'showcase'
      ? `${car.year} · ${formatMileage(car.mileage)}`
      : `${car.year} · ${formatMileage(car.mileage)} · ${car.gearbox}`);

  return (
    <article className="flex flex-col min-w-0 group">
      <div className="relative">
        <Link
          to={url}
          className={`block w-full overflow-hidden bg-[#E6E3DD] ${
            variant === 'showcase' ? 'aspect-[4/5]' : 'aspect-[4/3]'
          }`}
        >
          {photo ? (
            <img
              src={photo}
              alt={car.title}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <CarPhotoPlaceholder />
          )}
        </Link>

        {variant === 'catalog' && (
          <button
            type="button"
            onClick={() => toggleFavorite(car.id)}
            aria-label={fav ? 'Убрать из избранного' : 'В избранное'}
            className="absolute top-3 right-3 w-10 h-10 bg-[#F4F2EE]/90 border border-[rgba(11,11,12,0.14)] inline-flex items-center justify-center text-[#0B0B0C] hover:bg-[#F4F2EE] cursor-pointer"
          >
            <Heart
              size={18}
              strokeWidth={1.5}
              fill={fav ? '#0B0B0C' : 'none'}
            />
          </button>
        )}
      </div>

      <div className="pt-3 space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <Link
            to={url}
            className="text-[16px] leading-[22px] font-medium text-[#0B0B0C] hover:opacity-65 transition-opacity truncate"
          >
            {car.title}
          </Link>
          <span className="text-[16px] leading-[22px] font-medium text-[#0B0B0C] tabular-nums shrink-0">
            {formatPrice(car.price)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-[14px] leading-[20px] text-[#5C5A55] tabular-nums truncate">
            {metaLine}
          </p>
          {variant === 'catalog' && (
            <button
              type="button"
              onClick={() => toggleCompare(car.id)}
              className={`text-[12px] shrink-0 underline-offset-4 cursor-pointer ${
                compared
                  ? 'text-[#0B0B0C] font-medium underline'
                  : 'text-[#5C5A55] hover:text-[#0B0B0C] hover:underline'
              }`}
            >
              {compared ? 'В сравнении' : 'Сравнить'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
