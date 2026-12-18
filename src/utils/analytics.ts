export type AnalyticsEventName =
  | 'click_call'
  | 'click_whatsapp'
  | 'open_booking'
  | 'submit_booking'
  | 'submit_request'
  | 'expert_choice'
  | 'download_checklist'
  | 'filter_used'
  | 'calc_used';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    ym?: (...args: unknown[]) => void;
  }
}

export function trackEvent(
  event: AnalyticsEventName,
  payload?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return;

  const cleanPayload: Record<string, string | number | boolean> = {};
  if (payload) {
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined) cleanPayload[k] = v;
    }
  }

  try {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event, ...cleanPayload });
    }
  } catch {
    // Ignore telemetry queue failures
  }

  try {
    window.dispatchEvent(
      new CustomEvent('prestige:analytics', {
        detail: { event, payload: cleanPayload, ts: Date.now() },
      })
    );
  } catch {
    // Ignore event dispatch failures
  }
}
