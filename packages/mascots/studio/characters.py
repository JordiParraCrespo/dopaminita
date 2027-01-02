"""Dopaminita and her guardians: the colour each is, and what it wears."""

import math
from collections.abc import Callable
from dataclasses import dataclass, field

import numpy as np
from mathutils import Matrix, Vector

import plush
from plush import TAU, K, Plush, fib, front_y, oklch, rng
from shapes import cyl, rigged, strands_of, torus

GOLD = oklch(0.80, 0.145, 84)
WHITE = oklch(0.97, 0.008, 90)
# Where each antenna leaves the head, and where its ball ends up.
ANTENNAS = ((-1, (-0.20, -0.02, 1.84), (-0.47, -0.10, 2.50)), (1, (0.20, -0.02, 1.84), (0.47, -0.10, 2.50)))


def gold(p):
    m = p.mat("gold", GOLD, 0.22, coat=0.7)
    m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 0.55
    return m


def tube(path, r, m=12):
    """A tube through the points of `path`, with round enough ends for its size."""
    path = np.asarray(path, float)
    n = len(path)
    tan = np.gradient(path, axis=0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    v, f = [], []
    ref = np.array([0.0, 1.0, 0.0])
    for i in range(n):
        a = np.cross(tan[i], ref)
        a /= np.linalg.norm(a)
        b = np.cross(tan[i], a)
        for j in range(m):
            t = TAU * j / m
            v.append(tuple(path[i] + r * (math.cos(t) * a + math.sin(t) * b)))
        if i:
            f += [
                ((i - 1) * m + j, (i - 1) * m + (j + 1) % m, i * m + (j + 1) % m, i * m + j)
                for j in range(m)
            ]
    f += [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]
    return v, f


def antennas(p):
    """Two springy stalks with a ball each: the two OH groups of the molecule she is named after."""
    stalk = p.mat("stalk", oklch(0.62, 0.15, 356), 0.55, sheen=0.4)
    p.antennas = []
    d, f = p.uv(36, 22)
    for side, base, tip in ANTENNAS:
        ball = p.mat("bobble", oklch(0.86, 0.15, 88), 0.35, emit=0.55, coat=0.6)
        b, t = np.array(base), np.array(tip)
        mid = (b + t) / 2 + np.array([-side * 0.06, 0, 0.10])
        u = np.linspace(0, 1, 22)[:, None]
        path = (1 - u) ** 2 * b + 2 * u * (1 - u) * mid + u**2 * t
        v, ff = tube(path - b, 0.030)
        whole = (rigged(p, "stalk", v, ff, stalk, base), rigged(p, "bobble", d * 0.145 + (t - b), f, ball, base))
        glow = ball.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
        p.antennas.append((side, Vector(base), whole, glow))


def key_shape(size=1.0):
    """A key standing on its teeth: (vertices, faces) of its bow, its shaft and its two teeth."""
    parts = []
    v, f = torus(0.105, 0.034, n=40, m=14)
    parts.append(([(x, y, z + 0.13) for x, y, z in v], f))
    v, f = cyl(0.030, 0.030, 0.36, 20)
    parts.append(([(x, y, z - 0.33) for x, y, z in v], f))
    for z, w in ((-0.30, 0.115), (-0.205, 0.085)):
        v = [
            (x, y, zz)
            for zz in (z - 0.024, z + 0.024)
            for x, y in ((0, -0.024), (w, -0.024), (w, 0.024), (0, 0.024))
        ]
        f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        parts.append((v, f))
    return [([tuple(c * size for c in q) for q in v], f) for v, f in parts]


def key(p, at, size=1.0, turn=None, name="key"):
    m = gold(p)
    out = []
    for v, f in key_shape(size):
        v = np.array(v)
        if turn is not None:
            v = v @ np.array(turn).T
        o = rigged(p, name, v, f, m, at)
        o.modifiers.new("b", "BEVEL").width = 0.006 * size
        out.append(o)
    return out


def ribbon(p, col, z=0.93, r=0.030):
    """A ribbon round the neck, which the key hangs from."""
    m = p.mat("rib", col, 0.7, sheen=0.5)
    v, f = [], []
    n, mm = 96, 10
    for i in range(n):
        a = TAU * i / n
        drop = 0.16 * max(0, -math.sin(a)) ** 3
        for j in range(mm):
            b = TAU * j / mm
            q = 1 + r * 0.5 * math.cos(b)
            v.append((0.885 * q * math.cos(a), 0.80 * q * math.sin(a), r * 1.5 * math.sin(b) - drop))
            f.append((i * mm + j, ((i + 1) % n) * mm + j, ((i + 1) % n) * mm + (j + 1) % mm, i * mm + (j + 1) % mm))
    rigged(p, "ribbon", v, f, m, (0, 0, z))


def pendant(p, col, at=(0, -0.875, 0.63)):
    if col is not None:
        ribbon(p, col)
    p.pendant = key(p, at, 0.92)


def dome(p, mat, at, r=(0.60, 0.56, 0.42), ribs=0, name="dome", nu=96, nv=18):
    def fn(u, v):
        a, t = TAU * u, v * math.pi / 2
        w = 1 + (0.022 * math.cos(ribs * a) * math.cos(t) if ribs else 0)
        return (r[0] * w * math.cos(a) * math.cos(t), r[1] * w * math.sin(a) * math.cos(t), r[2] * math.sin(t))

    o = p.grid(name, fn, nu, nv, mat)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.03
    p.rig.append((o, Vector(at)))
    return o


def band(p, mat, at, R=(0.63, 0.59), r=(0.055, 0.095), ribs=0, name="band"):
    v, f = [], []
    n, mm = 160, 14
    for i in range(n):
        a = TAU * i / n
        w = 1 + (0.03 * math.cos(ribs * a) if ribs else 0)
        for j in range(mm):
            b = TAU * j / mm
            q = r[0] * math.cos(b) * (1.0 if not ribs else w + 0.25 * math.cos(ribs * a))
            v.append(((R[0] + q) * math.cos(a), (R[1] + q) * math.sin(a), r[1] * math.sin(b)))
            f.append((i * mm + j, ((i + 1) % n) * mm + j, ((i + 1) % n) * mm + (j + 1) % mm, i * mm + (j + 1) % mm))
    return rigged(p, name, v, f, mat, at)


def pompom(p, at, col, size=0.17, n=5200):
    d = fib(n) + rng.normal(0, 0.05, (n, 3))
    s = np.linspace(0.15, 1, K)[None, :, None]
    X = d[:, None] * s * size * (1 + 0.14 * rng.normal(0, 1, (n, 1, 1)))
    X = X + rng.normal(0, 0.012, (n, K, 3)) * s
    p.rig.append((strands_of(p, "pom", X, 0.0055, p.mat("pomm", col, 0.9)), Vector(at)))


def beanie(p):
    wool = p.mat("wool", oklch(0.66, 0.17, 38), 0.95, sheen=0.5, bump=0.8)
    rim = p.mat("rim", oklch(0.93, 0.03, 85), 0.95, sheen=0.5, bump=0.8)
    dome(p, wool, (0, 0.03, 1.66), r=(0.60, 0.57, 0.50), ribs=30)
    band(p, rim, (0, 0.02, 1.68), R=(0.60, 0.57), r=(0.060, 0.10), ribs=36)
    pompom(p, (0, 0.03, 2.25), WHITE)


def headphones(p):
    k = p.mat("hp", oklch(0.97, 0.004, 90), 0.32, coat=0.5)
    pad = p.mat("pad", oklch(0.42, 0.10, 262), 0.8, sheen=0.4)
    v, f = torus(0.84, 0.045, n=80)
    v = [(a, b, c * 1.06) for a, b, c in v]
    rigged(p, "headband", v, f, k, (0, 0.02, 1.24))
    d, f = p.uv(32, 18)
    for s in (-1, 1):
        rigged(p, "cup", d * np.array([0.11, 0.20, 0.23]), f, k, (s * 0.86, -0.05, 1.38))
        rigged(p, "pad", d * np.array([0.10, 0.17, 0.20]), f, pad, (s * 0.80, -0.06, 1.38))


def flower(p):
    petal = p.mat("petal", WHITE, 0.65, sheen=0.4)
    heart = p.mat("heart", oklch(0.72, 0.17, 45), 0.7, sheen=0.4, bump=0.5)
    d, f = p.uv(24, 14)
    at = (0.40, -0.50, 1.78)
    R = np.array(Matrix.Rotation(-0.35, 3, "Z") @ Matrix.Rotation(-0.35, 3, "X"))
    for i in range(7):
        a = TAU * i / 7
        v = d * np.array([0.085, 0.030, 0.125]) + np.array([0, 0, 0.135])
        v = v @ np.array(Matrix.Rotation(a, 3, "Y")).T
        rigged(p, "petal", v @ R.T, f, petal, at)
    rigged(p, "heart", (d * np.array([0.085, 0.055, 0.085]) + np.array([0, -0.03, 0])) @ R.T, f, heart, at)


def bow(p):
    m = p.mat("bow", oklch(0.60, 0.20, 12), 0.5, sheen=0.5)
    at = (0, -0.16, 2.00)
    d, f = p.uv(36, 22)
    for s in (-1, 1):
        x = (d[:, 0] + 1) / 2
        v = np.stack([x * 0.40, d[:, 1] * 0.13 * (0.35 + 0.75 * x), d[:, 2] * 0.23 * (0.20 + 0.95 * x)], 1)
        v[:, 0] *= s
        v = v @ np.array(Matrix.Rotation(-s * 0.16, 3, "Y")).T
        rigged(p, "loop", v, f if s > 0 else [q[::-1] for q in f], m, at)
    rigged(p, "knot", d * np.array([0.085, 0.10, 0.095]), f, m, at)


def cap(p):
    m = p.mat("cap", oklch(0.50, 0.13, 262), 0.75, sheen=0.4, bump=0.25)
    w = p.mat("capw", WHITE, 0.7, sheen=0.3)
    at = (0, 0.03, 1.70)
    dome(p, m, at, r=(0.60, 0.57, 0.40), name="crown")

    def visor(u, v):
        a = -math.pi / 2 + (u - 0.5) * 2.05
        r0 = np.array([0.60 * math.cos(a), 0.57 * math.sin(a)])
        out = 0.46 * math.cos((u - 0.5) * math.pi) ** 0.55 * v
        q = r0 * (1 + out / 0.60)
        return (q[0], q[1], 0.02 - 0.16 * v * v - 0.05 * (abs(u - 0.5) * 2) ** 2)

    o = p.grid("visor", visor, 40, 10, m, closed_u=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.03
    p.rig.append((o, Vector(at)))
    d, f = p.uv(24, 14)
    rigged(p, "button", d * np.array([0.05, 0.05, 0.03]), f, w, (0, 0.03, 2.11))


def crown(p):
    m = gold(p)
    at = (0, 0.0, 1.80)
    n, tips = 120, 6

    def fn(u, v):
        a = TAU * u
        up = 0.16 + 0.17 * (0.5 + 0.5 * math.cos(tips * (a + math.pi / 2))) ** 0.8
        r = 0.43 + 0.035 * v
        return (r * math.cos(a), r * 0.95 * math.sin(a), up * v)

    o = p.grid("crown", fn, n, 8, m)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.035
    p.rig.append((o, Vector(at)))
    d, f = p.uv(20, 12)
    jewel = p.mat("jewel", oklch(0.62, 0.20, 12), 0.15, coat=1)
    for i in range(tips):
        a = TAU * i / tips - math.pi / 2
        rigged(p, "pearl", d * 0.045 + np.array([0.465 * math.cos(a), 0.442 * math.sin(a), 0.345]), f, m, at)
        b = a + TAU / tips / 2
        rigged(p, "jewel", d * 0.040 + np.array([0.475 * math.cos(b), 0.452 * math.sin(b), 0.09]), f, jewel, at)


def bandana(p):
    m = p.mat("band", oklch(0.57, 0.20, 25), 0.85, sheen=0.4, bump=0.3)
    dot = p.mat("dot", WHITE, 0.8)
    band(p, m, (0, 0, 0.96), R=(0.86, 0.77), r=(0.055, 0.075), name="scarf")
    y = front_y(0, 0.75)

    def flap(u, v):
        w = (1 - v) * 0.56
        x = (u - 0.5) * 2 * w
        return (x, y - 0.17 - 0.03 * math.sin(v * math.pi) + 0.34 * abs(x) ** 2.2, 0.98 - 0.52 * v)

    o = p.grid("flap", flap, 24, 14, m, closed_u=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.03
    p.rig.append((o, Vector((0, 0, 0))))


def cape(p):
    m = p.mat("cape", oklch(0.55, 0.21, 25), 0.75, sheen=0.5, bump=0.15)

    def fn(u, v):
        a = math.pi * (0.5 + (u - 0.5) * (0.98 + 0.34 * v))
        r = 0.84 + 0.42 * v + 0.035 * math.sin(u * 34) * v
        return (r * math.cos(a) * 1.02, 0.10 + r * math.sin(a) * 0.72, 1.02 - 0.96 * v)

    o = p.grid("cape", fn, 90, 22, m, closed_u=False)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.025
    p.rig.append((o, Vector((0, 0, 0))))
    band(p, m, (0, 0, 0.98), R=(0.86, 0.77), r=(0.05, 0.06), name="collar")


@dataclass(frozen=True)
class Character:
    colour: str
    dress: Callable[[Plush], None] = lambda p: None
    # What the key hangs from, where the outfit has nothing for it to hang from already.
    ribbon: tuple[float, float, float] | None = None
    # Where the key hangs. Dopaminita has none: her guardians hold the keys.
    key: tuple[float, float, float] | None = (0, -0.875, 0.63)
    # Something worn on the head: it flattens the fur under it.
    hatted: bool = False
    ears: bool = True
    belly: str = "oval"
    distance: float = 6.5
    face: tuple[float, float, float] = (0.20, 0.17, 0.60)


CHARACTERS = {
    "dopaminita": Character("bubblegum", antennas, key=None, ears=False, distance=6.9, belly="ring", face=(0.16, 0.05, 0.68)),
    "bruna": Character("moss", beanie, hatted=True, ribbon=(0.50, 0.14, 38)),
    "nil": Character("sky", headphones, ribbon=(0.97, 0.004, 90)),
    "mar": Character("lemon", flower, ribbon=(0.72, 0.17, 45)),
    "roc": Character("coral", crown, ribbon=(0.45, 0.13, 290)),
    "lua": Character("lilac", bow, ribbon=(0.60, 0.20, 12)),
    "teo": Character("tangerine", cap, hatted=True, ribbon=(0.50, 0.13, 262)),
    "blai": Character("snow", bandana, key=(0, -0.985, 0.70)),
    "zoe": Character("mint", cape, key=(0, -0.875, 0.74)),
}


def make(who, density, res, samples, threads):
    """`who`, dressed."""
    c = CHARACTERS[who]
    plush.HATTED[0] = c.hatted
    plush.BELLY[0] = c.belly
    if not c.ears:
        plush.PARTS.pop("earL", None)
        plush.PARTS.pop("earR", None)
    p = Plush(c.colour, "none", density, res, samples, threads)
    p.frame_cam((0, 0, 1.30), c.distance)
    c.dress(p)
    p.pendant = []
    if c.key:
        pendant(p, oklch(*c.ribbon) if c.ribbon else None, c.key)
    return p
