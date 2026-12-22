// The private test copy (wrangler.preview.toml). Nothing is served without the preview key, sent as the
// X-Preview-Key header or, in a browser, by opening /?preview_key=... once (kept in a cookie).
import { withRange } from './site.js';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), key = env.PREVIEW_KEY;
    const cookie = (req.headers.get('Cookie') ?? '').match(/(?:^|;\s*)tg_preview=([^;]+)/)?.[1];
    if (!key || ![req.headers.get('X-Preview-Key'), cookie, url.searchParams.get('preview_key')].includes(key)) {
      return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    }
    if (url.searchParams.has('preview_key')) {
      url.searchParams.delete('preview_key');
      return new Response(null, { status: 302, headers: { Location: url.pathname + url.search, 'Cache-Control': 'no-store',
        'Set-Cookie': `tg_preview=${key}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800` } });
    }
    const res = await withRange(req, await env.ASSETS.fetch(req));
    const out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex');
    return out;
  },
};
