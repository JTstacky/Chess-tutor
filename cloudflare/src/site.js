// tenggames.com.au on Cloudflare: the built site is served straight from Workers Static Assets (free, no
// Worker run). This script only runs for the paths in run_worker_first (wrangler.toml): music files, because
// static assets ignore Range requests and Safari on iPhone and iPad won't play audio without them.
export default {
  async fetch(req, env) {
    return withRange(req, await env.ASSETS.fetch(req));
  },
};

export async function withRange(req, res) {
  if (res.status !== 200 || !/\.mp3$/.test(new URL(req.url).pathname)) return res;
  const headers = new Headers(res.headers);
  headers.set('Accept-Ranges', 'bytes');
  const range = req.method === 'GET' && req.headers.get('Range');
  const ifRange = req.headers.get('If-Range');
  const m = range && (!ifRange || ifRange === res.headers.get('ETag')) && range.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return new Response(res.body, { status: 200, headers });
  const body = await res.arrayBuffer(), size = body.byteLength;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  headers.delete('Content-Length');
  if (start >= size || start > end) {
    headers.set('Content-Range', `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}
