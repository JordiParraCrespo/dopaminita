"""Turns rendered pictures into what the apps carry: clips, stills, faces and icons.

    python encode.py                      # everything that has been rendered
    python encode.py dopaminita-guard     # one clip

It reads `.frames/<size>/<who>-<mood>/NNNN.png` and writes to `../assets`. What
was rendered larger than 512 goes to `../large` under the same names: that is for
the landing, and no app carries it.
"""

import sys
from pathlib import Path

from PIL import Image

STUDIO = Path(__file__).parent
FRAMES = STUDIO / ".frames"
APPS = "512"
ASSETS = STUDIO.parent / "assets"
LARGE = STUDIO.parent / "large"
FPS = 12
STAGE = (0, 0, 0, 255)


def pictures(folder):
    return [Image.open(p).convert("RGBA") for p in sorted(folder.glob("[0-9]*.png"))]


def shrink(picture, size):
    return picture if picture.width == size else picture.resize((size, size), Image.LANCZOS)


def animate(frames, size, quality, out):
    first, *rest = [shrink(f, size) for f in frames]
    first.save(
        out,
        save_all=True,
        append_images=rest,
        duration=1000 // FPS,
        loop=0,
        quality=quality,
        alpha_quality=70,
        method=6,
    )


def face(picture, share=0.80, air=0.10):
    """The head and what it wears, squared, whole even inside a circle."""
    left, top, right, bottom = picture.getbbox()
    side = (bottom - top) * share
    middle = (left + right) / 2
    top -= side * air
    return picture.crop(tuple(round(v) for v in (middle - side / 2, top, middle + side / 2, top + side)))


def icon(picture, size):
    """An app icon: the face on black, whole even where a phone rounds the corners off."""
    square = Image.new("RGBA", (size, size), STAGE)
    head = face(picture, 0.82, 0.05).resize((round(size * 0.86),) * 2, Image.LANCZOS)
    at = (size - head.width) // 2, size - head.height
    square.alpha_composite(head, at)
    return square.convert("RGB")


def encode(folder):
    who, mood = folder.name.split("-")
    is_large = folder.parent.name != APPS
    out = (LARGE if is_large else ASSETS) / who
    out.mkdir(parents=True, exist_ok=True)
    frames = pictures(folder)
    if is_large:
        if len(frames) > 1:
            animate(frames, frames[0].width, 50, out / f"{mood}.webp")
        else:
            size = 1000 if who == "dopaminita" else 640
            shrink(frames[0], size).save(out / f"{mood}-still.webp", quality=86, method=6)
        return
    large, quality = (400, 55) if who == "dopaminita" else (320, 55)
    animate(frames, large, quality, out / f"{mood}.webp")
    shrink(frames[0], large).save(out / f"{mood}-still.webp", quality=84, method=6)
    if who == "dopaminita":
        animate(frames, 160, 60, out / f"{mood}-small.webp")
    if mood == "idle":
        face(frames[0]).resize((192, 192), Image.LANCZOS).save(out / "face.webp", quality=86, method=6)
        for size in (192, 512):
            icon(frames[0], size).save(out / f"icon-{size}.png", optimize=True)


def main():
    for folder in sorted(FRAMES.glob("*/*-*")):
        if any(folder.glob("[0-9]*.png")) and (not sys.argv[1:] or folder.name in sys.argv[1:]):
            encode(folder)
            print(folder.relative_to(FRAMES))


if __name__ == "__main__":
    main()
