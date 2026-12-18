import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CAR_TINT } from '../data/config';
import { CarPhoto } from '../types/car';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';
import { Icon } from './Icon';

interface GalleryProps {
  photos: CarPhoto[];
  video?: string;
  title: string;
  brand: string;
  model?: string;
  tint?: string;
  surface?: 'light' | 'dark';
}

type MediaSlide =
  | { type: 'video'; src: string; poster?: string }
  | { type: 'photo'; src: string; isPlaceholder: boolean };

export const Gallery: React.FC<GalleryProps> = ({
  photos,
  video,
  title,
  brand,
  model,
  tint = DEFAULT_CAR_TINT,
  surface = 'light',
}) => {
  const validPhotos = useMemo(
    () => photos.filter((p) => p && typeof p.src === 'string' && p.src.trim().length > 0),
    [photos]
  );

  const slides: MediaSlide[] = useMemo(() => {
    const items: MediaSlide[] = [];
    if (video && video.trim().length > 0) {
      items.push({ type: 'video', src: video.trim(), poster: validPhotos[0]?.src });
    }
    for (const p of validPhotos) {
      items.push({ type: 'photo', src: p.src, isPlaceholder: p.isPlaceholder });
    }
    return items;
  }, [video, validPhotos]);

  const [idx, setIdx] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [broken, setBroken] = useState<Record<number, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenOpen(false);
      if (e.key === 'ArrowRight' && slides.length > 1) {
        setIdx((p) => (p + 1) % slides.length);
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        setIdx((p) => (p - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenOpen, slides.length]);

  if (slides.length === 0) {
    return (
      <div className="aspect-[4/3] w-full rounded-none border border-[#E3E5E8] overflow-hidden">
        <CarPhotoPlaceholder
          brand={brand}
          model={model}
          tint={tint}
          label="Фото готовится"
          surface={surface}
        />
      </div>
    );
  }

  const safeIdx = Math.min(idx, slides.length - 1);
  const current = slides[safeIdx];

  return (
    <div className="space-y-3">
      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || slides.length < 2) return;
          const diff = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(diff) > 40) {
            setIdx((prev) =>
              diff < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length
            );
          }
        }}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-none bg-[#E7E6E3]"
      >
        {current.type === 'video' ? (
          <video
            src={current.src}
            poster={current.poster}
            controls
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : !broken[safeIdx] ? (
          <>
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              aria-label="Открыть фото на весь экран"
              className="block w-full h-full cursor-zoom-in"
            >
              <img
                src={current.src}
                alt={`${title} — фото ${safeIdx + 1}`}
                width={1200}
                height={900}
                onError={() => setBroken((prev) => ({ ...prev, [safeIdx]: true }))}
                className="w-full h-full object-cover"
              />
            </button>
            {current.isPlaceholder && (
              <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-[#0A0A0B]/85 text-[#FFFFFF] font-display text-[10px] font-semibold uppercase tracking-[0.1em] leading-none">
                ФОТО-ПРИМЕР
              </span>
            )}
          </>
        ) : (
          <CarPhotoPlaceholder
            brand={brand}
            model={model}
            tint={tint}
            label="Фото готовится"
            surface={surface}
          />
        )}

        {slides.length > 1 && (
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            <span className="px-3 h-10 inline-flex items-center bg-[#FFFFFF]/92 border border-[#E3E5E8] text-[#111317] text-[13px] tabular-nums">
              {safeIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              aria-label="Предыдущий кадр"
              onClick={() => setIdx((p) => (p - 1 + slides.length) % slides.length)}
              className="w-10 h-10 bg-[#FFFFFF]/92 border border-[#E3E5E8] text-[#111317] hover:bg-[#0A0A0B] hover:text-[#FFFFFF] hover:border-[#0A0A0B] inline-flex items-center justify-center cursor-pointer transition-colors duration-200"
            >
              <Icon name="arrow" size={16} className="rotate-180" />
            </button>
            <button
              type="button"
              aria-label="Следующий кадр"
              onClick={() => setIdx((p) => (p + 1) % slides.length)}
              className="w-10 h-10 bg-[#FFFFFF]/92 border border-[#E3E5E8] text-[#111317] hover:bg-[#0A0A0B] hover:text-[#FFFFFF] hover:border-[#0A0A0B] inline-flex items-center justify-center cursor-pointer transition-colors duration-200"
            >
              <Icon name="arrow" size={16} />
            </button>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {slides.map((s, i) => (
            <button
              key={`${s.src}-${i}`}
              type="button"
              aria-label={`Кадр ${i + 1}`}
              onClick={() => setIdx(i)}
              className={`w-24 aspect-[4/3] shrink-0 overflow-hidden rounded-none border cursor-pointer transition-all duration-200 ${
                i === safeIdx
                  ? 'border-[#111317] ring-1 ring-[#111317]'
                  : 'border-[#E3E5E8] opacity-70 hover:opacity-100'
              }`}
            >
              {s.type === 'video' ? (
                <div className="w-full h-full bg-[#0A0A0B] text-[#FFFFFF] text-[12px] flex items-center justify-center">
                  Видео
                </div>
              ) : (
                <img
                  src={s.src}
                  alt={`${title} миниатюра ${i + 1}`}
                  width={192}
                  height={144}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              )}
            </button>
          ))}
        </div>
      )}

      {fullscreenOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Фотографии ${title}`}
          onClick={() => setFullscreenOpen(false)}
          className="fixed inset-0 z-50 bg-[#0A0A0B]/95 text-[#FFFFFF] flex flex-col justify-between p-4 sm:p-6"
        >
          <div
            className="flex items-center justify-between gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-display font-bold text-[15px] sm:text-[17px]">
              {title} · {safeIdx + 1} / {slides.length}
            </p>
            <button
              type="button"
              aria-label="Закрыть просмотр"
              onClick={() => setFullscreenOpen(false)}
              className="w-11 h-11 border border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Icon name="close" size={18} />
            </button>
          </div>

          <div
            className="flex-1 flex items-center justify-center py-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {current.type === 'video' ? (
              <video
                src={current.src}
                poster={current.poster}
                controls
                playsInline
                className="max-h-full max-w-full rounded-none"
              />
            ) : (
              <img
                src={current.src}
                alt={`${title} — кадр ${safeIdx + 1}`}
                className="max-h-full max-w-full object-contain rounded-none"
              />
            )}
          </div>

          {slides.length > 1 && (
            <div
              className="flex items-center justify-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Предыдущий кадр"
                onClick={() => setIdx((p) => (p - 1 + slides.length) % slides.length)}
                className="h-11 px-5 border border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF] inline-flex items-center gap-2 cursor-pointer"
              >
                <Icon name="arrow" size={16} className="rotate-180" />
                <span>Назад</span>
              </button>
              <button
                type="button"
                aria-label="Следующий кадр"
                onClick={() => setIdx((p) => (p + 1) % slides.length)}
                className="h-11 px-5 border border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Вперёд</span>
                <Icon name="arrow" size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
