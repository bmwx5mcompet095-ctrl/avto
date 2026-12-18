import React from 'react';
import { SurfaceMode } from './ui/UiKit';

export const CarCardSkeleton: React.FC<{ surface?: SurfaceMode }> = ({ surface = 'light' }) => {
  const pulse = surface === 'light' ? 'bg-[#E3E5E8]' : 'bg-[#2A2D33]';
  const border = surface === 'light' ? 'border-[#E3E5E8]' : 'border-[#2A2D33]';

  return (
    <div className={`pb-8 border-b space-y-4 animate-pulse ${border}`}>
      <div className={`aspect-[4/3] w-full ${pulse}`} />
      <div className={`h-6 w-3/4 ${pulse}`} />
      <div className={`h-4 w-1/2 ${pulse}`} />
      <div className={`h-6 w-1/3 ${pulse}`} />
    </div>
  );
};

export const CatalogSkeletonGrid: React.FC<{ surface?: SurfaceMode }> = ({ surface = 'light' }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <CarCardSkeleton key={i} surface={surface} />
    ))}
  </div>
);
