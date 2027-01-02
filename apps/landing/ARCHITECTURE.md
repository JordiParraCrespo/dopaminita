# The landing's architecture

```
src/pages ──▶ src/sections ──▶ src/components ──▶ design system, mascots
                   │                 │
                   └──▶ src/lib ◀────┘ ──▶ translations
```

- **A page is one line.** `/` and `/es/` draw the same `Landing.astro`; each
  piece reads its language from the address (`wordsOf(Astro.currentLocale)`),
  so no section is told which one it is in.
- **Nothing is hydrated.** React draws the design system's marks while the site
  is built and stays there. What moves is CSS. The scripts are three: the theme
  before the first paint, the plush at the top that starts to move once the
  rest is there, and the chat (`lib/demo.ts`).
- **Without a script it is still a page.** The chat is written out in full in
  the HTML, and only a page that runs scripts (`.js` on `<html>`) hides what has
  not been said yet.
- **Less motion is respected.** The plushes are stills, sections do not come up
  as they enter, and the tiles stay asleep.
- **The pictures of the apps are the apps.** They are screenshots with made-up
  people in them, never mock-ups.
- **The look is the app's.** Colours, type, buttons and bubbles come from the
  design system. What only a landing needs (the very large letters, the light
  behind a plush) is in `styles/global.css`.
