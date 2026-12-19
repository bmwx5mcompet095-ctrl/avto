import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getBrandIconUrl } from '../data/config';
import { Car } from '../types/car';

interface BrandLogoStripProps {
  cars: Car[];
  onSelectBrand?: (brand: string) => void;
  activeBrand?: string;
}

const BrandLogoItem: React.FC<{
  brand: string;
  count: number;
  active?: boolean;
  onClick?: () => void;
}> = ({ brand, count, active, onClick }) => {
  const [imgError, setImgError] = useState(false);
  const iconUrl = getBrandIconUrl(brand);

  const inner = (
    <span
      className={`inline-flex items-center gap-2.5 h-12 px-1 border-b transition-colors whitespace-nowrap shrink-0 ${
        active
          ? 'border-[#0B0B0C] text-[#0B0B0C]'
          : 'border-transparent text-[#0B0B0C] hover:border-[rgba(11,11,12,0.3)]'
      }`}
    >
      {iconUrl && !imgError ? (
        <img
          src={iconUrl}
          alt={brand}
          width={22}
          height={22}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-[22px] h-[22px] object-contain opacity-85"
        />
      ) : null}
      <span className="text-[14px] font-medium">{brand}</span>
      <span className="text-[12px] text-[#5C5A55] tabular-nums">{count}</span>
    </span>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="cursor-pointer shrink-0">
        {inner}
      </button>
    );
  }

  return (
    <Link to={`/catalog?brand=${encodeURIComponent(brand)}`} className="shrink-0">
      {inner}
    </Link>
  );
};

export const BrandLogoStrip: React.FC<BrandLogoStripProps> = ({
  cars,
  onSelectBrand,
  activeBrand,
}) => {
  const counts = new Map<string, number>();
  for (const car of cars) {
    counts.set(car.brand, (counts.get(car.brand) || 0) + 1);
  }
  const items = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  if (items.length === 0) return null;

  return (
    <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide pb-1">
      {items.map(([brand, count]) => (
        <BrandLogoItem
          key={brand}
          brand={brand}
          count={count}
          active={activeBrand === brand}
          onClick={onSelectBrand ? () => onSelectBrand(brand) : undefined}
        />
      ))}
    </div>
  );
};
