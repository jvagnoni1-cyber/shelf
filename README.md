# Shelf

A local-first PWA for tracking physical DVD, Blu-ray and 4K editions. React +
vinext (a Vite implementation of the Next.js API), deployed as a Cloudflare
Worker. Every visitor's collection, ratings and Top Four live in their own
browser (`localStorage`); there is no database or account system.

## Requirements

- Node.js 22.13 or newer
- A free Cloudflare account (only for deploying)

## Run locally

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

## Deploy to your Cloudflare account

One-time setup:

```bash
npx wrangler login
```

This opens a browser so you can sign in to Cloudflare and allow Wrangler.

Deploy (repeat whenever you change the app):

```bash
npm run deploy
```

The first deploy creates a Worker called `shelf` and prints its address,
`https://shelf.<your-subdomain>.workers.dev`. Cloudflare asks you to choose the
`workers.dev` subdomain the first time if you have not already.

- **Different name or address:** change `name` in `wrangler.jsonc` before
  deploying.
- **Your own domain:** in the Cloudflare dashboard open Workers & Pages →
  shelf → Settings → Domains & Routes → Add → Custom domain. The domain must
  use Cloudflare DNS.
- **Deploy on every git push (optional):** push this folder to a GitHub repo,
  then in Workers & Pages → shelf → Settings → Builds connect the repo. Use
  `npm run build` as the build command and `npx wrangler deploy` as the deploy
  command.

## Moving collections from the old site

Collections are stored per browser and per address, so they do not move
automatically. On the old site open Settings → Download full backup, then on
the new site Settings → Restore backup.

## Other commands

- `npm run build` builds into `dist/` without deploying.
- `npm start` serves the built app locally in the Workers runtime (wrangler), on port 8787. Run `npm run build` first.
- `npm test` builds, then runs `node --test tests/*.test.mjs`.
- `npm run lint` runs ESLint.

Cast and crew import from TMDB is described in `TMDB_IMPORT.md`. Project notes
for future work are in `CLAUDE_HANDOFF.md`.

## Posters and credits

Posters ship with the app in `public/posters/`, and cast and crew are in small files under `public/data/`. Nothing is loaded from other sites. To refresh them from TMDB, see [TMDB_IMPORT.md](TMDB_IMPORT.md).
