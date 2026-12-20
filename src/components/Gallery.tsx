import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CarPhoto } from '../types/car';
import { getActiveTransitionCarId } from '../utils/transition';
import { getResponsiveImage } from '../utils/responsiveImage';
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
  const [verticalMap, setVerticalMap] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Lightbox swipe-down-to-close state
  const lbDragStartY = useRef<number | null>(null);
  const lbDragStartTime = useRef<number>(0);
  const [lbDragY, setLbDragY] = useState(0);
  const [lbDragging, setLbDragging] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isTransitionTarget = getActiveTransitionCarId() === carId;

  useEffect(() => {
    setIndex(0);
    setLoadedMap({});
    setVerticalMap({});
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
    if (!lightboxOpen) {
      setLbDragY(0);
      setLbDragging(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(realPhotos.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen, realPhotos.length]);

  if (realPhotos.length === 0) {
    return (
      <div className="w-full px-4 md:px-0">
        <div className="aspect-[3/2] w-full overflow-hidden rounded-[var(--r-md)]">
          <CarPhotoPlaceholder compact={false} label="Фото готовим" />
        </div>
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

  const startLbDrag = (clientY: number) => {
    lbDragStartY.current = clientY;
    lbDragStartTime.current = performance.now();
    setLbDragging(true);
  };

  const moveLbDrag = (clientY: number) => {
    if (lbDragStartY.current === null) return;
    const raw = clientY - lbDragStartY.current;
    setLbDragY(raw > 0 ? raw : raw * 0.2);
  };

  const endLbDrag = () => {
    if (lbDragStartY.current === null) return;
    const elapsed = Math.max(1, performance.now() - lbDragStartTime.current);
    const velocity = lbDragY / elapsed;
    const close = lbDragY > window.innerHeight * 0.22 || (lbDragY > 50 && velocity > 0.5);
    lbDragStartY.current = null;
    setLbDragging(false);
    setLbDragY(0);
    if (close) setLightboxOpen(false);
  };

  const lbScale = Math.max(0.76, 1 - Math.max(0, lbDragY) / 900);
  const lbOpacity = Math.max(0.25, 1 - Math.max(0, lbDragY) / 520);
  const activeLbImg = getResponsiveImage(realPhotos[index]?.src || '');

  return (
    <>
      <div className="w-full px-4 md:px-0">
        <div className="relative w-full aspect-[3/2] bg-[#ECE9E3] overflow-hidden rounded-[var(--r-md)]">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            {realPhotos.map((photo, idx) => {
              const imgData = getResponsiveImage(photo.src);
              const isVertical = Boolean(verticalMap[idx]);
              return (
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
                    <span aria-hidden="true" className="absolute inset-0 pm-skeleton z-10" />
                  )}
                  {isVertical && (
                    <img
                      src={imgData.src}
                      srcSet={imgData.srcSet}
                      sizes="(max-width: 1024px) 100vw, 800px"
                      alt=""
                      aria-hidden="true"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover object-center scale-110 blur-xl brightness-90 pointer-events-none"
                    />
                  )}
                  <img
                    src={imgData.src}
                    srcSet={imgData.srcSet}
                    sizes="(max-width: 1024px) 100vw, 800px"
                    alt={`${title} — фото ${idx + 1}`}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : undefined}
                    decoding="async"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      const vertical = img.naturalHeight > img.naturalWidth;
                      setLoadedMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
                      setVerticalMap((prev) =>
                        prev[idx] === vertical ? prev : { ...prev, [idx]: vertical }
                      );
                    }}
                    style={
                      idx === 0 && isTransitionTarget
                        ? { viewTransitionName: 'pm-car-hero-photo' }
                        : undefined
                    }
                    className={`relative z-[1] w-full h-full object-center pm-car-photo transition-opacity duration-300 ${
                      isVertical ? 'object-contain' : 'object-cover'
                    } ${loadedMap[idx] ? 'opacity-100' : 'opacity-0'}`}
                  />
                </button>
              );
            })}
          </div>

          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 bg-[#0B0B0C]/78 text-[#F4F2EE] px-2.5 py-1.5 rounded-full text-[12px] leading-none tabular-nums pointer-events-none overflow-hidden z-[2]">
            <span key={index} className="pm-counter-fade inline-block">
              {index + 1} / {realPhotos.length}
            </span>
          </div>
        </div>

        {/* Thumbnail strip below main image */}
        {realPhotos.length > 1 && (
          <div
            aria-label="Миниатюры фотографий"
            className="flex gap-2 overflow-x-auto scrollbar-hide mt-3"
          >
            {realPhotos.map((photo, idx) => {
              const active = idx === index;
              const imgData = getResponsiveImage(photo.src);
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
                  className={`pressable relative w-[76px] sm:w-[92px] aspect-[3/2] shrink-0 overflow-hidden bg-[#ECE9E3] rounded-[var(--r-sm)] border transition-opacity cursor-pointer ${
                    active
                      ? 'border-[#0B0B0C] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgData.src}
                    srcSet={imgData.srcSet}
                    sizes="92px"
                    alt=""
                    loading="lazy"
                    decoding="async"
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
          className="fixed inset-0 z-50 text-[#F4F2EE] flex flex-col justify-between p-4 sm:p-6 pm-backdrop-enter"
          style={{
            backgroundColor: `rgba(11, 11, 12, ${lbOpacity})`,
            paddingTop: 'calc(env(safe-area-inset-top) + 16px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom) + 16px)',
            transition: lbDragging ? 'none' : 'background-color 280ms var(--ease-ios)',
          }}
        >
          <div className="flex items-center justify-between">
            <span key={index} className="pm-counter-fade text-[14px] tabular-nums">
              {index + 1} / {realPhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Закрыть просмотр"
              className="pressable btn-circle w-11 h-11 inline-flex items-center justify-center cursor-pointer"
            >
              <X size={24} strokeWidth={1.5} className="pm-close-x" />
            </button>
          </div>

          <div
            onTouchStart={(e) => startLbDrag(e.touches[0].clientY)}
            onTouchMove={(e) => moveLbDrag(e.touches[0].clientY)}
            onTouchEnd={endLbDrag}
            onTouchCancel={endLbDrag}
            className="flex-1 flex items-center justify-center min-h-0 py-4 overflow-hidden touch-none"
          >
            <img
              src={activeLbImg.src}
              srcSet={activeLbImg.srcSet}
              sizes="100vw"
              alt={`${title} — фото ${index + 1}`}
              style={{
                transform: `translate3d(0, ${lbDragY}px, 0) scale(${lbScale})`,
                transition: lbDragging ? 'none' : 'transform 380ms var(--ease-spring)',
                willChange: lbDragging ? 'transform' : 'auto',
              }}
              className="max-w-full max-h-full object-contain object-center pm-car-photo rounded-[var(--r-sm)]"
            />
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto scrollbar-hide">
            {realPhotos.map((p, i) => {
              const thumbImg = getResponsiveImage(p.src);
              return (
                <button
                  key={`${p.src}-thumb-${i}`}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`pressable w-16 aspect-[3/2] shrink-0 overflow-hidden rounded-[8px] border transition-opacity cursor-pointer ${
                    i === index ? 'border-[#F4F2EE] opacity-100' : 'border-transparent opacity-50 hover:opacity-85'
                  }`}
                >
                  <img
                    src={thumbImg.src}
                    srcSet={thumbImg.srcSet}
                    sizes="64px"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center pm-car-photo"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
