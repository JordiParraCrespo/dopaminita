"""How a character moves in each mood: springs between a few poses, so it settles as a toy would.

Twelve pictures a second, like a stop-motion film: it suits a plush, and it halves every file.
"""

import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

from plush import REST, TAU

FPS = 12
LENGTH = dict(idle=48, guard=48, asleep=48, ask=36, wait=48, open=36, give=36, no=36)
HANGING = (0.15, 0, 0)
HOLDING = (0.02, 1.0, 0)


def spring(keys, n, f=2.4, z=0.62):
    """A loop through `keys` [(seconds, target)], followed by a spring of `f` Hz damped by `z`."""
    keys = sorted(keys)
    sub = 40
    dt = 1 / (FPS * sub)
    w = TAU * f
    x = np.array(keys[-1][1], float)
    v = x * 0
    out = []
    for lap in range(3):
        for i in range(n):
            if lap == 2:
                out.append(x.copy())
            for j in range(sub):
                t = (i + j / sub) / FPS
                past = [k for k in keys if k[0] <= t]
                goal = np.array((past or [keys[-1]])[-1][1], float)
                v = v + (w * w * (goal - x) - 2 * z * w * v) * dt
                x = x + v * dt
    return out


def blinks(times, n, closed=()):
    """How open the eyes are: blinking at `times`, shut through each span of `closed`."""
    o = np.ones(n)
    for i in range(n):
        t = i / FPS
        for b in times:
            if abs(t - b) < 0.5 / FPS:
                o[i] = 0.08
            elif abs(t - b) < 1.5 / FPS:
                o[i] = min(o[i], 0.55)
        for a, b in closed:
            if a <= t <= b:
                o[i] = 0.09
    return o


def value(v):
    return float(v) if v.ndim == 0 else tuple(v)


def _channels(m):
    """What moves by springs in mood `m`, when it blinks and when its eyes are shut."""
    if m in ("idle", "guard"):
        return (
            dict(
                yaw=([(0, 0), (0.5, 0.32), (1.75, -0.30), (3.0, 0)], 1.5, 0.75),
                roll=([(0, 0), (0.5, 0.05), (1.75, -0.08), (3.0, 0)], 1.4, 0.6),
                look=([(0, (0, 0)), (0.42, (0.026, 0.006)), (1.65, (-0.026, 0.004)), (2.9, (0, 0))], 5, 0.95),
                smile=([(0, 1.1), (2.95, 1.8), (3.7, 1.1)], 3, 0.8),
            ),
            (0.5, 1.75, 3.0),
            (),
        )
    if m == "ask":
        return (
            dict(
                armL=([(0, (2.55, 0.1, 0)), (0.75, (2.9, 0.1, 0)), (1.5, (2.55, 0.1, 0)), (2.25, (2.9, 0.1, 0))], 2.6, 0.45),
                roll=([(0, 0.03), (0.75, 0.10), (1.5, 0.03), (2.25, 0.10)], 1.6, 0.5),
                smile=([(0, 1.5), (1.5, 1.9)], 3, 0.8),
                mw=([(0, 0.082)], 3, 0.8),
                sq=([(0, 1), (0.05, 0.95), (0.2, 1.04), (0.42, 1), (0.5, 0.95), (0.65, 1.04), (0.85, 1)], 3.0, 0.6),
            ),
            (1.25, 2.4),
            (),
        )
    if m == "wait":
        return (
            dict(
                pitch=([(0, 0.15), (2.0, -0.02), (3.0, 0.15)], 1.7, 0.6),
                yaw=([(0, 0.0), (2.0, 0.20), (3.0, 0.0)], 1.5, 0.7),
                roll=([(0, 0.02), (2.0, -0.08), (3.0, 0.02)], 1.5, 0.6),
                look=([(0, (0, -0.034)), (0.9, (0.012, -0.034)), (1.95, (0.024, 0.026)), (2.95, (0, -0.034))], 5, 0.95),
                smile=([(0, 0.7), (2.0, 0.2), (3.0, 1.1)], 3, 0.8),
                mw=([(0, 0.060), (2.0, 0.050), (3.0, 0.065)], 3, 0.8),
            ),
            (0.8, 2.0, 3.0),
            (),
        )
    if m in ("open", "give"):
        hop = [(0, 1), (0.05, 0.90), (0.25, 1.07), (0.55, 0.94), (0.75, 1), (1.5, 1), (1.55, 0.90), (1.75, 1.07), (2.05, 0.94), (2.25, 1)]
        return (
            dict(
                sq=(hop, 3.2, 0.55),
                roll=([(0, -0.05), (0.75, 0.07), (1.5, -0.05), (2.25, 0.07)], 1.7, 0.5),
                smile=([(0, 1.9)], 3, 0.8),
                mw=([(0, 0.095)], 3, 0.8),
            ),
            (),
            ((0.25, 1.1), (1.75, 2.6)) if m == "open" else ((0.3, 1.3),),
        )
    if m == "no":
        return (
            dict(
                yaw=([(0, 0.0), (0.25, 0.30), (0.62, -0.30), (1.0, 0.24), (1.35, 0.0)], 2.4, 0.75),
                roll=([(0, -0.10), (1.35, -0.13)], 1.4, 0.7),
                smile=([(0, 0.5)], 3, 0.8),
                mw=([(0, 0.052)], 3, 0.8),
            ),
            (2.2,),
            ((0.15, 1.3),),
        )
    return {}, (), ()


def _extra(m, q, t, u):
    """What a mood adds to its springs: hands, hops, breathing."""
    wave = 0.05 * math.sin(TAU * 2 * u)
    if m == "idle":
        q["armL"] = q["armR"] = (HANGING[0] + wave, 0, 0)
    elif m == "guard":
        q["armL"] = q["armR"] = (0.02, 1.0 + 0.4 * wave, 0)
    elif m == "ask":
        q["armL"] = (q["armL"][0] + 0.16 * math.sin(TAU * 6 * u), q["armL"][1], 0)
        q["armR"] = (HANGING[0] + 0.1, 0, 0)
        for start in (0.12, 0.57):
            v = (t - start) / 0.32
            if 0 < v < 1:
                q["up"] += 0.10 * 4 * v * (1 - v)
    elif m == "wait":
        q["armL"] = q["armR"] = HOLDING
    elif m in ("open", "give"):
        q["armR"] = (2.45 + 0.10 * math.sin(TAU * 4 * u), 0.15, 0)
        q["armL"] = (1.35 + 0.25 * math.sin(TAU * 4 * u), 0.1, 0) if m == "open" else (0.35 + wave, 0.1, 0)
        for start in (0.20, 1.70):
            v = (t - start) / 0.42
            if 0 < v < 1:
                q["up"] += 0.13 * 4 * v * (1 - v)
    elif m == "no":
        q["armL"] = (0.05, 1.25, 0)
        q["armR"] = (0.05, 1.25, 0)
    elif m == "asleep":
        b = 0.5 - 0.5 * math.cos(TAU * u)
        q.update(
            sq=0.945 + 0.045 * b,
            pitch=0.20 - 0.05 * b,
            roll=0.10 + 0.02 * b,
            yaw=0.1,
            lids=(0.09, 0.09),
            lash=0.04,
            smile=0.8,
            mw=0.044 + 0.006 * b,
            armL=(0.05, 0.25, 0),
            armR=(0.05, 0.25, 0),
        )


def frames(m):
    """The pose of each picture of mood `m`, each with how far the antennas swing behind the head."""
    n = LENGTH[m]
    channels, blink, shut = _channels(m)
    tracks = {k: spring(v[0], n, *v[1:]) for k, v in channels.items()}
    lids = blinks(blink, n, shut)
    out = []
    for i in range(n):
        q = dict(REST, **{k: value(v[i]) for k, v in tracks.items()})
        if m != "asleep":
            q["sq"] *= 1 + 0.010 * math.sin(TAU * 2 * i / n)
        q["lids"] = (lids[i], lids[i])
        _extra(m, q, i / FPS, i / n)
        out.append(q)
    for i, q in enumerate(out):
        before, after = out[i - 2], out[i - 1]
        q["swing"] = (
            0.9 * (after["roll"] - before["roll"]) * 4 + 0.5 * (after["yaw"] - before["yaw"]) + 0.05 * math.sin(TAU * 3 * i / n),
            1.6 * (after["up"] - before["up"]) + 1.2 * (after["sq"] - before["sq"]),
        )
    return out


def hand(p, side, q):
    """Where the end of an arm is, and how it is turned."""
    up, fw, _ = q["arm" + side]
    sg = -1 if side == "L" else 1
    at = p.deform(p.rot_arm(np.array([[0, -0.02, -0.52]]), side, q), q)[0]
    turn = Matrix.Rotation(-sg * up, 4, "Y") @ Matrix.Rotation(-fw, 4, "X")
    return Matrix.Translation(at) @ turn


GLOW = dict(guard=0.5, idle=0.5, wait=0.45, asleep=0.02, open=1.5, ask=0.6, no=0.25)


def move(p, m, new, rest, q, i):
    """Moves the antennas, and what the mood put around the character, on picture `i`."""
    u = i / LENGTH[m]
    for side, base, whole, light in getattr(p, "antennas", ()):
        droop = 0.95 if m == "asleep" else 0.0
        ease = Matrix.Rotation(side * droop - q["swing"][0], 4, "Y") @ Matrix.Rotation(-q["swing"][1] + 0.25 * (droop > 0), 4, "X")
        for o in whole:
            o.matrix_world = p.frame(base, q) @ ease
        pulse = 0.5 + 0.5 * math.sin(TAU * (3 * u + (0.25 if side > 0 else -0.25)))
        light.default_value = GLOW[m] + (1.3 * pulse if m == "ask" else 0.25 * pulse if m != "asleep" else 0)
    if m in ("open", "give"):
        for o in p.pendant:
            o.hide_render = True
        grip = hand(p, "R", q)
        if m == "give":
            # Nearly upright: leaning with the arm, its teeth were out of the picture.
            at = Matrix.Translation(grip.to_translation())
            grip = at @ Matrix.Rotation(-0.55, 4, "Y") @ at.inverted() @ grip
        for o in new:
            if o.name.startswith("raised"):
                o.matrix_world = grip @ Matrix.Rotation(math.pi, 4, "X") @ Matrix.Translation((0, 0.02, 0.10)) @ Matrix.Rotation(0.15 * math.sin(TAU * 2 * u), 4, "Z")
    if m == "open":
        for k, o in enumerate(o for o in new if o.name.startswith("cf")):
            at = rest[o.name].to_translation()
            w = (u + k * 0.137) % 1
            fade = min(1, w / 0.10) * min(1, (1 - w) / 0.18)
            o.matrix_world = (
                Matrix.Translation((at.x + 0.06 * math.sin(TAU * (w + k)), at.y, 2.95 - 2.6 * w))
                @ Matrix.Rotation(TAU * (2 * w + k / 7), 4, Vector((1, k % 3 - 1, 0.5)).normalized())
                @ Matrix.Scale(max(0.001, fade), 4)
            )
    if m == "asleep":
        letters = [o for o in new if o.type == "FONT"]
        for k, o in enumerate(letters):
            w = (u + k / len(letters)) % 1
            size = min(1, w / 0.2) * min(1, (1 - w) / 0.25) * (0.5 + 0.6 * w)
            o.matrix_world = (
                Matrix.Translation((0.80 + 0.40 * w + 0.05 * math.sin(TAU * w * 1.5), -0.3, 1.80 + 0.75 * w))
                @ rest[o.name].to_3x3().to_4x4()
                @ Matrix.Scale(max(0.001, size), 4)
            )
