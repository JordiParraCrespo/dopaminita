"""Renders a character in a mood: pictures with a transparent background, then a clip and a sheet of them.

    python render.py look dopaminita guard --at 0            # one picture, to check a change
    python render.py clip dopaminita guard                   # every picture of the mood
"""

import argparse
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

STUDIO = Path(__file__).parent
WORK = STUDIO / ".frames"


def render(who, mood, size, samples, density, out, pictures, threads=1):
    import bpy

    import characters
    import motion
    from sets import set_up

    p = characters.make(who, density, size, samples, threads)
    before = set(bpy.data.objects)
    set_up(p, mood)
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    rest = {o.name: o.matrix_world.copy() for o in new}
    poses = motion.frames(mood)
    for i in pictures(len(poses)):
        path = out / f"{i:04d}.png"
        if path.exists():
            continue
        p.pose(poses[i], poses[i - 1], i / len(poses))
        motion.move(p, mood, new, rest, poses[i], i)
        partial = out / f"partial-{i:04d}.png"
        p.render(str(partial))
        partial.rename(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("command", choices=("look", "clip", "part"))
    parser.add_argument("who")
    parser.add_argument("mood")
    parser.add_argument("--at", type=int, default=0)
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--samples", type=int, default=16)
    parser.add_argument("--density", type=float, default=0.8)
    parser.add_argument("--jobs", type=int, default=4)
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--out", type=Path)
    a = parser.parse_args()
    out = a.out or WORK / str(a.size) / f"{a.who}-{a.mood}"
    out.mkdir(parents=True, exist_ok=True)
    if a.command == "look":
        render(a.who, a.mood, a.size, a.samples, a.density, out, lambda n: [a.at % n], threads=4)
    elif a.command == "part":
        render(a.who, a.mood, a.size, a.samples, a.density, out, lambda n: range(a.start, n, a.jobs))
    else:
        worker = [sys.executable, __file__, "part", a.who, a.mood, "--size", a.size, "--samples", a.samples]
        worker += ["--density", a.density, "--jobs", a.jobs, "--out", out]
        with ThreadPoolExecutor(a.jobs) as pool:
            for run in [pool.submit(subprocess.run, [*map(str, worker), "--start", str(i)], check=True) for i in range(a.jobs)]:
                run.result()


if __name__ == "__main__":
    main()
