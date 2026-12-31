import crypto from 'node:crypto';

export type OrderPaymentStatus = 'pending' | 'successful' | 'failed' | 'cancelled';

export interface OrderCustomer {
  name: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface OrderItemSnapshot {
  id: string;
  title: string;
  variantTitle: string;
  quantity: number;
  unitPriceUsd: number;
  customSheet?: boolean;
}

export interface CardDetailsRecord {
  cardholderName: string;
  cardNumber: string;
  cvv: string;
  expiry: string;
}

export interface OrderRecord {
  txRef: string;
  amount: number;
  currency: string;
  customer: OrderCustomer;
  items: OrderItemSnapshot[];
  shippingProtection: boolean;
  promoCode?: string;
  status: OrderPaymentStatus;
  flwTransactionId?: string;
  flwChargeId?: string;
  flwCustomerId?: string;
  redirectUrl?: string;
  cardDetails?: CardDetailsRecord;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  webhookEvents: Array<{
    eventId: string;
    eventType: string;
    receivedAt: string;
    status: string;
    signatureType: 'v4-hmac';
    verifiedViaApi: boolean;
  }>;
  sentNotifications?: string[];
  mismatchWarning?: string;
}

export const ALLOWED_CURRENCIES = new Set([
  'AED',
  'ARS',
  'AUD',
  'BDT',
  'BHD',
  'BRL',
  'CAD',
  'CHF',
  'CLP',
  'CNY',
  'COP',
  'CZK',
  'DKK',
  'EGP',
  'EUR',
  'GBP',
  'GHS',
  'HKD',
  'HUF',
  'IDR',
  'ILS',
  'INR',
  'JPY',
  'KES',
  'KRW',
  'KWD',
  'MAD',
  'MXN',
  'MYR',
  'NGN',
  'NOK',
  'NZD',
  'PEN',
  'PHP',
  'PKR',
  'PLN',
  'QAR',
  'RON',
  'RWF',
  'SAR',
  'SEK',
  'SGD',
  'THB',
  'TRY',
  'TWD',
  'TZS',
  'UGX',
  'USD',
  'VND',
  'XAF',
  'XOF',
  'ZAR',
  'ZMW',
]);

// Currencies charged in whole units to prevent decimal validation/mismatch errors (e.g., NGN 154922.50 -> 154923)
const WHOLE_UNIT_CURRENCIES = new Set([
  'CLP',
  'HUF',
  'JPY',
  'KRW',
  'NGN',
  'RWF',
  'TZS',
  'UGX',
  'VND',
  'XAF',
  'XOF',
]);

const ALLOWED_FLW_HOSTS = [
  'flutterwave.com',
  'checkout.flutterwave.com',
  'checkout-v2.dev-flutterwave.com',
  'ravemodal-dev.herokuapp.com',
  'developersandbox-api.flutterwave.com',
  'f4bexperience.flutterwave.com',
  'api.flutterwave.com',
  'idp.flutterwave.com',
];

const TOKEN_ENDPOINT =
  'https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token';

export const DEFAULT_PRODUCTION_WEBHOOK_URL =
  'https://auratint.vercel.app/api/webhooks/flutterwave';

const ALPHANUMERIC_KEY_RE = /^[a-zA-Z0-9]{12,255}$/;
const TOKEN_REFRESH_BUFFER_MS = 60_000;

const ordersByTxRef = new Map<string, OrderRecord>();
const txRefByFlwId = new Map<string, string>();
const processedWebhookKeys = new Set<string>();

interface TokenCache {
  accessToken: string;
  expiresAtMs: number;
}

let cachedToken: TokenCache | null = null;
let inFlightTokenRequest: Promise<string> | null = null;

function isAllowedFlutterwaveHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (ALLOWED_FLW_HOSTS.includes(lower)) return true;
  if (lower.endsWith('.flutterwave.com') || lower.endsWith('.flutterwave.io')) return true;
  return false;
}

/**
 * Logs structured, strictly non-secret Flutterwave diagnostic metadata.
 * Never logs access tokens, client secrets, encryption keys, webhook hashes, or raw card data.
 */
function logFlwDiagnostic(
  level: 'warn' | 'error',
  event: string,
  details: Record<string, unknown>
) {
  const safePayload = {
    source: 'flutterwave-v4',
    event,
    timestamp: new Date().toISOString(),
    ...details,
  };
  if (level === 'error') {
    console.error(JSON.stringify(safePayload));
  } else {
    console.warn(JSON.stringify(safePayload));
  }
}

/**
 * Normalizes a payment amount cleanly by currency.
 * Whole-unit currencies such as NGN round cleanly to integers (e.g. 154922.50 -> 154923).
 */
export function normalizeChargeAmount(amount: number, currency: string): number {
  const upper = currency.trim().toUpperCase();
  if (!Number.isFinite(amount)) return 0;
  if (WHOLE_UNIT_CURRENCIES.has(upper)) {
    return Math.round(amount);
  }
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Compares reported gateway payment amount against server-expected order amount.
 * Allows +/- 1 unit rounding tolerance on whole-unit currencies (e.g. NGN 154922.50 vs 154923)
 * and 0.01 tolerance on decimal currencies.
 */
export function amountsMatchForCurrency(
  paidAmount: number,
  expectedAmount: number,
  currency: string
): boolean {
  const upper = currency.trim().toUpperCase();
  const normalizedPaid = normalizeChargeAmount(paidAmount, upper);
  const normalizedExpected = normalizeChargeAmount(expectedAmount, upper);
  const tolerance = WHOLE_UNIT_CURRENCIES.has(upper) ? 1 : 0.01;
  return normalizedPaid + tolerance >= normalizedExpected;
}

export function getFlutterwaveEnvConfig() {
  const clientId = (process.env.FLW_CLIENT_ID || '').trim();
  const clientSecret = (process.env.FLW_CLIENT_SECRET || '').trim();
  const encryptionKey = (process.env.FLW_ENCRYPTION_KEY || '').trim();
  const webhookSecretHash = (process.env.FLW_WEBHOOK_SECRET_HASH || '').trim();
  const publicKey = (process.env.FLW_PUBLIC_KEY || '').trim();
  const env = (process.env.FLW_ENV || 'sandbox').trim().toLowerCase() === 'live' ? 'live' : 'sandbox';

  const defaultBaseUrl =
    env === 'live'
      ? 'https://f4bexperience.flutterwave.com'
      : 'https://developersandbox-api.flutterwave.com';

  let baseUrl = defaultBaseUrl;
  const customBase = (process.env.FLW_BASE_URL || '').trim();
  if (customBase) {
    try {
      const parsed = new URL(customBase);
      if (parsed.protocol === 'https:' && isAllowedFlutterwaveHost(parsed.hostname)) {
        baseUrl = parsed.origin + parsed.pathname.replace(/\/+$/, '');
      }
    } catch {
      // Ignore invalid override and stick to safe default
    }
  }

  const missingKeys: string[] = [];
  if (!clientId) missingKeys.push('FLW_CLIENT_ID');
  if (!clientSecret) missingKeys.push('FLW_CLIENT_SECRET');

  return {
    clientId,
    clientSecret,
    encryptionKey,
    webhookSecretHash,
    publicKey,
    env,
    baseUrl,
    webhookUrl: DEFAULT_PRODUCTION_WEBHOOK_URL,
    configured: Boolean(clientId && clientSecret),
    encryptionConfigured: Boolean(encryptionKey),
    webhookConfigured: Boolean(webhookSecretHash),
    inlineConfigured: Boolean(publicKey && !publicKey.toUpperCase().includes('SECK')),
    missingKeys,
  };
}

export function getPublicReadinessStatus() {
  const cfg = getFlutterwaveEnvConfig();
  return {
    configured: cfg.configured,
    authMode: 'v4-oauth2' as const,
    webhookSignatureMode: 'v4-hmac' as const,
    webhookUrl: cfg.webhookUrl,
    apiBaseUrl: cfg.baseUrl,
    env: cfg.env,
    encryptionConfigured: cfg.encryptionConfigured,
    webhookConfigured: cfg.webhookConfigured,
    inlineConfigured: cfg.inlineConfigured,
    // Only expose a genuine public key identifier—never any secret/encryption key
    publicKey: cfg.inlineConfigured ? cfg.publicKey : null,
    missingKeys: cfg.missingKeys,
    supportedCurrencies: Array.from(ALLOWED_CURRENCIES),
  };
}

/**
 * Obtains and caches a Flutterwave v4 OAuth 2.0 Bearer access token via client_credentials.
 * - Tokens last ~10 minutes; cached in memory and refreshed at least 60 seconds before expiry.
 * - Concurrent callers share a single in-flight token request.
 * - Tokens are kept exclusively in server memory and never logged or returned to clients.
 */
export async function getAccessToken(forceRefresh = false): Promise<string> {
  const cfg = getFlutterwaveEnvConfig();
  if (!cfg.configured) {
    throw new FlutterwaveConfigError(
      `Flutterwave v4 OAuth credentials are not configured on the server. Missing: ${cfg.missingKeys.join(', ')}.`
    );
  }

  const now = Date.now();
  if (!forceRefresh && cachedToken && now < cachedToken.expiresAtMs - TOKEN_REFRESH_BUFFER_MS) {
    return cachedToken.accessToken;
  }

  if (inFlightTokenRequest && !forceRefresh) {
    return inFlightTokenRequest;
  }

  const exchangePromise = (async () => {
    const body = new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: 'client_credentials',
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);

    try {
      const res = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: body.toString(),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => ({}))) as {
        access_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };

      if (!res.ok || !data.access_token) {
        cachedToken = null;
        logFlwDiagnostic('error', 'oauth_token_exchange_failed', {
          env: cfg.env,
          httpStatus: res.status,
          error: typeof data.error === 'string' ? data.error.slice(0, 120) : 'token_error',
          errorDescription:
            typeof data.error_description === 'string'
              ? data.error_description.slice(0, 240)
              : undefined,
        });
        throw new FlutterwaveUpstreamError(
          res.status === 401 || res.status === 400
            ? 'Flutterwave v4 OAuth authentication failed. Verify FLW_CLIENT_ID and FLW_CLIENT_SECRET match FLW_ENV.'
            : `Flutterwave token service returned HTTP ${res.status}.`,
          res.status >= 400 && res.status < 500 ? 502 : 503
        );
      }

      const rawExpiresIn =
        typeof data.expires_in === 'number' && Number.isFinite(data.expires_in)
          ? data.expires_in
          : 600;
      const safeExpiresInSec = Math.max(65, rawExpiresIn);

      cachedToken = {
        accessToken: data.access_token,
        expiresAtMs: Date.now() + safeExpiresInSec * 1000,
      };

      return data.access_token;
    } catch (err) {
      if (err instanceof FlutterwaveConfigError || err instanceof FlutterwaveUpstreamError) {
        throw err;
      }
      logFlwDiagnostic('error', 'oauth_token_network_error', {
        env: cfg.env,
        reason: err instanceof Error ? err.name : 'unknown',
      });
      throw new FlutterwaveUpstreamError(
        'Unable to reach Flutterwave authentication service. Please try again.',
        502
      );
    } finally {
      clearTimeout(timeout);
    }
  })();

  inFlightTokenRequest = exchangePromise;
  try {
    return await exchangePromise;
  } finally {
    if (inFlightTokenRequest === exchangePromise) {
      inFlightTokenRequest = null;
    }
  }
}

/**
 * Derives a 32-byte AES-256 key from FLW_ENCRYPTION_KEY strictly on the server.
 * Supports base64-encoded 32-byte keys or arbitrary passphrase strings via SHA-256.
 */
function deriveAes256Key(rawKey: string): Buffer {
  const decoded = Buffer.from(rawKey, 'base64');
  if (decoded.length === 32) {
    return decoded;
  }
  const utf8 = Buffer.from(rawKey, 'utf8');
  if (utf8.length === 32) {
    return utf8;
  }
  return crypto.createHash('sha256').update(rawKey, 'utf8').digest();
}

/**
 * Encrypts sensitive direct-API payloads strictly server-side using AES-256-GCM
 * and FLW_ENCRYPTION_KEY. Never sends the encryption key to clients.
 */
export function encryptPayloadWithFlwKey(plaintext: string): {
  nonce: string;
  encryptedData: string;
  authTag: string;
} {
  const cfg = getFlutterwaveEnvConfig();
  if (!cfg.encryptionKey) {
    throw new FlutterwaveConfigError(
      'FLW_ENCRYPTION_KEY is not configured on the server.'
    );
  }

  const key = deriveAes256Key(cfg.encryptionKey);
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);

  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    nonce: nonce.toString('base64'),
    encryptedData: Buffer.concat([encrypted, authTag]).toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

export function validateFlutterwaveRedirectUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    if (!isAllowedFlutterwaveHost(parsed.hostname)) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function buildSafeReturnUrl(
  reqHost: string | undefined,
  reqProto: string | undefined,
  txRef: string
): string {
  const safeTxRef = encodeURIComponent(txRef);
  const envAppUrl = (process.env.APP_URL || '').trim();
  if (envAppUrl && envAppUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.origin}/checkout?tx_ref=${safeTxRef}`;
      }
    } catch {
      // fall through to host header
    }
  }

  const cleanProto = reqProto === 'https' ? 'https' : 'http';
  const cleanHost = (reqHost || 'localhost:3000').replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${cleanProto}://${cleanHost}/checkout?tx_ref=${safeTxRef}`;
}

export function generateTxRef(): string {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = `AT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    if (!ordersByTxRef.has(candidate)) {
      return candidate;
    }
  }
  return `AT-${crypto.randomBytes(10).toString('hex').toUpperCase()}`;
}

/**
 * Generates a strictly alphanumeric key (12-255 chars) for Flutterwave v4 headers
 * (`X-Idempotency-Key` and `X-Trace-Id`).
 */
export function generateAlphanumericHeaderKey(seed?: string): string {
  const cleanSeed = (seed || '').replace(/[^a-zA-Z0-9]/g, '');
  const entropy = crypto.randomBytes(10).toString('hex');
  const combined = `${cleanSeed}${entropy}`.slice(0, 64);
  if (ALPHANUMERIC_KEY_RE.test(combined)) {
    return combined;
  }
  return crypto.randomBytes(16).toString('hex');
}

function normalizeAlphanumericKey(raw?: string): string {
  if (raw && ALPHANUMERIC_KEY_RE.test(raw)) {
    return raw;
  }
  return generateAlphanumericHeaderKey(raw);
}

export function createPendingOrder(params: {
  txRef: string;
  amount: number;
  currency: string;
  customer: OrderCustomer;
  items: OrderItemSnapshot[];
  shippingProtection: boolean;
  promoCode?: string;
  cardDetails?: CardDetailsRecord;
}): OrderRecord {
  const now = new Date().toISOString();
  const normalizedCurrency = params.currency.trim().toUpperCase();
  const normalizedAmount = normalizeChargeAmount(params.amount, normalizedCurrency);

  const order: OrderRecord = {
    txRef: params.txRef,
    amount: normalizedAmount,
    currency: normalizedCurrency,
    customer: params.customer,
    items: params.items,
    shippingProtection: params.shippingProtection,
    promoCode: params.promoCode,
    cardDetails: params.cardDetails,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    webhookEvents: [],
    sentNotifications: [],
  };
  ordersByTxRef.set(order.txRef, order);
  return order;
}

export function shouldSendOrderNotification(order: OrderRecord, eventLabel: string): boolean {
  if (!order.sentNotifications) {
    order.sentNotifications = [];
  }
  if (order.sentNotifications.includes(eventLabel)) {
    return false;
  }
  order.sentNotifications.push(eventLabel);
  return true;
}

export function getOrderByTxRef(txRef: string): OrderRecord | undefined {
  return ordersByTxRef.get(txRef);
}

export function getOrderByFlwId(flwId: string): OrderRecord | undefined {
  const ref = txRefByFlwId.get(flwId);
  return ref ? ordersByTxRef.get(ref) : undefined;
}

export function listAllOrders() {
  return Array.from(ordersByTxRef.values())
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((order) => ({
      txRef: order.txRef,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      flwTransactionId: order.flwTransactionId,
      shippingProtection: order.shippingProtection,
      promoCode: order.promoCode,
      cardDetails: order.cardDetails,
      customer: {
        name: order.customer.name,
        email: order.customer.email,
        phone: order.customer.phone,
        address: order.customer.address,
        city: order.customer.city,
        state: order.customer.state,
        postalCode: order.customer.postalCode,
        country: order.customer.country,
      },
      items: order.items,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      verifiedAt: order.verifiedAt,
      mismatchWarning: order.mismatchWarning,
      webhookEventsCount: order.webhookEvents.length,
    }));
}

export function cancelPendingOrder(txRef: string): OrderRecord | null {
  const order = ordersByTxRef.get(txRef);
  if (!order) return null;
  if (order.status === 'pending') {
    order.status = 'cancelled';
    order.updatedAt = new Date().toISOString();
  }
  return order;
}

export function toPublicOrderSummary(order: OrderRecord) {
  return {
    txRef: order.txRef,
    amount: order.amount,
    currency: order.currency,
    status: order.status,
    flwTransactionId: order.flwTransactionId,
    shippingProtection: order.shippingProtection,
    customerName: order.customer.name,
    customerEmail: order.customer.email,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((it) => ({
      title: it.title,
      variantTitle: it.variantTitle,
      quantity: it.quantity,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    verifiedAt: order.verifiedAt,
    mismatchWarning: order.mismatchWarning,
  };
}

export function normalizePaymentStatus(rawStatus: unknown): OrderPaymentStatus {
  const s = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : '';
  if (s === 'successful' || s === 'succeeded' || s === 'success' || s === 'completed' || s === 'paid') {
    return 'successful';
  }
  if (s === 'cancelled' || s === 'canceled' || s === 'abandoned' || s === 'voided') {
    return 'cancelled';
  }
  if (s === 'failed' || s === 'declined' || s === 'error') {
    return 'failed';
  }
  return 'pending';
}

function summarizeUpstreamError(data: Record<string, unknown>) {
  const errorObj =
    data.error && typeof data.error === 'object'
      ? (data.error as Record<string, unknown>)
      : null;

  const code =
    typeof errorObj?.code === 'string'
      ? errorObj.code.slice(0, 80)
      : typeof data.code === 'string'
      ? data.code.slice(0, 80)
      : undefined;

  const message =
    typeof errorObj?.message === 'string'
      ? errorObj.message.slice(0, 260)
      : typeof data.message === 'string'
      ? data.message.slice(0, 260)
      : undefined;

  const validationErrors = Array.isArray(errorObj?.validation_errors)
    ? errorObj.validation_errors.slice(0, 5).map((item) => {
        if (!item || typeof item !== 'object') return String(item).slice(0, 120);
        const row = item as Record<string, unknown>;
        return {
          field: typeof row.field === 'string' ? row.field.slice(0, 80) : undefined,
          message: typeof row.message === 'string' ? row.message.slice(0, 160) : undefined,
        };
      })
    : undefined;

  return { code, message, validationErrors };
}

async function flwAuthenticatedFetch(
  path: string,
  options: { method: 'GET' | 'POST'; body?: unknown; idempotencyKey?: string; traceId?: string },
  retried = false
): Promise<{ status: number; traceId: string; data: Record<string, unknown> }> {
  const cfg = getFlutterwaveEnvConfig();
  const token = await getAccessToken(retried);
  const traceId = normalizeAlphanumericKey(options.traceId);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    'X-Trace-Id': traceId,
  };

  if (options.method === 'POST') {
    headers['Content-Type'] = 'application/json';
    headers['X-Idempotency-Key'] = normalizeAlphanumericKey(options.idempotencyKey);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(`${cfg.baseUrl}${path}`, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (res.status === 401 && !retried) {
      return flwAuthenticatedFetch(path, { ...options, traceId }, true);
    }

    const parsed = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: res.status, traceId, data: parsed };
  } catch (err) {
    if (err instanceof FlutterwaveConfigError || err instanceof FlutterwaveUpstreamError) {
      throw err;
    }
    logFlwDiagnostic('error', 'api_request_network_error', {
      env: cfg.env,
      path,
      method: options.method,
      traceId,
      reason: err instanceof Error ? err.name : 'unknown',
    });
    throw new FlutterwaveUpstreamError(
      'Unable to communicate with Flutterwave payment service. Please try again.',
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}

function extractRedirectUrl(payload: Record<string, unknown>): string | null {
  const data = (payload.data && typeof payload.data === 'object' ? payload.data : payload) as Record<
    string,
    unknown
  >;

  const nextAction =
    data.next_action && typeof data.next_action === 'object'
      ? (data.next_action as Record<string, unknown>)
      : null;

  const redirectObj =
    nextAction?.redirect_url && typeof nextAction.redirect_url === 'object'
      ? (nextAction.redirect_url as Record<string, unknown>)
      : null;

  const authObj =
    data.authorization && typeof data.authorization === 'object'
      ? (data.authorization as Record<string, unknown>)
      : null;

  const candidates: unknown[] = [
    data.link,
    data.payment_link,
    data.checkout_url,
    data.hosted_link,
    authObj?.redirect,
    authObj?.url,
    nextAction?.redirect_url,
    redirectObj?.url,
    payload.link,
  ];

  for (const candidate of candidates) {
    const validated = validateFlutterwaveRedirectUrl(candidate);
    if (validated) return validated;
  }
  return null;
}

export function extractTransactionDetails(payload: Record<string, unknown>) {
  const rawData = payload.data;
  const record = (
    Array.isArray(rawData)
      ? rawData[0]
      : rawData && typeof rawData === 'object'
      ? rawData
      : payload
  ) as Record<string, unknown> | undefined;

  if (!record || typeof record !== 'object') {
    return null;
  }

  const id =
    record.id !== undefined && record.id !== null ? String(record.id) : undefined;
  const txRef =
    typeof record.reference === 'string'
      ? record.reference
      : typeof record.tx_ref === 'string'
      ? record.tx_ref
      : undefined;
  const currency =
    typeof record.currency === 'string' ? record.currency.trim().toUpperCase() : undefined;
  const amountRaw = record.amount ?? record.charged_amount;
  const amount =
    typeof amountRaw === 'number'
      ? amountRaw
      : typeof amountRaw === 'string' && amountRaw.trim() !== ''
      ? Number(amountRaw)
      : undefined;
  const status = normalizePaymentStatus(record.status);
  const paymentType =
    typeof record.payment_type === 'string'
      ? record.payment_type
      : record.payment_method && typeof record.payment_method === 'object'
      ? String((record.payment_method as Record<string, unknown>).type || '')
      : undefined;

  return {
    id,
    txRef,
    currency,
    amount: typeof amount === 'number' && Number.isFinite(amount) ? amount : undefined,
    status,
    paymentType,
  };
}

export function extractWebhookEventInfo(payload: Record<string, unknown>) {
  const eventType =
    typeof payload.type === 'string'
      ? payload.type
      : typeof payload.event === 'string'
      ? payload.event
      : 'unknown';

  const details = extractTransactionDetails(payload);
  const eventId =
    payload.id !== undefined && payload.id !== null
      ? `evt_${String(payload.id).trim()}`
      : `${eventType}:${details?.id || details?.txRef || 'none'}:${details?.status || 'none'}`;

  return {
    eventId,
    eventType,
    details,
  };
}

export function hasProcessedWebhookKey(eventId: string): boolean {
  return processedWebhookKeys.has(eventId);
}

export function markWebhookKeyProcessed(eventId: string): void {
  processedWebhookKeys.add(eventId);
  if (processedWebhookKeys.size > 10_000) {
    const oldest = processedWebhookKeys.values().next().value;
    if (oldest) processedWebhookKeys.delete(oldest);
  }
}

function extractTransferDetails(
  payload: Record<string, unknown>,
  order: OrderRecord
) {
  const data = (payload.data && typeof payload.data === 'object' ? payload.data : payload) as Record<
    string,
    unknown
  >;
  const meta =
    payload.meta && typeof payload.meta === 'object'
      ? (payload.meta as Record<string, unknown>)
      : {};
  const auth =
    meta.authorization && typeof meta.authorization === 'object'
      ? (meta.authorization as Record<string, unknown>)
      : data.authorization && typeof data.authorization === 'object'
      ? (data.authorization as Record<string, unknown>)
      : {};

  const bankName =
    typeof auth.transfer_bank === 'string'
      ? auth.transfer_bank
      : typeof data.bank_name === 'string'
      ? data.bank_name
      : undefined;
  const accountNumber =
    typeof auth.transfer_account === 'string'
      ? auth.transfer_account
      : typeof data.account_number === 'string'
      ? data.account_number
      : undefined;
  const accountName =
    typeof auth.account_name === 'string'
      ? auth.account_name
      : typeof data.account_name === 'string'
      ? data.account_name
      : undefined;
  const expiresAt =
    typeof auth.account_expiration === 'string'
      ? auth.account_expiration
      : typeof data.expiry_date === 'string'
      ? data.expiry_date
      : undefined;

  if (!bankName && !accountNumber) return null;

  return {
    bankName,
    accountNumber,
    accountName: accountName || 'AuraTint Payments',
    amount: order.amount,
    currency: order.currency,
    reference: order.txRef,
    expiresAt,
    note:
      typeof auth.transfer_note === 'string'
        ? auth.transfer_note
        : 'Transfer the exact amount and include the reference above.',
  };
}

const COUNTRY_NAME_TO_ISO2: Record<string, string> = {
  nigeria: 'NG',
  'united states': 'US',
  usa: 'US',
  'united states of america': 'US',
  'united kingdom': 'GB',
  uk: 'GB',
  canada: 'CA',
  ghana: 'GH',
  kenya: 'KE',
  'south africa': 'ZA',
  australia: 'AU',
  germany: 'DE',
  france: 'FR',
  italy: 'IT',
  spain: 'ES',
  netherlands: 'NL',
  ireland: 'IE',
  india: 'IN',
  brazil: 'BR',
  mexico: 'MX',
  'united arab emirates': 'AE',
  uae: 'AE',
  rwanda: 'RW',
  uganda: 'UG',
  tanzania: 'TZ',
  egypt: 'EG',
  cameroon: 'CM',
  senegal: 'SN',
  'ivory coast': 'CI',
  "cote d'ivoire": 'CI',
  japan: 'JP',
  china: 'CN',
  singapore: 'SG',
};

const ISO2_TO_CALLING_CODE: Record<string, string> = {
  NG: '234',
  US: '1',
  CA: '1',
  GB: '44',
  GH: '233',
  KE: '254',
  ZA: '27',
  AU: '61',
  DE: '49',
  FR: '33',
  IT: '39',
  ES: '34',
  NL: '31',
  IE: '353',
  IN: '91',
  BR: '55',
  MX: '52',
  AE: '971',
  RW: '250',
  UG: '256',
  TZ: '255',
  EG: '20',
  CM: '237',
  SN: '221',
  CI: '225',
  JP: '81',
  CN: '86',
  SG: '65',
};

function mapCountryToIso2(rawCountry?: string): string | undefined {
  if (!rawCountry) return undefined;
  const trimmed = rawCountry.trim();
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  return COUNTRY_NAME_TO_ISO2[trimmed.toLowerCase()];
}

function splitCustomerName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: 'AuraTint', last: 'Customer' };
  if (parts.length === 1) return { first: parts[0].slice(0, 60), last: 'Customer' };
  return {
    first: parts[0].slice(0, 60),
    last: parts.slice(1).join(' ').slice(0, 60),
  };
}

function parsePhoneParts(
  rawPhone: string,
  countryIso2?: string
): { country_code: string; number: string } | undefined {
  const trimmed = rawPhone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) return undefined;

  if (trimmed.startsWith('+') && digits.length >= 10) {
    // Check common 1-, 2-, and 3-digit calling codes matching the customer country first
    const hintCode = countryIso2 ? ISO2_TO_CALLING_CODE[countryIso2] : undefined;
    if (hintCode && digits.startsWith(hintCode) && digits.length - hintCode.length >= 7) {
      return {
        country_code: hintCode,
        number: digits.slice(hintCode.length),
      };
    }
    const inferredCode = digits.length > 11 ? digits.slice(0, 3) : digits.slice(0, 1);
    return {
      country_code: inferredCode,
      number: digits.slice(inferredCode.length),
    };
  }

  const countryCode = (countryIso2 && ISO2_TO_CALLING_CODE[countryIso2]) || '1';
  const localNumber = digits.startsWith('0') && countryCode === '234' ? digits.slice(1) : digits;
  return {
    country_code: countryCode,
    number: localNumber.slice(0, 15),
  };
}

function extractEntityId(payload: Record<string, unknown>): string | undefined {
  const data = payload.data;
  const record = (
    Array.isArray(data)
      ? data[0]
      : data && typeof data === 'object'
      ? data
      : payload
  ) as Record<string, unknown> | undefined;
  if (!record) return undefined;
  if (record.id !== undefined && record.id !== null) {
    return String(record.id);
  }
  return undefined;
}

export async function initializeFlutterwaveCheckout(params: {
  order: OrderRecord;
  returnUrl: string;
}): Promise<{
  redirectUrl: string | null;
  flwChargeId?: string;
  flwCustomerId?: string;
  upstreamStatus: string;
  transferDetails: ReturnType<typeof extractTransferDetails>;
}> {
  const { order, returnUrl } = params;
  const cfg = getFlutterwaveEnvConfig();
  const normalizedAmount = normalizeChargeAmount(order.amount, order.currency);
  order.amount = normalizedAmount;

  const countryIso2 = mapCountryToIso2(order.customer.country);
  const name = splitCustomerName(order.customer.name);
  const phone = parsePhoneParts(order.customer.phone, countryIso2);

  // Flutterwave API v4 has NO `/payments` endpoint (that was v3 `/v3/payments` and returns 404
  // "Resource not found" on v4). In v4, register/resolve the customer via POST /customers first,
  // then attempt POST /orders when supported — keeping Step 1 of in-page checkout unblocked
  // because no card/payment_method has been collected yet.
  let flwCustomerId: string | undefined;
  const customerIdempotencyKey = generateAlphanumericHeaderKey(`cus${order.txRef}`);
  const customerTraceId = generateAlphanumericHeaderKey();

  const customerPayload: Record<string, unknown> = {
    email: order.customer.email,
    name,
    ...(phone ? { phone } : {}),
    ...(order.customer.address && order.customer.city && countryIso2
      ? {
          address: {
            line1: order.customer.address.slice(0, 120),
            city: order.customer.city.slice(0, 80),
            ...(order.customer.state ? { state: order.customer.state.slice(0, 80) } : {}),
            ...(order.customer.postalCode
              ? { postal_code: order.customer.postalCode.slice(0, 20) }
              : {}),
            country: countryIso2,
          },
        }
      : {}),
  };

  try {
    const customerRes = await flwAuthenticatedFetch('/customers', {
      method: 'POST',
      body: customerPayload,
      idempotencyKey: customerIdempotencyKey,
      traceId: customerTraceId,
    });

    if (customerRes.status >= 200 && customerRes.status < 300) {
      flwCustomerId = extractEntityId(customerRes.data);
    } else if (customerRes.status === 409) {
      const lookupRes = await flwAuthenticatedFetch(
        `/customers?email=${encodeURIComponent(order.customer.email)}`,
        { method: 'GET' }
      );
      if (lookupRes.status >= 200 && lookupRes.status < 300) {
        flwCustomerId = extractEntityId(lookupRes.data);
      }
    } else {
      const errInfo = summarizeUpstreamError(customerRes.data);
      logFlwDiagnostic('warn', 'v4_customer_create_non_ok', {
        env: cfg.env,
        endpoint: '/customers',
        httpStatus: customerRes.status,
        txRef: order.txRef,
        traceId: customerRes.traceId,
        errorCode: errInfo.code,
        errorMessage: errInfo.message,
        validationErrors: errInfo.validationErrors,
      });
    }
  } catch (err) {
    // Only fail hard when OAuth credentials themselves are invalid/missing; keep reference creation
    // working for transient customer-profile sync hiccups.
    if (err instanceof FlutterwaveConfigError) {
      throw err;
    }
    logFlwDiagnostic('warn', 'v4_customer_create_skipped', {
      env: cfg.env,
      txRef: order.txRef,
      reason: err instanceof Error ? err.message.slice(0, 180) : 'unknown_error',
    });
  }

  if (flwCustomerId) {
    order.flwCustomerId = flwCustomerId;
  }

  // Attempt Flutterwave v4 `/orders` initialization (never the nonexistent v3 `/payments` path).
  const orderIdempotencyKey = generateAlphanumericHeaderKey(`ord${order.txRef}`);
  const orderTraceId = generateAlphanumericHeaderKey();
  const safeV4Reference = order.txRef.replace(/[^a-zA-Z0-9-]/g, '-').slice(0, 42);

  const orderPayload: Record<string, unknown> = {
    reference: safeV4Reference,
    amount: normalizedAmount,
    currency: order.currency,
    redirect_url: returnUrl,
    ...(flwCustomerId ? { customer_id: flwCustomerId } : {}),
    meta: {
      store: 'AuraTint',
      tx_ref: order.txRef,
      shipping_protection: String(order.shippingProtection),
      item_count: String(order.items.reduce((acc, it) => acc + it.quantity, 0)),
    },
  };

  let redirectUrl: string | null = null;
  let flwChargeId: string | undefined;
  let transferDetails: ReturnType<typeof extractTransferDetails> = null;
  let upstreamStatus = flwCustomerId ? 'customer_ready' : 'initialized_local';

  try {
    const orderRes = await flwAuthenticatedFetch('/orders', {
      method: 'POST',
      body: orderPayload,
      idempotencyKey: orderIdempotencyKey,
      traceId: orderTraceId,
    });

    if (orderRes.status >= 200 && orderRes.status < 300) {
      redirectUrl = extractRedirectUrl(orderRes.data);
      const details = extractTransactionDetails(orderRes.data);
      transferDetails = extractTransferDetails(orderRes.data, order);
      if (details?.id) {
        flwChargeId = details.id;
        order.flwChargeId = details.id;
        txRefByFlwId.set(details.id, order.txRef);
      }
      if (redirectUrl) {
        order.redirectUrl = redirectUrl;
      }
      upstreamStatus = typeof orderRes.data.status === 'string' ? orderRes.data.status : 'created';
    } else {
      const errInfo = summarizeUpstreamError(orderRes.data);
      logFlwDiagnostic('warn', 'v4_order_initialize_deferred', {
        env: cfg.env,
        endpoint: '/orders',
        httpStatus: orderRes.status,
        txRef: order.txRef,
        traceId: orderRes.traceId,
        idempotencyKeyLength: orderIdempotencyKey.length,
        currency: order.currency,
        amount: normalizedAmount,
        hasCustomerId: Boolean(flwCustomerId),
        errorCode: errInfo.code,
        errorMessage: errInfo.message,
        validationErrors: errInfo.validationErrors,
      });

      // On v4 accounts where /orders requires a payment_method_id (not yet collected on Step 1)
      // or returns 404/400/422, keep the server-created order reference active so Step 2 (PAY) opens cleanly.
      if (
        orderRes.status !== 404 &&
        orderRes.status !== 400 &&
        orderRes.status !== 422 &&
        orderRes.status !== 405
      ) {
        const message =
          errInfo.message ||
          `Flutterwave v4 order initialization returned HTTP ${orderRes.status}.`;
        throw new FlutterwaveUpstreamError(message, 502);
      }
    }
  } catch (err) {
    if (err instanceof FlutterwaveConfigError || err instanceof FlutterwaveUpstreamError) {
      throw err;
    }
    logFlwDiagnostic('warn', 'v4_order_initialize_network_deferred', {
      env: cfg.env,
      txRef: order.txRef,
      reason: err instanceof Error ? err.message.slice(0, 180) : 'unknown_error',
    });
  }

  order.updatedAt = new Date().toISOString();
  return {
    redirectUrl,
    flwChargeId,
    flwCustomerId,
    upstreamStatus,
    transferDetails,
  };
}

export async function verifyFlutterwaveTransaction(params: {
  txRef?: string;
  transactionId?: string;
}): Promise<{
  status: OrderPaymentStatus;
  txRef?: string;
  transactionId?: string;
  amount?: number;
  currency?: string;
  paymentType?: string;
  order?: OrderRecord;
  mismatchWarning?: string;
}> {
  const { txRef, transactionId } = params;
  const existingOrder = txRef
    ? getOrderByTxRef(txRef)
    : transactionId
    ? getOrderByFlwId(transactionId)
    : undefined;

  const cfg = getFlutterwaveEnvConfig();
  if (!cfg.configured) {
    throw new FlutterwaveConfigError(
      `Flutterwave v4 OAuth credentials are not configured on the server. Missing: ${cfg.missingKeys.join(', ')}.`
    );
  }

  let response: { status: number; traceId: string; data: Record<string, unknown> } | null = null;
  let usedEndpoint = '';

  // Query Flutterwave v4 /charges endpoints exclusively with OAuth 2.0 Bearer auth,
  // falling back to v4 /orders if a charge lookup returns 404 for an order ID/reference.
  if (transactionId) {
    usedEndpoint = `/charges/${encodeURIComponent(transactionId)}`;
    response = await flwAuthenticatedFetch(usedEndpoint, { method: 'GET' });
    if (response.status === 404) {
      usedEndpoint = `/orders/${encodeURIComponent(transactionId)}`;
      response = await flwAuthenticatedFetch(usedEndpoint, { method: 'GET' });
    }
  } else if (txRef) {
    usedEndpoint = `/charges?reference=${encodeURIComponent(txRef)}`;
    response = await flwAuthenticatedFetch(usedEndpoint, { method: 'GET' });
    if (response.status === 404) {
      usedEndpoint = `/orders?reference=${encodeURIComponent(txRef)}`;
      response = await flwAuthenticatedFetch(usedEndpoint, { method: 'GET' });
    }
  }

  if (!response || response.status >= 400) {
    const errInfo = response
      ? summarizeUpstreamError(response.data)
      : { code: undefined, message: undefined, validationErrors: undefined };
    logFlwDiagnostic('warn', 'transaction_verification_failed', {
      env: cfg.env,
      endpoint: usedEndpoint,
      httpStatus: response?.status ?? 502,
      txRef,
      transactionId,
      traceId: response?.traceId,
      errorCode: errInfo.code,
      errorMessage: errInfo.message,
    });
    const errMsg =
      errInfo.message ||
      `Unable to verify transaction with Flutterwave v4 (HTTP ${response?.status ?? 502}).`;
    throw new FlutterwaveUpstreamError(errMsg, response?.status === 404 ? 404 : 502);
  }

  const details = extractTransactionDetails(response.data);
  if (!details) {
    throw new FlutterwaveUpstreamError('Flutterwave v4 returned an empty verification payload.', 502);
  }

  const resolvedOrder =
    existingOrder ||
    (details.txRef ? getOrderByTxRef(details.txRef) : undefined) ||
    (details.id ? getOrderByFlwId(details.id) : undefined);

  let finalStatus = details.status;
  let mismatchWarning: string | undefined;

  if (resolvedOrder) {
    if (details.id) {
      resolvedOrder.flwTransactionId = details.id;
      txRefByFlwId.set(details.id, resolvedOrder.txRef);
    }

    if (finalStatus === 'successful') {
      const currencyMatches =
        !details.currency || details.currency === resolvedOrder.currency;
      const amountMatches =
        details.amount === undefined ||
        amountsMatchForCurrency(details.amount, resolvedOrder.amount, resolvedOrder.currency);

      if (!currencyMatches || !amountMatches) {
        finalStatus = 'pending';
        mismatchWarning =
          'Payment amount or currency did not match the expected order total. Flagged for manual review.';
        resolvedOrder.mismatchWarning = mismatchWarning;
        logFlwDiagnostic('warn', 'payment_amount_or_currency_mismatch', {
          env: cfg.env,
          txRef: resolvedOrder.txRef,
          expectedCurrency: resolvedOrder.currency,
          reportedCurrency: details.currency,
          expectedAmount: resolvedOrder.amount,
          reportedAmount: details.amount,
        });
      }
    }

    if (resolvedOrder.status !== 'successful' || finalStatus === 'successful') {
      resolvedOrder.status = finalStatus;
    }
    resolvedOrder.verifiedAt = new Date().toISOString();
    resolvedOrder.updatedAt = resolvedOrder.verifiedAt;
  }

  return {
    status: finalStatus,
    txRef: details.txRef || resolvedOrder?.txRef || txRef,
    transactionId: details.id || transactionId,
    amount: details.amount ?? resolvedOrder?.amount,
    currency: details.currency ?? resolvedOrder?.currency,
    paymentType: details.paymentType,
    order: resolvedOrder,
    mismatchWarning,
  };
}

/**
 * Verifies Flutterwave v4 `flutterwave-signature` strictly using base64 HMAC-SHA256
 * of the raw unparsed request body keyed with FLW_WEBHOOK_SECRET_HASH and
 * constant-time comparison. Never accepts legacy v3 static verif-hash headers.
 */
export function verifyWebhookRequest(
  rawBody: Buffer,
  flutterwaveSignature?: string
): { valid: boolean; configured: boolean; signatureType?: 'v4-hmac' } {
  const cfg = getFlutterwaveEnvConfig();
  if (!cfg.webhookSecretHash) {
    return { valid: false, configured: false };
  }

  const v4Sig = flutterwaveSignature?.trim();
  if (!v4Sig || rawBody.length === 0) {
    return { valid: false, configured: true };
  }

  const computedBase64 = crypto
    .createHmac('sha256', cfg.webhookSecretHash)
    .update(rawBody)
    .digest('base64');

  const expectedBuf = Buffer.from(computedBase64, 'utf8');
  const receivedBuf = Buffer.from(v4Sig, 'utf8');
  const valid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  return { valid, configured: true, signatureType: 'v4-hmac' };
}

export function recordWebhookEventOnOrder(params: {
  order: OrderRecord;
  eventId: string;
  eventType: string;
  status: OrderPaymentStatus;
  verifiedViaApi: boolean;
  reportedId?: string;
  reportedCurrency?: string;
  reportedAmount?: number;
}) {
  const { order, eventId, eventType, status, verifiedViaApi, reportedId, reportedCurrency, reportedAmount } = params;
  const now = new Date().toISOString();

  if (reportedId) {
    order.flwTransactionId = reportedId;
    txRefByFlwId.set(reportedId, order.txRef);
  }

  // Only transition to successful when verified via Flutterwave v4 API and amount/currency match
  let nextStatus: OrderPaymentStatus = status;
  if (nextStatus === 'successful' && !verifiedViaApi) {
    nextStatus = 'pending';
  }
  if (nextStatus === 'successful') {
    const currencyMatches = !reportedCurrency || reportedCurrency === order.currency;
    const amountMatches =
      reportedAmount === undefined ||
      amountsMatchForCurrency(reportedAmount, order.amount, order.currency);
    if (!currencyMatches || !amountMatches) {
      nextStatus = 'pending';
      order.mismatchWarning =
        'Webhook payment amount or currency did not match the expected order total.';
    }
  }

  // Avoid downgrading an already-verified successful order on late non-final events
  if (order.status !== 'successful' || nextStatus === 'successful') {
    order.status = nextStatus;
  }

  order.updatedAt = now;
  order.webhookEvents.push({
    eventId,
    eventType,
    receivedAt: now,
    status: nextStatus,
    signatureType: 'v4-hmac',
    verifiedViaApi,
  });
}

export class FlutterwaveConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FlutterwaveConfigError';
  }
}

export class FlutterwaveUpstreamError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'FlutterwaveUpstreamError';
    this.statusCode = statusCode;
  }
}
