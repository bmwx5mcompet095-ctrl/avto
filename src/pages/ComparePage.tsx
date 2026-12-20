import React from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { CarPhotoPlaceholder } from '../components/CarPhotoPlaceholder';
import { useApp } from '../context/AppContext';
import { formatMileage, formatPrice, getCarUrl, getFirstCarPhoto } from '../utils/format';
import { getResponsiveImage } from '../utils/responsiveImage';
import { usePageSeo } from '../utils/seo';

export const ComparePage: React.FC = () => {
  const { compareCars, toggleCompare, clearCompare, siteSettings } = useApp();

  usePageSeo({
    title: `Сравнение автомобилей — ${siteSettings.salonName}`,
    description: 'Сравнение выбранных автомобилей по основным параметрам.',
    canonicalPath: '/compare',
  });

  if (compareCars.length === 0) {
    return (
      <div className="bg-[#F4F2EE] text-[#0B0B0C] py-20 max-w-[1440px] mx-auto px-6 space-y-6">
        <h1 className="text-[32px] leading-[36px] font-medium">Сравнение</h1>
        <p className="text-[16px] text-[#5C5A55]">Вы ещё не выбрали автомобили для сравнения.</p>
        <Link to="/catalog" className="inline-block text-[14px] underline underline-offset-4">
          Перейти в каталог →
        </Link>
      </div>
    );
  }

  const rows: Array<{ label: string; render: (c: (typeof compareCars)[0]) => string }> = [
    { label: 'Цена', render: (c) => formatPrice(c.price) },
    { label: 'Год', render: (c) => String(c.year) },
    { label: 'Пробег', render: (c) => formatMileage(c.mileage) },
    { label: 'Мощность', render: (c) => `${c.power} л.с.` },
    { label: 'Двигатель', render: (c) => c.engine },
    { label: 'Топливо', render: (c) => c.fuel },
    { label: 'Коробка', render: (c) => c.gearbox },
    { label: 'Привод', render: (c) => c.drive },
    { label: 'Кузов', render: (c) => c.bodyType },
    { label: 'Цвет', render: (c) => c.color },
    { label: 'Владельцы', render: (c) => String(c.owners) },
  ];

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20">
      <div className="max-w-[1440px] mx-auto px-6 space-y-10">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-[32px] leading-[36px] font-medium">Сравнение ({compareCars.length})</h1>
          <button
            type="button"
            onClick={clearCompare}
            className="text-[14px] text-[#5C5A55] underline underline-offset-4 cursor-pointer"
          >
            Очистить
          </button>
        </div>

        <div className="overflow-x-auto scrollbar-hide">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="border-b border-[rgba(11,11,12,0.14)] align-top">
                <th className="w-[180px] text-left py-4 pr-4 caption-label text-[#5C5A55] font-normal">
                  Параметр
                </th>
                {compareCars.map((car) => {
                  const photo = getFirstCarPhoto(car);
                  const imgData = photo ? getResponsiveImage(photo) : null;
                  return (
                    <th key={car.id} className="text-left py-4 px-4 font-normal min-w-[220px]">
                      <div className="relative mb-3 aspect-[3/2] bg-[#ECE9E3] overflow-hidden rounded-[var(--r-md)]">
                        <Link to={getCarUrl(car)} className="block w-full h-full">
                          {imgData ? (
                            <img
                              src={imgData.src}
                              srcSet={imgData.srcSet}
                              sizes="(max-width: 767px) 220px, 280px"
                              alt={car.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover object-center pm-car-photo"
                            />
                          ) : (
                            <CarPhotoPlaceholder compact={false} label="Фото готовим" />
                          )}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCompare(car.id)}
                          aria-label="Убрать из сравнения"
                          className="absolute top-2 right-2 w-8 h-8 bg-[#F4F2EE] border border-[rgba(11,11,12,0.14)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <X size={14} strokeWidth={1.5} />
                        </button>
                      </div>
                      <Link to={getCarUrl(car)} className="text-[15px] font-medium hover:underline">
                        {car.title}
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(11,11,12,0.14)] text-[14px]">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="py-4 pr-4 text-[#5C5A55]">{row.label}</td>
                  {compareCars.map((car) => (
                    <td key={`${car.id}-${row.label}`} className="py-4 px-4 tabular-nums">
                      {row.render(car)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
