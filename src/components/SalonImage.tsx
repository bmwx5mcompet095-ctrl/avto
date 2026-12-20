import React, { useState } from 'react';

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
  const canFull = allowFullWidth && naturalWidth !== null && naturalWidth >= 1200;

  return (
    <div
      className={`aspect-[3/2] overflow-hidden bg-[#E6E3DD] rounded-[var(--r-md)] ${
        allowFullWidth && !canFull ? 'w-1/2' : 'w-full'
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={(e) => setNaturalWidth(e.currentTarget.naturalWidth)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
};
