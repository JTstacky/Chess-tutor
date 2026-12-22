# tenggames.com.au on Cloudflare

The built site is served by the Worker `tenggames-site` from Workers Static Assets. Only `.mp3` requests run
code (`src/site.js`), because iPhones and iPads need Range support to play them.

- `prepare.mjs` runs after `npm run build`: headers, 404 page, and splitting files over Cloudflare's 25 MiB limit.
- `wrangler.toml` is what the workflow deploys. It has no address of its own and never touches the domain.
- `wrangler.domain.toml` and `wrangler.www.toml` attach the real domain. By hand, once, at the move.
- `wrangler.preview.toml` is the private test copy, locked with the `PREVIEW_KEY` secret.

## The move (only with the owner's go-ahead)

1. Merge this branch, then set the repository variable `CLOUDFLARE_SITE` to `on` and run "Deploy to Cloudflare" on main.
2. In Cloudflare DNS, note then delete the four `A` records for `tenggames.com.au` (185.199.108.153, .109, .110, .111)
   and the `www` `CNAME` (jtstacky.github.io). Leave everything else.
3. Straight away: `npm run build && node cloudflare/prepare.mjs`, then `npx wrangler deploy -c cloudflare/wrangler.domain.toml`
   and `npx wrangler deploy -c cloudflare/wrangler.www.toml`.
4. Check the site, sign-in, every game, multiplayer and scores.
5. Push once more and check the domain is still attached after the workflow's own deploy.

**Going back:** delete the two custom domains from the Workers, and put the five DNS records back (DNS only, not proxied).
Keep GitHub Pages on until the new site has been fine for a few days, or there is nothing to go back to.

**Afterwards:** disable `deploy.yml`, turn off Pages, delete `tenggames-site-preview`, then make the repository private.
