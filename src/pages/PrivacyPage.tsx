import React from 'react';
import { useApp } from '../context/AppContext';
import { usePageSeo } from '../utils/seo';

export const PrivacyPage: React.FC = () => {
  const { siteSettings } = useApp();

  usePageSeo({
    title: `Политика обработки персональных данных — ${siteSettings.salonName}`,
    description: 'Условия обработки персональных данных и использования файлов cookie.',
    canonicalPath: '/privacy',
  });

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20">
      <div className="max-w-[760px] mx-auto px-6 space-y-6">
        <h1 className="text-[32px] leading-[36px] font-medium">
          Политика обработки персональных данных
        </h1>
        <p className="text-[16px] leading-[26px] text-[#5C5A55]">
          Отправляя форму записи, обратной связи, заявки на кредит или трейд-ин на сайте{' '}
          {siteSettings.salonName}, вы соглашаетесь на обработку указанных контактных данных
          для связи и подготовки ответа по вашему запросу.
        </p>
        <p className="text-[16px] leading-[26px] text-[#5C5A55]">
          Сайт использует локальное хранилище браузера и файлы cookie для сохранения избранных
          автомобилей, списка сравнения и подтверждения уведомления о cookie.
        </p>
        {siteSettings.email.trim() && (
          <p className="text-[16px] leading-[26px] text-[#5C5A55]">
            По вопросам удаления или уточнения данных напишите на{' '}
            <a
              href={`mailto:${siteSettings.email}`}
              className="text-[#0B0B0C] underline underline-offset-4"
            >
              {siteSettings.email}
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
};
