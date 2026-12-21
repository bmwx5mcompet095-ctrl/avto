import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Navigation, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BOOKED_SLOTS,
  buildMapLinks,
  LEAD_TIME_MIN,
  TESTDRIVE_MIN,
  VIEW_MIN,
} from '../data/config';
import { BlockedSlot, WorkScheduleDay } from '../types/car';
import { createLeadIdempotencyKey, LeadSubmitError } from '../data/repository';
import { trackEvent } from '../utils/analytics';
import {
  downloadBookingIcs,
  formatPhoneInput,
  formatPrice,
  getFirstCarPhoto,
  hhmmToMinutes,
  isPhoneValid,
  minutesToHHMM,
} from '../utils/format';
import { BottomSheet } from './BottomSheet';
import { CarPhotoPlaceholder } from './CarPhotoPlaceholder';
import { getResponsiveImage } from '../utils/responsiveImage';
import { ConsentCheckbox } from './ConsentCheckbox';
import { SegmentedControl } from './SegmentedControl';
import { SubmitButton } from './SubmitButton';

const STEP_MIN = 30;
const DAY_SHORT_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTH_SHORT_RU = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MONTH_FULL_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

interface DateOption {
  dateStr: string; // YYYY-MM-DD (Moscow)
  label: string; // "Сегодня" | "Завтра" | "Пт 20 дек"
  longLabel: string; // "20 декабря"
  dayOfWeek: number;
  schedule: WorkScheduleDay;
}

function getMoscowNowParts() {
  const now = new Date();
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateStr = dateFmt.format(now);
  const [hh, mm] = timeFmt.format(now).split(':').map(Number);
  return { dateStr, minutesNow: hh * 60 + mm };
}

function addDaysToDateStr(dateStr: string, days: number): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
}

function toDateStrUTC(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

function buildDateOptions(schedule: WorkScheduleDay[]): DateOption[] {
  const { dateStr: todayStr } = getMoscowNowParts();
  const options: DateOption[] = [];
  for (let i = 0; i < 14 && options.length < 7; i++) {
    const dt = addDaysToDateStr(todayStr, i);
    const dow = dt.getUTCDay();
    const daySched = schedule.find((s) => s.day === dow);
    if (!daySched || daySched.closed) continue;
    const dStr = toDateStrUTC(dt);
    const dayNum = dt.getUTCDate();
    const monthIdx = dt.getUTCMonth();
    const label =
      i === 0
        ? 'Сегодня'
        : i === 1
          ? 'Завтра'
          : `${DAY_SHORT_RU[dow]} ${dayNum} ${MONTH_SHORT_RU[monthIdx]}`;
    options.push({
      dateStr: dStr,
      label,
      longLabel: `${dayNum} ${MONTH_FULL_RU[monthIdx]}`,
      dayOfWeek: dow,
      schedule: daySched,
    });
  }
  return options;
}

function isIntervalBlocked(
  dateStr: string,
  startMin: number,
  durationMin: number,
  todayStr: string,
  minutesNow: number,
  blockedSlots: BlockedSlot[]
): boolean {
  const endMin = startMin + durationMin;

  // Past + lead time for today
  if (dateStr === todayStr && startMin < minutesNow + LEAD_TIME_MIN) {
    return true;
  }

  // Static config BOOKED_SLOTS ("YYYY-MM-DD HH:MM")
  for (const raw of BOOKED_SLOTS) {
    const [bDate, bTime] = raw.trim().split(/\s+/);
    if (bDate !== dateStr || !bTime) continue;
    const bStart = hhmmToMinutes(bTime);
    const bEnd = bStart + STEP_MIN;
    if (startMin < bEnd && endMin > bStart) return true;
  }

  // Admin-managed Firestore blocked slots
  for (const slot of blockedSlots) {
    if (slot.date !== dateStr) continue;
    const bStart = hhmmToMinutes(slot.start);
    const bEnd = hhmmToMinutes(slot.end);
    if (startMin < bEnd && endMin > bStart) return true;
  }

  return false;
}

export const ViewingBooking: React.FC = () => {
  const {
    bookingOpen,
    bookingPayload,
    closeBooking,
    schedule,
    blockedSlots,
    siteSettings,
    submitLead,
  } = useApp();

  const [mode, setMode] = useState<'testdrive' | 'view'>('testdrive');
  const [selectedDateStr, setSelectedDateStr] = useState<string>('');
  const [selectedStartMin, setSelectedStartMin] = useState<number>(600);
  const [sliderHint, setSliderHint] = useState<string>('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [consent, setConsent] = useState(false);
  const [errorHint, setErrorHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef('');

  const dateOptions = useMemo(() => buildDateOptions(schedule), [schedule]);
  const durationMin = mode === 'testdrive' ? TESTDRIVE_MIN : VIEW_MIN;
  const { dateStr: todayStr, minutesNow } = useMemo(
    () => (bookingOpen ? getMoscowNowParts() : { dateStr: '', minutesNow: 0 }),
    [bookingOpen]
  );

  const getFreeSlotsForDate = useCallback(
    (opt: DateOption) => {
      const openMin = hhmmToMinutes(opt.schedule.open);
      const closeMin = hhmmToMinutes(opt.schedule.close);
      const lastStart = closeMin - durationMin;
      const free: number[] = [];
      for (let m = openMin; m <= lastStart; m += STEP_MIN) {
        if (!isIntervalBlocked(opt.dateStr, m, durationMin, todayStr, minutesNow, blockedSlots)) {
          free.push(m);
        }
      }
      return { openMin, closeMin, lastStart, free };
    },
    [durationMin, todayStr, minutesNow, blockedSlots]
  );

  // Nearest free slot across all 7 dates
  const nearestAvailable = useMemo(() => {
    for (const opt of dateOptions) {
      const info = getFreeSlotsForDate(opt);
      if (info.free.length > 0) {
        return { dateOpt: opt, startMin: info.free[0] };
      }
    }
    return null;
  }, [dateOptions, getFreeSlotsForDate]);

  useEffect(() => {
    if (!bookingOpen) return;
    setConfirmed(false);
    setErrorHint('');
    setSliderHint('');
    setWebsite('');
    idempotencyKeyRef.current = '';
    setMode(bookingPayload.mode || 'testdrive');
    const first = dateOptions[0];
    if (first) {
      let targetOpt = first;
      let targetStart = hhmmToMinutes(first.schedule.open);
      const firstInfo = getFreeSlotsForDate(first);
      if (firstInfo.free.length > 0) {
        targetStart = firstInfo.free[0];
      } else if (nearestAvailable) {
        targetOpt = nearestAvailable.dateOpt;
        targetStart = nearestAvailable.startMin;
      }
      setSelectedDateStr(targetOpt.dateStr);
      setSelectedStartMin(targetStart);
    }
  }, [bookingOpen, bookingPayload.mode]);

  const activeDateOpt = useMemo(
    () => dateOptions.find((d) => d.dateStr === selectedDateStr) || dateOptions[0],
    [dateOptions, selectedDateStr]
  );

  const dayMeta = useMemo(() => {
    if (!activeDateOpt) return { openMin: 600, closeMin: 1260, lastStart: 1230, free: [] as number[] };
    return getFreeSlotsForDate(activeDateOpt);
  }, [activeDateOpt, getFreeSlotsForDate]);

  // Snap selected time when switching mode or date
  useEffect(() => {
    if (!activeDateOpt) return;
    if (dayMeta.free.length === 0) return;
    if (!dayMeta.free.includes(selectedStartMin)) {
      const next = dayMeta.free.find((m) => m >= selectedStartMin) ?? dayMeta.free[0];
      setSelectedStartMin(next);
    }
  }, [mode, selectedDateStr]);

  const snapToNearestFree = useCallback(
    (rawMinutes: number) => {
      const { openMin, lastStart, free } = dayMeta;
      if (free.length === 0) return;
      const clamped = Math.max(openMin, Math.min(lastStart, Math.round(rawMinutes / STEP_MIN) * STEP_MIN));
      if (free.includes(clamped)) {
        if (clamped !== selectedStartMin) {
          setSelectedStartMin(clamped);
        }
        setSliderHint('Свободно');
      } else {
        let best = free[0];
        let bestDist = Math.abs(free[0] - clamped);
        for (const f of free) {
          const d = Math.abs(f - clamped);
          if (d < bestDist) {
            best = f;
            bestDist = d;
          }
        }
        if (best !== selectedStartMin) {
          setSelectedStartMin(best);
        }
        setSliderHint(`Занято, ближайшее ${minutesToHHMM(best)}`);
      }
    },
    [dayMeta, selectedStartMin]
  );

  const handlePointerToMinutes = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || dayMeta.lastStart <= dayMeta.openMin) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const rawMin = dayMeta.openMin + ratio * (dayMeta.lastStart - dayMeta.openMin);
      snapToNearestFree(rawMin);
    },
    [dayMeta, snapToNearestFree]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    handlePointerToMinutes(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    handlePointerToMinutes(e.clientX);
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  const onSliderKeyDown = (e: React.KeyboardEvent) => {
    if (dayMeta.free.length === 0) return;
    const idx = dayMeta.free.indexOf(selectedStartMin);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = dayMeta.free[Math.min(dayMeta.free.length - 1, idx + 1)];
      if (next !== undefined) {
        setSelectedStartMin(next);
        setSliderHint('Свободно');
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const prev = dayMeta.free[Math.max(0, idx - 1)];
      if (prev !== undefined) {
        setSelectedStartMin(prev);
        setSliderHint('Свободно');
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSelectedStartMin(dayMeta.free[0]);
      setSliderHint('Свободно');
    } else if (e.key === 'End') {
      e.preventDefault();
      setSelectedStartMin(dayMeta.free[dayMeta.free.length - 1]);
      setSliderHint('Свободно');
    }
  };

  const shiftByStep = (delta: number) => {
    if (dayMeta.free.length === 0) return;
    snapToNearestFree(selectedStartMin + delta * STEP_MIN);
  };

  if (!bookingOpen) return null;

  const car = bookingPayload.car;
  const carPhoto = car ? getFirstCarPhoto(car) : null;
  const carImgData = carPhoto ? getResponsiveImage(carPhoto) : null;
  const mapLinks = buildMapLinks(siteSettings.address);
  const hasFreeSlotOnDate = dayMeta.free.length > 0 && dayMeta.free.includes(selectedStartMin);
  const phoneOk = isPhoneValid(phone);
  const nameOk = name.trim().length > 0;
  const isValid = hasFreeSlotOnDate && phoneOk && nameOk && consent;

  const startStr = minutesToHHMM(selectedStartMin);
  const endStr = minutesToHHMM(selectedStartMin + durationMin);
  const timeRange = `${startStr} – ${endStr}`;
  const pct =
    dayMeta.lastStart > dayMeta.openMin
      ? Math.max(0, Math.min(100, ((selectedStartMin - dayMeta.openMin) / (dayMeta.lastStart - dayMeta.openMin)) * 100))
      : 0;

  // Build blocked visual segments for hatched track
  const totalSpan = Math.max(STEP_MIN, dayMeta.lastStart - dayMeta.openMin);
  const segmentStates: Array<{ left: number; width: number; blocked: boolean }> = [];
  if (activeDateOpt) {
    for (let m = dayMeta.openMin; m < dayMeta.lastStart; m += STEP_MIN) {
      const blocked = isIntervalBlocked(
        activeDateOpt.dateStr,
        m,
        durationMin,
        todayStr,
        minutesNow,
        blockedSlots
      );
      segmentStates.push({
        left: ((m - dayMeta.openMin) / totalSpan) * 100,
        width: (STEP_MIN / totalSpan) * 100,
        blocked,
      });
    }
  }

  // Hour ticks
  const hourTicks: number[] = [];
  const firstHour = Math.ceil(dayMeta.openMin / 60) * 60;
  for (let m = firstHour; m <= dayMeta.lastStart; m += 120) {
    hourTicks.push(m);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current || confirmed) return;

    if (!hasFreeSlotOnDate) {
      setErrorHint('Выберите свободное время или другую дату.');
      return;
    }
    if (!nameOk) {
      setErrorHint('Укажите ваше имя.');
      return;
    }
    if (!phoneOk) {
      setErrorHint('Введите корректный номер телефона.');
      return;
    }
    if (!consent) {
      setErrorHint('Подтвердите согласие с политикой обработки данных.');
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createLeadIdempotencyKey();
    }

    const typeLabel = mode === 'testdrive' ? 'Тест-драйв' : 'Просмотр';
    const summaryComment = `${typeLabel}: ${activeDateOpt?.longLabel || selectedDateStr}, ${timeRange}${bookingPayload.note ? ` · ${bookingPayload.note}` : ''}`;
    const page = typeof window !== 'undefined' ? window.location.href : '';

    inFlightRef.current = true;
    setErrorHint('');
    setSubmitting(true);
    try {
      await submitLead({
        type: mode,
        name: name.trim(),
        phone,
        interest: summaryComment,
        comment: bookingPayload.note?.trim() || summaryComment,
        carId: car?.id,
        carName: car?.title,
        date: activeDateOpt?.dateStr,
        time: timeRange,
        page,
        source: car ? `car:${car.id}` : 'viewing_booking',
        idempotencyKey: idempotencyKeyRef.current,
        website,
      });
      trackEvent(mode === 'testdrive' ? 'lead_testdrive' : 'lead_view', {
        carId: car?.id,
      });
      idempotencyKeyRef.current = '';
      setConfirmed(true);
    } catch (err) {
      setErrorHint(
        err instanceof LeadSubmitError
          ? err.message
          : 'Не удалось отправить заявку. Попробуйте снова.'
      );
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={bookingOpen}
      onClose={closeBooking}
      ariaLabel={mode === 'testdrive' ? 'Запись на тест-драйв' : 'Запись на просмотр'}
      maxWidthClass="sm:max-w-[520px]"
    >
      <div
        className="flex-1 overflow-y-auto px-6 pb-6 pt-1"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 pb-4 border-b border-[rgba(11,11,12,0.14)] pm-sheet-stagger"
          style={{ animationDelay: '40ms' }}
        >
          <h2 className="text-[20px] leading-[28px] font-semibold">
            {confirmed ? 'Заявка отправлена' : 'Запись в салон'}
          </h2>
          <button
            type="button"
            onClick={closeBooking}
            aria-label="Закрыть"
            className="pressable btn-circle w-10 h-10 inline-flex items-center justify-center -mr-2 cursor-pointer"
          >
            <X size={20} strokeWidth={1.5} className="pm-close-x" />
          </button>
        </div>

        {/* Confirmation Screen */}
        {confirmed ? (
          <div className="pt-6 space-y-6 pm-fade-in-300">
            {car && (
              <div className="flex items-center gap-4 pb-4 border-b border-[rgba(11,11,12,0.14)]">
                <div className="w-16 h-12 shrink-0 overflow-hidden rounded-[var(--r-sm)] bg-[#E6E3DD]">
                  {carImgData ? (
                    <img
                      src={carImgData.src}
                      srcSet={carImgData.srcSet}
                      sizes="64px"
                      alt={car.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CarPhotoPlaceholder compact={false} label="—" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-medium truncate">{car.title}</p>
                  <p className="text-[14px] text-[#5C5A55] tabular-nums">{formatPrice(car.price)}</p>
                </div>
              </div>
            )}

            <dl className="space-y-3 text-[14px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C5A55]">Формат</dt>
                <dd className="font-medium">{mode === 'testdrive' ? 'Тест-драйв' : 'Просмотр'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C5A55]">Дата</dt>
                <dd className="font-medium">{activeDateOpt?.longLabel}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#5C5A55]">Время</dt>
                <dd className="font-medium tabular-nums">{timeRange}</dd>
              </div>
              {siteSettings.address.trim() && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C5A55]">Адрес</dt>
                  <dd className="font-medium text-right">{siteSettings.address}</dd>
                </div>
              )}
            </dl>

            <p className="text-[14px] text-[#5C5A55] leading-[20px]">
              Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.
            </p>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!activeDateOpt) return;
                  downloadBookingIcs({
                    dateStr: activeDateOpt.dateStr,
                    startMinutes: selectedStartMin,
                    durationMinutes: durationMin,
                    mode,
                    carTitle: car?.title,
                    address: siteSettings.address,
                    phone: siteSettings.phoneDisplay,
                  });
                }}
                className="pressable btn-outline h-14 px-6 text-[15px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Calendar size={16} strokeWidth={1.5} />
                <span>Добавить в календарь</span>
              </button>

              {mapLinks && (
                <a
                  href={mapLinks.route}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable btn-primary h-14 px-6 text-[15px] font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Navigation size={16} strokeWidth={1.5} />
                  <span>Построить маршрут</span>
                </a>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 space-y-5" noValidate>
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
            {/* Car summary */}
            {car && (
              <div
                className="flex items-center gap-4 pb-4 border-b border-[rgba(11,11,12,0.14)] pm-sheet-stagger"
                style={{ animationDelay: '80ms' }}
              >
                <div className="w-16 h-12 shrink-0 overflow-hidden rounded-[var(--r-sm)] bg-[#E6E3DD]">
                  {carImgData ? (
                    <img
                      src={carImgData.src}
                      srcSet={carImgData.srcSet}
                      sizes="64px"
                      alt={car.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CarPhotoPlaceholder compact={false} label="—" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-medium truncate">{car.title}</p>
                  <p className="text-[14px] text-[#5C5A55] tabular-nums">{formatPrice(car.price)}</p>
                </div>
              </div>
            )}

            {/* Segmented control: Тест-драйв | Просмотр */}
            <div className="pm-sheet-stagger" style={{ animationDelay: '120ms' }}>
              <SegmentedControl
                ariaLabel="Формат визита"
                fullWidth
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'testdrive', label: 'Тест-драйв' },
                  { value: 'view', label: 'Просмотр' },
                ]}
              />
            </div>

            {/* 7-day date strip */}
            <div
              className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 pm-sheet-stagger"
              style={{ animationDelay: '160ms' }}
            >
              {dateOptions.map((opt) => {
                const active = opt.dateStr === activeDateOpt?.dateStr;
                return (
                  <button
                    key={opt.dateStr}
                    type="button"
                    onClick={() => {
                      setSelectedDateStr(opt.dateStr);
                      setSliderHint('');
                    }}
                    className={`pressable h-10 px-3.5 text-[13px] font-medium whitespace-nowrap shrink-0 rounded-[var(--r-sm)] cursor-pointer ${
                      active
                        ? 'btn-primary'
                        : 'btn-outline-subtle'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Time Slider */}
            <div className="pm-sheet-stagger" style={{ animationDelay: '200ms' }}>
              {dayMeta.free.length === 0 ? (
                <div className="py-4 border-y border-[rgba(11,11,12,0.14)] space-y-3">
                  <p className="text-[14px] text-[#0B0B0C]">На эту дату всё занято.</p>
                  {nearestAvailable && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDateStr(nearestAvailable.dateOpt.dateStr);
                        setSelectedStartMin(nearestAvailable.startMin);
                        setSliderHint('Свободно');
                      }}
                      className="link-draw text-[14px] cursor-pointer"
                    >
                      <span>
                        Ближайшее: {nearestAvailable.dateOpt.label.toLowerCase()} {minutesToHHMM(nearestAvailable.startMin)}
                      </span>
                      <span className="arrow-nudge">→</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[32px] leading-[36px] font-semibold tabular-nums tracking-[-0.015em]">
                        {timeRange}
                      </p>
                      <p className="text-[12px] text-[#5C5A55] mt-1">
                        {sliderHint || 'Свободно'}
                      </p>
                    </div>
                    {nearestAvailable && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDateStr(nearestAvailable.dateOpt.dateStr);
                          setSelectedStartMin(nearestAvailable.startMin);
                          setSliderHint('Свободно');
                        }}
                        className="link-draw text-[12px] text-[#0B0B0C] text-right shrink-0 cursor-pointer"
                      >
                        <span>
                          Ближайшее: {nearestAvailable.dateOpt.label.toLowerCase()} {minutesToHHMM(nearestAvailable.startMin)}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Custom Pointer Slider */}
                  <div
                    ref={trackRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Выбор времени"
                    aria-valuemin={dayMeta.openMin}
                    aria-valuemax={dayMeta.lastStart}
                    aria-valuenow={selectedStartMin}
                    aria-valuetext={`${startStr}, ${hasFreeSlotOnDate ? 'свободно' : 'занято'}`}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onKeyDown={onSliderKeyDown}
                    className="relative h-12 flex items-center select-none touch-none cursor-pointer"
                  >
                    <div className="relative w-full h-[6px] rounded-full bg-[rgba(11,11,12,0.14)] overflow-visible">
                      {segmentStates.map((seg, i) =>
                        seg.blocked ? (
                          <div
                            key={i}
                            className="absolute top-0 bottom-0 pm-hatch"
                            style={{ left: `${seg.left}%`, width: `${seg.width}%` }}
                          />
                        ) : null
                      )}
                      {/* Active thumb bar */}
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[4px] h-[28px] rounded-full bg-[#0B0B0C]"
                        style={{ left: `${pct}%`, transition: draggingRef.current ? 'none' : 'left 180ms var(--ease-out)' }}
                      >
                        <span className="sr-only">{startStr}</span>
                      </div>
                    </div>
                  </div>

                  {/* Hour ticks */}
                  <div className="relative h-4 -mt-2 text-[12px] text-[#5C5A55] tabular-nums">
                    {hourTicks.map((m) => {
                      const tickPct = ((m - dayMeta.openMin) / totalSpan) * 100;
                      return (
                        <span
                          key={m}
                          className="absolute -translate-x-1/2"
                          style={{ left: `${tickPct}%` }}
                        >
                          {minutesToHHMM(m)}
                        </span>
                      );
                    })}
                  </div>

                  {/* -30 / +30 buttons */}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => shiftByStep(-1)}
                      className="pressable btn-outline-subtle h-10 px-4 text-[13px] font-medium cursor-pointer"
                    >
                      −30 мин
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftByStep(1)}
                      className="pressable btn-outline-subtle h-10 px-4 text-[13px] font-medium cursor-pointer"
                    >
                      +30 мин
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Name & Phone */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1 pm-sheet-stagger"
              style={{ animationDelay: '240ms' }}
            >
              <label className="block space-y-1.5">
                <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Имя</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Алексей"
                  maxLength={80}
                  className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 focus:border-[#0B0B0C] outline-none transition-colors"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="block text-[12px] leading-[16px] text-[#5C5A55]">Телефон</span>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  placeholder="+7 (999) 000-00-00"
                  className="w-full h-11 px-0 bg-transparent border-0 border-b border-[rgba(11,11,12,0.28)] rounded-none text-[16px] placeholder:text-[#5C5A55]/55 tabular-nums focus:border-[#0B0B0C] outline-none transition-colors"
                />
              </label>
            </div>

            {/* Test-drive note */}
            {mode === 'testdrive' && siteSettings.testdriveNote.trim() && (
              <p className="text-[12px] text-[#5C5A55] leading-[18px]">
                {siteSettings.testdriveNote}
              </p>
            )}

            {/* Consent ABOVE submit button */}
            <div className="pm-sheet-stagger" style={{ animationDelay: '280ms' }}>
              <ConsentCheckbox checked={consent} onChange={setConsent} id="booking-consent" />
            </div>

            {errorHint && (
              <p role="alert" className="text-[13px] text-[#B42318]">
                {errorHint}
              </p>
            )}

            <div className="pm-sheet-stagger" style={{ animationDelay: '320ms' }}>
              <SubmitButton
                submitting={submitting}
                sent={confirmed}
                fullWidth
                idleLabel={
                  activeDateOpt
                    ? `Записаться на ${startStr}, ${activeDateOpt.longLabel}`
                    : 'Записаться'
                }
                className={!submitting && !isValid ? 'opacity-60' : ''}
              />
            </div>
          </form>
        )}
      </div>
    </BottomSheet>
  );
};
