# The landing's architecture

The structure is the one of [Astro Ignite](https://github.com/JordiParraCrespo/astro-ignite)'s
`starter`, so whoever knows one finds their way in the other.

```
src/pages ──▶ components/landing ──▶ components/{ui,image} ──▶ assets/drawings ◀── studio/draw.mjs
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
- **Nothing is hydrated.** React draws the icons while the site is built and
  stays there. What moves is CSS. The scripts are for the menu on a phone, which
  opens without one, and the conversation with mum (`lib/demo.ts`).
- **Without a script it is still a page.** The conversation is written out in full in
  the HTML, and only a page that runs scripts (`.js` on `<html>`) hides what has
  not been said yet.
- **Less motion is respected.** The boat stays where it is, and the title keeps
  asking mum.
- **The pictures of the apps are the apps.** They are screenshots with made-up
  people in them, never mock-ups.
- **The look is its own, and not the app's.** One day at the beach, from the sun
  of the top to the moon of the end: flat colours that fill the window, wide heavy
  letters (Mona Sans), people drawn in code. Its few colours and sizes are in
  `styles/global.css`. From the design system come only the icons, the marks of
  the services and the brand's. It has one theme, because the day is the story.

## What is not taken from Astro Ignite

- **Its blog, projects and contact form, and the Node server they need.** The
  page is static files behind nginx.
- **Its analytics and cookie banner.** The page says that it follows nobody, and
  the Content-Security-Policy in `nginx.conf` lets no one else in.
- **Its legal pages.** They are the app's, and the page links to them.
- **Its tokens, font and atoms.** It has its own, in `styles/global.css`.
- **Its `t('a.key')`.** A missing key there shows on the page; here the words are
  an object, and a missing one fails the type check.
