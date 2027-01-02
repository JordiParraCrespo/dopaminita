# Landing

The page that says what Dopaminita is, at `/` in English and `/es/` in Spanish.
Astro draws it once, at build time: what is served is HTML, pictures and two
small scripts.

```bash
pnpm --filter @dopaminita/landing dev        # http://localhost:3004
pnpm --filter @dopaminita/landing build      # into dist/
pnpm --filter @dopaminita/landing preview    # serves dist/
pnpm --filter @dopaminita/landing test       # reads dist/
pnpm --filter @dopaminita/landing lighthouse # opens dist/ in Lighthouse
```

It reads four addresses from the root `.env`: `VITE_LANDING_URL` (where it is
served), `FRONTEND_URL` (where its buttons lead), and `VITE_IPHONE_APP_URL` and
`VITE_CHROME_EXTENSION_URL`, whose buttons only show once they are set.

| Path | What it holds |
| --- | --- |
| `src/config` | The site's name, languages and colours, and where its links lead |
| `src/components/landing` | The page, a file per section, in the order `Landing.astro` says |
| `src/components/{common,ui,image,seo}` | The header and footer, what sections share, pictures, and the head |
| `src/lib/jsonld` | What a search reads about the page |
| `src/pages/*.ts` | `robots.txt`, `llms.txt` and the manifest |
| `src/lib/demo.ts` | The chat where you ask for a PIN and type it |
| `src/assets/shots` | Pictures of the apps, by theme and language |
| `src/assets/things` | The jar, the key and what to do instead, made in 3D by `packages/mascots/studio` |
| `public/og-*.jpg` | What a chat shows when somebody shares the link |

The words are in `packages/translations/{en,es}/landing.json`, and the plushes
in `packages/mascots`.
