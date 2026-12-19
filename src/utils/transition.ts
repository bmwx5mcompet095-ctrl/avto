import { flushSync } from 'react-dom';

type DocumentWithTransition = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

let activeTransitionCarId: string | null = null;

export function getActiveTransitionCarId(): string | null {
  return activeTransitionCarId;
}

export function setActiveTransitionCarId(id: string | null): void {
  activeTransitionCarId = id;
}

export function navigateWithCarTransition(
  carId: string,
  navigateFn: () => void
): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced) {
    setActiveTransitionCarId(null);
    navigateFn();
    return;
  }

  const doc = document as DocumentWithTransition;
  if (typeof doc.startViewTransition === 'function') {
    setActiveTransitionCarId(carId);
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        navigateFn();
      });
    });
    transition.finished.finally(() => {
      window.setTimeout(() => {
        if (activeTransitionCarId === carId) {
          setActiveTransitionCarId(null);
        }
      }, 60);
    });
    return;
  }

  setActiveTransitionCarId(null);
  navigateFn();
}
