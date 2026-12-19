import { AboutData } from '../types/car';
import { COPY } from './config';

export const ABOUT_DATA: AboutData = {
  lead: COPY.aboutOneLine,
  howWeWork: [
    'Фиксируем цену автомобиля в договоре равной цене на сайте.',
    'Передаём всю доступную информацию о состоянии и истории до оплаты.',
    'Организуем осмотр и тест-драйв по предварительной записи на удобный час.',
    'Оформляем сделку, трейд-ин и заявку на кредит в одном месте.',
  ],
  salonPhotos: [
    { src: '/salon/salon-1.webp', alt: 'Автомобили перед фасадом салона' },
    { src: '/salon/salon-2.webp', alt: 'Входная группа и парковка салона' },
  ],
};
