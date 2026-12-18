import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatMileage, formatPrice, getCarTint, getCarUrl } from '../utils/format';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';
import { Icon } from './Icon';
import { Sheet } from './ui/UiKit';

export const FavoritesDrawer: React.FC = () => {
  const {
    favoriteCars,
    toggleFavorite,
    favoritesOpen,
    setFavoritesOpen,
    openLeadModal,
  } = useApp();

  return (
    <Sheet
      open={favoritesOpen}
      onClose={() => setFavoritesOpen(false)}
      title={`Сохранённые (${favoriteCars.length})`}
      surface="light"
    >
      {favoriteCars.length === 0 ? (
        <div className="space-y-4 py-4">
          <p className="text-[15px] text-[#5A5F66]">
            Вы ещё не сохранили ни одного автомобиля. Нажмите на сердце в карточке, чтобы вернуться к нему позже.
          </p>
          <Link
            to="/catalog"
            onClick={() => setFavoritesOpen(false)}
            className="min-h-[48px] px-6 rounded-full bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317] font-display text-[12px] font-bold uppercase tracking-[0.06em] inline-flex items-center"
          >
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#E3E5E8]">
          {favoriteCars.map((car) => {
            const cover = car.photos[0];
            const tint = getCarTint(car);
            return (
              <div key={car.id} className="py-4 first:pt-0 space-y-3">
                <div className="flex gap-3.5">
                  <Link
                    to={getCarUrl(car)}
                    onClick={() => setFavoritesOpen(false)}
                    className="w-28 aspect-[4/3] shrink-0 overflow-hidden rounded-none bg-[#E7E6E3]"
                  >
                    {cover?.src ? (
                      <img
                        src={cover.src}
                        alt={car.title}
                        width={224}
                        height={168}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CarPhotoPlaceholder
                        brand={car.brand}
                        model={car.model}
                        tint={tint}
                        surface="light"
                      />
                    )}
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={getCarUrl(car)}
                        onClick={() => setFavoritesOpen(false)}
                        className="font-display font-bold text-[16px] leading-[1.2] text-[#111317] hover:text-[#5A5F66]"
                      >
                        {car.title}
                      </Link>
                      <button
                        type="button"
                        aria-label="Убрать из сохранённых"
                        onClick={() => toggleFavorite(car.id)}
                        className="w-10 h-10 -mt-1 -mr-1 inline-flex items-center justify-center text-[#5A5F66] hover:text-[#111317] cursor-pointer shrink-0"
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                    <p className="text-[13px] text-[#5A5F66] tabular-nums">
                      {car.year} · {formatMileage(car.mileage)} · арт. {car.sku}
                    </p>
                    <p className="font-display font-bold text-[18px] text-[#111317] tabular-nums">
                      {formatPrice(car.price)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFavoritesOpen(false);
                    openLeadModal({
                      type: 'booking',
                      title: 'Записаться на осмотр',
                      subtitle: `${car.title}, арт. ${car.sku}`,
                      car,
                    });
                  }}
                  className="min-h-[40px] text-[13px] font-medium text-[#111317] hover:text-[#5A5F66] underline underline-offset-4 cursor-pointer"
                >
                  Записаться на осмотр
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
};
