import React, { useCallback, useRef, useState } from 'react';

interface DualRangeSliderProps {
  minBound: number;
  maxBound: number;
  step?: number;
  minVal: number;
  maxVal: number;
  onChange: (nextMin: number, nextMax: number) => void;
  histogramBuckets?: number[];
  surface?: 'light' | 'dark';
  minLabel?: string;
  maxLabel?: string;
}

export const DualRangeSlider: React.FC<DualRangeSliderProps> = ({
  minBound,
  maxBound,
  step = 100_000,
  minVal,
  maxVal,
  onChange,
  histogramBuckets,
  surface = 'light',
  minLabel = 'Минимальная цена',
  maxLabel = 'Максимальная цена',
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<'min' | 'max' | null>(null);

  const isLight = surface === 'light';
  const span = Math.max(1, maxBound - minBound);
  const safeMin = Math.max(minBound, Math.min(minVal, maxVal));
  const safeMax = Math.min(maxBound, Math.max(minVal, maxVal));

  const minPct = ((safeMin - minBound) / span) * 100;
  const maxPct = ((safeMax - minBound) / span) * 100;

  const valueFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return minBound;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const raw = minBound + ratio * span;
      const stepped = Math.round(raw / step) * step;
      return Math.max(minBound, Math.min(maxBound, stepped));
    },
    [minBound, maxBound, span, step]
  );

  const updateHandle = useCallback(
    (handle: 'min' | 'max', nextRaw: number) => {
      if (handle === 'min') {
        const clamped = Math.max(minBound, Math.min(nextRaw, safeMax - step));
        onChange(Math.min(clamped, safeMax), safeMax);
      } else {
        const clamped = Math.min(maxBound, Math.max(nextRaw, safeMin + step));
        onChange(safeMin, Math.max(clamped, safeMin));
      }
    },
    [minBound, maxBound, safeMin, safeMax, step, onChange]
  );

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const val = valueFromClientX(e.clientX);
    const distMin = Math.abs(val - safeMin);
    const distMax = Math.abs(val - safeMax);
    const targetHandle: 'min' | 'max' =
      distMin < distMax ? 'min' : distMax < distMin ? 'max' : val <= safeMin ? 'min' : 'max';

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(targetHandle);
    updateHandle(targetHandle, val);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateHandle(dragging, valueFromClientX(e.clientX));
  };

  const handlePointerUp = () => {
    setDragging(null);
  };

  const handleKeyDown = (handle: 'min' | 'max') => (e: React.KeyboardEvent) => {
    const jump = e.shiftKey ? step * 5 : step;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      updateHandle(handle, (handle === 'min' ? safeMin : safeMax) + jump);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      updateHandle(handle, (handle === 'min' ? safeMin : safeMax) - jump);
    }
  };

  const maxBucket =
    histogramBuckets && histogramBuckets.length > 0
      ? Math.max(1, ...histogramBuckets)
      : 1;

  return (
    <div className="select-none pt-1">
      {histogramBuckets && histogramBuckets.length > 0 && (
        <div aria-hidden="true" className="h-9 flex items-end gap-[2px] mb-1 px-0.5">
          {histogramBuckets.map((count, idx) => {
            const bucketStart = minBound + (idx / histogramBuckets.length) * span;
            const bucketEnd = minBound + ((idx + 1) / histogramBuckets.length) * span;
            const inRange = bucketEnd >= safeMin && bucketStart <= safeMax;
            const heightPct = count > 0 ? Math.max(20, Math.round((count / maxBucket) * 100)) : 10;
            return (
              <div
                key={idx}
                style={{ height: `${heightPct}%` }}
                className={`flex-1 rounded-none transition-colors ${
                  count === 0
                    ? isLight
                      ? 'bg-[#E3E5E8]/60'
                      : 'bg-[#2A2D33]/60'
                    : inRange
                      ? isLight
                        ? 'bg-[#0A0A0B]'
                        : 'bg-[#FFFFFF]'
                      : isLight
                        ? 'bg-[#E3E5E8]'
                        : 'bg-[#2A2D33]'
                }`}
              />
            );
          })}
        </div>
      )}

      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-10 flex items-center cursor-pointer touch-none"
      >
        <div className={`w-full h-[2px] ${isLight ? 'bg-[#E3E5E8]' : 'bg-[#2A2D33]'}`} />

        <div
          style={{ left: `${minPct}%`, width: `${Math.max(0, maxPct - minPct)}%` }}
          className={`absolute h-[2px] ${isLight ? 'bg-[#0A0A0B]' : 'bg-[#FFFFFF]'}`}
        />

        <button
          type="button"
          role="slider"
          aria-label={minLabel}
          aria-valuemin={minBound}
          aria-valuemax={safeMax}
          aria-valuenow={safeMin}
          onKeyDown={handleKeyDown('min')}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
            setDragging('min');
          }}
          style={{ left: `${minPct}%` }}
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[16px] h-[16px] border-2 rounded-full cursor-ew-resize transition-transform ${
            isLight
              ? dragging === 'min'
                ? 'bg-[#5A5F66] border-[#FFFFFF] scale-110'
                : 'bg-[#0A0A0B] border-[#FFFFFF]'
              : 'bg-[#FFFFFF] border-[#0A0A0B]'
          }`}
        />

        <button
          type="button"
          role="slider"
          aria-label={maxLabel}
          aria-valuemin={safeMin}
          aria-valuemax={maxBound}
          aria-valuenow={safeMax}
          onKeyDown={handleKeyDown('max')}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
            setDragging('max');
          }}
          style={{ left: `${maxPct}%` }}
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[16px] h-[16px] border-2 rounded-full cursor-ew-resize transition-transform ${
            isLight
              ? dragging === 'max'
                ? 'bg-[#5A5F66] border-[#FFFFFF] scale-110'
                : 'bg-[#0A0A0B] border-[#FFFFFF]'
              : 'bg-[#FFFFFF] border-[#0A0A0B]'
          }`}
        />
      </div>
    </div>
  );
};
