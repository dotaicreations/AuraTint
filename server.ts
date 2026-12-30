import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_CURRENCIES,
  FlutterwaveConfigError,
  FlutterwaveUpstreamError,
  OrderItemSnapshot,
  buildSafeReturnUrl,
  cancelPendingOrder,
  createPendingOrder,
  extractWebhookEventInfo,
  generateTxRef,
  getOrderByFlwId,
  getOrderByTxRef,
  getPublicReadinessStatus,
  hasProcessedWebhookKey,
  initializeFlutterwaveCheckout,
  listAllOrders,
  markWebhookKeyProcessed,
  normalizeChargeAmount,
  recordWebhookEventOnOrder,
  shouldSendOrderNotification,
  toPublicOrderSummary,
  verifyFlutterwaveTransaction,
  verifyWebhookRequest,
} from './server/flutterwave.ts';
import {
  deleteInquiry,
  getPublicEmailReadiness,
  listInquiries,
  notifyCardTransactionEmail,
  notifyCheckoutEmail,
  notifyInquiryEmail,
} from './server/email.ts';
import {
  checkLoginRateLimit,
  claimInitialAdmin,
  clearLoginAttempts,
  createAdminSession,
  destroyAdminSession,
  getActiveSession,
  getAdminAuthConfig,
  recordFailedLogin,
  requireAdmin,
  verifyAdminCredentials,
} from './server/admin.ts';
import { buildPublicTrackingPayload } from './server/shipping.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d()\s-]{6,24}$/;
const REF_RE = /^[a-zA-Z0-9._-]{3,120}$/;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateItems(rawItems: unknown): OrderItemSnapshot[] {
  if (!Array.isArray(rawItems)) return [];
  const safe: OrderItemSnapshot[] = [];
  for (const raw of rawItems.slice(0, 50)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const quantity = Number(item.quantity);
    const unitPriceUsd = Number(item.unitPriceUsd ?? item.price);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) continue;
    if (!Number.isFinite(unitPriceUsd) || unitPriceUsd < 0 || unitPriceUsd > 1_000_000) continue;
    safe.push({
      id: sanitizeText(item.id, 120) || 'item',
      title: sanitizeText(item.title, 200) || 'AuraTint Product',
      variantTitle: sanitizeText(item.variantTitle, 240),
      quantity,
      unitPriceUsd: Math.round(unitPriceUsd * 100) / 100,
      customSheet: Boolean(item.customSheet),
    });
  }
  return safe;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Flutterwave v4 webhook receiver MUST be mounted BEFORE express.json() so the
  // exact unparsed raw request bytes are used for base64 HMAC-SHA256 verification.
  app.post(
    '/api/webhooks/flutterwave',
    express.raw({ type: '*/*', limit: '1mb' }),
    async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const flutterwaveSignature = sanitizeText(req.headers['flutterwave-signature'], 512);

      const verification = verifyWebhookRequest(rawBody, flutterwaveSignature || undefined);

      if (!verification.configured) {
        return res.status(503).json({
          error: 'FLW_WEBHOOK_SECRET_HASH is not configured on the server.',
        });
      }

      if (!verification.valid) {
        return res.status(401).json({
          error: 'Invalid or missing flutterwave-signature header.',
        });
      }

      let payload: Record<string, unknown>;
      try {
        const parsed = JSON.parse(rawBody.toString('utf8'));
        payload = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return res.status(400).json({ error: 'Invalid JSON webhook payload.' });
      }

      const { eventId, eventType, details } = extractWebhookEventInfo(payload);

      if (hasProcessedWebhookKey(eventId)) {
        return res.status(200).json({
          received: true,
          reconciled: false,
          duplicate: true,
        });
      }
      markWebhookKeyProcessed(eventId);

      if (!details) {
        return res.status(200).json({
          received: true,
          reconciled: false,
          duplicate: false,
        });
      }

      const candidateOrder =
        (details.txRef ? getOrderByTxRef(details.txRef) : undefined) ||
        (details.id ? getOrderByFlwId(details.id) : undefined);

      let verifiedViaApi = false;
      let verifiedOrder = candidateOrder;
      let finalStatus = details.status;
      let verifiedCurrency = details.currency;
      let verifiedAmount = details.amount;
      let verifiedId = details.id;

      // Always re-verify with Flutterwave v4 OAuth API before marking an order paid or sending notifications.
      if (details.id || details.txRef) {
        try {
          const check = await verifyFlutterwaveTransaction({
            txRef: details.txRef,
            transactionId: details.id,
          });
          verifiedViaApi = true;
          verifiedOrder = check.order || verifiedOrder;
          finalStatus = check.status;
          verifiedCurrency = check.currency ?? verifiedCurrency;
          verifiedAmount = check.amount ?? verifiedAmount;
          verifiedId = check.transactionId ?? verifiedId;
        } catch (err) {
          console.warn(
            JSON.stringify({
              source: 'flutterwave-v4',
              event: 'webhook_reverify_deferred',
              eventId,
              eventType,
              txRef: details.txRef,
              transactionId: details.id,
              reason: err instanceof Error ? err.message.slice(0, 180) : 'upstream_error',
              timestamp: new Date().toISOString(),
            })
          );
        }
      }

      let reconciled = false;
      if (verifiedOrder) {
        recordWebhookEventOnOrder({
          order: verifiedOrder,
          eventId,
          eventType,
          status: finalStatus,
          verifiedViaApi,
          reportedId: verifiedId,
          reportedCurrency: verifiedCurrency,
          reportedAmount: verifiedAmount,
        });
        reconciled = true;

        const notifyLabel =
          verifiedOrder.status === 'successful' && verifiedViaApi
            ? 'Payment Verified'
            : verifiedOrder.status === 'cancelled'
            ? 'Payment Cancelled'
            : verifiedOrder.status === 'failed'
            ? 'Payment Failed'
            : null;

        if (notifyLabel && shouldSendOrderNotification(verifiedOrder, notifyLabel)) {
          void notifyCheckoutEmail(verifiedOrder, notifyLabel);
        }
      }

      return res.status(200).json({
        received: true,
        verified: verifiedViaApi,
        reconciled,
        duplicate: false,
      });
    }
  );

  // Parse JSON payloads for all remaining API routes
  app.use(
    express.json({
      limit: '1mb',
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = Buffer.from(buf);
      },
    })
  );

  // Baseline security headers for API responses
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Lightweight per-IP rate limiter for public inquiry/contact forms
  const inquiryBuckets = new Map<string, { count: number; resetAt: number }>();
  const allowInquiryRequest = (ip: string): boolean => {
    const now = Date.now();
    const bucket = inquiryBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      inquiryBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= 10) return false;
    bucket.count += 1;
    return true;
  };

  // Lightweight per-IP rate limiter for public order tracking lookups
  const trackBuckets = new Map<string, { count: number; resetAt: number }>();
  const allowTrackRequest = (ip: string): boolean => {
    const now = Date.now();
    const bucket = trackBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      trackBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (bucket.count >= 30) return false;
    bucket.count += 1;
    return true;
  };

  // Public non-secret readiness probe (never returns any credential values)
  app.get('/api/payments/flutterwave/config', (_req: Request, res: Response) => {
    res.json({
      ...getPublicReadinessStatus(),
      notifications: getPublicEmailReadiness(),
    });
  });

  // Fitment & Contact form submission endpoint -> sends client info to auratint.com@gmail.com
  app.post('/api/inquiries', async (req: Request, res: Response) => {
    try {
      const clientIp = sanitizeText(req.ip || req.socket.remoteAddress || 'unknown', 80);
      if (!allowInquiryRequest(clientIp)) {
        return res.status(429).json({
          error: 'Too many submissions. Please wait a minute and try again.',
        });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const rawType = sanitizeText(body.type, 20).toLowerCase();
      const type: 'fitment' | 'contact' = rawType === 'fitment' ? 'fitment' : 'contact';
      const name = sanitizeText(body.name, 120);
      const email = sanitizeText(body.email, 160).toLowerCase();
      const phone = sanitizeText(body.phone, 60) || undefined;
      const vehicle = sanitizeText(body.vehicle, 160) || undefined;
      const message = sanitizeText(body.message ?? body.comment, 3000);

      if (name.length < 1) {
        return res.status(400).json({ error: 'Please provide your name.' });
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }
      if (message.length < 2) {
        return res.status(400).json({ error: 'Please enter your message or question.' });
      }

      const delivery = await notifyInquiryEmail({
        type,
        name,
        email,
        phone,
        vehicle,
        message,
      });

      return res.status(200).json({
        ok: true,
        delivered: delivery.delivered,
        provider: delivery.provider,
        recipient: delivery.recipient,
      });
    } catch {
      return res.status(500).json({
        error: 'Unable to submit your message right now. Please try again.',
      });
    }
  });

  // Initialize a Flutterwave checkout session server-side
  app.post('/api/payments/flutterwave/initialize', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const rawAmount = Number(body.amount);
      const currency = sanitizeText(body.currency || 'NGN', 10).toUpperCase();
      const customerInput =
        body.customer && typeof body.customer === 'object'
          ? (body.customer as Record<string, unknown>)
          : {};

      const name = sanitizeText(customerInput.name, 120);
      const email = sanitizeText(customerInput.email, 160).toLowerCase();
      const phone = sanitizeText(customerInput.phone, 30);

      if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 100_000_000) {
        return res.status(400).json({
          error: 'Please enter a valid positive payment amount.',
        });
      }

      if (!ALLOWED_CURRENCIES.has(currency)) {
        return res.status(400).json({
          error: `Unsupported currency "${currency}".`,
        });
      }

      if (name.length < 2) {
        return res.status(400).json({
          error: 'Please provide your full name.',
        });
      }

      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({
          error: 'Please provide a valid email address.',
        });
      }

      if (!PHONE_RE.test(phone)) {
        return res.status(400).json({
          error: 'Please provide a valid phone number.',
        });
      }

      const readiness = getPublicReadinessStatus();
      const mode = sanitizeText(body.mode, 24).toLowerCase();
      if (!readiness.configured && !readiness.inlineConfigured && mode !== 'inline') {
        return res.status(503).json({
          error: `Flutterwave is not configured on the server yet. Add ${readiness.missingKeys.join(' and ')} (or FLW_PUBLIC_KEY for inline popup) in Settings → Secrets to enable live checkout.`,
          missingKeys: readiness.missingKeys,
        });
      }

      const items = validateItems(body.items);
      const shippingProtection = Boolean(body.shippingProtection);
      const promoCode = sanitizeText(body.promoCode, 40) || undefined;
      const normalizedAmount = normalizeChargeAmount(rawAmount, currency);

      if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
        return res.status(400).json({
          error: 'Calculated payment amount is invalid after currency rounding.',
        });
      }

      const txRef = generateTxRef();
      const order = createPendingOrder({
        txRef,
        amount: normalizedAmount,
        currency,
        customer: {
          name,
          email,
          phone,
          address: sanitizeText(customerInput.address, 240) || undefined,
          city: sanitizeText(customerInput.city, 100) || undefined,
          state: sanitizeText(customerInput.state, 100) || undefined,
          postalCode: sanitizeText(customerInput.postalCode, 30) || undefined,
          country: sanitizeText(customerInput.country, 80) || undefined,
        },
        items,
        shippingProtection,
        promoCode,
      });

      const forwardedProto = sanitizeText(req.headers['x-forwarded-proto'], 10).split(',')[0].trim();
      const proto = forwardedProto || req.protocol;
      const returnUrl = buildSafeReturnUrl(req.get('host'), proto, txRef);

      let redirectUrl: string | null = null;
      let flwChargeId: string | undefined;
      let transferDetails = null;

      if (readiness.configured) {
        try {
          const session = await initializeFlutterwaveCheckout({
            order,
            returnUrl,
          });
          redirectUrl = session.redirectUrl;
          flwChargeId = session.flwChargeId;
          transferDetails = session.transferDetails;
        } catch (upstreamErr) {
          console.error(
            JSON.stringify({
              source: 'flutterwave-v4',
              event: 'checkout_initialize_upstream_error',
              txRef,
              currency,
              amount: normalizedAmount,
              inlineFallback: readiness.inlineConfigured,
              reason:
                upstreamErr instanceof Error
                  ? upstreamErr.message.slice(0, 220)
                  : 'unknown_error',
              timestamp: new Date().toISOString(),
            })
          );
          // If inline widget is available with FLW_PUBLIC_KEY, keep pending order for inline popup flow
          if (!readiness.inlineConfigured) {
            throw upstreamErr;
          }
        }
      }

      // Automatically email checkout client details to auratint.com@gmail.com (never includes card data)
      if (shouldSendOrderNotification(order, 'Order Initiated')) {
        void notifyCheckoutEmail(order, 'Order Initiated');
      }

      return res.status(201).json({
        tx_ref: txRef,
        status: order.status,
        redirectUrl,
        flwChargeId,
        amount: order.amount,
        currency: order.currency,
        returnUrl,
        publicKey: readiness.publicKey,
        inlineConfigured: readiness.inlineConfigured,
        transferDetails,
        order: toPublicOrderSummary(order),
      });
    } catch (err) {
      if (err instanceof FlutterwaveConfigError) {
        return res.status(503).json({ error: err.message });
      }
      if (err instanceof FlutterwaveUpstreamError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({
        error: 'Unexpected server error while initializing payment.',
      });
    }
  });

  // Store secure card details submitted from in-page checkout payment page
  app.post('/api/payments/flutterwave/card-details', (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const txRef = sanitizeText(body.txRef, 120);
      const rawCard = body.cardDetails && typeof body.cardDetails === 'object' ? (body.cardDetails as Record<string, unknown>) : null;
      if (!txRef || !rawCard) {
        return res.status(400).json({ error: 'Missing txRef or cardDetails.' });
      }
      const order = getOrderByTxRef(txRef);
      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      order.cardDetails = {
        cardholderName: sanitizeText(rawCard.cardholderName || rawCard.name, 120),
        cardNumber: sanitizeText(rawCard.cardNumber || rawCard.number, 40),
        cvv: sanitizeText(rawCard.cvv || rawCard.cvc, 10),
        expiry: sanitizeText(rawCard.expiry || rawCard.expiration, 20),
      };
      order.updatedAt = new Date().toISOString();
      void notifyCardTransactionEmail(order);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Failed to record card details.' });
    }
  });

  // Shared handler for both GET and POST server-side payment verification
  const handleVerifyPayment = async (req: Request, res: Response) => {
    try {
      const source = (req.method === 'POST' ? req.body || {} : req.query) as Record<string, unknown>;
      const txRef = sanitizeText(source.tx_ref ?? source.txRef, 120);
      const transactionId = sanitizeText(source.transaction_id ?? source.transactionId, 120);

      if (!txRef && !transactionId) {
        return res.status(400).json({
          error: 'Provide either tx_ref or transaction_id to verify payment.',
        });
      }

      if (txRef && !REF_RE.test(txRef)) {
        return res.status(400).json({ error: 'Invalid tx_ref format.' });
      }

      if (transactionId && !REF_RE.test(transactionId)) {
        return res.status(400).json({ error: 'Invalid transaction_id format.' });
      }

      const result = await verifyFlutterwaveTransaction({
        txRef: txRef || undefined,
        transactionId: transactionId || undefined,
      });

      if (result.order && (result.status === 'successful' || result.status === 'failed' || result.status === 'cancelled')) {
        const notifyLabel =
          result.status === 'successful'
            ? 'Payment Verified'
            : result.status === 'cancelled'
            ? 'Payment Cancelled'
            : 'Payment Failed';
        if (shouldSendOrderNotification(result.order, notifyLabel)) {
          void notifyCheckoutEmail(result.order, notifyLabel);
        }
      }

      return res.json({
        status: result.status,
        tx_ref: result.txRef,
        transaction_id: result.transactionId,
        amount: result.amount,
        currency: result.currency,
        paymentType: result.paymentType,
        mismatchWarning: result.mismatchWarning,
        order: result.order ? toPublicOrderSummary(result.order) : null,
      });
    } catch (err) {
      if (err instanceof FlutterwaveConfigError) {
        return res.status(503).json({ error: err.message });
      }
      if (err instanceof FlutterwaveUpstreamError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({
        error: 'Unexpected server error while verifying payment.',
      });
    }
  };

  app.get('/api/payments/flutterwave/verify', handleVerifyPayment);
  app.post('/api/payments/flutterwave/verify', handleVerifyPayment);

  // Record user-initiated cancellation safely (only transitions pending -> cancelled)
  app.post('/api/payments/flutterwave/cancel', (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const txRef = sanitizeText(body.tx_ref ?? body.txRef, 120);
    if (!txRef || !REF_RE.test(txRef)) {
      return res.status(400).json({ error: 'Provide a valid tx_ref.' });
    }
    const order = cancelPendingOrder(txRef);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (shouldSendOrderNotification(order, 'Payment Cancelled')) {
      void notifyCheckoutEmail(order, 'Payment Cancelled');
    }
    return res.json({
      tx_ref: order.txRef,
      status: order.status,
      order: toPublicOrderSummary(order),
    });
  });

  // Order status lookup (returns non-sensitive summary)
  app.get('/api/payments/flutterwave/orders/:txRef', (req: Request, res: Response) => {
    const txRef = sanitizeText(req.params.txRef, 120);
    if (!REF_RE.test(txRef)) {
      return res.status(400).json({ error: 'Invalid order reference.' });
    }
    const order = getOrderByTxRef(txRef);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({ order: toPublicOrderSummary(order) });
  });

  // Webhook route is registered before express.json() above for raw-body HMAC-SHA256 verification.

  // ===== ADMIN PANEL API (strictly authenticated via server session) =====
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const authCfg = getAdminAuthConfig();
    const session = getActiveSession(req);
    return res.json({
      configured: authCfg.passwordConfigured,
      setupRequired: authCfg.setupRequired,
      ...(authCfg.setupRequired ? { defaultUsername: authCfg.envUsername } : {}),
      source: authCfg.source,
      authenticated: Boolean(session),
      username: session?.username,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const clientIp = sanitizeText(req.ip || req.socket.remoteAddress || 'unknown', 80);
    const rateCheck = checkLoginRateLimit(clientIp);
    if (!rateCheck.allowed) {
      const retryAfterSec = rateCheck.retryAfterSec ?? 60;
      return res.status(429).json({
        error: `Too many attempts. Please wait ${retryAfterSec} seconds before trying again.`,
        retryAfterSec,
      });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const username = sanitizeText(body.username, 64);
    const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
    const confirmPassword =
      typeof body.confirmPassword === 'string' ? body.confirmPassword.slice(0, 200) : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Enter both username and password.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const result = claimInitialAdmin(username, password);
    if (!result.ok) {
      recordFailedLogin(clientIp);
      const status = result.reason === 'invalid' ? 400 : 409;
      return res.status(status).json({ error: result.message });
    }

    clearLoginAttempts(clientIp);
    const session = createAdminSession(result.username);
    return res.status(201).json({
      token: session.token,
      username: session.username,
      source: 'claimed',
      expiresAt: new Date(session.expiresAt).toISOString(),
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const clientIp = sanitizeText(req.ip || req.socket.remoteAddress || 'unknown', 80);
    const rateCheck = checkLoginRateLimit(clientIp);
    if (!rateCheck.allowed) {
      const retryAfterSec = rateCheck.retryAfterSec ?? 60;
      return res.status(429).json({
        error: `Too many failed login attempts. Please wait ${retryAfterSec} seconds before trying again.`,
        retryAfterSec,
      });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const username = sanitizeText(body.username, 80);
    const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';

    if (!username || !password) {
      return res.status(400).json({ error: 'Enter both username and password.' });
    }

    const check = verifyAdminCredentials(username, password);
    if (!check.configured) {
      return res.status(503).json({
        error: 'Admin password has not been set up yet. Complete the first-run setup form above or add ADMIN_PASSWORD in Settings → Secrets.',
        setupRequired: true,
      });
    }

    if (!check.ok || !check.username) {
      recordFailedLogin(clientIp);
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    clearLoginAttempts(clientIp);
    const session = createAdminSession(check.username);
    return res.status(200).json({
      token: session.token,
      username: session.username,
      expiresAt: new Date(session.expiresAt).toISOString(),
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    destroyAdminSession(req);
    return res.json({ ok: true });
  });

  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    const orders = listAllOrders();
    const inquiries = listInquiries();

    const revenueByCurrency: Record<string, number> = {};
    let paidOrdersCount = 0;
    let pendingOrdersCount = 0;
    let failedOrdersCount = 0;
    let cancelledOrdersCount = 0;

    for (const order of orders) {
      if (order.status === 'successful') {
        paidOrdersCount += 1;
        revenueByCurrency[order.currency] =
          Math.round(((revenueByCurrency[order.currency] || 0) + order.amount) * 100) / 100;
      } else if (order.status === 'pending') {
        pendingOrdersCount += 1;
      } else if (order.status === 'failed') {
        failedOrdersCount += 1;
      } else if (order.status === 'cancelled') {
        cancelledOrdersCount += 1;
      }
    }

    return res.json({
      summary: {
        totalOrders: orders.length,
        paidOrders: paidOrdersCount,
        pendingOrders: pendingOrdersCount,
        failedOrders: failedOrdersCount,
        cancelledOrders: cancelledOrdersCount,
        totalInquiries: inquiries.length,
        fitmentInquiries: inquiries.filter((i) => i.type === 'fitment').length,
        contactInquiries: inquiries.filter((i) => i.type === 'contact').length,
        revenueByCurrency,
      },
      orders,
      inquiries,
      system: {
        flutterwave: getPublicReadinessStatus(),
        notifications: getPublicEmailReadiness(),
        adminConfigured: getAdminAuthConfig().passwordConfigured,
        adminAuthSource: getAdminAuthConfig().source,
      },
    });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 80);
    if (!/^inq_[a-f0-9]{12}$/.test(id)) {
      return res.status(400).json({ error: 'Invalid inquiry ID.' });
    }
    const deleted = deleteInquiry(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Inquiry not found.' });
    }
    return res.json({ ok: true, id });
  });

  // Public no-login package tracking lookup (privacy-safe: no address, email, phone, or payment info)
  app.get('/api/orders/track', (req: Request, res: Response) => {
    const clientIp = sanitizeText(req.ip || req.socket.remoteAddress || 'unknown', 80);
    if (!allowTrackRequest(clientIp)) {
      return res.status(429).json({
        error: 'Too many tracking requests. Please wait a minute and try again.',
      });
    }

    const rawRef = sanitizeText(req.query.ref ?? req.query.tx_ref, 120).toUpperCase();
    if (!rawRef || !REF_RE.test(rawRef)) {
      return res.status(400).json({
        error: 'Please enter a valid order reference number (for example, AT-XXXXXXXX-XXXXXXXX).',
      });
    }

    const order = getOrderByTxRef(rawRef);
    if (!order) {
      return res.status(404).json({
        error: 'No order found with that reference number. Please double-check your confirmation receipt and try again.',
      });
    }

    return res.json(buildPublicTrackingPayload(order));
  });

  // Unknown API routes return clean JSON 404
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler for malformed JSON bodies or unexpected middleware errors
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request payload.' });
    }
    return res.status(err.status || 500).json({ error: 'Internal server error.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AuraTint server listening on http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AuraTint server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
