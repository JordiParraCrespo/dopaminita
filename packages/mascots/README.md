# Mascots

Dopaminita and the eight plushes a guardian can be, as the apps carry them, and
the studio that renders them. Every one is modelled in code: nothing here comes
from a stock library.

| Path | What it holds |
| --- | --- |
| `assets/dopaminita` | Seven moods: a large clip, a small one and a still of each |
| `assets/<guardian>` | The key around the neck (`idle`) and held up (`give`) |
| `assets/*/face.webp`, `icon-*.png` | The face for a circle, and for an app icon |
| `src` | The addresses, one entry point per set so an app ships only what it draws |
| `studio` | Blender, driven from Python |

To change a character or a mood:

```bash
cd packages/mascots/studio
python3.13 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python render.py look dopaminita guard     # one picture, in .frames/
.venv/bin/python render.py clip dopaminita guard     # all of them: about five minutes on four cores
.venv/bin/python encode.py dopaminita-guard          # into ../assets
```

The landing page's jar, key and the rest are `things.py`, which puts them in
`apps/landing/src/assets/things`. The jar needs the marks of the services first:

```bash
node marks.mjs
.venv/bin/python things.py jar --size 1600 --samples 110 --ship   # about five minutes
```

`characters.py` says what each one is and wears, `motion.py` how a mood moves,
`sets.py` what it holds.
