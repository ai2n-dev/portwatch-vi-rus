import { onRequestGet as live } from './functions/api/live.js';
import { onRequest as lab } from './functions/api/lab/[[path]].js';

const json = (body, status, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const path = pathname.replace(/\/+$/, '') || '/';
    const context = { request, env, waitUntil: ctx.waitUntil.bind(ctx), params: {}, data: {} };

    if (path === '/api/live') {
      if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405, { Allow: 'GET' });
      return live(context);
    }
    if (path === '/api/lab' || path.startsWith('/api/lab/')) {
      const rest = path.slice('/api/lab'.length).replace(/^\//, '');
      try {
        context.params.path = rest ? rest.split('/').map(decodeURIComponent) : [];
      } catch {
        return json({ error: 'Invalid path' }, 400);
      }
      return lab(context);
    }
    if (path === '/api' || path.startsWith('/api/')) return json({ error: 'Not found' }, 404);
    return env.ASSETS.fetch(request);
  },
};
