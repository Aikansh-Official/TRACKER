import { DurableObject } from 'cloudflare:workers';

// A single Durable Object owns the MongoDB connection across requests.
// Requests reaching the public Worker cannot directly address this object.
export class TrackerApi extends DurableObject {
  constructor(state, env) {
    super(state, env);
    this.ready = state.blockConcurrencyWhile(async () => {
      if (!env.MONGODB_URI || !env.JWT_SECRET) throw new Error('Server configuration is incomplete');
      const { startApi } = await import('./server.js');
      this.handler = await startApi(env, { reserveAi: () => this.reserveStudyRequest() });
    });
  }

  async reserveStudyRequest() {
    const day = new Date().toISOString().slice(0, 10);
    return this.ctx.storage.transaction(async transaction => {
      const current = await transaction.get('study-ai-quota');
      const used = current?.day === day ? current.used : 0;
      if (used >= 80) return false;
      await transaction.put('study-ai-quota', { day, used: used + 1 });
      return true;
    });
  }

  async fetch(request) {
    try {
      await this.ready;
      return await this.handler.fetch(request, this.env, this.ctx);
    } catch {
      return Response.json({ message: 'Account service is temporarily unavailable.' }, { status: 503 });
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    const origin = request.headers.get('Origin');
    if (origin && origin !== url.origin) return Response.json({ message: 'This origin is not allowed.' }, { status: 403 });
    if (request.method === 'POST' && /^\/api\/auth\/(login|register)\/?$/i.test(url.pathname)) {
      const address = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.AUTH_RATE_LIMIT.limit({ key: address });
      if (!success) return Response.json({ message: 'Too many attempts. Please try again in a minute.' }, { status: 429, headers: { 'Retry-After': '60' } });
    }
    const stub = env.TRACKER_API.get(env.TRACKER_API.idFromName('primary'));
    try {
      return await stub.fetch(request);
    } catch {
      return Response.json({ message: 'Account service is temporarily unavailable.' }, { status: 503 });
    }
  },
};
