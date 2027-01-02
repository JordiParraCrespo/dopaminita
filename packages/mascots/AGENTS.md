# @dopaminita/mascots — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first.

Dopaminita and the eight guardians: the clips and stills every app shows, and
the studio that renders them. Everything here is ours: modelled in code, with
no picture or model taken from anywhere.

## What goes here

- `assets/<who>/` holds what the apps ship: an animated WebP per mood, its still
  for whoever asked for less motion, a face and two icons. The iPhone app carries
  the whole folder. Nothing is drawn by hand: change the studio and render again.
- `src/` names the files for a bundler: `./dopaminita`, `./guardians` and
  `./faces`, apart so a page that shows a face does not load nine plushes.
- `studio/` is Blender, driven from Python. [`README.md`](README.md) is how to render.
  `things.py` there makes what is not a plush, for the landing page.

Which picture goes where on a screen is the kit's to say (`Mascot`,
`GuardianPlush`, `PlushFace`): see
[`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md).

What needs an address that never changes is a copy: the icons of a guardian's
page in `apps/web/public/characters`, and those of the extension in
`apps/extension/public/icons`. Copy them again after a new `icon-*.png`.

A new guardian is a look in `studio/characters.py`, its clips, a line in
`src/` and its name in `GUARDIAN_CHARACTERS` (`@dopaminita/shared/constants/lock`).

## Before pushing

```bash
pnpm --filter @dopaminita/mascots typecheck
```
