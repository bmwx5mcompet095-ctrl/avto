import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Car } from '../types/car';
import { formatMileage, formatPrice, getCarUrl, getFirstCarPhoto } from '../utils/format';
import { getActiveTransitionCarId, navigateWithCarTransition } from '../utils/transition';
import { useReveal } from '../hooks/useReveal';
import { getResponsiveImage } from '../utils/responsiveImage';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';

interface CarCardProps {
  car: Car;
  variant?: 'showcase' | 'catalog';
  compact?: boolean;
  subtitleOverride?: string;
  revealDelay?: number;
}

export const CarCard: React.FC<CarCardProps> = ({
  car,
  variant = 'catalog',
  compact = false,
  subtitleOverride,
  revealDelay = 0,
}) => {
  const { isFavorite, toggleFavorite, isCompared, toggleCompare } = useApp();
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [heartTick, setHeartTick] = useState(0);
  const { ref: revealRef, visible } = useReveal<HTMLElement>(revealDelay);

  const fav = isFavorite(car.id);
  const compared = isCompared(car.id);
  const photo = getFirstCarPhoto(car);
  const imgData = photo ? getResponsiveImage(photo) : null;
  const url = getCarUrl(car);
  const isTransitionSource = getActiveTransitionCarId() === car.id;
  const sizesAttr =
    variant === 'showcase'
      ? '(max-width: 767px) 84vw, (max-width: 1200px) 50vw, 480px'
      : '(max-width: 767px) 50vw, (max-width: 1200px) 33vw, 400px';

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

  const handleFavorite = () => {
    setHeartTick((n) => n + 1);
    toggleFavorite(car.id);
  };

  return (
    <article
      ref={revealRef}
      className={`flex flex-col min-w-0 group card-press pm-reveal ${
        visible ? '' : 'pm-reveal-hidden'
      }`}
    >
      <div className="relative">
        <Link
          to={url}
          onClick={handleCardNavigate}
          className={`relative block w-full overflow-hidden rounded-[var(--r-md)] bg-[#ECE9E3] ${
            variant === 'showcase' ? 'aspect-[4/3]' : 'aspect-[3/2]'
          }`}
        >
          {imgData ? (
            <>
              {!imgLoaded && (
                <span aria-hidden="true" className="absolute inset-0 pm-skeleton" />
              )}
              <img
                src={imgData.src}
                srcSet={imgData.srcSet}
                sizes={sizesAttr}
                alt={car.title}
                loading="lazy"
                decoding="async"
                onLoad={() => setImgLoaded(true)}
                style={
                  isTransitionSource
                    ? { viewTransitionName: 'pm-car-hero-photo' }
                    : undefined
                }
                className={`w-full h-full object-cover object-center pm-car-photo card-img ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <CarPhotoPlaceholder compact={false} label="Фото готовим" />
          )}
        </Link>

        {variant === 'catalog' && photo && (
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={fav ? 'Убрать из избранного' : 'В избранное'}
            aria-pressed={fav}
            className={`pressable btn-circle absolute ${
              compact ? 'top-2 right-2 w-8 h-8' : 'top-3 right-3 w-10 h-10'
            } bg-[#F4F2EE]/90 border border-[rgba(11,11,12,0.14)] inline-flex items-center justify-center text-[#0B0B0C] cursor-pointer`}
          >
            <Heart
              key={heartTick}
              size={compact ? 15 : 18}
              strokeWidth={1.5}
              fill={fav ? 'currentColor' : 'none'}
              className={heartTick > 0 ? 'pm-heart-pop' : undefined}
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
              aria-pressed={compared}
              className={`pressable inline-flex items-center gap-1.5 text-[12px] shrink-0 cursor-pointer ${
                compared
                  ? 'text-[#0B0B0C] font-medium'
                  : 'text-[#5C5A55] hover:text-[#0B0B0C]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-3.5 h-3.5 rounded-[4px] border inline-flex items-center justify-center transition-colors duration-200 ${
                  compared
                    ? 'bg-[#0B0B0C] border-[#0B0B0C] text-[#F4F2EE]'
                    : 'border-[rgba(11,11,12,0.3)] bg-transparent'
                }`}
              >
                {compared && (
                  <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" fill="none">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="pm-check-draw"
                    />
                  </svg>
                )}
              </span>
              <span>{compared ? 'В сравнении' : 'Сравнить'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
