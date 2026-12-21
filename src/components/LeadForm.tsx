import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { createLeadIdempotencyKey, LeadSubmitError } from '../data/repository';
import { trackEvent } from '../utils/analytics';
import { formatPhoneInput, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';
import { SubmitButton } from './SubmitButton';

interface LeadFormProps {
  source: string;
  defaultInterest?: string;
  carName?: string;
  submitLabel?: string;
  idPrefix?: string;
}

export const LeadForm: React.FC<LeadFormProps> = ({
  source,
  defaultInterest = 'Консультация по покупке автомобиля',
  carName,
  submitLabel = 'Отправить заявку',
  idPrefix = 'lead',
}) => {
  const { submitLead } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || sent) return;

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

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createLeadIdempotencyKey();
    }

    const fullComment = [defaultInterest, comment.trim()].filter(Boolean).join(' · ');
    const page = typeof window !== 'undefined' ? window.location.href : '';

    inFlightRef.current = true;
    setError('');
    setSubmitting(true);
    try {
      await submitLead({
        type: 'request',
        name: name.trim(),
        phone,
        carName,
        interest: fullComment,
        comment: comment.trim() || defaultInterest,
        page,
        source,
        idempotencyKey: idempotencyKeyRef.current,
        website,
      });
      trackEvent('lead_view', { source });
      idempotencyKeyRef.current = '';
      setSent(true);
    } catch (err) {
      setError(
        err instanceof LeadSubmitError
          ? err.message
          : 'Не удалось отправить заявку. Попробуйте снова.'
      );
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="py-6 border-y border-[rgba(11,11,12,0.14)] space-y-3 pm-fade-in-300">
        <SubmitButton submitting={false} sent={true} idleLabel={submitLabel} sentLabel="Заявка отправлена" />
        <p className="text-[14px] text-[#5C5A55]">Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <label className="block space-y-1.5" htmlFor={`${idPrefix}-name`}>
          <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Имя</span>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Александр"
            maxLength={80}
            className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] text-[#0B0B0C] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors"
          />
        </label>

        <label className="block space-y-1.5" htmlFor={`${idPrefix}-phone`}>
          <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Телефон</span>
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            placeholder="+7 (999) 000-00-00"
            className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] text-[#0B0B0C] placeholder:text-[#5C5A55]/55 tabular-nums outline-none focus:border-[#0B0B0C] transition-colors"
          />
        </label>
      </div>

      <label className="block space-y-1.5" htmlFor={`${idPrefix}-comment`}>
        <span className="block text-[12px] leading-[16px] text-[#5C5A55]">
          Пожелания или вопрос (необязательно)
        </span>
        <input
          id={`${idPrefix}-comment`}
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Модель, бюджет или удобное время"
          maxLength={240}
          className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] text-[#0B0B0C] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors"
        />
      </label>

      <ConsentCheckbox checked={consent} onChange={setConsent} id={`${idPrefix}-consent`} />

      {error && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {error}
        </p>
      )}

      <SubmitButton submitting={submitting} sent={sent} idleLabel={submitLabel} />
    </form>
  );
};
