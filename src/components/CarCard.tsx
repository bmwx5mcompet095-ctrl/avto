import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Car } from '../types/car';
import { formatMileage, formatPrice, getCarUrl, getFirstCarPhoto } from '../utils/format';
import { getActiveTransitionCarId, navigateWithCarTransition } from '../utils/transition';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';

interface CarCardProps {
  car: Car;
  variant?: 'showcase' | 'catalog';
  compact?: boolean;
  subtitleOverride?: string;
}

export const CarCard: React.FC<CarCardProps> = ({
  car,
  variant = 'catalog',
  compact = false,
  subtitleOverride,
}) => {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare } = useApp();
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);

  const fav = isFavorite(car.id);
  const compared = isCompared(car.id);
  const photo = getFirstCarPhoto(car);
  const url = getCarUrl(car);
  const isTransitionSource = getActiveTransitionCarId() === car.id;

  const metaLine =
    subtitleOverride ||
    (variant === 'showcase'
      ? `${car.year} · ${formatMileage(car.mileage)}`
      : `${car.year} · ${formatMileage(car.mileage)}${compact ? '' : ` · ${car.gearbox}`}`);

  const handleCardNavigate = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateWithCarTransition(car.id, () => navigate(url));
  };

  return (
    <article className="flex flex-col min-w-0 group transition-transform duration-150 active:scale-[0.98]">
      <div className="relative">
        <Link
          to={url}
          onClick={handleCardNavigate}
          className={`relative block w-full overflow-hidden ${
            photo
              ? variant === 'showcase'
                ? 'aspect-[4/3] bg-[#ECE9E3]'
                : 'aspect-[3/2] bg-[#ECE9E3]'
              : ''
          }`}
        >
          {photo ? (
            <>
              {!imgLoaded && (
                <span aria-hidden="true" className="absolute inset-0 pm-skeleton" />
              )}
              <img
                src={photo}
                alt={car.title}
                loading="lazy"
                onLoad={() => setImgLoaded(true)}
                style={
                  isTransitionSource
                    ? { viewTransitionName: 'pm-car-hero-photo' }
                    : undefined
                }
                className={`w-full h-full object-cover object-center pm-car-photo transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.03] ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <CarPhotoPlaceholder compact={true} />
          )}
        </Link>

        {variant === 'catalog' && photo && (
          <button
            type="button"
            onClick={() => toggleFavorite(car.id)}
            aria-label={fav ? 'Убрать из избранного' : 'В избранное'}
            className={`absolute ${
              compact ? 'top-2 right-2 w-8 h-8' : 'top-3 right-3 w-10 h-10'
            } bg-[#F4F2EE]/90 border border-[rgba(11,11,12,0.14)] inline-flex items-center justify-center text-[#0B0B0C] hover:bg-[#F4F2EE] cursor-pointer`}
          >
            <Heart
              size={compact ? 15 : 18}
              strokeWidth={1.5}
              fill={fav ? '#0B0B0C' : 'none'}
            />
          </button>
        )}
      </div>

      <div className={`${compact ? 'pt-2 space-y-0.5' : 'pt-3 space-y-1'}`}>
        <div
          className={`flex ${
            compact
              ? 'flex-col gap-0.5'
              : 'items-baseline justify-between gap-3'
          }`}
        >
          <Link
            to={url}
            onClick={handleCardNavigate}
            className={`${
              compact ? 'text-[14px] leading-[18px]' : 'text-[16px] leading-[22px]'
            } font-medium text-[#0B0B0C] hover:opacity-65 transition-opacity truncate`}
          >
            {car.title}
          </Link>
          <span
            className={`${
              compact ? 'text-[14px] leading-[18px]' : 'text-[16px] leading-[22px]'
            } font-medium text-[#0B0B0C] tabular-nums shrink-0`}
          >
            {formatPrice(car.price)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p
            className={`${
              compact ? 'text-[12px] leading-[16px]' : 'text-[14px] leading-[20px]'
            } text-[#5C5A55] tabular-nums truncate`}
          >
            {metaLine}
          </p>
          {variant === 'catalog' && !compact && (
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
