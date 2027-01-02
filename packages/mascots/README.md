# Mascots

Dopaminita and the eight plushes a guardian can be, as the apps carry them, and
the studio that renders them. Every one is modelled in code: nothing here comes
from a stock library.

| Path | What it holds |
| --- | --- |
| `assets/dopaminita` | Seven moods: a large clip, a small one and a still of each |
| `assets/<guardian>` | The key around the neck (`idle`) and held up (`give`) |
| `assets/*/face.webp`, `icon-*.png` | The face for a circle, and for an app icon |
| `large` | The same, larger, for the landing page: no app carries these |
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

With `--size 1000` a picture or a clip is a large one, which `encode.py` puts in
`large`.

`characters.py` says what each one is and wears, `motion.py` how a mood moves,
`sets.py` what it holds.
