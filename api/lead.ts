import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export type LeadKind = 'testdrive' | 'view' | 'credit' | 'tradein' | 'request' | 'subscription';

export interface LeadApiResponse {
  status: number;
  body: {
    ok: boolean;
    message?: string;
    error?: string;
    code?: string;
    duplicate?: boolean;
  };
}

interface NormalizedLead {
  type: LeadKind;
  name: string;
  phone: string;
  phoneDigits: string;
  car: string;
  comment: string;
  page: string;
  source: string;
  date: string;
  time: string;
  photoUrls: string[];
  idempotencyKey: string;
}

const LEAD_TYPE_LABELS: Record<LeadKind, string> = {
  testdrive: 'Тест-драйв',
  view: 'Просмотр автомобиля',
  credit: 'Заявка на кредит',
  tradein: 'Трейд-ин',
  request: 'Заявка с сайта',
  subscription: 'Подписка на поступления',
};

const VALID_LEAD_TYPES = new Set<string>(Object.keys(LEAD_TYPE_LABELS));

const MAX_BODY_BYTES = 64 * 1024;
const TELEGRAM_TIMEOUT_MS = 10_000;
const DEDUPE_TTL_MS = 60_000;
const IDEMPOTENCY_TTL_MS = 5 * 60_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_WINDOW = 5;

const inFlightKeys = new Set<string>();
const completedKeys = new Map<string, number>();
const recentFingerprints = new Map<string, number>();
const ipHits = new Map<string, number[]>();

function cleanupCaches(now: number): void {
  for (const [k, ts] of completedKeys) {
    if (now - ts > IDEMPOTENCY_TTL_MS) completedKeys.delete(k);
  }
  for (const [fp, ts] of recentFingerprints) {
    if (now - ts > DEDUPE_TTL_MS) recentFingerprints.delete(fp);
  }
  for (const [ip, hits] of ipHits) {
    const fresh = hits.filter((t) => now - t < RATE_WINDOW_MS);
    if (fresh.length === 0) ipHits.delete(ip);
    else ipHits.set(ip, fresh);
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeAndValidatePhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('9')) {
    digits = `7${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.length === 11 && digits.startsWith('7')) {
    const subscriber = digits.slice(1);
    if (/^(\d)\1{9}$/.test(subscriber)) return null;
  } else if (/^(\d)\1+$/.test(digits)) {
    return null;
  }
  return digits;
}

function sanitizePhotoUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid: string[] = [];
  for (const item of raw.slice(0, 5)) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 1000) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        valid.push(parsed.toString());
      }
    } catch {
      // Skip malformed URLs
    }
  }
  return valid;
}

function parseLeadPayload(body: unknown): { lead?: NormalizedLead; error?: string; honeypot?: boolean } {
  if (!isPlainObject(body)) {
    return { error: 'Некорректный формат данных заявки.' };
  }

  // Honeypot anti-bot field (hidden from real users)
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return { honeypot: true };
  }

  const name = cleanText(body.name, 80);
  if (!name) {
    return { error: 'Укажите имя.' };
  }

  const rawType = typeof body.type === 'string' ? body.type.trim() : 'request';
  const type: LeadKind = VALID_LEAD_TYPES.has(rawType) ? (rawType as LeadKind) : 'request';

  const phoneRaw = cleanText(body.phone, 80);
  let phoneDigits = '';
  if (type === 'subscription' && phoneRaw.startsWith('@')) {
    const handle = phoneRaw.slice(1);
    if (!/^[a-zA-Z0-9_]{3,64}$/.test(handle)) {
      return { error: 'Укажите корректный username Telegram (например, @username).' };
    }
    phoneDigits = `@${handle.toLowerCase()}`;
  } else {
    const validatedPhone = normalizeAndValidatePhone(phoneRaw);
    if (!validatedPhone) {
      return { error: 'Введите корректный номер телефона.' };
    }
    phoneDigits = validatedPhone;
  }

  const car = cleanText(body.car, 160) || cleanText(body.carName, 160);
  const comment = cleanText(body.comment, 1000) || cleanText(body.interest, 1000);
  const page = cleanText(body.page, 500);
  const source = cleanText(body.source, 80);
  const date = cleanText(body.date, 20);
  const time = cleanText(body.time, 40);
  const idempotencyKey = cleanText(body.idempotencyKey, 100);
  const photoUrls = sanitizePhotoUrls(body.photoUrls);

  return {
    lead: {
      type,
      name,
      phone: phoneRaw,
      phoneDigits,
      car,
      comment,
      page,
      source,
      date,
      time,
      photoUrls,
      idempotencyKey,
    },
  };
}

function formatTelegramMessage(lead: NormalizedLead): string {
  const moscowTime = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  const contactLabel = lead.phone.startsWith('@') ? 'Telegram' : 'Телефон';

  const blocks: string[] = [
    '<b>НОВАЯ ЗАЯВКА | IS AUTO TRADE</b>',
    `Тип обращения: ${escapeHtml(LEAD_TYPE_LABELS[lead.type])}`,
  ];

  if (lead.name) {
    blocks.push(`Имя: ${escapeHtml(lead.name)}`);
  }
  if (lead.phone) {
    blocks.push(`${contactLabel}: ${escapeHtml(lead.phone)}`);
  }
  if (lead.car) {
    blocks.push(`Автомобиль: ${escapeHtml(lead.car)}`);
  }
  if (lead.date || lead.time) {
    const visitWhen = [lead.date, lead.time].filter(Boolean).join(', ');
    blocks.push(`Дата и время визита: ${escapeHtml(visitWhen)}`);
  }
  if (lead.comment) {
    blocks.push(`Комментарий: ${escapeHtml(lead.comment)}`);
  }
  if (lead.page) {
    blocks.push(`Страница: ${escapeHtml(lead.page)}`);
  } else if (lead.source) {
    blocks.push(`Источник: ${escapeHtml(lead.source)}`);
  }
  if (lead.photoUrls.length > 0) {
    const links = lead.photoUrls
      .map((url, idx) => `<a href="${escapeHtml(url)}">Фото ${idx + 1}</a>`)
      .join(', ');
    blocks.push(`Фотографии: ${links}`);
  }

  blocks.push(`Дата: ${escapeHtml(moscowTime)} (МСК)`);
  return blocks.join('\n\n');
}

function makeFingerprint(lead: NormalizedLead): string {
  const payload = [lead.phoneDigits, lead.type, lead.car, lead.comment, lead.page].join('|');
  return createHash('sha256').update(payload).digest('hex');
}

function checkRateLimit(ip: string, now: number): boolean {
  if (!ip) return true;
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX_PER_WINDOW) {
    ipHits.set(ip, hits);
    return false;
  }
  hits.push(now);
  ipHits.set(ip, hits);
  return true;
}

export async function handleLeadRequest(
  rawBody: unknown,
  clientIp = ''
): Promise<LeadApiResponse> {
  const now = Date.now();
  cleanupCaches(now);

  const parsed = parseLeadPayload(rawBody);
  if (parsed.honeypot) {
    return { status: 200, body: { ok: true, message: 'Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.' } };
  }
  if (parsed.error || !parsed.lead) {
    return {
      status: 400,
      body: { ok: false, code: 'validation_error', error: parsed.error || 'Некорректные данные заявки.' },
    };
  }

  const lead = parsed.lead;
  const idempKey = lead.idempotencyKey;

  if (idempKey && completedKeys.has(idempKey)) {
    return {
      status: 200,
      body: { ok: true, duplicate: true, message: 'Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.' },
    };
  }
  if (idempKey && inFlightKeys.has(idempKey)) {
    return {
      status: 409,
      body: {
        ok: false,
        code: 'duplicate_in_flight',
        error: 'Заявка уже отправляется. Подождите несколько секунд.',
      },
    };
  }

  const fingerprint = makeFingerprint(lead);
  if (recentFingerprints.has(fingerprint)) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'duplicate_submission',
        error: 'Такая заявка уже отправлена. Пожалуйста, подождите минуту перед повторной отправкой.',
      },
    };
  }

  if (!checkRateLimit(clientIp, now)) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'rate_limited',
        error: 'Слишком много заявок подряд. Пожалуйста, попробуйте через минуту.',
      },
    };
  }

  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

  if (!botToken || !chatId) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'telegram_not_configured',
        error: 'Сервис отправки заявок временно недоступен. Попробуйте позже или свяжитесь с нами по телефону.',
      },
    };
  }

  if (idempKey) inFlightKeys.add(idempKey);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TELEGRAM_TIMEOUT_MS);

  try {
    const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        chat_id: chatId,
        text: formatTelegramMessage(lead),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });

    const data = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;

    if (!response.ok || !data?.ok) {
      console.error('[api/lead] Telegram API returned error status:', response.status);
      return {
        status: 502,
        body: {
          ok: false,
          code: 'telegram_unavailable',
          error: 'Telegram временно недоступен. Не удалось отправить заявку — попробуйте через минуту.',
        },
      };
    }

    const doneAt = Date.now();
    if (idempKey) completedKeys.set(idempKey, doneAt);
    recentFingerprints.set(fingerprint, doneAt);

    return {
      status: 200,
      body: { ok: true, message: 'Спасибо! Ваша заявка принята. Наш менеджер свяжется с вами.' },
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    console.error('[api/lead] Telegram request failed:', isTimeout ? 'timeout' : 'network_error');
    return {
      status: isTimeout ? 504 : 502,
      body: {
        ok: false,
        code: 'telegram_unavailable',
        error: 'Telegram временно недоступен. Не удалось отправить заявку — попробуйте через минуту.',
      },
    };
  } finally {
    clearTimeout(timeout);
    if (idempKey) inFlightKeys.delete(idempKey);
  }
}

type VercelReq = IncomingMessage & {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
};

type VercelRes = ServerResponse & {
  status?: (code: number) => VercelRes;
  json?: (data: unknown) => void;
};

function sendJson(res: VercelRes, status: number, payload: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === 'function' && typeof jsonFn === 'function') {
    const chained = statusFn.call(res, status);
    const chainedJson = chained?.json;
    if (typeof chainedJson === 'function') {
      chainedJson.call(chained, payload);
      return;
    }
    jsonFn.call(res, payload);
    return;
  }
  res.statusCode = status;
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelReq): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, error: 'Слишком большой объём данных заявки.' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return { ok: false, error: 'Некорректный JSON.' };
      }
    }
    return { ok: true, data: req.body };
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer | string) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        resolve({ ok: false, error: 'Слишком большой объём данных заявки.' });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve({ ok: true, data: raw ? JSON.parse(raw) : {} });
      } catch {
        resolve({ ok: false, error: 'Некорректный JSON.' });
      }
    });

    req.on('error', () => {
      if (aborted) return;
      resolve({ ok: false, error: 'Ошибка чтения запроса.' });
    });
  });
}

function getClientIp(req: VercelReq): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0];
  if (first && first.trim()) return first.trim();
  return req.socket?.remoteAddress || '';
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { ok: false, error: 'Метод не поддерживается.' });
    return;
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    sendJson(res, 400, { ok: false, error: parsedBody.error });
    return;
  }

  const result = await handleLeadRequest(parsedBody.data, getClientIp(req));
  sendJson(res, result.status, result.body);
}
