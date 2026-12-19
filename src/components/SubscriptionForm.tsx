import React, { useState } from 'react';
import { createSubscription } from '../data/repository';
import { SubscriptionChannel } from '../types/car';
import { formatPhoneInput, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';

interface SubscriptionFormProps {
  filters: Record<string, string>;
  filterSummary: string;
  idPrefix?: string;
}

export const SubscriptionForm: React.FC<SubscriptionFormProps> = ({
  filters,
  filterSummary,
  idPrefix = 'sub',
}) => {
  const [channel, setChannel] = useState<SubscriptionChannel>('phone');
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = contact.trim();

    if (channel === 'phone') {
      if (!isPhoneValid(cleaned)) {
        setError('Введите корректный номер телефона.');
        return;
      }
    } else {
      const normalized = cleaned.replace(/^@/, '');
      if (normalized.length < 3 || !/^[a-zA-Z0-9_]{3,64}$/.test(normalized)) {
        setError('Укажите корректный username Telegram (например, @username).');
        return;
      }
    }

    if (!consent) {
      setError('Подтвердите согласие на обработку данных.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const formattedContact =
        channel === 'telegram' ? `@${cleaned.replace(/^@/, '')}` : cleaned;
      await createSubscription({
        contact: formattedContact,
        channel,
        filters,
        filterSummary,
      });
      setSent(true);
    } catch {
      setError('Не удалось оформить подписку. Попробуйте позже.');
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="py-5 border-y border-[rgba(11,11,12,0.14)] space-y-1.5 pm-fade-in-300">
        <p className="text-[16px] font-medium">Заявка отправлена</p>
        <p className="text-[14px] text-[#5C5A55]">
          Сообщим, когда появятся подходящие автомобили ({filterSummary}).
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <p className="text-[14px] text-[#5C5A55]">
          Параметры: <span className="text-[#0B0B0C]">{filterSummary}</span>
        </p>
        <div className="flex gap-2" role="tablist" aria-label="Канал уведомлений">
          {(
            [
              ['phone', 'Телефон'],
              ['telegram', 'Telegram'],
            ] as Array<[SubscriptionChannel, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={channel === id}
              onClick={() => {
                setChannel(id);
                setContact('');
                setError('');
              }}
              className={`h-9 px-4 border text-[13px] cursor-pointer transition-colors ${
                channel === id
                  ? 'bg-[#0B0B0C] text-[#F4F2EE] border-[#0B0B0C]'
                  : 'border-[rgba(11,11,12,0.2)] text-[#0B0B0C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1.5 max-w-[420px]" htmlFor={`${idPrefix}-contact`}>
        <span className="block text-[12px] leading-[16px] text-[#5C5A55]">
          {channel === 'phone' ? 'Телефон' : 'Telegram'}
        </span>
        <input
          id={`${idPrefix}-contact`}
          type={channel === 'phone' ? 'tel' : 'text'}
          inputMode={channel === 'phone' ? 'tel' : 'text'}
          value={contact}
          onChange={(e) =>
            setContact(
              channel === 'phone' ? formatPhoneInput(e.target.value) : e.target.value
            )
          }
          placeholder={channel === 'phone' ? '+7 (999) 000-00-00' : '@username'}
          maxLength={80}
          className={`w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] text-[#0B0B0C] placeholder:text-[#5C5A55]/55 outline-none focus:border-[#0B0B0C] transition-colors ${
            channel === 'phone' ? 'tabular-nums' : ''
          }`}
        />
      </label>

      <ConsentCheckbox checked={consent} onChange={setConsent} id={`${idPrefix}-consent`} />

      {error && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="h-12 px-7 bg-[#0B0B0C] text-[#F4F2EE] text-[14px] font-semibold cursor-pointer hover:opacity-90 disabled:cursor-wait"
      >
        {submitting ? 'Отправляем…' : 'Подписаться на поступления'}
      </button>
    </form>
  );
};
