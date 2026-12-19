import React from 'react';

interface CatalogSkeletonGridProps {
  count?: number;
  columns?: 1 | 2;
}

export const CatalogSkeletonGrid: React.FC<CatalogSkeletonGridProps> = ({
  count = 6,
  columns = 1,
}) => {
  return (
    <div
      aria-busy="true"
      aria-label="Загрузка каталога"
      className={`grid ${
        columns === 2 ? 'grid-cols-2 gap-x-3 sm:gap-x-6' : 'grid-cols-1 gap-x-6'
      } md:grid-cols-2 lg:grid-cols-3 gap-y-10`}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <div className="w-full aspect-[3/2] pm-skeleton" />
          <div className="flex justify-between gap-4">
            <div className="h-4 w-3/5 pm-skeleton" />
            <div className="h-4 w-1/4 pm-skeleton" />
          </div>
          <div className="h-3.5 w-2/5 pm-skeleton" />
        </div>
      ))}
    </div>
  );
};
