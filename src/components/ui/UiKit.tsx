import React, { useEffect } from 'react';
import { formatPrice } from '../../utils/format';
import { DualRangeSlider } from '../DualRangeSlider';
import { Icon } from '../Icon';

export type SurfaceMode = 'light' | 'dark';

/* ---------- Button ---------- */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  shape?: 'pill' | 'rect';
  surface?: SurfaceMode;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  shape = 'pill',
  surface = 'light',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const radiusClass = shape === 'rect' ? 'rounded-none' : 'rounded-full';
  const base = `min-h-[48px] px-6 py-2.5 font-display font-semibold text-[13px] uppercase tracking-[0.06em] leading-none ${radiusClass} inline-flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0`;

  let palette = '';
  if (variant === 'primary') {
    palette =
      surface === 'light'
        ? 'bg-[#0A0A0B] text-[#FFFFFF] hover:bg-[#111317]'
        : 'bg-[#FFFFFF] text-[#0A0A0B] hover:bg-[#E7E6E3]';
  } else if (variant === 'secondary') {
    palette =
      surface === 'light'
        ? 'bg-transparent border border-[#111317] text-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
        : 'bg-transparent border border-[#FFFFFF]/40 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0A0B]';
  } else {
    palette =
      surface === 'light'
        ? 'bg-[#FFFFFF] border border-[#E3E5E8] text-[#111317] hover:border-[#111317]'
        : 'bg-[#0A0A0B] border border-[#2A2D33] text-[#FFFFFF] hover:border-[#FFFFFF]';
  }

  return (
    <button
      type={type}
      className={`${base} ${palette} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

/* ---------- FieldInput (2px radius, hairline border) ---------- */
interface FieldInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  surface?: SurfaceMode;
}

export const FieldInput: React.FC<FieldInputProps> = ({
  label,
  error,
  surface = 'light',
  id,
  className = '',
  ...rest
}) => {
  const inputId = id || `field-${label.toLowerCase().replace(/[^a-zа-я0-9]/gi, '-')}`;
  const isLight = surface === 'light';

  return (
    <div className="space-y-1.5 text-left">
      <label
        htmlFor={inputId}
        className={`block text-[13px] leading-[18px] ${
          isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'
        }`}
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full min-h-[48px] px-4 py-2.5 text-[16px] rounded-[2px] border focus:outline-none transition-colors duration-200 ${
          isLight
            ? 'bg-[#FFFFFF] text-[#111317] placeholder:text-[#9AA0A6] border-[#E3E5E8] focus:border-[#111317]'
            : 'bg-[#0A0A0B] text-[#FFFFFF] placeholder:text-[#5A5F66] border-[#2A2D33] focus:border-[#FFFFFF]'
        } ${error ? 'border-[#111317]' : ''} ${className}`}
        {...rest}
      />
      {error && (
        <p className={`text-[13px] font-medium ${isLight ? 'text-[#111317]' : 'text-[#FFFFFF]'}`}>
          {error}
        </p>
      )}
    </div>
  );
};

/* ---------- Chip (crisp rectangular filter tab, 2px radius) ---------- */
interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  surface?: SurfaceMode;
}

export const Chip: React.FC<ChipProps> = ({
  active = false,
  surface = 'light',
  className = '',
  children,
  ...rest
}) => {
  const isLight = surface === 'light';
  const style = active
    ? isLight
      ? 'bg-[#0A0A0B] text-[#FFFFFF] border-[#0A0A0B]'
      : 'bg-[#FFFFFF] text-[#0A0A0B] border-[#FFFFFF]'
    : isLight
      ? 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8] hover:border-[#111317]'
      : 'bg-[#0A0A0B] text-[#FFFFFF] border-[#2A2D33] hover:border-[#FFFFFF]';

  return (
    <button
      type="button"
      className={`min-h-[40px] px-3.5 border text-[13px] tabular-nums rounded-[2px] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${style} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

/* ---------- RangeField ---------- */
interface RangeFieldProps {
  label: string;
  minBound: number;
  maxBound: number;
  step?: number;
  minVal: number;
  maxVal: number;
  onChange: (min: number, max: number) => void;
  formatValue?: (v: number) => string;
  histogramBuckets?: number[];
  surface?: SurfaceMode;
}

export const RangeField: React.FC<RangeFieldProps> = ({
  label,
  minBound,
  maxBound,
  step = 100_000,
  minVal,
  maxVal,
  onChange,
  formatValue = formatPrice,
  histogramBuckets,
  surface = 'light',
}) => {
  const isLight = surface === 'light';

  return (
    <div className="space-y-2 text-left">
      <div className="flex items-baseline justify-between gap-4">
        <span className={`text-[13px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
          {label}
        </span>
        <span className="text-[13px] tabular-nums text-[#111317]">
          {formatValue(minVal)} — {formatValue(maxVal)}
        </span>
      </div>
      <DualRangeSlider
        minBound={minBound}
        maxBound={maxBound}
        step={step}
        minVal={minVal}
        maxVal={maxVal}
        histogramBuckets={histogramBuckets}
        surface={surface}
        onChange={onChange}
      />
    </div>
  );
};

/* ---------- Stamp (clean unboxed text with optional check) ---------- */
interface StampProps {
  tone?: 'ok' | 'checking' | 'warn';
  surface?: SurfaceMode;
  children: React.ReactNode;
}

export const Stamp: React.FC<StampProps> = ({
  tone = 'ok',
  surface = 'light',
  children,
}) => {
  const isLight = surface === 'light';
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] leading-none tabular-nums whitespace-nowrap ${
        tone === 'ok'
          ? isLight
            ? 'text-[#111317]'
            : 'text-[#FFFFFF]'
          : isLight
            ? 'text-[#5A5F66]'
            : 'text-[#9AA0A6]'
      }`}
    >
      {tone === 'ok' && <Icon name="check" size={14} />}
      <span>{children}</span>
    </span>
  );
};

/* ---------- Sheet (0px radius editorial panel, 280ms slide, sticky footer) ---------- */
interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  surface?: SurfaceMode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  surface = 'light',
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isLight = surface === 'light';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A0A0B]/70 flex items-end md:items-center justify-center p-0 md:p-6 transition-opacity duration-[280ms]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full md:max-w-lg max-h-[90svh] flex flex-col border rounded-none text-left transition-transform duration-[280ms] ${
          isLight
            ? 'bg-[#FFFFFF] text-[#111317] border-[#E3E5E8]'
            : 'bg-[#0A0A0B] text-[#FFFFFF] border-[#2A2D33]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`p-5 border-b flex items-start justify-between gap-4 shrink-0 ${
            isLight ? 'border-[#E3E5E8]' : 'border-[#2A2D33]'
          }`}
        >
          <div className="space-y-1 min-w-0">
            <h2 className="font-display font-bold text-[20px] sm:text-[22px] leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className={`text-[14px] ${isLight ? 'text-[#5A5F66]' : 'text-[#9AA0A6]'}`}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            className={`w-11 h-11 shrink-0 inline-flex items-center justify-center border rounded-none cursor-pointer transition-colors duration-200 ${
              isLight
                ? 'border-[#E3E5E8] hover:border-[#111317] text-[#111317]'
                : 'border-[#2A2D33] hover:border-[#FFFFFF] text-[#FFFFFF]'
            }`}
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div
            className={`p-4 border-t shrink-0 pb-[max(16px,env(safe-area-inset-bottom))] ${
              isLight ? 'border-[#E3E5E8] bg-[#FFFFFF]' : 'border-[#2A2D33] bg-[#0A0A0B]'
            }`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
