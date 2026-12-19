import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CarPhoto } from '../types/car';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';

interface GalleryProps {
  photos: CarPhoto[];
  title: string;
}

export const Gallery: React.FC<GalleryProps> = ({ photos, title }) => {
  const realPhotos = photos.filter((p) => p?.src && !p.isPlaceholder);
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIndex(0);
  }, [title]);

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
      <div className="w-full aspect-[3/2] bg-[#E6E3DD]">
        <CarPhotoPlaceholder />
      </div>
    );
  }

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    setIndex(Math.max(0, Math.min(realPhotos.length - 1, nextIdx)));
  };

  return (
    <>
      <div className="relative w-full bg-[#E6E3DD]">
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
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
              className="w-full shrink-0 snap-center aspect-[3/2] overflow-hidden cursor-zoom-in block"
            >
              <img
                src={photo.src}
                alt={`${title} — фото ${idx + 1}`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>

        <div className="absolute bottom-4 right-4 bg-[#0B0B0C]/75 text-[#F4F2EE] px-2.5 py-1 text-[12px] tabular-nums pointer-events-none">
          {index + 1} / {realPhotos.length}
        </div>
      </div>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Просмотр фото"
          className="fixed inset-0 z-50 bg-[#0B0B0C] text-[#F4F2EE] flex flex-col justify-between p-4 sm:p-6"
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
              className="max-w-full max-h-full object-contain"
            />
          </div>

          <div className="flex items-center justify-center gap-4 overflow-x-auto scrollbar-hide">
            {realPhotos.map((p, i) => (
              <button
                key={`${p.src}-thumb-${i}`}
                type="button"
                onClick={() => setIndex(i)}
                className={`w-16 h-12 shrink-0 overflow-hidden border transition-opacity cursor-pointer ${
                  i === index ? 'border-[#F4F2EE] opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                }`}
              >
                <img src={p.src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
