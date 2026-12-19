import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { trackEvent } from '../utils/analytics';
import { formatPhoneInput, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';

interface LeadFormProps {
  source: string;
  defaultInterest?: string;
  submitLabel?: string;
  idPrefix?: string;
}

export const LeadForm: React.FC<LeadFormProps> = ({
  source,
  defaultInterest = 'Консультация по покупке автомобиля',
  submitLabel = 'Отправить заявку',
  idPrefix = 'lead',
}) => {
  const { submitLead } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Укажите имя.');
      return;
    }
    if (!isPhoneValid(phone)) {
      setError('Введите корректный номер телефона.');
      return;
    }
    if (!consent) {
      setError('Подтвердите согласие на обработку данных.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await submitLead({
        type: 'request',
        name: name.trim(),
        phone,
        interest: [defaultInterest, comment.trim()].filter(Boolean).join(' · '),
        source,
      });
      trackEvent('lead_view', { source });
      setSent(true);
    } catch {
      setError('Не удалось отправить заявку. Попробуйте снова.');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="py-6 border-y border-[rgba(11,11,12,0.14)] space-y-2">
        <p className="text-[16px] font-medium">Заявка отправлена.</p>
        <p className="text-[14px] text-[#5C5A55]">Менеджер свяжется с вами в рабочее время.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ваше имя"
          maxLength={80}
          className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
        />
        <input
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          placeholder="+7 (999) 000-00-00"
          className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] tabular-nums outline-none focus:border-[#0B0B0C]"
        />
      </div>

      <input
        type="text"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Пожелания или вопрос (необязательно)"
        maxLength={240}
        className="w-full h-12 px-3 bg-transparent border border-[rgba(11,11,12,0.25)] text-[16px] outline-none focus:border-[#0B0B0C]"
      />

      <ConsentCheckbox checked={consent} onChange={setConsent} id={`${idPrefix}-consent`} />

      {error && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="h-14 px-8 bg-[#0B0B0C] text-[#F4F2EE] text-[15px] font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50"
      >
        {submitting ? 'Отправка...' : submitLabel}
      </button>
    </form>
  );
};
