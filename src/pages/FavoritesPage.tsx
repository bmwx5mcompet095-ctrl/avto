import React from 'react';
import { Link } from 'react-router-dom';
import { CarCard } from '../components/CarCard';
import { useApp } from '../context/AppContext';
import { usePageSeo } from '../utils/seo';

export const FavoritesPage: React.FC = () => {
  const { favoriteCars, siteSettings } = useApp();

  usePageSeo({
    title: `Избранное — ${siteSettings.salonName}`,
    description: 'Сохранённые автомобили.',
    canonicalPath: '/favorites',
  });

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20 min-h-[60svh]">
      <div className="max-w-[1440px] mx-auto px-6 space-y-8">
        <h1 className="text-[32px] leading-[36px] font-medium">
          Избранное{favoriteCars.length > 0 ? ` (${favoriteCars.length})` : ''}
        </h1>

        {favoriteCars.length === 0 ? (
          <div className="space-y-4">
            <p className="text-[16px] text-[#5C5A55]">Список избранного пока пуст.</p>
            <Link to="/catalog" className="inline-block text-[14px] underline underline-offset-4">
              Перейти в каталог →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {favoriteCars.map((car) => (
              <CarCard key={car.id} car={car} variant="catalog" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
