# The landing's architecture

The structure is the one of [Astro Ignite](https://github.com/JordiParraCrespo/astro-ignite)'s
`starter`, so whoever knows one finds their way in the other.

```
src/pages ──▶ components/landing ──▶ components/{ui,image} ──▶ design system, mascots, drawings
    │                 │
    └──▶ layouts/BaseLayout ──▶ components/{common,seo} ──▶ lib/jsonld
                      │
                      └──▶ i18n, config ──▶ translations
```

- **A page is one line.** `/` and `/[lang]/` draw the same `Landing.astro`; each
  piece reads its language from the address (`wordsOf(Astro.currentLocale)`),
  so no section is told which one it is in. A new language is a line in
  `config/site.ts`, its words, its `og-*.jpg` and its pictures of the apps, and
  its 404 in `nginx.conf`.
- **Nothing is hydrated.** React draws the design system's marks while the site
  is built and stays there. What moves is CSS. The scripts are for the theme, the
  menu on a phone, which opens without one, and the chat (`lib/demo.ts`).
- **Without a script it is still a page.** The chat is written out in full in
  the HTML, and only a page that runs scripts (`.js` on `<html>`) hides what has
  not been said yet.
- **Less motion is respected.** The plushes are stills, sections do not come up
  as they enter, and the tiles stay asleep.
- **The pictures of the apps are the apps.** They are screenshots with made-up
  people in them, never mock-ups.
- **The people are drawn in code.** `studio/draw.mjs` writes them as SVG, and
  somebody wears the same from behind and from the front.
- **The look is the app's.** Colours, type, buttons and bubbles come from the
  design system. What only a landing needs (the very large letters, the light
  behind a picture) is in `styles/global.css`.

## What is not taken from Astro Ignite

- **Its blog, projects and contact form, and the Node server they need.** The
  page is static files behind nginx.
- **Its analytics and cookie banner.** The page says that it follows nobody, and
  the Content-Security-Policy in `nginx.conf` lets no one else in.
- **Its legal pages.** They are the app's, and the page links to them.
- **Its tokens, font and atoms.** The design system has them, `.dark` included,
  where Ignite has `.light`.
- **Its `t('a.key')`.** A missing key there shows on the page; here the words are
  an object, and a missing one fails the type check.
