import React, { useRef, useState } from 'react';
import {
  createLeadIdempotencyKey,
  createSubscription,
  LeadSubmitError,
} from '../data/repository';
import { SubscriptionChannel } from '../types/car';
import { formatPhoneInput, isPhoneValid } from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';
import { SegmentedControl } from './SegmentedControl';
import { SubmitButton } from './SubmitButton';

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

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createLeadIdempotencyKey();
    }

    const page = typeof window !== 'undefined' ? window.location.href : '';

    inFlightRef.current = true;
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
        page,
        idempotencyKey: idempotencyKeyRef.current,
        website,
      });
      idempotencyKeyRef.current = '';
      setSent(true);
    } catch (err) {
      setError(
        err instanceof LeadSubmitError
          ? err.message
          : 'Не удалось оформить подписку. Попробуйте позже.'
      );
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="py-5 border-y border-[rgba(11,11,12,0.14)] space-y-3 pm-fade-in-300">
        <SubmitButton
          submitting={false}
          sent={true}
          idleLabel="Подписаться на поступления"
          sentLabel="Заявка отправлена"
        />
        <p className="text-[14px] text-[#5C5A55]">
          Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
      <div className="space-y-2">
        <p className="text-[14px] text-[#5C5A55]">
          Параметры: <span className="text-[#0B0B0C]">{filterSummary}</span>
        </p>
        <SegmentedControl
          size="sm"
          ariaLabel="Канал уведомлений"
          value={channel}
          onChange={(id) => {
            setChannel(id);
            setContact('');
            setError('');
            idempotencyKeyRef.current = '';
          }}
          options={[
            { value: 'phone', label: 'Телефон' },
            { value: 'telegram', label: 'Telegram' },
          ]}
        />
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

      <SubmitButton
        submitting={submitting}
        sent={sent}
        idleLabel="Подписаться на поступления"
      />
    </form>
  );
};
