import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliFlagValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const eqPrefix = `${flag}=`;
  const eqArg = process.argv.find((arg) => arg.startsWith(eqPrefix));
  return eqArg ? eqArg.slice(eqPrefix.length) : undefined;
}

const PORT = Number(getCliFlagValue('--port') || process.env.PORT || 3000);
const HOST = getCliFlagValue('--host') || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

// Locked server-side recipient & Firebase project ID (cannot be overridden by client requests)
const ADMIN_RECIPIENT_EMAIL = 'azi814126@gmail.com';
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'xiangqi-cca1f';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

type FeedbackCategory = 'feature' | 'bug' | 'ui' | 'other';

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  feature: '功能建議',
  bug: '問題回報',
  ui: '介面優化',
  other: '其他建議',
};

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
  name?: string;
}

// ============================================================================
// 1. Cryptographic Firebase Auth ID Token Verification (RS256 + Google X.509)
// ============================================================================
let cachedCerts: Record<string, string> | null = null;
let certsExpiresAt = 0;

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < certsExpiresAt) {
    return cachedCerts;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GOOGLE_CERTS_URL, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Failed to fetch Firebase public certs: HTTP ${res.status}`);
    }
    const cacheControl = res.headers.get('cache-control') || '';
    const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
    const maxAgeSec = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 60), 21600) : 3600;
    const certs = (await res.json()) as Record<string, string>;
    cachedCerts = certs;
    certsExpiresAt = now + maxAgeSec * 1000;
    return certs;
  } finally {
    clearTimeout(timer);
  }
}

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const parsed = JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function decodeBase64UrlBuffer(segment: string): Buffer | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    return Buffer.from(normalized + '='.repeat(padLen), 'base64');
  } catch {
    return null;
  }
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeBase64UrlJson(headerSeg);
  const payload = decodeBase64UrlJson(payloadSeg);
  const signature = decodeBase64UrlBuffer(sigSeg);

  if (!header || !payload || !signature) return null;
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) return null;

  let certs = await getGooglePublicCerts(false);
  let cert = certs[header.kid];
  if (!cert) {
    certs = await getGooglePublicCerts(true);
    cert = certs[header.kid];
  }
  if (!cert) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();
  if (!verifier.verify(cert, signature)) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  const exp = typeof payload.exp === 'number' ? payload.exp : 0;
  const iat = typeof payload.iat === 'number' ? payload.iat : 0;
  const authTime = typeof payload.auth_time === 'number' ? payload.auth_time : 0;
  const sub = typeof payload.sub === 'string' ? payload.sub : '';

  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== expectedIss) return null;
  if (!sub || sub.length > 128) return null;
  if (exp <= nowSec) return null;
  if (iat > nowSec + 300) return null;
  if (authTime > nowSec + 300) return null;

  return {
    uid: sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === 'string' ? payload.name : undefined,
  };
}

// ============================================================================
// 2. Rate Limiting & Feedback Deduplication (Bounded In-Memory Stores)
// ============================================================================
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_EMAILS_PER_UID = 5;
const MAX_EMAILS_PER_IP = 10;
const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_TRACKED_KEYS = 2000;

const uidHits = new Map<string, number[]>();
const ipHits = new Map<string, number[]>();
const sentFeedbackIds = new Map<string, number>();

function checkSlidingWindow(store: Map<string, number[]>, key: string, maxCount: number): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const existing = (store.get(key) || []).filter((ts) => ts > cutoff);
  if (existing.length >= maxCount) {
    store.set(key, existing);
    return false;
  }
  existing.push(now);
  store.set(key, existing);

  if (store.size > MAX_TRACKED_KEYS) {
    for (const [k, list] of store.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) store.delete(k);
      else store.set(k, fresh);
      if (store.size <= MAX_TRACKED_KEYS / 2) break;
    }
  }
  return true;
}

function isDuplicateFeedbackId(feedbackId: string): boolean {
  const now = Date.now();
  const recordedAt = sentFeedbackIds.get(feedbackId);
  if (recordedAt && now - recordedAt < DEDUPE_TTL_MS) {
    return true;
  }
  return false;
}

function markFeedbackIdSent(feedbackId: string): void {
  const now = Date.now();
  sentFeedbackIds.set(feedbackId, now);
  if (sentFeedbackIds.size > MAX_TRACKED_KEYS) {
    for (const [k, ts] of sentFeedbackIds.entries()) {
      if (now - ts >= DEDUPE_TTL_MS) sentFeedbackIds.delete(k);
    }
    if (sentFeedbackIds.size > MAX_TRACKED_KEYS) {
      const firstKey = sentFeedbackIds.keys().next().value;
      if (firstKey) sentFeedbackIds.delete(firstKey);
    }
  }
}

// ============================================================================
// 3. Input Sanitization & HTML / Header Escaping
// ============================================================================
function stripControlAndNewlines(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultilineBody(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeEmailAddress(value: string): boolean {
  return (
    value.length <= 160 &&
    !/[\r\n]/.test(value) &&
    /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/.test(value)
  );
}

function isValidFeedbackId(value: string): boolean {
  return /^fb_[a-zA-Z0-9_-]{6,64}$/.test(value);
}

function parseCategory(value: unknown): FeedbackCategory | null {
  if (value === 'feature' || value === 'bug' || value === 'ui' || value === 'other') {
    return value;
  }
  return null;
}

// ============================================================================
// 4. Outbound Email Dispatch (Resend API or Gmail / Custom SMTP)
// ============================================================================
interface OutboundEmailPayload {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

async function dispatchFeedbackEmail(
  mail: OutboundEmailPayload
): Promise<{ sent: boolean; provider: 'resend' | 'smtp' | 'none' }> {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const resendFrom =
      stripControlAndNewlines(process.env.RESEND_FROM, 160) || '弈境客服系統 <onboarding@resend.dev>';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [ADMIN_RECIPIENT_EMAIL],
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
          ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Resend HTTP ${res.status}: ${errText.slice(0, 200)}`);
      }
      return { sent: true, provider: 'resend' };
    } finally {
      clearTimeout(timer);
    }
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  if (!smtpUser || !smtpPass) {
    return { sent: false, provider: 'none' };
  }

  const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpSecure = smtpPort === 465;
  const smtpFrom =
    stripControlAndNewlines(process.env.SMTP_FROM, 160) || `弈境反饋系統 <${smtpUser}>`;

  const { default: nodemailer } = await import('nodemailer');
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 12000,
  });

  await transporter.sendMail({
    from: smtpFrom,
    to: ADMIN_RECIPIENT_EMAIL,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    ...(mail.replyTo ? { replyTo: mail.replyTo } : {}),
  });

  return { sent: true, provider: 'smtp' };
}

function buildEmailContent(params: {
  feedbackId: string;
  category: FeedbackCategory;
  userName: string;
  uid: string;
  userEmail?: string;
  title: string;
  content: string;
  createdAt: string;
}): OutboundEmailPayload {
  const categoryLabel = CATEGORY_LABELS[params.category];
  const titlePreview = params.title || stripControlAndNewlines(params.content, 36) || params.userName;
  const subject = stripControlAndNewlines(`【弈境反饋｜${categoryLabel}】${titlePreview}`, 140);

  const safeReplyTo =
    params.userEmail && isSafeEmailAddress(params.userEmail) ? params.userEmail : undefined;

  const text = [
    `《弈境》收到新的玩家反饋`,
    `==============================`,
    `分類：${categoryLabel}`,
    `棋手暱稱：${params.userName}`,
    `登入信箱：${safeReplyTo || '未提供'}`,
    `棋手 UID：${params.uid}`,
    `反饋編號：${params.feedbackId}`,
    `提交時間：${params.createdAt}`,
    `主旨：${params.title || '（無主旨）'}`,
    `------------------------------`,
    params.content,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Noto Sans TC', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #faf6ee; color: #2a1e12; border: 1px solid #e2d3b8; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #7a4b10; font-size: 18px;">《弈境》新玩家反饋通知</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 16px;">
        <tr><td style="padding: 6px 8px; color: #745d42; width: 96px;">分類</td><td style="padding: 6px 8px; font-weight: 600;">${escapeHtml(categoryLabel)}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">棋手暱稱</td><td style="padding: 6px 8px;">${escapeHtml(params.userName)}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">登入信箱</td><td style="padding: 6px 8px;">${escapeHtml(safeReplyTo || '未提供')}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">棋手 UID</td><td style="padding: 6px 8px; font-family: monospace; font-size: 12px;">${escapeHtml(params.uid)}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">主旨</td><td style="padding: 6px 8px; font-weight: 600;">${escapeHtml(params.title || '（無主旨）')}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">提交時間</td><td style="padding: 6px 8px;">${escapeHtml(params.createdAt)}</td></tr>
        <tr><td style="padding: 6px 8px; color: #745d42;">反饋編號</td><td style="padding: 6px 8px; font-family: monospace; font-size: 12px;">${escapeHtml(params.feedbackId)}</td></tr>
      </table>
      <div style="background: #ffffff; border: 1px solid #e6dac3; border-radius: 8px; padding: 14px; white-space: pre-wrap; line-height: 1.65; font-size: 14px;">${escapeHtml(params.content)}</div>
    </div>
  `.trim();

  return {
    subject,
    text,
    html,
    replyTo: safeReplyTo,
  };
}

// ============================================================================
// 5. Express Application & Vite / Static Middleware
// ============================================================================
async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/feedback-email', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const bearerMatch = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(
      authHeader.trim()
    );
    if (!bearerMatch) {
      res.status(401).json({ ok: false, error: 'missing_auth_token' });
      return;
    }

    let verifiedUser: VerifiedFirebaseUser | null = null;
    try {
      verifiedUser = await verifyFirebaseIdToken(bearerMatch[1]);
    } catch (err) {
      console.error('Firebase token verification error:', err);
      res.status(503).json({ ok: false, error: 'auth_verification_unavailable' });
      return;
    }

    if (!verifiedUser) {
      res.status(401).json({ ok: false, error: 'invalid_auth_token' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    if (!body) {
      res.status(400).json({ ok: false, error: 'invalid_payload' });
      return;
    }

    const feedbackId = stripControlAndNewlines(body.feedbackId, 80);
    const category = parseCategory(body.category);
    const content = sanitizeMultilineBody(body.content, 1000);
    const title = stripControlAndNewlines(body.title, 80);
    const userName =
      stripControlAndNewlines(body.userName, 40) ||
      stripControlAndNewlines(verifiedUser.name, 40) ||
      '棋手';
    const createdAt = stripControlAndNewlines(body.createdAt, 40) || new Date().toISOString();

    if (!isValidFeedbackId(feedbackId) || !category || !content) {
      res.status(400).json({ ok: false, error: 'invalid_fields' });
      return;
    }

    if (isDuplicateFeedbackId(feedbackId)) {
      res.status(200).json({ ok: true, deduplicated: true });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (
      !checkSlidingWindow(uidHits, verifiedUser.uid, MAX_EMAILS_PER_UID) ||
      !checkSlidingWindow(ipHits, clientIp, MAX_EMAILS_PER_IP)
    ) {
      res.status(429).json({ ok: false, error: 'rate_limited' });
      return;
    }

    const emailPayload = buildEmailContent({
      feedbackId,
      category,
      userName,
      uid: verifiedUser.uid,
      userEmail: verifiedUser.email,
      title,
      content,
      createdAt,
    });

    try {
      const result = await dispatchFeedbackEmail(emailPayload);
      if (!result.sent) {
        res.status(202).json({ ok: true, skipped: true, reason: 'mail_not_configured' });
        return;
      }
      markFeedbackIdSent(feedbackId);
      res.status(200).json({ ok: true, provider: result.provider });
    } catch (err) {
      console.error('Feedback email delivery failed:', err instanceof Error ? err.message : err);
      res.status(502).json({ ok: false, error: 'email_delivery_failed' });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(__dirname, 'dist', 'robots.txt'),
      path.resolve(__dirname, 'public', 'robots.txt'),
    ];
    const filePath = candidates.find((p) => fs.existsSync(p));
    res.type('text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (filePath) {
      res.sendFile(filePath);
      return;
    }
    res.send('User-agent: *\nAllow: /\n\nSitemap: https://service-821367776124.ai.studio/sitemap.xml\n');
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(__dirname, 'dist', 'sitemap.xml'),
      path.resolve(__dirname, 'public', 'sitemap.xml'),
    ];
    const filePath = candidates.find((p) => fs.existsSync(p));
    res.type('application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (filePath) {
      res.sendFile(filePath);
      return;
    }
    res.send(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        '  <url><loc>https://service-821367776124.ai.studio/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n' +
        '  <url><loc>https://service-821367776124.ai.studio/privacy</loc><changefreq>monthly</changefreq><priority>0.3</priority></url>\n' +
        '  <url><loc>https://service-821367776124.ai.studio/terms</loc><changefreq>monthly</changefreq><priority>0.3</priority></url>\n' +
        '</urlset>\n'
    );
  });

  let activeViteServer: { close: () => Promise<void> } | null = null;

  if (!IS_PROD) {
    // Kick off Vite initialization in parallel so port 3000 binds immediately on cold starts
    const viteReadyPromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: null,
          allowedHosts: true,
        },
        appType: 'spa',
      });
      activeViteServer = vite;
      return vite;
    })();

    viteReadyPromise.catch((err) => {
      console.error('Vite middleware initialization failed:', err);
    });

    app.use((req, res, next) => {
      viteReadyPromise
        .then((vite) => vite.middlewares(req, res, next))
        .catch((err) => next(err));
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    const indexHtmlPath = path.resolve(distDir, 'index.html');
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
        return;
      }
      res.status(404).send('Build output not found.');
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'dev'})`);
  });

  const shutdown = () => {
    const forceExit = setTimeout(() => process.exit(0), 1500);
    forceExit.unref();
    Promise.resolve(activeViteServer?.close())
      .catch(() => {})
      .finally(() => {
        httpServer.close(() => process.exit(0));
      });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
