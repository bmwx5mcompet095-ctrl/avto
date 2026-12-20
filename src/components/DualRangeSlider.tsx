import React, { useState } from 'react';

interface DualRangeSliderProps {
  min: number;
  max: number;
  step: number;
  valueMin: number;
  valueMax: number;
  onChange: (minVal: number, maxVal: number) => void;
  histogram?: number[];
  label: string;
  formatValue?: (val: number) => string;
}

export const DualRangeSlider: React.FC<DualRangeSliderProps> = ({
  min,
  max,
  step,
  valueMin,
  valueMax,
  onChange,
  histogram,
  label,
  formatValue,
}) => {
  const [dragging, setDragging] = useState<'min' | 'max' | null>(null);
  const safeMax = Math.max(min + step, max);
  const leftPct = Math.max(0, Math.min(100, ((valueMin - min) / (safeMax - min)) * 100));
  const rightPct = Math.max(leftPct, Math.min(100, ((valueMax - min) / (safeMax - min)) * 100));
  const maxHist = histogram && histogram.length > 0 ? Math.max(1, ...histogram) : 1;

  const fmt = (v: number) => (formatValue ? formatValue(v) : v.toLocaleString('ru-RU'));

  return (
    <div className="space-y-1">
      {histogram && histogram.length > 0 && (
        <div className="h-10 flex items-end gap-[2px]" aria-hidden="true">
          {histogram.map((count, i) => {
            const barCenterPct = ((i + 0.5) / histogram.length) * 100;
            const active = barCenterPct >= leftPct && barCenterPct <= rightPct;
            const heightPct = count > 0 ? Math.max(12, Math.round((count / maxHist) * 100)) : 4;
            return (
              <div
                key={i}
                className="flex-1 rounded-t-[2px] transition-colors duration-150"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: active ? 'rgba(11,11,12,0.55)' : 'rgba(11,11,12,0.12)',
                }}
              />
            );
          })}
        </div>
      )}

      <div className="relative h-11 flex items-center">
        <div className="absolute inset-x-0 h-[3px] rounded-full bg-[rgba(11,11,12,0.14)]" />
        <div
          className="absolute h-[3px] rounded-full bg-[#0B0B0C]"
          style={{ left: `${leftPct}%`, right: `${100 - rightPct}%` }}
        />

        {dragging === 'min' && (
          <span
            aria-hidden="true"
            className="pm-slider-bubble pointer-events-none absolute -top-7 px-2 py-0.5 bg-[#0B0B0C] text-[#F4F2EE] text-[11px] font-medium rounded-[8px] whitespace-nowrap tabular-nums z-20"
            style={{ left: `${Math.min(88, Math.max(12, leftPct))}%` }}
          >
            {fmt(valueMin)}
          </span>
        )}
        {dragging === 'max' && (
          <span
            aria-hidden="true"
            className="pm-slider-bubble pointer-events-none absolute -top-7 px-2 py-0.5 bg-[#0B0B0C] text-[#F4F2EE] text-[11px] font-medium rounded-[8px] whitespace-nowrap tabular-nums z-20"
            style={{ left: `${Math.min(88, Math.max(12, rightPct))}%` }}
          >
            {fmt(valueMax)}
          </span>
        )}

        <input
          type="range"
          aria-label={`${label}: от`}
          min={min}
          max={safeMax}
          step={step}
          value={valueMin}
          data-dragging={dragging === 'min'}
          onPointerDown={() => setDragging('min')}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
          onBlur={() => setDragging(null)}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value), valueMax - step);
            onChange(Math.max(min, v), valueMax);
          }}
          className="pm-range absolute inset-0 pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent"
        />
        <input
          type="range"
          aria-label={`${label}: до`}
          min={min}
          max={safeMax}
          step={step}
          value={valueMax}
          data-dragging={dragging === 'max'}
          onPointerDown={() => setDragging('max')}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
          onBlur={() => setDragging(null)}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), valueMin + step);
            onChange(valueMin, Math.min(safeMax, v));
          }}
          className="pm-range absolute inset-0 pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-runnable-track]:bg-transparent [&::-moz-range-track]:bg-transparent"
        />
      </div>
    </div>
  );
};
