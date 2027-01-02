# @dopaminita/mascots — Agent Instructions

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first.

Dopaminita and the eight guardians: the clips and stills every app shows, and
the studio that renders them. Everything here is ours: modelled in code, with
no picture or model taken from anywhere.

## What goes here

- `assets/<who>/` holds what ships: an animated WebP per mood, its still for
  whoever asked for less motion, a face and two icons. Nothing else is drawn by
  hand: change the studio and render again.
- `src/` names the files for a bundler: `./dopaminita`, `./guardians` and
  `./faces`, apart so a page that shows a face does not load nine plushes.
- `studio/` is Blender, driven from Python. `README.md` there is how to render.

Which picture goes where on a screen is the kit's to say (`Mascot`,
`GuardianPlush`, `PlushFace`): see
[`.agents/rules/frontend-ui.md`](../../.agents/rules/frontend-ui.md).

A new guardian is a look in `studio/characters.py`, its clips, a line in
`src/` and its name in `GUARDIAN_CHARACTERS` (`@dopaminita/shared/constants/lock`).

## Before pushing

```bash
pnpm --filter @dopaminita/mascots typecheck
```
