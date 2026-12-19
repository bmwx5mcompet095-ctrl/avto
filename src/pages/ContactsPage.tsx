import React from 'react';
import { LeadForm } from '../components/LeadForm';
import { LocationMapBlock } from '../components/LocationMapBlock';
import { useApp } from '../context/AppContext';
import { usePageSeo } from '../utils/seo';

export const ContactsPage: React.FC = () => {
  const { siteSettings } = useApp();

  usePageSeo({
    title: `Контакты — ${siteSettings.salonName}`,
    description: `${siteSettings.address}. ${siteSettings.hours}. ${siteSettings.phoneDisplay}.`,
    canonicalPath: '/contacts',
  });

  return (
    <div className="bg-[#F4F2EE] text-[#0B0B0C] py-12 lg:py-20">
      <div className="max-w-[1440px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        <div className="lg:col-span-5 space-y-8">
          <h1 className="text-[32px] leading-[36px] font-medium">Контакты</h1>
          <LocationMapBlock />
          <p className="text-[14px] text-[#5C5A55]">
            Email:{' '}
            <a href={`mailto:${siteSettings.email}`} className="text-[#0B0B0C] underline underline-offset-4">
              {siteSettings.email}
            </a>
          </p>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-[20px] font-medium">Написать нам</h2>
          <LeadForm
            source="contacts_page"
            defaultInterest="Обращение со страницы контактов"
            idPrefix="contacts"
          />
        </div>
      </div>
    </div>
  );
};
