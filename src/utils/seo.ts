import { useEffect } from 'react';
import { SITE_CONFIG } from '../data/config';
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
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    name: SITE_CONFIG.company.name,
    url: origin,
    telephone: SITE_CONFIG.company.phone,
    email: SITE_CONFIG.company.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE_CONFIG.company.address,
      addressLocality: SITE_CONFIG.company.city,
      addressCountry: 'RU',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: SITE_CONFIG.mapCoords.lat,
      longitude: SITE_CONFIG.mapCoords.lng,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: '10:00',
        closes: '21:00',
      },
    ],
    priceRange: '₽₽₽₽',
  };
}

export function getCarProductSchema(car: Car): Record<string, unknown> {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = `${origin}${getCarUrl(car)}`;
  const availabilityMap: Record<Car['status'], string> = {
    in_stock: 'https://schema.org/InStock',
    reserved: 'https://schema.org/LimitedAvailability',
    order: 'https://schema.org/PreOrder',
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: `${car.title}, ${car.year}`,
    sku: car.sku,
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
    image: car.cutout || car.photos[0]?.src,
    url,
    offers: {
      '@type': 'Offer',
      price: car.price,
      priceCurrency: 'RUB',
      availability: availabilityMap[car.status],
      url,
      seller: {
        '@type': 'AutoDealer',
        name: SITE_CONFIG.company.name,
        address: SITE_CONFIG.company.address,
      },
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
      (typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.hash}`
        : '/');
    const canonicalUrl = `${origin}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;

    document.title = title;
    setMetaContent('meta[name="description"]', 'name', 'description', description);
    setMetaContent('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaContent('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaContent('meta[property="og:site_name"]', 'property', 'og:site_name', SITE_CONFIG.company.name);
    setMetaContent('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    if (image) {
      setMetaContent('meta[property="og:image"]', 'property', 'og:image', image);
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
