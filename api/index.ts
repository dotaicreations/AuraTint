import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.ts';

// Disable Vercel's default body parser so express.raw() on /api/webhooks/flutterwave
// receives the exact unparsed raw request bytes for HMAC-SHA256 signature verification.
export const config = {
  api: {
    bodyParser: false,
  },
};

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    const parsed = new URL(req.url || '/', 'http://localhost');
    const rewrittenPath = parsed.searchParams.get('__path');
    if (rewrittenPath !== null) {
      parsed.searchParams.delete('__path');
      const cleaned = rewrittenPath.replace(/^\/+/, '');
      if (cleaned.includes('..')) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid API path.' }));
        return;
      }
      const query = parsed.searchParams.toString();
      req.url = `/api/${cleaned}${query ? `?${query}` : ''}`;
    } else if (!parsed.pathname.startsWith('/api')) {
      req.url = `/api${parsed.pathname.startsWith('/') ? '' : '/'}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Fall through with original req.url if URL parsing fails
  }

  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
