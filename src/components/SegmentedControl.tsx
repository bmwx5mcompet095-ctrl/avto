import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [indicator, setIndicator] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  });

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  useLayoutEffect(() => {
    const update = () => {
      const container = containerRef.current;
      const btn = itemRefs.current[activeIndex];
      if (!container || !btn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      setIndicator({
        x: bRect.left - cRect.left,
        width: bRect.width,
        ready: true,
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [activeIndex, options.length]);

  const heightCls = size === 'sm' ? 'h-9 text-[13px] px-3' : 'h-11 text-[14px] px-4';

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative p-1 bg-[#ECE9E3] border border-[rgba(11,11,12,0.12)] rounded-[var(--r-sm)] ${
        fullWidth ? 'grid' : 'inline-flex'
      } ${className}`}
      style={
        fullWidth
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {/* Floating spring indicator */}
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 left-0 bg-[#0B0B0C] rounded-[calc(var(--r-sm)-4px)] pointer-events-none"
          style={{
            width: `${indicator.width}px`,
            transform: `translate3d(${indicator.x}px, 0, 0)`,
            transition: 'transform 380ms var(--ease-spring), width 380ms var(--ease-spring)',
          }}
        />
      )}

      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.value)}
            className={`pressable relative z-10 ${heightCls} font-medium inline-flex items-center justify-center whitespace-nowrap rounded-[calc(var(--r-sm)-4px)] cursor-pointer transition-colors duration-200 ${
              active ? 'text-[#F4F2EE]' : 'text-[#5C5A55] hover:text-[#0B0B0C]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
