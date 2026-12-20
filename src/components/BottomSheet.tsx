import React, { useEffect, useRef, useState } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  fullHeight?: boolean;
}

/**
 * Reusable Apple-like bottom sheet:
 * - Spring slide up (--t-sheet), backdrop fade (280ms)
 * - Soft shadow (0 -8px 40px rgba(0,0,0,0.12)) & top radius --r-lg (28px)
 * - Top handle 36x4px
 * - Rubber-band swipe-down to close (closes if drag > 30% height or velocity > 0.5 px/ms)
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  ariaLabel,
  children,
  maxWidthClass = 'sm:max-w-[540px]',
  fullHeight = false,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartTime = useRef<number>(0);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDragging(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const beginDrag = (clientY: number) => {
    dragStartY.current = clientY;
    dragStartTime.current = performance.now();
    setDragging(true);
  };

  const moveDrag = (clientY: number) => {
    if (dragStartY.current === null) return;
    const raw = clientY - dragStartY.current;
    // Rubber-band resistance when dragging upward
    if (raw < 0) {
      setDragY(raw * 0.18);
    } else {
      setDragY(raw);
    }
  };

  const endDrag = () => {
    if (dragStartY.current === null) return;
    const elapsed = Math.max(1, performance.now() - dragStartTime.current);
    const velocity = dragY / elapsed; // px/ms
    const sheetHeight = sheetRef.current?.getBoundingClientRect().height || 520;
    const shouldClose = dragY > sheetHeight * 0.3 || (dragY > 40 && velocity > 0.5);

    dragStartY.current = null;
    setDragging(false);
    if (shouldClose) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  const backdropOpacity = dragY > 0 ? Math.max(0.15, 1 - dragY / 600) : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pm-backdrop-enter fixed inset-0 bg-[rgba(11,11,12,0.52)]"
        style={{ opacity: backdropOpacity, transition: dragging ? 'none' : 'opacity 280ms var(--ease-ios)' }}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        className={`relative z-10 w-full ${maxWidthClass} ${
          fullHeight ? 'h-[94svh]' : 'max-h-[92svh]'
        } bg-[#F4F2EE] text-[#0B0B0C] flex flex-col pm-sheet-enter sm:rounded-b-[var(--r-lg)] overflow-hidden`}
        style={{
          transform: dragY !== 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: dragging ? 'none' : 'transform 380ms var(--ease-spring)',
          willChange: dragging ? 'transform' : 'auto',
        }}
      >
        {/* Drag handle zone (36x4px pill) */}
        <div
          onTouchStart={(e) => beginDrag(e.touches[0].clientY)}
          onTouchMove={(e) => moveDrag(e.touches[0].clientY)}
          onTouchEnd={endDrag}
          onTouchCancel={endDrag}
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
              beginDrag(e.clientY);
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            if (dragging && (e.pointerType === 'mouse' || e.pointerType === 'pen')) {
              moveDrag(e.clientY);
            }
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="pt-2.5 pb-1.5 flex justify-center shrink-0 cursor-grab active:cursor-grabbing touch-none select-none"
          aria-hidden="true"
        >
          <span className="w-[36px] h-[4px] rounded-full bg-[rgba(11,11,12,0.22)]" />
        </div>

        {children}
      </div>
    </div>
  );
};
