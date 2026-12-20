import React, { useState } from 'react';
import { getResponsiveImage } from '../utils/responsiveImage';

interface SalonImageProps {
  src: string;
  alt: string;
  loading?: 'lazy' | 'eager';
  allowFullWidth?: boolean;
  className?: string;
}

/**
 * Enforces Part 1 #1:
 * Only photos with naturalWidth >= 1200 may span full width.
 * Smaller images (e.g., 640px salon photos) stay <= 50% width in 3:2 aspect mosaic.
 */
export const SalonImage: React.FC<SalonImageProps> = ({
  src,
  alt,
  loading = 'lazy',
  allowFullWidth = false,
  className = '',
}) => {
  const [naturalWidth, setNaturalWidth] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const canFull = allowFullWidth && naturalWidth !== null && naturalWidth >= 1200;
  const imgData = getResponsiveImage(src);

  return (
    <div
      className={`relative aspect-[3/2] overflow-hidden bg-[#E6E3DD] rounded-[var(--r-md)] ${
        allowFullWidth && !canFull ? 'w-1/2' : 'w-full'
      } ${className}`}
    >
      {!loaded && <span aria-hidden="true" className="absolute inset-0 pm-skeleton" />}
      <img
        src={imgData.src}
        srcSet={imgData.srcSet}
        sizes={canFull ? '100vw' : '(max-width: 767px) 50vw, 50vw'}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={(e) => {
          setNaturalWidth(e.currentTarget.naturalWidth);
          setLoaded(true);
        }}
        className={`w-full h-full object-cover object-center transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
