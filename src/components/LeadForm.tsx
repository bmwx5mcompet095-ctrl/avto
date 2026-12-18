import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SITE_CONFIG, isDataFilled } from '../data/config';
import { trackEvent } from '../utils/analytics';
import {
  buildCarWhatsAppText,
  buildTelegramUrl,
  buildWhatsAppUrl,
  formatPhoneInput,
  isPhoneValid,
} from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';
import { Button, FieldInput, SurfaceMode } from './ui/UiKit';

interface LeadFormProps {
  type?: 'request' | 'trade_in' | 'credit';
  sku?: string;
  carName?: string;
  defaultInterest?: string;
  submitLabel?: string;
  showWishField?: boolean;
  wishLabel?: string;
  wishPlaceholder?: string;
  budgetLabel?: string;
  budgetPlaceholder?: string;
  showBudgetField?: boolean;
  showNotifyChannels?: boolean;
  surface?: SurfaceMode;
}

export const LeadForm: React.FC<LeadFormProps> = ({
  type = 'request',
  sku,
  carName,
  defaultInterest = 'Запрос на подбор автомобиля',
  submitLabel = 'Отправить запрос',
  showWishField = false,
  wishLabel = 'Что ищете',
  wishPlaceholder = 'Марка, модель, год, пробег',
  showBudgetField = false,
  budgetLabel = 'Бюджет',
  budgetPlaceholder = 'Например: до 20 млн ₽',
  showNotifyChannels = false,
  surface = 'light',
}) => {
  const { submitLead, siteSettings } = useApp();

  const [wish, setWish] = useState('');
  const [budget, setBudget] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isPhoneValid(phone)) {
      setErrorMsg('Введите номер телефона в формате +7 (999) 000-00-00.');
      return;
    }
    if (!consent) {
      setErrorMsg('Подтвердите согласие на обработку данных.');
      return;
    }

    const parts = [defaultInterest];
    if (wish.trim()) parts.push(`Запрос: ${wish.trim()}`);
    if (budget.trim()) parts.push(`Бюджет: ${budget.trim()}`);

    setSubmitting(true);
    try {
      await submitLead({
        type,
        sku,
        carName,
        phone,
        name: name.trim(),
        interest: parts.join(' · '),
      });
      setSent(true);
    } catch {
      setErrorMsg(`Не удалось отправить. Позвоните: ${SITE_CONFIG.phone}`);
    } finally {
      setSubmitting(false);
    }
  };

  const notifyMessage = `${defaultInterest}${wish ? `: ${wish}` : ''}${budget ? ` (${budget})` : ''}. Сообщите о поступлении.`;
  const contactOwner = isDataFilled(SITE_CONFIG.manager.name)
    ? SITE_CONFIG.manager.name
    : 'Специалист салона';

  if (sent) {
    return (
      <div
        className={`p-5 border text-left space-y-1.5 ${
          surface === 'light'
            ? 'border-[#111317] bg-[#FFFFFF] text-[#111317]'
            : 'border-[#FFFFFF] bg-[#0A0A0B] text-[#FFFFFF]'
        }`}
      >
        <p className="font-display font-bold text-[17px]">Запрос принят.</p>
        <p className={`text-[14px] ${surface === 'light' ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
          {contactOwner} свяжется с вами в рабочее время: {SITE_CONFIG.workHours}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left">
      {showWishField && (
        <FieldInput
          label={wishLabel}
          placeholder={wishPlaceholder}
          value={wish}
          onChange={(e) => setWish(e.target.value)}
          surface={surface}
        />
      )}

      {showBudgetField && (
        <FieldInput
          label={budgetLabel}
          placeholder={budgetPlaceholder}
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          surface={surface}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FieldInput
          label="Телефон"
          type="tel"
          inputMode="tel"
          placeholder="+7 (999) 000-00-00"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          surface={surface}
          required
        />
        <FieldInput
          label="Имя (необязательно)"
          type="text"
          placeholder="Как к вам обращаться"
          value={name}
          onChange={(e) => setName(e.target.value)}
          surface={surface}
        />
      </div>

      <ConsentCheckbox
        checked={consent}
        onChange={setConsent}
        surface={surface}
        id={`consent-${type}-${sku || 'form'}`}
      />

      {errorMsg && (
        <p className={`text-[14px] font-medium ${surface === 'light' ? 'text-[#111317]' : 'text-[#FFFFFF]'}`}>
          {errorMsg}
        </p>
      )}

      <Button type="submit" variant="primary" surface={surface} fullWidth disabled={submitting}>
        {submitting ? 'Отправляем...' : submitLabel}
      </Button>

      {showNotifyChannels && (
        <div className="pt-2 space-y-2">
          <p className={`text-[13px] ${surface === 'light' ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
            Сообщим о поступлении напрямую:
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={buildWhatsAppUrl(
                siteSettings.whatsappNumber,
                notifyMessage || buildCarWhatsAppText({})
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('click_whatsapp', { source: 'notify_arrival' })}
              className={`min-h-[44px] px-4 border text-[13px] font-medium inline-flex items-center transition-colors duration-200 whitespace-nowrap ${
                surface === 'light'
                  ? 'border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                  : 'border-[#FFFFFF] text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B]'
              }`}
            >
              Сообщить в WhatsApp
            </a>
            {isDataFilled(siteSettings.telegramUsername) && (
              <a
                href={buildTelegramUrl(siteSettings.telegramUsername, notifyMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[44px] px-4 border text-[13px] font-medium inline-flex items-center transition-colors duration-200 whitespace-nowrap ${
                  surface === 'light'
                    ? 'border-[#E3E5E8] text-[#111317] hover:border-[#111317]'
                    : 'border-[#2A2D33] text-[#FFFFFF] hover:border-[#FFFFFF]'
                }`}
              >
                Сообщить в Telegram
              </a>
            )}
          </div>
        </div>
      )}
    </form>
  );
};
