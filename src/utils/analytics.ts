import { METRIKA_ID } from '../data/config';

export type AnalyticsEventName =
  | 'lead_testdrive'
  | 'lead_view'
  | 'lead_credit'
  | 'lead_tradein'
  | 'call_click'
  | 'wa_click'
  | 'tg_click';

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  event: AnalyticsEventName,
  payload?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return;
  const id = METRIKA_ID.trim();
  if (!id || typeof window.ym !== 'function') return;

  try {
    window.ym(id, 'reachGoal', event, payload);
  } catch {
    // Ignore analytics errors
  }
}
