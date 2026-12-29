import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));

// Minimal in-memory rate limiter for optional notification endpoint
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 12, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  const whatsappConfigured = Boolean(
    process.env.WHATSAPP_CLOUD_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  res.json({
    ok: true,
    service: 'THEOS PC Enterprises',
    whatsappCloudConfigured: whatsappConfigured,
  });
});

// Optional Layer-2 WhatsApp Cloud API notification relay.
// Never exposes tokens to client; gracefully reports when not configured.
app.post('/api/notify/whatsapp', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(clientIp)) {
    res.status(429).json({
      sent: false,
      mode: 'rate_limited',
      message: 'Too many notification attempts. Please wait a minute and use the WhatsApp button directly.',
    });
    return;
  }

  const { refId, type, summary } = req.body ?? {};
  if (
    typeof refId !== 'string' ||
    refId.length < 3 ||
    refId.length > 40 ||
    !/^[A-Z]{3}-[A-Za-z0-9-]+$/.test(refId) ||
    typeof type !== 'string' ||
    !['WTB', 'WTS', 'SERVICE', 'PRODUCT'].includes(type) ||
    typeof summary !== 'string' ||
    summary.length < 3 ||
    summary.length > 600
  ) {
    res.status(400).json({
      sent: false,
      mode: 'invalid_payload',
      message: 'Invalid notification payload.',
    });
    return;
  }

  const token = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient = (process.env.WHATSAPP_ADMIN_RECIPIENT || '918838022016').replace(/\D/g, '');
  const graphVersion = process.env.WHATSAPP_GRAPH_VERSION || 'v21.0';

  if (!token || !phoneNumberId) {
    res.status(200).json({
      sent: false,
      mode: 'fallback_wa_me',
      message:
        'Automated WhatsApp Cloud API is not configured on this server. Use the prefilled WhatsApp button to send your reference directly.',
    });
    return;
  }

  try {
    const cleanText = `[THEOS PC ${type}] Ref: ${refId}\n${summary}`.slice(0, 700);
    const endpoint = `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(phoneNumberId)}/messages`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'text',
        text: { body: cleanText },
      }),
    });

    if (!response.ok) {
      res.status(200).json({
        sent: false,
        mode: 'api_error',
        message: 'Saved in database, but automated WhatsApp delivery could not be completed. Please tap the WhatsApp button.',
      });
      return;
    }

    res.json({
      sent: true,
      mode: 'cloud_api',
      message: 'Admin notification dispatched via WhatsApp Cloud API.',
    });
  } catch {
    res.status(200).json({
      sent: false,
      mode: 'network_error',
      message: 'Saved in database, but automated WhatsApp delivery failed. Please tap the WhatsApp button.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THEOS PC server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
