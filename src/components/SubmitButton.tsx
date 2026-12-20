import React from 'react';

interface SubmitButtonProps {
  submitting: boolean;
  sent?: boolean;
  idleLabel: React.ReactNode;
  submittingLabel?: string;
  sentLabel?: string;
  fullWidth?: boolean;
  className?: string;
}

/**
 * Primary form button that smoothly morphs into a circular spinner (300ms),
 * then draws an SVG checkmark and reveals sent label.
 */
export const SubmitButton: React.FC<SubmitButtonProps> = ({
  submitting,
  sent = false,
  idleLabel,
  sentLabel = 'Заявка отправлена',
  fullWidth = false,
  className = '',
}) => {
  const isCompact = submitting || sent;

  return (
    <div className={`flex items-center gap-3 ${fullWidth ? 'w-full justify-center' : ''}`}>
      <button
        type="submit"
        disabled={submitting || sent}
        aria-label={submitting ? 'Отправляем…' : sent ? sentLabel : undefined}
        className={`pressable btn-primary h-14 inline-flex items-center justify-center font-semibold text-[15px] cursor-pointer disabled:cursor-wait overflow-hidden ${
          isCompact
            ? 'w-14 px-0 !rounded-full'
            : fullWidth
              ? 'w-full px-8'
              : 'px-8'
        } ${className}`}
        style={{
          transition:
            'width 300ms var(--ease-ios), border-radius 300ms var(--ease-ios), transform 420ms var(--ease-spring), background-color 200ms var(--ease-ios)',
        }}
      >
        {submitting ? (
          <svg
            className="w-5 h-5 pm-spinner text-[#F4F2EE]"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeOpacity="0.28"
              strokeWidth="2.2"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        ) : sent ? (
          <svg
            className="w-6 h-6 text-[#F4F2EE]"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 13l4.5 4.5L19 7"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pm-check-draw"
            />
          </svg>
        ) : (
          <span className="whitespace-nowrap inline-flex items-center gap-1.5">
            {idleLabel}
          </span>
        )}
      </button>

      {submitting && (
        <span className="text-[14px] text-[#5C5A55] pm-fade-in-300">Отправляем…</span>
      )}
      {!submitting && sent && (
        <span className="text-[15px] font-medium text-[#0B0B0C] pm-fade-in-300">{sentLabel}</span>
      )}
    </div>
  );
};
