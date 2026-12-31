// Cloudflare serves the files by itself: this runs only for a path that matches none of them.
import { onStats } from './stats.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/stats') return onStats(request, env);
    const page = await env.ASSETS.fetch(new URL('/404', url));
    const headers = new Headers(page.headers);
    // During a deploy a browser can ask for a file that is not there yet: it must be able to retry.
    headers.set('Cache-Control', 'no-store');
    headers.delete('ETag');
    return new Response(page.body, { status: 404, headers });
  }
};
