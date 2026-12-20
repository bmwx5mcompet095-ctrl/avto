import { useEffect } from 'react';
import { SALON_ADDRESS, SALON_CITY, SALON_EMAIL, SALON_NAME, SALON_PHONE } from '../data/config';
import { Car } from '../types/car';
import { getCarUrl } from './format';

interface SeoConfig {
  title: string;
  description: string;
  image?: string;
  canonicalPath?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function setMetaContent(
  selector: string,
  attrName: 'name' | 'property',
  attrVal: string,
  content: string
) {
  let el = document.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function getAutoDealerSchema(): Record<string, unknown> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: SALON_NAME,
    url: origin,
    image: `${origin}/salon/hero-1200.webp`,
  };
  if (SALON_PHONE.trim()) schema.telephone = SALON_PHONE.trim();
  if (SALON_EMAIL.trim()) schema.email = SALON_EMAIL.trim();
  if (SALON_ADDRESS.trim() || SALON_CITY.trim()) {
    const address: Record<string, unknown> = {
      '@type': 'PostalAddress',
      addressCountry: 'RU',
    };
    if (SALON_ADDRESS.trim()) address.streetAddress = SALON_ADDRESS.trim();
    if (SALON_CITY.trim()) address.addressLocality = SALON_CITY.trim();
    schema.address = address;
  }
  return schema;
}

export function getCarProductSchema(car: Car): Record<string, unknown> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}${getCarUrl(car)}`;
  const availabilityMap: Record<Car['status'], string> = {
    in_stock: 'https://schema.org/InStock',
    reserved: 'https://schema.org/LimitedAvailability',
    order: 'https://schema.org/PreOrder',
    sold: 'https://schema.org/SoldOut',
    hidden: 'https://schema.org/Discontinued',
  };

  const firstPhoto = car.photos.find((p) => !p.isPlaceholder)?.src;
  const seller: Record<string, unknown> = {
    '@type': 'AutoDealer',
    name: SALON_NAME,
  };
  if (SALON_ADDRESS.trim()) seller.address = SALON_ADDRESS.trim();

  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: `${car.title}, ${car.year}`,
    brand: {
      '@type': 'Brand',
      name: car.brand,
    },
    model: car.model,
    vehicleModelDate: String(car.year),
    mileageFromOdometer: {
      '@type': 'QuantitativeValue',
      value: car.mileage,
      unitCode: 'KMT',
    },
    color: car.color,
    bodyType: car.bodyType,
    vehicleTransmission: car.gearbox,
    driveWheelConfiguration: car.drive,
    numberOfPreviousOwners: car.owners,
    description: car.description,
    image: firstPhoto ? (firstPhoto.startsWith('http') ? firstPhoto : `${origin}${firstPhoto}`) : undefined,
    url,
    offers: {
      '@type': 'Offer',
      price: car.price,
      priceCurrency: 'RUB',
      availability: availabilityMap[car.status],
      url,
      seller,
    },
  };
}

export function usePageSeo({
  title,
  description,
  image,
  canonicalPath,
  noIndex = false,
  jsonLd,
}: SeoConfig) {
  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname =
      canonicalPath ??
      (typeof window !== 'undefined' ? window.location.pathname : '/');
    const canonicalUrl = `${origin}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;

    document.title = title;
    setMetaContent('meta[name="description"]', 'name', 'description', description);
    setMetaContent('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaContent('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaContent('meta[property="og:site_name"]', 'property', 'og:site_name', SALON_NAME);
    setMetaContent('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    if (image) {
      setMetaContent('meta[property="og:image"]', 'property', 'og:image', image);
      setMetaContent('meta[name="twitter:image"]', 'name', 'twitter:image', image);
    }

    setMetaContent('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaContent('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (noIndex) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (robotsMeta) {
      robotsMeta.remove();
    }

    const existingScript = document.getElementById('dynamic-json-ld');
    if (existingScript) existingScript.remove();

    const schemaData = jsonLd ?? getAutoDealerSchema();
    const script = document.createElement('script');
    script.id = 'dynamic-json-ld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaData);
    document.head.appendChild(script);

    return () => {
      const target = document.getElementById('dynamic-json-ld');
      if (target) target.remove();
      if (noIndex) {
        const robots = document.querySelector('meta[name="robots"]');
        if (robots) robots.remove();
      }
    };
  }, [title, description, image, canonicalPath, noIndex, jsonLd]);
}
