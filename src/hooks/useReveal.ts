import { useEffect, useRef, useState } from 'react';

/**
 * One-shot scroll reveal hook (opacity + translateY 16px, 600ms).
 * Includes safety timeout so content is never permanently hidden.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(delayMs = 0) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    let timer: number | undefined;
    const revealNow = () => {
      setVisible(true);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60) {
      timer = window.setTimeout(revealNow, delayMs);
      return () => {
        if (timer) window.clearTimeout(timer);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          timer = window.setTimeout(revealNow, delayMs);
        }
      },
      { rootMargin: '80px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    const safety = window.setTimeout(revealNow, 900 + delayMs);

    return () => {
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
      window.clearTimeout(safety);
    };
  }, [delayMs, visible]);

  return { ref, visible };
}
