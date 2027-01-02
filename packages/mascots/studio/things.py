"""Renders what the landing page shows beside people's words: the jar the apps are shut in, the key, and things to do instead.

    python things.py jar --size 360 --samples 24 --out /tmp/look   # to check a change
    python things.py ball mug telephone pot --ship                 # into the landing
    python things.py key --size 1200 --ship
    python things.py jar --size 1600 --samples 110 --ship

The jar holds the marks of the services as the apps draw them, which
`node marks.mjs` writes first, into `.frames/tiles`.
"""

import argparse
import math
from pathlib import Path

import bpy  # first: the two below come with it
import bmesh
import numpy as np
from mathutils import Euler, Vector
from PIL import Image, ImageFilter

from characters import key_shape, tube
from plush import TAU, oklch

WORK = Path(__file__).parent / ".frames"
LANDING = Path(__file__).parents[3] / "apps/landing/src/assets/things"


def material(name, colour, rough=0.3, metal=0.0, coat=0.4, glass=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes["Principled BSDF"].inputs
    n["Base Color"].default_value = (*colour[:3], 1)
    n["Roughness"].default_value = rough
    n["Metallic"].default_value = metal
    n["Coat Weight"].default_value = coat
    n["Coat Roughness"].default_value = 0.08
    n["Transmission Weight"].default_value = glass
    n["IOR"].default_value = 1.45
    return m


def gold():
    return material("gold", oklch(0.86, 0.155, 82), 0.2, metal=0.5, coat=0.7)


def solid(name, v, f, m, smooth=True):
    d = bpy.data.meshes.new(name)
    d.from_pydata([tuple(map(float, q)) for q in v], [], [tuple(q) for q in f])
    d.materials.append(m)
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    b = bmesh.new()
    b.from_mesh(d)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(d)
    b.free()
    for p in d.polygons:
        p.use_smooth = smooth
    return o


def bevel(o, width, segments=5):
    k = o.modifiers.new("b", "BEVEL")
    k.width, k.segments = width, segments
    k.harden_normals = True
    return o


def rounded(points, r=0.03, steps=6):
    """`points` joined up, with every corner between two ends turned into an arc."""
    points = [np.array(p, float) for p in points]
    out = [points[0]]
    for a, b, c in zip(points, points[1:], points[2:]):
        d, e = (a - b), (c - b)
        q = min(r, np.linalg.norm(d) / 2, np.linalg.norm(e) / 2)
        s, t = b + d / np.linalg.norm(d) * q, b + e / np.linalg.norm(e) * q
        out += [(1 - u) ** 2 * s + 2 * u * (1 - u) * b + u**2 * t for u in np.linspace(0, 1, steps)]
    return out + [points[-1]]


def turned(name, profile, m, n=128):
    """What a lathe makes of `profile`, (distance from the middle, height)."""
    k = len(profile)
    v = [(max(r, 1e-4) * math.cos(TAU * i / n), max(r, 1e-4) * math.sin(TAU * i / n), z) for i in range(n) for r, z in profile]
    f = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(n) for j in range(k - 1)]
    return solid(name, v, f, m)


def group(things, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    e = bpy.data.objects.new("group", None)
    bpy.context.scene.collection.objects.link(e)
    for o in things:
        o.parent = e
    e.location, e.rotation_euler, e.scale = at, turn, (size,) * 3
    return e


def plate(w, h, r, d, m, name="plate", n=12):
    """A tile with round corners, standing up and facing the camera, its edges softened."""
    ring = [
        (sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a))
        for sx, sz, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi))
        for a in np.linspace(a0, a0 + math.pi / 2, n)
    ]
    k = len(ring)
    v = [(x, y, z) for y in (-d / 2, d / 2) for x, z in ring]
    f = [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    return bevel(solid(name, v, f, m), d * 0.3)


def tile(service, size, at, turn):
    m = material(service, (1, 1, 1), 0.32, coat=0.5)
    t = m.node_tree
    picture = t.nodes.new("ShaderNodeTexImage")
    picture.image = bpy.data.images.load(str(WORK / "tiles" / f"{service}.png"))
    picture.extension = "EXTEND"
    where = t.nodes.new("ShaderNodeTexCoord")
    place = t.nodes.new("ShaderNodeMapping")
    place.inputs["Rotation"].default_value = (-math.pi / 2, 0, 0)
    place.inputs["Location"].default_value = (0.5, 0.5, 0)
    place.inputs["Scale"].default_value = (1 / size, 1 / size, 1 / size)
    t.links.new(where.outputs["Object"], place.inputs["Vector"])
    t.links.new(place.outputs["Vector"], picture.inputs["Vector"])
    t.links.new(picture.outputs["Color"], t.nodes["Principled BSDF"].inputs["Base Color"])
    o = plate(size, size, size * 0.27, size * 0.2, m, service)
    o.location, o.rotation_euler = at, turn
    return o


def padlock(at, size, turn=(0, 0, 0)):
    body = plate(0.60, 0.50, 0.13, 0.26, gold(), "lock")
    steel = material("steel", oklch(0.92, 0.006, 250), 0.14, metal=0.9)
    arc = [(-0.175, 0, 0.18)] + [(-0.175 * math.cos(math.pi * i / 40), 0, 0.36 + 0.175 * math.sin(math.pi * i / 40)) for i in range(41)] + [(0.175, 0, 0.18)]
    shackle = solid("shackle", *tube(arc, 0.045, 24), steel)
    dark = material("hole", oklch(0.22, 0.03, 60), 0.5, coat=0)
    hole = turned("hole", [(0, 0), (0.06, 0), (0.06, 0.02), (0, 0.02)], dark)
    hole.location, hole.rotation_euler = (0, -0.125, 0.045), (math.pi / 2, 0, 0)
    slot = solid("slot", [(-0.026, -0.1345, 0.03), (0.026, -0.1345, 0.03), (0.042, -0.1345, -0.11), (-0.042, -0.1345, -0.11)], [(0, 1, 2, 3)], dark)
    return group([body, shackle, hole, slot], at, turn, size)


def jar():
    glass = material("glass", oklch(0.985, 0.006, 230), 0.0, coat=0, glass=1.0)
    R, H, t = 1.0, 1.95, 0.05
    outside = rounded([(0, 0), (R, 0), (R, H), (0.80, H + 0.22), (0.80, H + 0.42)], 0.2, 12)
    inside = rounded([(0.80 - t, H + 0.42), (0.80 - t, H + 0.20), (R - t, H - 0.03), (R - t, 0.09), (0, 0.09)], 0.16, 12)
    turned("jar", outside + inside, glass, 160)
    lid = material("lid", oklch(0.93, 0.008, 80), 0.28, metal=0.15)
    turned("lid", rounded([(0, H + 0.66), (0.90, H + 0.66), (0.90, H + 0.30), (0.84, H + 0.30), (0.84, H + 0.44), (0, H + 0.44)], 0.06, 8), lid, 160)
    band = gold()
    turned("band", rounded([(0.905, H + 0.34), (0.93, H + 0.34), (0.93, H + 0.44), (0.905, H + 0.44)], 0.02), band, 160)
    solid("hasp", *tube([(0, -0.90, H + 0.40), (0, -0.99, H + 0.40), (0, -1.04, H + 0.33), (0, -1.04, H + 0.24)], 0.035, 20), band)
    padlock((0, -1.07, H - 0.14), 0.80, (0, 0, 0.1))
    for service, x, y, z, rx, ry, rz in (
        ("youtube", -0.47, -0.06, 0.40, -0.10, -0.24, 0.25),
        ("instagram", 0.10, -0.42, 0.40, -0.16, 0.13, -0.10),
        ("facebook", 0.60, 0.02, 0.44, -0.06, 0.34, -0.35),
        ("snapchat", 0.10, 0.34, 0.50, 0.1, -0.5, 0.2),
        ("x", -0.40, -0.26, 0.96, -0.12, 0.22, 0.15),
        ("tiktok", 0.26, -0.34, 0.98, -0.10, -0.17, -0.12),
        ("linkedin", 0.62, 0.24, 0.98, 0, 0.3, -0.4),
        ("twitch", -0.10, 0.40, 1.10, 0, 0.3, 0.1),
        ("reddit", -0.18, -0.10, 1.50, -0.12, -0.28, 0.1),
        ("netflix", 0.44, 0.08, 1.50, -0.05, 0.42, -0.25),
        ("pinterest", -0.60, 0.22, 1.46, 0, -0.5, 0.35),
    ):
        tile(service, 0.60, (x, y, z), (rx, ry, rz))
    return (0, 0, 1.30), 3.15


def key():
    parts = []
    for v, f in key_shape(4.0):
        o = bevel(solid("key", v, f, gold()), 0.03)
        for s in o.data.polygons:
            s.use_smooth = True
        parts.append(o)
    group(parts, (0, 0, 0), (0.15, 0.62, -0.35))
    return (-0.10, 0, -0.2), 2.45


def ball():
    """A football: twenty hexagons and twelve pentagons, each a panel of its own."""
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=1, radius=1)
    bmesh.ops.bevel(b, geom=b.verts[:], offset=100 / 3, offset_type="PERCENT", affect="VERTICES", segments=1)
    white = material("white", oklch(0.97, 0.004, 90), 0.34)
    black = material("black", oklch(0.24, 0.01, 270), 0.34)
    panels = []
    for face in b.faces:
        corners = [np.array(q.co) for q in face.verts]
        middle = sum(corners) / len(corners)
        corners = [middle + (c - middle) * 0.985 for c in corners]
        v, f, n = [], [], 8
        for a, c in zip(corners, corners[1:] + corners[:1]):
            start, at = len(v), {}
            for i in range(n + 1):
                for j in range(i + 1):
                    at[i, j] = start + len(at)
                    v.append(middle + (a - middle) * (i - j) / n + (c - middle) * j / n)
            f += [(at[i, j], at[i + 1, j], at[i + 1, j + 1]) for i in range(n) for j in range(i + 1)]
            f += [(at[i, j], at[i + 1, j + 1], at[i, j + 1]) for i in range(n) for j in range(i)]
        o = solid("panel", [q / np.linalg.norm(q) for q in v], f, white if len(corners) == 6 else black)
        d = bmesh.new()
        d.from_mesh(o.data)
        bmesh.ops.remove_doubles(d, verts=d.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(d, faces=d.faces)
        if sum(x.normal.dot(x.calc_center_median()) for x in d.faces) < 0:
            bmesh.ops.reverse_faces(d, faces=d.faces)
        d.to_mesh(o.data)
        k = o.modifiers.new("s", "SOLIDIFY")
        k.thickness, k.offset = 0.08, -1
        bevel(o, 0.022, 4)
        panels.append(o)
    solid("inside", *sphere(0.955), black)
    group(panels, turn=(0.35, 0.2, 0.3))
    return (0, 0, 0), 2.3


def sphere(r, n=48, m=24):
    v = [(r * math.sin(math.pi * j / m) * math.cos(TAU * i / n), r * math.sin(math.pi * j / m) * math.sin(TAU * i / n), r * math.cos(math.pi * j / m)) for i in range(n) for j in range(m + 1)]
    f = [(i * (m + 1) + j, ((i + 1) % n) * (m + 1) + j, ((i + 1) % n) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]
    return v, f


def mug():
    glaze = material("glaze", oklch(0.62, 0.19, 258), 0.22, coat=0.8)
    cream = material("cream", oklch(0.96, 0.012, 85), 0.3)
    cup = turned("cup", rounded([(0, 0), (0.72, 0), (0.80, 1.5), (0.73, 1.5), (0.66, 0.1), (0, 0.1)], 0.12, 10), glaze)
    handle = solid("handle", *tube([(0.74 + 0.46 * math.sin(a), 0, 0.78 + 0.42 * math.cos(a)) for a in np.linspace(0.02, math.pi - 0.02, 40)], 0.095, 24), glaze)
    coffee = turned("coffee", [(0, 1.30), (0.725, 1.30)], material("coffee", oklch(0.40, 0.07, 55), 0.25))
    foam = turned("foam", rounded([(0, 1.335), (0.50, 1.335), (0.56, 1.30)], 0.04), cream)
    foam.location = (-0.03, 0.02, 0)
    group([cup, handle, coffee, foam], turn=(0.42, 0.10, -0.45))
    return (0.18, 0, 0.72), 2.55


def telephone():
    """The handset of a phone that only calls."""
    red = material("red", oklch(0.66, 0.20, 356), 0.22, coat=0.8)
    dark = material("dark", oklch(0.27, 0.02, 350), 0.4)
    arc = [(1.02 * math.sin(a), 0, 1.02 * math.cos(a) * 0.62) for a in np.linspace(-1.25, 1.25, 60)]
    parts = [solid("grip", *tube(arc, 0.185, 32), red)]
    for side in (-1, 1):
        cup = turned("cup", rounded([(0, 0.22), (0.30, 0.20), (0.41, -0.10), (0.41, -0.24), (0, -0.24)], 0.09, 8), red)
        face = turned("face", rounded([(0, -0.262), (0.31, -0.262), (0.33, -0.23)], 0.02), dark)
        parts.append(group([cup, face], (side * 0.95, 0, 0.10), (0, side * 0.16, 0)))
    group(parts, turn=(-0.45, -0.60, 0.35))
    return (0, 0, 0.15), 2.75


def pot():
    enamel = material("enamel", oklch(0.70, 0.18, 48), 0.2, coat=0.8)
    steel = material("steel", oklch(0.92, 0.006, 250), 0.16, metal=0.9)
    parts = [
        turned("body", rounded([(0, 0), (0.92, 0), (1.0, 0.95), (0.93, 0.95), (0.86, 0.08), (0, 0.08)], 0.16, 12), enamel),
        turned("rim", rounded([(0.95, 0.94), (1.035, 0.94), (1.035, 1.0), (0.95, 1.0)], 0.02), steel),
        turned("lid", rounded([(0, 1.30), (0.55, 1.24), (0.98, 1.0), (0.90, 0.99), (0, 1.1)], 0.08, 10), enamel),
        turned("stem", [(0.07, 1.25), (0.07, 1.42)], steel),
        turned("knob", rounded([(0, 1.40), (0.17, 1.40), (0.19, 1.52), (0, 1.54)], 0.05), steel),
    ]
    for side in (-1, 1):
        path = [(side * (0.94 + 0.27 * math.sin(a)), 0.27 * math.cos(a) * 1.1, 0.74) for a in np.linspace(0, math.pi, 30)]
        parts.append(solid("ear", *tube(path, 0.065, 20), enamel))
    group(parts, turn=(0.28, 0.06, 0.35))
    return (0, 0, 0.66), 2.75


THINGS = {"jar": jar, "key": key, "ball": ball, "mug": mug, "telephone": telephone, "pot": pot}


def light(at, size, energy, towards, colour=(1, 1, 1)):
    l = bpy.data.lights.new("a", "AREA")
    l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", *size, energy, colour
    o = bpy.data.objects.new("a", l)
    o.location = at
    o.rotation_euler = (Vector(towards) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def render(what, size, samples, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    middle, span = THINGS[what]()
    s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.55, 0.57, 0.62, 1)
    s.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.7
    light((-3.5, -4, 4.5), (2.5, 3.5), 380, middle, (1, 0.97, 0.93))
    light((4.5, -2, 2.5), (0.9, 4), 170, middle, (0.93, 0.96, 1))
    light((0.5, 4, 4), (4, 1.5), 260, middle)
    c = bpy.data.cameras.new("c")
    c.type, c.lens = "PERSP", 85
    o = bpy.data.objects.new("c", c)
    far = span * 85 / 36 * 1.04
    o.location = Vector(middle) + Vector((0, -far * math.cos(0.11), far * math.sin(0.11)))
    o.rotation_euler = Euler((math.pi / 2 - 0.11, 0, 0))
    s.collection.objects.link(o)
    s.camera = o
    s.render.engine = "CYCLES"
    y = s.cycles
    y.samples, y.use_denoising, y.denoiser = samples, True, "OPENIMAGEDENOISE"
    y.max_bounces, y.transmission_bounces, y.transparent_max_bounces = 14, 14, 14
    y.film_transparent_glass = True
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = size
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.render.filepath = str(out / f"{what}.png")
    bpy.ops.render.render(write_still=True)


def ship(what, out):
    """Cut to what there is to see. Glass comes out with grain in how clear it is, which nothing else takes away."""
    picture = Image.open(out / f"{what}.png")
    if what == "jar":
        clear = picture.getchannel("A")
        solid_parts = clear.point(lambda a: 255 if a > 250 else 0).filter(ImageFilter.MinFilter(3))
        smooth = clear.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
        picture.putalpha(Image.composite(clear, smooth, solid_parts))
    picture = picture.crop(picture.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
    picture.thumbnail((1400, 1400) if what == "jar" else (800, 800), Image.LANCZOS)
    LANDING.mkdir(parents=True, exist_ok=True)
    picture.save(LANDING / f"{what}.webp", quality=90, method=6)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("what", choices=THINGS, nargs="+")
    parser.add_argument("--size", type=int, default=900)
    parser.add_argument("--samples", type=int, default=64)
    parser.add_argument("--out", type=Path, default=WORK / "things")
    parser.add_argument("--ship", action="store_true", help="put it in the landing as well")
    a = parser.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    for what in a.what:
        render(what, a.size, a.samples, a.out)
        if a.ship:
            ship(what, a.out)


if __name__ == "__main__":
    main()
