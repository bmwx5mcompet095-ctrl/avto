import heroShowroomImg from '../assets/images/hero_meridian_showroom_1797256423951.jpg';
import processDiagnosticsImg from '../assets/images/process_diagnostics_obd_1797489335750.jpg';
import processLiftImg from '../assets/images/process_lift_inspection_1797489336816.jpg';
import showroomGalleryImg from '../assets/images/showroom_gallery_interior_1797350963784.jpg';
import { AboutData } from '../types/car';

export const ABOUT_DATA: AboutData = {
  story: [
    'Салон работает на Кутузовском проспекте, 48 и специализируется на автомобилях с пробегом от 10 до 40 млн ₽ и поставках под заказ.',
    'Каждый автомобиль проходит документальную и техническую проверку до публикации на сайте: сверяются ЭПТС, история обслуживания, юридическая чистота и состояние кузова.',
    'До подписания договора вы можете привезти собственного независимого эксперта на выделенный пост диагностики с подъёмником.',
  ],
  principles: [
    {
      title: 'Пробег проверяется по блокам',
      description:
        'Сверяем показания одометра с памятью коробки передач, блока двигателя и дилерской историей.',
      example:
        'У Porsche Panamera 4S (PM-0414) пробег 16 800 км подтверждён дилерскими отметками и данными электронных блоков.',
    },
    {
      title: 'Прямая история кузова',
      description:
        'Фиксируем состояние каждой детали кузова: если был косметический окрас, указываем это в карточке до вашего визита.',
      example:
        'У BMW M4 Competition (PM-0413) честно отмечен косметический окрас переднего правого крыла.',
    },
    {
      title: 'Открытая смета сделки',
      description:
        'Отдельно указываем стоимость автомобиля, доставку, пошлину, утильсбор и комиссию салона 5%.',
      example:
        'При заказе из-за рубежа все статьи расхода фиксируются в договоре до оплаты задатка.',
    },
  ],
  salonPhotos: [
    {
      src: heroShowroomImg,
      caption: 'Основной зал экспозиции на Кутузовском проспекте, 48',
      isPlaceholder: true,
    },
    {
      src: showroomGalleryImg,
      caption: 'Зона выдачи и закрытый паркинг для осмотра автомобилей',
      isPlaceholder: true,
    },
    {
      src: processLiftImg,
      caption: 'Подъёмник и бестеневой свет для работы независимого эксперта',
      isPlaceholder: true,
    },
    {
      src: processDiagnosticsImg,
      caption: 'Пост диагностики и проверки электронных блоков (OBD-II)',
      isPlaceholder: true,
    },
  ],
};
