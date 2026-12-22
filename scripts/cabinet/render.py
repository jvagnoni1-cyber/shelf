"""Renders the shelf page's cabinets (public/cabinets/*.webp) with Blender.

  uv venv bl && uv pip install --python bl/bin/python bpy
  bl/bin/python scripts/cabinet/render.py OUT_DIR [theme ...] [--size wide|phone] [--draft]

Each style is modelled once and rendered twice, light on and light off, from
the same camera, so the page can fade between the two. 1 Blender unit is 100
CSS pixels; the front face of the case fills the picture exactly. The numbers
in SIZES are repeated in globals.css (--cab-*): change both together.
"""
import math, sys
import bpy
import numpy as np

SIZES = {  # width, height, side frame, top rail, plank, camera distance
    "wide": (8.60, 4.04, 0.18, 0.24, 0.32, 13.0),
    "phone": (3.62, 3.60, 0.11, 0.18, 0.26, 9.0),
}
DEPTH = 1.25


def srgb(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92 for c in v) + (1,)


class Mat:
    """Small helper over a Principled shader's node tree."""
    def __init__(self, name, colour="#808080", rough=.5, metal=0.0, coat=0.0, spec=.5):
        self.m = bpy.data.materials.new(name)
        try: self.m.use_nodes = True
        except Exception: pass
        self.t = self.m.node_tree
        self.b = next(n for n in self.t.nodes if n.type == "BSDF_PRINCIPLED")
        self.set("Base Color", srgb(colour)); self.set("Roughness", rough); self.set("Metallic", metal)
        self.set("Coat Weight", coat); self.set("Coat Roughness", .12); self.set("Specular IOR Level", spec)
    def set(self, key, value): self.b.inputs[key].default_value = value
    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        return n
    def link(self, a, b): self.t.links.new(a, b)
    def ramp(self, source, stops):
        r = self.node("ShaderNodeValToRGB"); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = srgb(c)
        self.link(source, r.inputs[0]); return r
    def bump(self, source, strength, distance=.01):
        b = self.node("ShaderNodeBump"); b.inputs["Strength"].default_value = strength; b.inputs["Distance"].default_value = distance
        self.link(source, b.inputs["Height"]); self.link(b.outputs[0], self.b.inputs["Normal"])


def wood(name, stops, axis, rough=.38, coat=.35, seed=0.0, scale=1.0):
    """Long grain along `axis`: stretched noise for the figure, finer noise for pores."""
    m = Mat(name, rough=rough, coat=coat)
    co = m.node("ShaderNodeTexCoord"); mp = m.node("ShaderNodeMapping")
    s = [7 * scale] * 3; s["xyz".index(axis)] = .55 * scale
    mp.inputs["Scale"].default_value = s; mp.inputs["Location"].default_value = (seed, seed * 1.7, seed * .6)
    m.link(co.outputs["Object"], mp.inputs[0])
    big = m.node("ShaderNodeTexNoise"); big.inputs["Scale"].default_value = 1.1; big.inputs["Detail"].default_value = 7; big.inputs["Roughness"].default_value = .62; big.inputs["Distortion"].default_value = .9
    m.link(mp.outputs[0], big.inputs["Vector"])
    # Rings: the figure folded over itself, as in a flat-sawn board.
    fold = m.node("ShaderNodeMath", operation="MULTIPLY"); fold.inputs[1].default_value = 5.0; m.link(big.outputs[0], fold.inputs[0])
    ping = m.node("ShaderNodeMath", operation="PINGPONG"); ping.inputs[1].default_value = 1.0; m.link(fold.outputs[0], ping.inputs[0])
    pores_map = m.node("ShaderNodeMapping"); p = [46 * scale] * 3; p["xyz".index(axis)] = 1.3 * scale; pores_map.inputs["Scale"].default_value = p
    m.link(co.outputs["Object"], pores_map.inputs[0])
    pores = m.node("ShaderNodeTexNoise"); pores.inputs["Scale"].default_value = 1.6; pores.inputs["Detail"].default_value = 4; m.link(pores_map.outputs[0], pores.inputs["Vector"])
    mix = m.node("ShaderNodeMath", operation="MULTIPLY_ADD"); mix.inputs[1].default_value = .55; m.link(ping.outputs[0], mix.inputs[0])
    half = m.node("ShaderNodeMath", operation="MULTIPLY"); half.inputs[1].default_value = .5; m.link(pores.outputs[0], half.inputs[0]); m.link(half.outputs[0], mix.inputs[2])
    r = m.ramp(mix.outputs[0], stops); m.link(r.outputs[0], m.b.inputs["Base Color"])
    m.bump(pores.outputs[0], .12, .004)
    return m.m


def noise_wall(name, colour, rough, strength, scale):
    m = Mat(name, colour, rough)
    n = m.node("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 6
    co = m.node("ShaderNodeTexCoord"); m.link(co.outputs["Object"], n.inputs["Vector"]); m.bump(n.outputs[0], strength, .02)
    return m.m


def leather(name, colour):
    m = Mat(name, colour, .42, spec=.45)
    co = m.node("ShaderNodeTexCoord"); v = m.node("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 42; m.link(co.outputs["Object"], v.inputs["Vector"])
    m.bump(v.outputs["Distance"], .16, .006)
    return m.m


def emit(name, colour, strength):
    m = Mat(name, colour, .5); m.set("Emission Color", srgb(colour)); m.set("Emission Strength", strength); return m.m


def box(name, x0, x1, y0, y1, z0, z1, mat, bevel=.012):
    """x across, y depth (0 is the front, positive goes back), z up."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object
    o.name = name; o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3; b.limit_method = "ANGLE"
    o.data.materials.append(mat); return o


def tube(name, a, b, r, mat):
    a, b = np.array(a, float), np.array(b, float); d = b - a; length = float(np.linalg.norm(d))
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=length, location=tuple((a + b) / 2), vertices=24); o = bpy.context.object; o.name = name
    o.rotation_euler = (0, math.acos(d[2] / length), math.atan2(d[1], d[0])); o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o


def tufted(x0, x1, z0, z1, y, mat, button, size):
    """Diamond-buttoned leather as real geometry, so light rakes across it."""
    nx, nz = int((x1 - x0) / .012), int((z1 - z0) / .012)
    X, Z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); cz = (z0 + z1) / 2
    u, v = X / size + (Z - cz) / (size * 1.25), X / size - (Z - cz) / (size * 1.25)
    fu, fv = np.abs(u - np.round(u)), np.abs(v - np.round(v))  # 0 on a seam, .5 in the middle
    puff = (np.sin(np.pi * fu) * np.sin(np.pi * fv)) ** .5
    pull = np.exp(-(fu ** 2 + fv ** 2) / .012)
    Y = y - puff * .075 + pull * .05
    verts = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nx * nz).reshape(nz, nx)
    faces = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("tuft"); me.from_pydata(verts.tolist(), [], faces.tolist()); me.materials.append(mat)
    me.polygons.foreach_set("use_smooth", [True] * len(faces)); o = bpy.data.objects.new("tuft", me); bpy.context.collection.objects.link(o)
    for a in range(-40, 41):
        for b in range(-40, 41):
            bx, bz = (a + b) / 2 * size, cz + (a - b) / 2 * size * 1.25
            if x0 < bx < x1 and z0 < bz < z1:
                bpy.ops.mesh.primitive_uv_sphere_add(radius=.026, location=(bx, y + .005, bz), segments=16, ring_count=8)
                s = bpy.context.object; s.scale.y = .6; s.data.materials.append(button); bpy.ops.object.shade_smooth()


def spot(x, y, z, power, colour, angle, blend=.9, tilt=0.0, radius=.05):
    d = bpy.data.lights.new("s", "SPOT"); d.energy = power; d.color = srgb(colour)[:3]; d.spot_size = math.radians(angle); d.spot_blend = blend; d.shadow_soft_size = radius
    o = bpy.data.objects.new("s", d); o.location = (x, y, z); o.rotation_euler = (math.radians(tilt), 0, 0); bpy.context.collection.objects.link(o)


def area(loc, rot, sx, sy, power, colour):
    d = bpy.data.lights.new("a", "AREA"); d.shape = "RECTANGLE"; d.size = sx; d.size_y = sy; d.energy = power; d.color = srgb(colour)[:3]
    o = bpy.data.objects.new("a", d); o.location = loc; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return o


def downlights(xs, y, z, trim, lens, on, power, colour, angle, tilt):
    for x in xs:
        bpy.ops.mesh.primitive_torus_add(major_radius=.085, minor_radius=.014, location=(x, y, z - .006)); o = bpy.context.object; o.data.materials.append(trim); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(radius=.075, depth=.012, location=(x, y, z - .002)); bpy.context.object.data.materials.append(lens)
        if on: spot(x, y, z - .03, power, colour, angle, tilt=tilt)


def build(theme, size, on):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    W, H, side, top, plank, dist = SIZES[size]; L, R = -W / 2, W / 2; il, ir = L + side, R - side; floor, ceil = plank, H - top; wide = size == "wide"
    spread = [-2.75, -.92, .92, 2.75] if wide else [-.92, .92]
    world = bpy.data.worlds.new("w"); bpy.context.scene.world = world
    try: world.use_nodes = True
    except Exception: pass
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    ambient = {"den": ("#ffe2c0", .22), "gallery": ("#ffffff", .34), "noir": ("#dde4f5", .26), "neon": ("#a99dff", .10)}[theme]
    bg.inputs[0].default_value = srgb(ambient[0]); bg.inputs[1].default_value = ambient[1]

    if theme == "den":
        dark = [(.12, "#2a1109"), (.4, "#5a2a16"), (.62, "#7d4224"), (.9, "#a05c33")]
        across, up = wood("across", dark, "x", seed=3), wood("up", dark, "z", seed=8); inside = wood("inside", [(.1, "#200c07"), (.5, "#451f10"), (.9, "#6b371e")], "y", seed=5)
        gold = Mat("gold", "#d9ae55", .24, 1).m; back = leather("leather", "#53121a")
        tufted(il - .02, ir + .02, floor - .02, ceil + .02, DEPTH, back, gold, .62 if wide else .58)
        front = -.05
        box("crown", L, R, -.10, .5, H - top * .62, H, across, .03); box("rail", L, R, front, .03, ceil, H - top * .55, across, .015)
        tube("bead", (L, -.085, H - top * .62), (R, -.085, H - top * .62), .014, gold)
        tube("inlay", (il, front - .001, ceil + .012), (ir, front - .001, ceil + .012), .008, gold)
        for x in (il - .012, ir + .012): tube("inlay", (x, front, floor), (x, front, ceil + .012), .008, gold)
        box("plank", L, R, -.12, DEPTH + .1, 0, floor, across, .03)
        tube("edge", (L, -.122, floor - .035), (R, -.122, floor - .035), .01, gold); tube("edge", (L, -.122, .035), (R, -.122, .035), .008, gold)
        downlights(spread, .74, ceil, gold, emit("lens", "#ffd9a0", 14) if on else Mat("lens", "#d8cfc0", .3).m, on, 420, "#ffbe78", 112, 0)
        fill = ("#ffdcb4", 210)
    elif theme == "gallery":
        oak = [(.1, "#b08a5c"), (.45, "#cfac7c"), (.7, "#dfc296"), (.95, "#ecd6b2")]
        across, up = wood("across", oak, "x", .5, .08, 2), wood("up", oak, "z", .5, .08, 6); inside = wood("inside", oak, "y", .55, .05, 4)
        black = Mat("black", "#101010", .35).m; back = noise_wall("plaster", "#e9e6df", .9, .28, 5)
        box("back", L, R, DEPTH, DEPTH + .1, 0, H, back, 0); front = -.02
        box("rail", L, R, front, .03, ceil, H, across, .012); box("plank", L, R, front - .03, DEPTH + .1, 0, floor, across, .012)
        box("track", il + .3, ir - .3, .52, .58, ceil - .035, ceil + .01, black, .004)
        for x in spread:
            tube("can", (x, .55, ceil - .03), (x, .62, ceil - .21), .06, black)
            tube("lens", (x, .619, ceil - .205), (x, .621, ceil - .216), .05, emit("lens", "#fff2dc", 16) if on else Mat("lens", "#cfcac0", .3).m)
            if on: spot(x, .63, ceil - .24, 330, "#ffe3b8", 84, tilt=20)
        fill = ("#ffffff", 170)
    elif theme == "noir":
        lacquer = Mat("lacquer", "#141518", .2, coat=1); across = up = lacquer.m; inside = Mat("inside", "#1a1c22", .3, coat=.6).m
        chrome = Mat("chrome", "#dfe5ec", .12, 1).m; reed = Mat("reed", "#2b2c30", .4, coat=.4).m; front = -.03
        step = .105; n = int((ir - il) / step) + 1; step = (ir - il) / n
        for k in range(n): tube("reed", (il + step * (k + .5), DEPTH + .015, floor - .02), (il + step * (k + .5), DEPTH + .015, ceil + .02), step * .5, reed)
        box("back", L, R, DEPTH + .05, DEPTH + .1, 0, H, inside, 0)
        box("rail", L, R, front, .03, ceil, H, across, .02); box("plank", L, R, front - .05, DEPTH + .1, 0, floor, across, .02)
        for x in (il - .01, ir + .01): tube("trim", (x, front - .004, floor), (x, front - .004, ceil), .012, chrome)
        tube("trim", (il - .01, front - .004, ceil + .01), (ir + .01, front - .004, ceil + .01), .012, chrome); tube("trim", (L, front - .055, floor - .03), (R, front - .055, floor - .03), .012, chrome)
        box("led", il + .12, ir - .12, DEPTH - .2, DEPTH - .15, ceil - .02, ceil + .02, emit("led", "#e6edff", 9) if on else Mat("led", "#8d939e", .4).m, 0)
        if on: area((0, DEPTH - .2, ceil - .04), (math.radians(-6), 0, 0), ir - il - .3, .05, 90 if wide else 40, "#dfe7ff"); area((0, .12, ceil - .02), (0, 0, 0), ir - il - .3, .05, 40 if wide else 17, "#dfe8ff")
        fill = ("#eef1fa", 330)
    else:
        case = Mat("case", "#211d33", .34, coat=.5).m; across = up = case; inside = Mat("inside", "#1f1b2e", .4, coat=.5).m
        back = noise_wall("back", "#4a4560", .55, .15, 9); box("back", L, R, DEPTH, DEPTH + .1, 0, H, back, 0); front = -.02
        box("rail", L, R, front, .03, ceil, H, across, .03); box("plank", L, R, front - .03, DEPTH + .1, 0, floor, Mat("gloss", "#0c0a14", .1, coat=1).m, .03)
        off = Mat("off", "#8e88a3", .35).m; pink, blue, violet = (emit("p", "#ff1fb4", 9), emit("c", "#0aa8ff", 9), emit("v", "#7038ff", 10)) if on else (off, off, off)
        y, r = DEPTH - .12, .022; m = .13
        tube("t", (il + m, y, floor + .1), (il + m, y, ceil - m), r, pink); tube("t", (ir - m, y, floor + .1), (ir - m, y, ceil - m), r, blue)
        tube("t", (il + m, y, ceil - m), (0, y, ceil - m), r, pink if wide else violet); tube("t", (0, y, ceil - m), (ir - m, y, ceil - m), r, blue if wide else violet)
        tube("t", (L + .03, front - .034, floor - .02), (0, front - .034, floor - .02), .011, pink); tube("t", (0, front - .034, floor - .02), (R - .03, front - .034, floor - .02), .011, blue)
        if on:  # the wash the tubes throw on the wall between them
            for x, colour in ((il + .35, "#ff1fb4"), (ir - .35, "#0a8cff")): area((x, .35, H * .55), (math.radians(90), 0, math.radians(-38 if x < 0 else 38)), .3, 2.6, 70 if wide else 26, colour)
        fill = ("#b9b0ff", 130)

    box("left", L, il, front, DEPTH + .1, floor, ceil, up, .006); box("right", ir, R, front, DEPTH + .1, floor, ceil, up, .006)
    box("liner", il - .001, il + .006, .03, DEPTH + .1, floor, ceil, inside, 0); box("liner", ir - .006, ir + .001, .03, DEPTH + .1, floor, ceil, inside, 0)
    box("ceiling", L, R, .03, DEPTH + .1, ceil, ceil + .1, inside, 0)
    # The room: one soft window high on the left, the same with the light off.
    area((-W * .55, -6, H + 2.2), (math.radians(62), 0, math.radians(-28)), 5, 3, fill[1] * (1.6 if wide else 1), fill[0])

    cam = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(o)
    o.location = (0, -dist, H / 2); o.rotation_euler = (math.pi / 2, 0, 0); cam.sensor_fit = "HORIZONTAL"; cam.sensor_width = 36; cam.lens = 36 * dist / W; bpy.context.scene.camera = o


def render(theme, size, on, out, draft):
    build(theme, size, on); s = bpy.context.scene; W, H = SIZES[size][:2]
    px = {"wide": 1720, "phone": 1086}[size]
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = 40 if draft else 64; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x = px // (2 if draft else 1); s.render.resolution_y = round(px * H / W) // (2 if draft else 1); s.render.resolution_percentage = 100
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    s.render.image_settings.file_format = "PNG"; s.render.filepath = f"{out}/{theme}-{size}-{'on' if on else 'off'}.png"; bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[1:]; draft = "--draft" in args; size = args[args.index("--size") + 1] if "--size" in args else None
    names = [a for a in args[1:] if a in ("den", "gallery", "noir", "neon")] or ["den", "gallery", "noir", "neon"]
    for name in names:
        for each in ([size] if size else SIZES):
            for state in (True, False): render(name, each, state, args[0], draft)
