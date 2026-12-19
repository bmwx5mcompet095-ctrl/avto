import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CarPhoto } from '../types/car';
import { getActiveTransitionCarId } from '../utils/transition';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';

interface GalleryProps {
  carId: string;
  photos: CarPhoto[];
  title: string;
}

export const Gallery: React.FC<GalleryProps> = ({ carId, photos, title }) => {
  const realPhotos = photos.filter((p) => p?.src && !p.isPlaceholder);
  const [index, setIndex] = useState(0);
  const [loadedMap, setLoadedMap] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isTransitionTarget = getActiveTransitionCarId() === carId;

  useEffect(() => {
    setIndex(0);
    setLoadedMap({});
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [carId, title]);

  useEffect(() => {
    const thumb = thumbRefs.current[index];
    if (thumb && typeof thumb.scrollIntoView === 'function') {
      thumb.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [index]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(realPhotos.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, realPhotos.length]);

  if (realPhotos.length === 0) {
    return (
      <div className="w-full px-4 md:px-0">
        <CarPhotoPlaceholder compact={true} label="Фотографии автомобиля — по запросу" />
      </div>
    );
  }

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    setIndex(Math.max(0, Math.min(realPhotos.length - 1, nextIdx)));
  };

  const scrollToSlide = (idx: number) => {
    const el = scrollerRef.current;
    setIndex(idx);
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      left: idx * el.clientWidth,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <>
      <div className="w-full">
        <div className="relative w-full aspect-[3/2] bg-[#ECE9E3] overflow-hidden">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
          >
            {realPhotos.map((photo, idx) => (
              <button
                key={`${photo.src}-${idx}`}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  setLightboxOpen(true);
                }}
                aria-label={`Открыть фото ${idx + 1} из ${realPhotos.length}`}
                className="relative w-full h-full shrink-0 snap-center overflow-hidden cursor-zoom-in block bg-[#ECE9E3]"
              >
                {!loadedMap[idx] && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 pm-skeleton"
                  />
                )}
                <img
                  src={photo.src}
                  alt={`${title} — фото ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  onLoad={() =>
                    setLoadedMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }))
                  }
                  style={
                    idx === 0 && isTransitionTarget
                      ? { viewTransitionName: 'pm-car-hero-photo' }
                      : undefined
                  }
                  className={`w-full h-full object-contain object-center pm-car-photo transition-opacity duration-300 ${
                    loadedMap[idx] ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 bg-[#0B0B0C]/78 text-[#F4F2EE] px-2.5 py-1 text-[12px] leading-none tabular-nums pointer-events-none">
            {index + 1} / {realPhotos.length}
          </div>
        </div>

        {/* Thumbnail strip below main image */}
        {realPhotos.length > 1 && (
          <div
            aria-label="Миниатюры фотографий"
            className="flex gap-2 overflow-x-auto scrollbar-hide mt-3 px-4 md:px-0"
          >
            {realPhotos.map((photo, idx) => {
              const active = idx === index;
              return (
                <button
                  key={`${photo.src}-strip-${idx}`}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Показать фото ${idx + 1}`}
                  aria-current={active ? 'true' : undefined}
                  className={`relative w-[76px] sm:w-[92px] aspect-[3/2] shrink-0 overflow-hidden bg-[#ECE9E3] border transition-opacity cursor-pointer ${
                    active
                      ? 'border-[#0B0B0C] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover object-center pm-car-photo"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Просмотр фото"
          className="fixed inset-0 z-50 bg-[#0B0B0C] text-[#F4F2EE] flex flex-col justify-between p-4 sm:p-6 pm-fade-in-300"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[14px] tabular-nums">
              {index + 1} / {realPhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Закрыть просмотр"
              className="w-11 h-11 inline-flex items-center justify-center cursor-pointer hover:opacity-70"
            >
              <X size={24} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0 py-4 overflow-hidden">
            <img
              src={realPhotos[index]?.src}
              alt={`${title} — фото ${index + 1}`}
              className="max-w-full max-h-full object-contain object-center pm-car-photo"
            />
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto scrollbar-hide">
            {realPhotos.map((p, i) => (
              <button
                key={`${p.src}-thumb-${i}`}
                type="button"
                onClick={() => setIndex(i)}
                className={`w-16 aspect-[3/2] shrink-0 overflow-hidden border transition-opacity cursor-pointer ${
                  i === index ? 'border-[#F4F2EE] opacity-100' : 'border-transparent opacity-50 hover:opacity-85'
                }`}
              >
                <img src={p.src} alt="" className="w-full h-full object-cover object-center pm-car-photo" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
