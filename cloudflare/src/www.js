// www.tenggames.com.au -> tenggames.com.au, as GitHub Pages did.
export default {
  fetch(req) {
    const { pathname, search } = new URL(req.url);
    return new Response(null, { status: 301, headers: { Location: `https://tenggames.com.au${pathname}${search}` } });
  },
};
