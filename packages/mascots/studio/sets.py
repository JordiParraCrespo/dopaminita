"""What each mood puts in a character's hands or around it. `motion.py` moves it."""

import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

from characters import GOLD, WHITE, gold, key_shape
from plush import TAU, oklch
from shapes import box, cyl, glow, rigged, text, torus

IN_HANDS = (0, -1.02, 0.57)


def padlock(p, at=IN_HANDS):
    """A golden padlock held against the chest: the body, its shackle and its keyhole."""
    body = gold(p)
    steel = p.mat("steel", oklch(0.90, 0.006, 250), 0.16, coat=0.5)
    steel.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.8
    dark = p.mat("hole", oklch(0.20, 0.02, 60), 0.5)
    w, d, h = 0.27, 0.115, 0.225
    v = [(x, y, z) for z in (-h, h) for x, y in ((-w, -d), (w, -d), (w, d), (-w, d))]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = rigged(p, "lock", v, f, body, at)
    k = o.modifiers.new("b", "BEVEL")
    k.width, k.segments = 0.075, 6
    n, m, R, r = 40, 14, 0.155, 0.040
    path = [(-R, 0, h - 0.05)] + [
        (-R * math.cos(math.pi * i / n), 0, h + 0.13 + R * math.sin(math.pi * i / n)) for i in range(n + 1)
    ] + [(R, 0, h - 0.05)]
    from characters import tube

    sv, sf = tube(path, r, m)
    rigged(p, "shackle", sv, sf, steel, at)
    u, uf = p.uv(28, 16)
    rigged(p, "hole", u * np.array([0.052, 0.02, 0.052]) + np.array([0, -d - 0.004, 0.035]), uf, dark, at)
    y = -d - 0.010
    slot = [(-0.021, y, 0.02), (0.021, y, 0.02), (0.036, y, -0.105), (-0.036, y, -0.105)]
    rigged(p, "slot", slot, [(0, 1, 2, 3)], dark, at)


def phone(p, at=(0, -1.04, 0.66)):
    """A phone seen from behind, its screen lighting the face that reads it."""
    shell = p.mat("shell", oklch(0.30, 0.012, 280), 0.3, coat=0.6)
    lens = p.mat("lens", oklch(0.14, 0.01, 280), 0.08, coat=1)
    w, d, h = 0.175, 0.026, 0.33
    turn = np.array(Matrix.Rotation(-0.30, 3, "X"))
    v = np.array([(x, y, z) for z in (-h, h) for x, y in ((-w, -d), (w, -d), (w, d), (-w, d))])
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = rigged(p, "phone", v @ turn.T, f, shell, at)
    k = o.modifiers.new("b", "BEVEL")
    k.width, k.segments = 0.026, 5
    u, uf = p.uv(24, 14)
    for x, z in ((-0.095, 0.245), (-0.095, 0.155)):
        rigged(p, "lens", (u * np.array([0.040, 0.016, 0.040]) + np.array([x, -d - 0.006, z])) @ turn.T, uf, lens, at)
    glow(p, "screen", (at[0], at[1] + 0.14, at[2] + 0.34), (0.75, 0.86, 1.0), 5, 0.18)


def raised_key(p):
    """A big key, held by its shaft: `motion.py` carries it with the right hand."""
    m = gold(p)
    out = []
    flip = np.array(Matrix.Rotation(math.pi, 3, "Y"))
    for v, f in key_shape(1.55):
        v = (np.array(v) + np.array([0, 0, 0.10])) @ flip.T
        o = p.mesh("raised", v, f, m)
        o.modifiers.new("b", "BEVEL").width = 0.008
        out.append(o)
    return out


def zzz(p):
    z = p.mat("z", oklch(0.83, 0.07, 300), 0.5, emit=0.25)
    for x, h, s in ((0.78, 1.98, 0.34), (0.98, 2.22, 0.27), (1.14, 2.44, 0.2)):
        text(p, "z", (x, -0.3, h), s, z, ry=0.2)


def confetti(p):
    R = np.random.default_rng(12)
    cs = [p.mat("cf", oklch(*c), 0.5) for c in ((0.72, 0.17, 356), (0.85, 0.15, 88), (0.65, 0.16, 258), (0.78, 0.14, 160))]
    for i in range(34):
        side = -1 if i % 2 else 1
        x, z = side * R.uniform(0.95, 1.42), R.uniform(0.45, 2.75)
        o = box(p, (x, R.uniform(-0.5, 0.3), z), (0.075, 0.012, 0.045), cs[i % 4], R.uniform(0, 3), R.uniform(0, 3), 0.003, R.uniform(0, 3))
        o.name = "cf"


SETS = {
    "guard": padlock,
    "wait": phone,
    "asleep": zzz,
    "open": lambda p: (raised_key(p), confetti(p)),
    "give": raised_key,
}


def set_up(p, mood):
    if mood in SETS:
        SETS[mood](p)
