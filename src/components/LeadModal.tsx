import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  MAP_LINKS,
  SITE_CONFIG,
  UpcomingSlotItem,
  getUpcomingMoscowSlots,
} from '../data/config';
import { ExpertSelectionMode } from '../types/car';
import { trackEvent } from '../utils/analytics';
import {
  buildCarWhatsAppText,
  buildWhatsAppUrl,
  downloadInspectionIcs,
  formatPhoneInput,
  formatPrice,
  getPriceLockUntilMoscow,
  isPhoneValid,
} from '../utils/format';
import { ConsentCheckbox } from './ConsentCheckbox';
import { Icon } from './Icon';
import { Button, FieldInput, Sheet } from './ui/UiKit';

export const LeadModal: React.FC = () => {
  const { leadModalOpen, leadPayload, closeLeadModal, submitLead, siteSettings } = useApp();

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!leadModalOpen) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [leadModalOpen]);

  const slots = useMemo(
    () => getUpcomingMoscowSlots(SITE_CONFIG.slots, nowMs),
    [nowMs]
  );

  const [step, setStep] = useState<1 | 2 | 3 | 'done'>(1);
  const [selectedSlot, setSelectedSlot] = useState<UpcomingSlotItem | null>(null);
  const [withExpert, setWithExpert] = useState<ExpertSelectionMode>('own');
  const [partnerExpertId, setPartnerExpertId] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockedUntil, setLockedUntil] = useState('');

  useEffect(() => {
    if (!leadModalOpen) return;
    setErrorMsg('');
    setSubmitting(false);
    setWithExpert(leadPayload.withExpert || 'own');
    setPartnerExpertId(SITE_CONFIG.partnerExperts[0]?.id || '');

    if (leadPayload.slot) {
      const matched = slots.find(
        (s) => s.fullLabel === leadPayload.slot || s.iso === leadPayload.slot
      );
      setSelectedSlot(
        matched ?? {
          iso: slots[0]?.iso || new Date(Date.now() + 3600_000).toISOString(),
          dayLabel: '',
          timeLabel: '',
          fullLabel: leadPayload.slot,
        }
      );
      setStep(2);
    } else {
      setSelectedSlot(slots[0] ?? null);
      setStep(1);
    }
  }, [leadModalOpen, leadPayload.slot, leadPayload.withExpert, slots]);

  const handleSelectSlot = (slotItem: UpcomingSlotItem) => {
    setSelectedSlot(slotItem);
    setErrorMsg('');
    setStep(2);
  };

  const handleSelectExpert = (mode: ExpertSelectionMode) => {
    setWithExpert(mode);
    trackEvent('expert_choice', {
      mode,
      sku: leadPayload.car?.sku,
    });
  };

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

    const chosenPartner =
      withExpert === 'partner'
        ? SITE_CONFIG.partnerExperts.find((p) => p.id === partnerExpertId)?.name
        : undefined;

    setSubmitting(true);
    try {
      await submitLead({
        type: 'booking',
        sku: leadPayload.car?.sku,
        carName: leadPayload.car?.title,
        slot: selectedSlot?.fullLabel || '',
        withExpert,
        partnerExpertName: chosenPartner,
        phone,
        name: name.trim(),
        interest: leadPayload.interest || 'Запись на осмотр в салон',
      });
      setLockedUntil(getPriceLockUntilMoscow(SITE_CONFIG.priceLockHours));
      setStep('done');
    } catch {
      setErrorMsg(`Не удалось отправить. Позвоните: ${SITE_CONFIG.phone}`);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmedSlotText = selectedSlot?.fullLabel || 'ближайшее время';
  const expertLabelMap: Record<ExpertSelectionMode, string> = {
    alone: 'Один',
    own: `Со своим экспертом (бронь поста на ${SITE_CONFIG.expertSlotMinutes}\u00A0мин)`,
    partner: 'Нужен независимый эксперт',
  };

  const whatsappUrl = buildWhatsAppUrl(
    siteSettings.whatsappNumber,
    buildCarWhatsAppText({
      car: leadPayload.car,
      slot: confirmedSlotText,
      withExpert,
    })
  );

  return (
    <Sheet
      open={leadModalOpen}
      onClose={closeLeadModal}
      title={leadPayload.title || 'Записаться на осмотр'}
      subtitle={
        leadPayload.car
          ? `${leadPayload.car.title}, арт. ${leadPayload.car.sku}`
          : SITE_CONFIG.address
      }
      surface="light"
    >
      {step === 1 && (
        <div className="space-y-5">
          <div className="space-y-1">
            <p className="text-[13px] text-[#5A5F66]">Время осмотра (Москва)</p>
            <p className="text-[15px] text-[#111317]">
              Выберите удобное окно в закрытом паркинге:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {slots.map((s) => (
              <button
                key={s.iso}
                type="button"
                onClick={() => handleSelectSlot(s)}
                className="min-h-[48px] px-4 rounded-none border border-[#E3E5E8] bg-[#FFFFFF] hover:border-[#111317] hover:bg-[#E7E6E3]/40 text-left flex items-center justify-between gap-2 text-[14px] tabular-nums cursor-pointer transition-colors duration-200"
              >
                <span>{s.fullLabel}</span>
                <Icon name="arrow" size={16} />
              </button>
            ))}
          </div>

          <div className="p-4 border border-[#E3E5E8] bg-[#E7E6E3]/40 text-[13px] text-[#5A5F66] space-y-1">
            <p>
              Ваш эксперт: авто закрепляется за вами на {SITE_CONFIG.expertHoldHours}{'\u00A0'}ч на время проверки.
            </p>
            <p>
              Одна цена: стоимость фиксируется на {SITE_CONFIG.priceLockHours}{'\u00A0'}ч с момента записи.
            </p>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="p-4 border border-[#E3E5E8] bg-[#E7E6E3]/40 flex items-center justify-between gap-3">
            <div>
              <p className="text-[12px] text-[#5A5F66]">Выбранное окно</p>
              <p className="text-[15px] font-medium tabular-nums text-[#111317]">{confirmedSlotText}</p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[44px] px-2 text-[13px] text-[#111317] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Изменить
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-[13px] text-[#5A5F66]">С кем приедете</p>
            <p className="text-[15px] text-[#111317]">Формат осмотра и проверки автомобиля:</p>
          </div>

          <div className="space-y-2.5">
            {(
              [
                {
                  id: 'alone' as const,
                  title: 'Один',
                  note: 'Осмотр документов, кузова и комплектации в закрытом паркинге.',
                },
                {
                  id: 'own' as const,
                  title: 'Со своим экспертом',
                  note: `Бронь подъёмника, света и OBD-II на ${SITE_CONFIG.expertSlotMinutes}\u00A0минут. Авто закреплено на ${SITE_CONFIG.expertHoldHours}\u00A0ч.`,
                },
                {
                  id: 'partner' as const,
                  title: 'Нужен эксперт',
                  note:
                    SITE_CONFIG.partnerExperts.length > 0
                      ? 'Выберите независимого специалиста из списка.'
                      : 'Поможем организовать выезд независимого диагноста к вашему времени.',
                },
              ] as const
            ).map((item) => {
              const active = withExpert === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectExpert(item.id)}
                  className={`w-full p-4 border text-left space-y-1 cursor-pointer transition-colors duration-200 ${
                    active
                      ? 'border-[#0A0A0B] bg-[#0A0A0B] text-[#FFFFFF]'
                      : 'border-[#E3E5E8] bg-[#FFFFFF] text-[#111317] hover:border-[#111317]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[15px]">{item.title}</span>
                    {active && <Icon name="check" size={16} />}
                  </div>
                  <p className={`text-[13px] ${active ? 'text-[#9AA0A6]' : 'text-[#5A5F66]'}`}>
                    {item.note}
                  </p>
                </button>
              );
            })}
          </div>

          {withExpert === 'partner' && SITE_CONFIG.partnerExperts.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-[13px] text-[#5A5F66]">Выберите эксперта</p>
              <div className="space-y-2">
                {SITE_CONFIG.partnerExperts.map((exp) => {
                  const chosen = partnerExpertId === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => setPartnerExpertId(exp.id)}
                      className={`w-full min-h-[44px] px-4 py-2.5 border text-left flex items-center justify-between cursor-pointer ${
                        chosen
                          ? 'border-[#111317] bg-[#E7E6E3]/50'
                          : 'border-[#E3E5E8] bg-[#FFFFFF] hover:border-[#111317]'
                      }`}
                    >
                      <span className="text-[14px] font-medium">{exp.name}</span>
                      {exp.specialization && (
                        <span className="text-[13px] text-[#5A5F66]">{exp.specialization}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <Button variant="primary" fullWidth onClick={() => setStep(3)}>
            Далее · Контактные данные
          </Button>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 border border-[#E3E5E8] bg-[#E7E6E3]/40 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[12px] text-[#5A5F66]">Детали визита</p>
              <p className="text-[14px] font-medium tabular-nums text-[#111317]">
                {confirmedSlotText} · {expertLabelMap[withExpert]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="min-h-[44px] px-2 text-[13px] text-[#111317] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Изменить
            </button>
          </div>

          <FieldInput
            label="Телефон"
            type="tel"
            inputMode="tel"
            placeholder="+7 (999) 000-00-00"
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            required
          />

          <FieldInput
            label="Имя (необязательно)"
            type="text"
            placeholder="Как к вам обращаться"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <ConsentCheckbox checked={consent} onChange={setConsent} id="modal-booking-consent" />

          {errorMsg && <p className="text-[14px] font-medium text-[#111317]">{errorMsg}</p>}

          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting ? 'Отправляем...' : 'Подтвердить запись'}
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-5">
          <div className="p-5 border border-[#111317] bg-[#E7E6E3]/40 space-y-2.5 text-[#111317]">
            <p className="font-display font-bold text-[20px] sm:text-[22px] leading-snug">
              Вы записаны на {confirmedSlotText}.
            </p>
            {leadPayload.car && (
              <p className="text-[16px] font-semibold tabular-nums">
                Цена {formatPrice(leadPayload.car.price)} за вами до {lockedUntil}.
              </p>
            )}
            <p className="text-[14px] text-[#5A5F66]">
              Формат: {expertLabelMap[withExpert]}. Авто закреплено на {SITE_CONFIG.expertHoldHours}{'\u00A0'}ч на время экспертизы.
            </p>
            <p className="text-[14px] text-[#111317]">
              Адрес: {SITE_CONFIG.address}. Возьмите паспорт.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant="primary"
              fullWidth
              onClick={() =>
                downloadInspectionIcs({
                  slotIso: selectedSlot?.iso || new Date().toISOString(),
                  carTitle: leadPayload.car?.title,
                  carPrice: leadPayload.car?.price,
                  priceLockUntil: lockedUntil,
                  address: SITE_CONFIG.address,
                  phone: SITE_CONFIG.phone,
                })
              }
            >
              <Icon name="calendar" size={16} />
              <span>В календарь</span>
            </Button>

            <a
              href={MAP_LINKS.route}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 rounded-full border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF] font-display text-[13px] font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors duration-200 whitespace-nowrap"
            >
              <Icon name="pin" size={16} />
              <span>Маршрут</span>
            </a>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('click_whatsapp', { source: 'booking_done' })}
            className="min-h-[48px] w-full px-5 rounded-full border border-[#E3E5E8] text-[#111317] hover:border-[#111317] font-display text-[13px] font-semibold uppercase tracking-[0.06em] inline-flex items-center justify-center transition-colors duration-200 whitespace-nowrap"
          >
            WhatsApp
          </a>
        </div>
      )}
    </Sheet>
  );
};
