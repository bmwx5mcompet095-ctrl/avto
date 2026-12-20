export interface ResponsiveImageSet {
  src: string;
  srcSet?: string;
  isLocalWebp: boolean;
}

const LOCAL_CAR_IMAGES = new Set([
  'IMG_8960_05a71708',
  'IMG_8961_860128c6',
  'IMG_8962_b982eaf5',
  'IMG_8963_2de83eda',
  'IMG_8964_a9cfcc63',
  'IMG_8965_b4b1eecc',
  'IMG_8966_a61d1d7a',
  'IMG_8968_58deecd3',
  'IMG_8969_172a6699',
  'IMG_8970_05a28a08',
  'IMG_8971_21bdf8d9',
]);

const LOCAL_SALON_IMAGES = new Set(['hero', 'salon-1', 'salon-2']);

export function getResponsiveImage(originalSrc: string): ResponsiveImageSet {
  if (!originalSrc) {
    return { src: '', isLocalWebp: false };
  }

  const salonMatch = originalSrc.match(/^\/salon\/([^/.]+)\.(jpg|jpeg|webp)$/i);
  if (salonMatch) {
    const base = salonMatch[1];
    if (LOCAL_SALON_IMAGES.has(base)) {
      return {
        src: `/salon/${base}-1200.webp`,
        srcSet: `/salon/${base}-480.webp 480w, /salon/${base}-800.webp 800w, /salon/${base}-1200.webp 1200w`,
        isLocalWebp: true,
      };
    }
  }

  const carMatch = originalSrc.match(/^\/assets\/aistudio\/([^/.]+)\.(jpe?g|png|webp)$/i);
  if (carMatch) {
    const base = carMatch[1];
    if (LOCAL_CAR_IMAGES.has(base)) {
      return {
        src: `/assets/webp/${base}-800.webp`,
        srcSet: `/assets/webp/${base}-480.webp 480w, /assets/webp/${base}-800.webp 800w, /assets/webp/${base}-1200.webp 1200w`,
        isLocalWebp: true,
      };
    }
  }

  return { src: originalSrc, isLocalWebp: false };
}
