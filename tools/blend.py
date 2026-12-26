#!/usr/bin/env python3
"""Rocks and rusty things for Break & Smash, modelled and baked in Blender: python tools/blend.py out.glb [size] [esya|solucan] (pip install bpy)
High detail meshes give their shape to light ones as pictures: colour, normal, and occlusion/roughness/metal in one."""
import bpy, sys, math, random
import numpy as np
from mathutils import Vector, noise
OUT = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; SET = sys.argv[3] if len(sys.argv) > 3 else 'esya'
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 40; S.cycles.use_denoising = False
if not S.world: S.world = bpy.data.worlds.new('w')
C = bpy.context
RECT = {'kaya1': (0, 0, .36, .43), 'kaya2': (.36, 0, .32, .43), 'kaya3': (.68, 0, .32, .43), 'konteyner': (0, .43, .53, .57), 'varil': (.53, .43, .30, .24), 'depo': (.53, .67, .26, .33), 'levha': (.79, .67, .21, .13), 'kaktus': (.83, .43, .17, .24), 'kemik': (.79, .80, .21, .20), 'govde': (0, 0, 1, .5), 'kafa': (0, .5, 1, .5)}
def active(o, *more):
    bpy.ops.object.select_all(action='DESELECT')
    for m in more: m.select_set(True)
    o.select_set(True); C.view_layer.objects.active = o
def mesh(name, v, f):
    m = bpy.data.meshes.new(name); m.from_pydata(v, [], f); m.update(); o = bpy.data.objects.new(name, m); C.collection.objects.link(o); return o
def join(objs, name):
    active(objs[0], *objs[1:]); bpy.ops.object.join(); o = C.active_object; o.name = name; return o
def smooth(o, ang=None):
    active(o); bpy.ops.object.shade_smooth() if ang is None else bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def mod(o, kind, **k):
    active(o); m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def fbm(p, o=5): return noise.fractal(p, .8, 2., o)
# ---------------------------------------------------------------- rocks: a body cut by planes, then layers, cracks and grain
def rock(name, seed, sx, sy, sz, cuts, strata):
    rnd = random.Random(seed); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=7, radius=1); o = C.active_object; o.name = name + '_h'
    pl = []
    for i in range(cuts):
        a, z = rnd.random() * 6.283, rnd.uniform(-.5, 1); q = math.sqrt(max(0, 1 - z * z)); pl.append((Vector((math.cos(a) * q, math.sin(a) * q, z)), rnd.uniform(.62, .95)))
    off = Vector((seed * 3.1, seed * 7.7, seed * 1.3))
    for v in o.data.vertices:
        n = v.co.normalized(); r = 1.
        for p, d in pl:
            k = n.dot(p)
            if k > .05: r = min(r, d / k)
        q = n * r; r += .16 * fbm(q * 1.7 + off, 4); q = n * r
        # beds of stone stand out and fall back
        if strata: b = q.z * strata + .5 * noise.noise(q * 1.2 + off); e = b - math.floor(b); r += .055 * (min(1, e * 4) - .8 * max(0, (e - .75) * 4)) * (.4 + .6 * abs(noise.noise(q * 2 + off)))
        # cracks: thin valleys between cells
        d = noise.voronoi(q * 2.3 + off * .7 + noise.noise_vector(q * 3) * .25)[0]; c = d[1] - d[0]; r -= .10 * math.exp(-(c / .045) ** 2) + .02 * math.exp(-(c / .15) ** 2)
        d = noise.voronoi(q * 6.5 + off)[0]; c = d[1] - d[0]; r -= .014 * max(0, noise.noise(q * 1.5 - off) + .2) * math.exp(-(c / .06) ** 2)
        r += .022 * fbm(q * 7 + off, 4) + .007 * fbm(q * 30 + off, 3); q = n * r; v.co = Vector((q.x * sx, q.y * sy, max(-.35, q.z) * sz))
    smooth(o); return o
def light(high, name, tris):
    active(high); bpy.ops.object.duplicate(); o = C.active_object; o.name = name; mod(o, 'DECIMATE', ratio=tris / len(o.data.polygons)); smooth(o); low = min(v.co.z for v in o.data.vertices)
    bpy.ops.object.mode_set(mode='OBJECT')  # nobody sees the underside
    for f in o.data.polygons: f.select = all(o.data.vertices[i].co.z < low + .03 for i in f.vertices)
    for x in o.data.vertices: x.select = False
    for x in o.data.edges: x.select = False
    bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.mesh.delete(type='FACE'); bpy.ops.object.mode_set(mode='OBJECT'); return o
def sweep(path, rad, seg, name, ribs=0, deep=0., wob=0.):
    """a round body along a line of points: cactus arms, bones"""
    P = [Vector(p) for p in path]; v, f = [], []; side = Vector((0, 1, 0)); n = len(P)
    for i, p in enumerate(P):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); a = side - d * side.dot(d); a = a.normalized() if a.length > .05 else d.orthogonal().normalized(); b = d.cross(a); r = rad(i / (n - 1))
        for j in range(seg):
            t = j / seg * math.tau; q = r * (1 + (deep * (abs(math.cos(t * ribs / 2)) - .6) if ribs else 0)); w = p + (a * math.cos(t) + b * math.sin(t)) * q
            if wob: w += Vector(noise.noise_vector(w * 4.)) * wob * r
            v.append(w)
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; f.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
    f += [tuple(range(seg))[::-1], tuple((n - 1) * seg + j for j in range(seg))]; o = mesh(name, v, f); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); return o
def bend(a, b, c, d, n): return [((1 - t) ** 3 * Vector(a) + 3 * t * (1 - t) ** 2 * Vector(b) + 3 * t * t * (1 - t) * Vector(c) + t ** 3 * Vector(d)) for t in (i / n for i in range(n + 1))]
def cactus(hi):
    s, k = (96, 40) if hi else (8, 5); tip = lambda r: lambda t: r * min(1, .82 + t) * math.sqrt(max(.03, 1 - max(0, (t - .84) / .16) ** 2)); parts = [sweep(bend((0, 0, -.2), (.05, 0, 1.2), (-.06, .03, 2.4), (0, 0, 3.5), k), tip(.25), s, 'k', 14 if hi else 0, .22)]
    for a, h, l, r in ((1, 1.25, 1.15, .155), (-1, 1.75, .85, .14)): parts.append(sweep(bend((a * .1, 0, h), (a * .85, .04, h - .12), (a * .72, .05, h + .3), (a * .70, .02, h + l), k), tip(r), s, 'k', 11 if hi else 0, .22))
    o = join(parts, 'kaktus' + ('_h' if hi else '')); smooth(o); return o
def bones(hi):
    s, k = (28, 30) if hi else (5, 6); parts = []
    for i in range(4):
        x = (i - 1.5) * 1.15; q = [.78, 1., .95, .74][i]
        for a in (-1, 1): parts.append(sweep(bend((x, a * .12, 3.0 * q), (x + .12, a * 2.3 * q, 3.3 * q), (x + .28, a * 2.2 * q, .9 * q), (x + .1, a * 1.15 * q, -.35), k), lambda t: .155 * q * (1.15 - .55 * t), s, 'b', wob=.3 if hi else 0))
        parts.append(sweep([(x - .30, 0, 3.02 * q), (x - .24, 0, 3.05 * q), (x, 0, 3.0 * q), (x + .24, 0, 3.05 * q), (x + .30, 0, 3.02 * q)], lambda t: .15 + .10 * abs(2 * t - 1), s, 'b', wob=.35 if hi else 0))
    o = join(parts, 'kemik' + ('_h' if hi else '')); smooth(o, 60); return o
# ---------------------------------------------------------------- iron things
def turn(profile, seg, name, ax='z'):
    v, f = [], []; n = len(profile)
    for j in range(seg):
        a = j / seg * math.tau
        for r, z in profile: v.append((math.cos(a) * r, math.sin(a) * r, z))
    for j in range(seg):
        k = (j + 1) % seg
        for i in range(n - 1): f.append((j * n + i, k * n + i, k * n + i + 1, j * n + i + 1))
    o = mesh(name, v, f); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if ax == 'x': o.rotation_euler = (0, math.pi / 2, 0); active(o); bpy.ops.object.transform_apply(rotation=True)
    return o
def cube(sx, sy, sz, x, y, z, name='c', bev=0, seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = C.active_object; o.name = name; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=True, scale=True)
    if bev: mod(o, 'BEVEL', width=bev, segments=seg)
    return o
def dent(o, amp, f, seed):
    off = Vector((seed, seed * 2, seed * 3))
    for v in o.data.vertices: q = v.co; k = noise.noise(q * f + off); v.co = q + Vector(noise.noise_vector(q * f + off)) * amp * max(0, k + .15)
def barrel(hi):
    R, H, s = .30, .44, 64 if hi else 16
    P = [(0, -H + .015), (R - .03, -H + .015), (R - .025, -H - .0), (R, -H), (R, -H + .03)]
    if hi:
        for z0 in (-.155, .155):
            for i in range(9): a = i / 8 * math.pi; P.append((R + .016 * math.sin(a), z0 - .026 + i * .0065))
            for i in range(5): P.append((R + .003 * math.sin(i * 2.1), z0 + .06 + i * .03)) if z0 < 0 else None
    else: P += [(R, -.155), (R, .155)]
    P += [(R, H - .03), (R, H), (R - .025, H), (R - .03, H - .02), (0, H - .02)]
    o = turn(P, s, 'varil')
    if hi:
        dent(o, .05, 3.2, 4.); cap = turn([(0, .012), (.032, .012), (.036, .0)], 24, 'cap'); cap.location = (.15, .08, H - .02); active(cap); bpy.ops.object.transform_apply(location=True); o = join([o, cap], 'varil_h')
    smooth(o, 40); return o
def container(hi):
    L, W, H = 6.0, 2.4, 2.6; parts = []
    if not hi: o = cube(L, W, H, 0, 0, H / 2, 'konteyner'); return o
    def corr(a, b, n, face, flip=False):  # one wall of folded sheet, its front to the outside
        v, f = [], []; m = n * 8
        for i in range(m + 1):
            t = i / m; p = (t * n) % 1; d = 0 if p < .3 else (p - .3) / .15 if p < .45 else 1 if p < .8 else (1 - p) / .2
            for j in range(2): v.append(face(a * (t - .5), (j) * b, -.045 * d))
        for i in range(m): q = (i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1); f.append(q[::-1] if flip else q)
        return mesh('w', v, f)
    y = W / 2 - .02; x = L / 2 - .02
    parts += [corr(L - .2, H - .3, 22, lambda u, h, d: (u, y + d, .15 + h), True), corr(L - .2, H - .3, 22, lambda u, h, d: (u, -y - d, .15 + h)), corr(W - .2, H - .3, 9, lambda u, h, d: (-x - d, u, .15 + h), True), corr(L - .2, W - .2, 22, lambda u, h, d: (u, h - W / 2 + .1, H - .03 + d * .5))]
    for a in (-1, 1):
        for b in (-1, 1): parts += [cube(.14, .14, H, a * (L / 2 - .07), b * (W / 2 - .07), H / 2, bev=.012), cube(L, .12, .16, 0, b * (W / 2 - .06), .08 if a < 0 else H - .08, bev=.012)]
        parts += [cube(.12, W, .16, a * (L / 2 - .06), 0, .08, bev=.012), cube(.12, W, .16, a * (L / 2 - .06), 0, H - .08, bev=.012)]
    for b in (-1, 1):  # doors, bars and handles
        parts.append(cube(.05, W / 2 - .12, H - .34, L / 2 - .05, b * (W / 4 - .03), H / 2, bev=.015))
        for k in (.28, .78): parts.append(cube(.05, .045, H - .36, L / 2 - .005, b * k, H / 2, bev=.018)); parts.append(cube(.03, .22, .05, L / 2 + .0, b * (k - .06), 1.15, bev=.01))
        for k in (.5, 1.3, 2.1): parts.append(cube(.05, .12, .09, L / 2 - .02, b * (W / 2 - .13), k, bev=.01))
    parts.append(cube(L - .1, W - .1, .06, 0, 0, .06)); o = join(parts, 'konteyner_h'); dent(o, .06, .9, 2.); smooth(o, 35); return o
def tank(hi):
    s = 56 if hi else 14; R = .85; P = [(0, -1.35), (R * .55, -1.32), (R * .9, -1.22), (R, -1.1)]
    if hi:
        for z in (-.62, 0, .62):
            for i in range(7): P.append((R + .022 * math.sin(i / 6 * math.pi), z - .04 + i * .0133))
    P += [(R, 1.1), (R * .9, 1.22), (R * .55, 1.32), (0, 1.35)]; o = turn(P, s, 'depo', 'x'); o.location = (0, 0, 2.75); active(o); bpy.ops.object.transform_apply(location=True); parts = [o]
    for a in (-1, 1):
        for b in (-1, 1): parts.append(cube(.10, .10, 2.1, a * .85, b * .62, 1.05, bev=.012 if hi else 0))
        parts.append(cube(.09, 1.3, .10, a * .85, 0, 2.05, bev=.01 if hi else 0)); parts.append(cube(1.7, .06, .08, 0, a * .62, 1.0, bev=.01 if hi else 0))
    hat = turn([(.22, 0), (.22, .16), (0, .16)] if not hi else [(.22, 0), (.22, .14), (.25, .14), (.25, .17), (0, .18)], 10 if not hi else 32, 'hat'); hat.location = (.3, 0, 3.58); active(hat); bpy.ops.object.transform_apply(location=True); parts.append(hat)
    o = join(parts, 'depo' + ('_h' if hi else ''));
    if hi: dent(o, .05, 1.4, 7.)
    smooth(o, 40); return o
def sign(hi):
    p = cube(.07, .07, 2.5, 0, 0, 1.25, bev=.01 if hi else 0); n = 40 if hi else 3; v = []; r = .62
    for y in (-.012, .012):
        for k in range(3):
            a = math.pi / 2 + k * math.tau / 3
            if hi:
                for i in range(6): b = a - math.pi / 3 + (i + .5) / 6 * math.tau / 3; v.append((math.cos(a) * (r - .09) + math.cos(b) * .09, y - .05, 2.15 + math.sin(a) * (r - .09) + math.sin(b) * .09))
            else: v.append((math.cos(a) * r, y - .05, 2.15 + math.sin(a) * r))
    n = len(v) // 2; o = mesh('t', v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    o = join([p, o], 'levha' + ('_h' if hi else '')); smooth(o, 30); return o
# ---------------------------------------------------------------- materials as numbers: colour, roughness, metal
class Nodes:
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.n('ShaderNodeOutputMaterial'); s.em = s.n('ShaderNodeEmission'); s.bs = s.n('ShaderNodeBsdfPrincipled'); s.geo = s.n('ShaderNodeNewGeometry'); s.co = s.n('ShaderNodeTexCoord').outputs['Object']; s.p = {}
    def n(s, k, **a):
        x = s.t.nodes.new(k)
        for i, j in a.items(): setattr(x, i, j)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v): s.l(v, sock) if hasattr(v, 'is_output') else setattr(sock, 'default_value', v)
    def math(s, op, a, b=0., c=0.):
        x = s.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)): s.put(x.inputs[i], v)
        return x.outputs[0]
    def noise(s, sc, det=6, ro=.55, dist=0., co=None, stretch=None):
        c = co or s.co
        if stretch: m = s.n('ShaderNodeMapping'); s.l(c, m.inputs[0]); m.inputs['Scale'].default_value = stretch; c = m.outputs[0]
        x = s.n('ShaderNodeTexNoise'); s.l(c, x.inputs['Vector']); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = det; x.inputs['Roughness'].default_value = ro; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def step(s, v, a, b): x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(x.inputs[0], v); x.inputs[1].default_value = a; x.inputs[2].default_value = b; return x.outputs[0]
    def mix(s, a, b, k):
        x = s.n('ShaderNodeMix', data_type='RGBA'); s.put(x.inputs[0], k)
        for i, v in ((6, a), (7, b)): s.put(x.inputs[i], (*v, 1) if isinstance(v, tuple) else v)
        return x.outputs[2]
    def ao(s, d): x = s.n('ShaderNodeAmbientOcclusion', samples=12); x.inputs['Distance'].default_value = d; return x.outputs['AO']
    def bump(s, h, k, d): x = s.n('ShaderNodeBump'); x.inputs['Strength'].default_value = k; x.inputs['Distance'].default_value = d; s.l(h, x.inputs['Height']); s.l(x.outputs[0], s.bs.inputs['Normal'])
    def show(s, k):
        for q in list(s.em.inputs[0].links): s.t.links.remove(q)
        if k == 'surface': s.l(s.bs.outputs[0], s.out.inputs[0]); return
        s.put(s.em.inputs[0], s.p[k] if hasattr(s.p[k], 'is_output') else (s.p[k],) * 3 + (1,)); s.l(s.em.outputs[0], s.out.inputs[0])
def stone():
    N = Nodes('stone'); a, b, c = N.noise(1.6, 8, .6, .4), N.noise(9, 6, .65), N.noise(45, 3); beds = N.noise(2.2, 5, .6, .3, stretch=(.25, .25, 3.2))
    col = N.mix((.27, .225, .18), (.47, .40, .315), N.step(a, .35, .65)); col = N.mix(col, (.37, .255, .17), N.math('MULTIPLY', N.step(beds, .45, .62), .7)); col = N.mix(col, (.56, .50, .41), N.math('MULTIPLY', N.step(b, .55, .75), .6)); col = N.mix(col, (.20, .175, .145), N.math('MULTIPLY', N.step(c, .55, .72), .45))
    edge = N.step(N.geo.outputs['Pointiness'], .52, .60); col = N.mix(col, (.64, .575, .47), N.math('MULTIPLY', edge, .55)); deep = N.step(N.geo.outputs['Pointiness'], .49, .42); col = N.mix(col, (.13, .105, .082), N.math('MULTIPLY', deep, .75))
    N.p = {'color': col, 'rough': N.math('ADD', .80, N.math('MULTIPLY', b, .22)), 'metal': 0.}; N.bump(N.math('ADD', b, N.math('MULTIPLY', c, .5)), .35, .02); return N
# ---------------------------------------------------------------- the worm: one piece of body that is laid down mirrored four times, and a head with three rings of teeth
WR, WL = 1.7, 7.5
def body(hi):
    nx, na = (420, 260) if hi else (12, 14); v, f = [], []
    for i in range(nx + 1):
        x = i / nx * WL
        for j in range(na + 1):
            t = j / na * math.tau; p = abs(math.sin(math.pi * x / 1.25)); r = WR * (.88 + .17 * p ** .45); q = Vector((x, math.cos(t) * WR, math.sin(t) * WR))
            if hi:
                r += .035 * abs(math.cos(t * 5.5)) ** 3 * p; s = noise.noise(Vector((q.x * .9, q.y * 2.6, q.z * 2.6))); r += .05 * s; d = noise.voronoi(q * 3.2)[0]; r -= .032 * math.exp(-((d[1] - d[0]) / .10) ** 2) * (.35 + .65 * p); r += .012 * noise.noise(q * 11)
                r -= .05 * math.exp(-((x % .3125 - .156) / .03) ** 2) * (.4 + noise.noise(q * .8))
            v.append((x, math.cos(t) * r, math.sin(t) * r))
    m = na + 1
    for i in range(nx):
        for j in range(na): f.append((i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))
    o = mesh('govde' + ('_h' if hi else ''), v, f); smooth(o); return o
def head(hi):
    P = [(0, 1.), (.5, 1.03), (1.1, 1.10), (1.7, 1.13), (2.15, 1.06), (2.32, .95), (2.2, .83), (1.7, .74), (1.0, .60), (.2, .42), (-.7, .20), (-1., .02)]; na = 220 if hi else 21; k = 24 if hi else 1; Q = []
    for i in range(len(P) - 1):
        for e in range(k): t = e / k; Q.append(tuple(P[i][c] * (1 - t) + P[i + 1][c] * t for c in (0, 1)))
    Q.append(P[-1]); v, f = [], []; n = len(Q)
    for i, (x, r) in enumerate(Q):
        for j in range(na):
            t = j / na * math.tau; lobe = abs(math.cos(1.5 * t)) ** .7; g = max(0, min(1, (x - .9) / 1.3)); X = x + .55 * g * (lobe - .55); R = r * WR * (1 - .10 * g * (1 - lobe)); q = Vector((X, math.cos(t) * R, math.sin(t) * R)); inner = i > 5 * k
            if hi: s = noise.noise(q * 2.2); d = noise.voronoi(q * 3.2)[0]; R += .05 * s - .032 * math.exp(-((d[1] - d[0]) / .10) ** 2) + (.05 * math.sin(X * 11 + s * 2) if inner else -.07 * math.exp(-((X % .62 - .31) / .07) ** 2)); q = Vector((X, math.cos(t) * R, math.sin(t) * R))
            v.append(q)
    for i in range(n - 1):
        for j in range(na): e = (j + 1) % na; f.append((i * na + j, i * na + e, (i + 1) * na + e, (i + 1) * na + j))
    parts = [mesh('kafa', v, f)]
    for x, r, l, c in ((2.0, .84, .62, 18), (1.35, .69, .50, 15), (.7, .55, .40, 11)):
        for j in range(c):
            t = (j + .5 * (x < 1.5)) / c * math.tau; a = Vector((x, math.cos(t) * r * WR, math.sin(t) * r * WR)); d = Vector((.35, -math.cos(t), -math.sin(t))).normalized(); parts.append(sweep([a - d * .12, a + d * l * .45, a + d * l * .8 + Vector((.05, 0, 0)), a + d * l + Vector((.10, 0, 0))] if hi else [a - d * .12, a + d * l * .6, a + d * l + Vector((.10, 0, 0))], lambda t: .085 * (1.02 - t) + .004, 14 if hi else 3, 'k'))
    o = join(parts, 'kafa' + ('_h' if hi else '')); smooth(o, 50); return o
def skin(inside=False):
    N = Nodes('skin'); a, b, c = N.noise(.7, 7, .6, .4), N.noise(4, 6, .65), N.noise(18, 4); sep = N.n('ShaderNodeSeparateXYZ'); N.l(N.co, sep.inputs[0]); P = N.geo.outputs['Pointiness']; col = N.mix((.19, .12, .075), (.37, .25, .16), N.step(a, .35, .65)); col = N.mix(col, (.50, .375, .27), N.math('MULTIPLY', N.step(sep.outputs[2], .2, -1.3), .75)); col = N.mix(col, (.56, .44, .32), N.math('MULTIPLY', N.step(P, .505, .54), .45)); col = N.mix(col, (.12, .055, .040), N.math('MULTIPLY', N.step(P, .495, .45), .85)); col = N.mix(col, (.16, .10, .07), N.math('MULTIPLY', N.step(b, .56, .70), .45)); ro = N.math('ADD', .52, N.math('MULTIPLY', b, .35))
    if inside:  # wet red throat, yellow teeth
        rad = N.math('POWER', N.math('ADD', N.math('POWER', sep.outputs[1], 2.), N.math('POWER', sep.outputs[2], 2.)), .5); lim = N.math('ADD', 1.17, N.math('MULTIPLY', N.math('SUBTRACT', sep.outputs[0], 1.7), .55)); thr = N.step(N.math('SUBTRACT', rad, lim), .26, .10); red = N.mix((.20, .035, .030), (.42, .11, .085), b); red = N.mix((.035, .008, .008), red, N.step(sep.outputs[0], .0, 1.9)); col = N.mix(col, red, thr); ro = N.mix(ro, (.28,) * 3, thr)
        tooth = N.math('MULTIPLY', thr, N.step(N.math('SUBTRACT', rad, N.math('ADD', .62, N.math('MULTIPLY', sep.outputs[0], .36))), -.14, -.20)); tooth = N.math('MULTIPLY', tooth, N.step(sep.outputs[0], .55, .75)); col = N.mix(col, N.mix((.80, .73, .55), (.50, .37, .20), N.step(b, .5, .75)), tooth)
    N.p = {'color': col, 'rough': ro, 'metal': 0.}; N.bump(N.math('ADD', b, N.math('MULTIPLY', c, .5)), .4, .03); return N
def plant():
    N = Nodes('plant'); a, b = N.noise(2.2, 6), N.noise(16, 4); sep = N.n('ShaderNodeSeparateXYZ'); N.l(N.co, sep.inputs[0]); P = N.geo.outputs['Pointiness']; col = N.mix((.075, .125, .045), (.145, .20, .085), a); col = N.mix(col, (.40, .40, .22), N.math('MULTIPLY', N.step(P, .515, .57), .75)); col = N.mix(col, (.030, .052, .022), N.step(P, .49, .43))
    col = N.mix(col, (.30, .225, .14), N.step(N.math('ADD', sep.outputs[2], N.math('MULTIPLY', N.math('SUBTRACT', b, .5), 1.2)), .55, .05)); N.p = {'color': col, 'rough': N.math('ADD', .62, N.math('MULTIPLY', b, .25)), 'metal': 0.}; N.bump(b, .3, .01); return N
def bone():
    N = Nodes('bone'); a, b, c = N.noise(1.4, 7, .6, .4), N.noise(8, 6, .65), N.noise(5, 3, .5, 0, stretch=(6, 6, .8)); sep = N.n('ShaderNodeSeparateXYZ'); N.l(N.co, sep.inputs[0]); col = N.mix((.52, .455, .34), (.72, .67, .56), a); col = N.mix(col, (.30, .215, .135), N.math('MULTIPLY', N.step(b, .52, .72), .55)); col = N.mix(col, (.17, .12, .075), N.math('MULTIPLY', N.step(c, .60, .66), .7))
    col = N.mix(col, (.42, .30, .18), N.step(N.math('ADD', sep.outputs[2], N.math('MULTIPLY', N.math('SUBTRACT', b, .5), 1.)), .7, .1)); N.p = {'color': col, 'rough': N.math('ADD', .60, N.math('MULTIPLY', b, .3)), 'metal': 0.}; N.bump(N.math('ADD', b, N.math('MULTIPLY', c, .8)), .5, .02); return N
def iron(name, paint, sc=1., band=None, rusty=.0):
    """old paint: rust creeps out of corners and seams, paint comes off in flakes with bare primer round them, long scratches show steel"""
    N = Nodes(name); a, b, c, f = N.noise(1.3 * sc, 9, .62, .5), N.noise(5.5 * sc, 8, .66, .3), N.noise(22 * sc, 5, .6), N.noise(80 * sc, 2)
    sep = N.n('ShaderNodeSeparateXYZ'); N.l(N.co, sep.inputs[0]); corner = N.math('SUBTRACT', 1., N.ao(.28 / sc)); edge = N.step(N.geo.outputs['Pointiness'], .515, .60); drip = N.noise(7 * sc, 5, .6, 0, stretch=(1, 1, .09))
    w = N.math('ADD', N.math('ADD', N.math('MULTIPLY', a, .62), N.math('MULTIPLY', b, .42)), N.math('ADD', N.math('MULTIPLY', corner, .30), N.math('ADD', N.math('MULTIPLY', edge, .13), N.math('ADD', N.math('MULTIPLY', N.step(drip, .52, .7), .06), rusty))))
    P = N.mix(tuple(x * .72 for x in paint), tuple(min(1, x * 1.18) for x in paint), a)
    if band: P = band(N, sep, P)
    P = N.mix(P, (.47, .40, .30), N.math('MULTIPLY', N.step(b, .5, .8), .30))  # sun and dust
    stain = N.step(w, .52, .66); chip = N.step(w, .625, .637); rust = N.step(w, .655, .675); hole = N.step(w, .80, .90)
    scr = N.math('MULTIPLY', N.step(N.noise(1.0 * sc, 2, .5, 0, stretch=(2.2, 2.2, 95)), .635, .655), N.step(N.noise(1.7 * sc, 3), .50, .60)); scr2 = N.math('MULTIPLY', N.step(N.noise(1.0 * sc, 2, .5, 0, stretch=(70, 60, 3)), .65, .67), N.step(N.noise(1.9 * sc, 3), .52, .62)); scr = N.math('MAXIMUM', scr, scr2)
    R = N.mix((.21, .072, .026), (.42, .165, .055), N.step(b, .35, .68)); R = N.mix(R, (.11, .042, .022), N.step(c, .52, .70)); R = N.mix(R, (.50, .25, .10), N.math('MULTIPLY', N.step(f, .60, .75), .6)); R = N.mix(R, (.075, .035, .022), hole)
    col = N.mix(P, (.34, .17, .085), N.math('MULTIPLY', stain, .55)); col = N.mix(col, (.40, .385, .36), scr); col = N.mix(col, (.42, .37, .31), chip); col = N.mix(col, R, rust)
    ro = N.math('ADD', N.math('MULTIPLY', N.step(b, .3, .8), .18), .40); ro = N.mix(ro, (.90,) * 3, rust); me = N.math('MULTIPLY', N.math('MAXIMUM', N.math('MULTIPLY', scr, .85), 0.), N.math('SUBTRACT', 1., rust))
    ht = N.math('ADD', N.math('MULTIPLY', N.math('SUBTRACT', 1., chip), .8), N.math('ADD', N.math('MULTIPLY', N.math('MULTIPLY', c, rust), .9), N.math('MULTIPLY', scr, -.4))); N.bump(ht, .55, .006 / sc ** .5)
    N.p = {'color': col, 'rough': ro, 'metal': me}; return N
def stripes(N, sep, P): z = N.math('ABSOLUTE', sep.outputs[2]); return N.mix(P, (.72, .70, .64), N.math('MULTIPLY', N.step(z, .125, .120), 1.))
def warn(N, sep, P):
    # red rim, white field, black mark: a warning triangle
    x, z = sep.outputs[0], N.math('SUBTRACT', sep.outputs[2], 2.15); d = N.math('MAXIMUM', N.math('SUBTRACT', 0., z), N.math('ADD', N.math('MULTIPLY', N.math('ABSOLUTE', x), .866), N.math('MULTIPLY', z, .5)))
    q = N.mix((.60, .055, .035), (.74, .72, .66), N.step(d, .215, .205)); bar = N.math('MULTIPLY', N.step(N.math('ABSOLUTE', x), .036, .030), N.step(N.math('ABSOLUTE', N.math('SUBTRACT', z, .06)), .125, .118)); dot = N.step(N.math('ADD', N.math('POWER', x, 2.), N.math('POWER', N.math('ADD', z, .135), 2.)), .0019, .0015); q = N.mix(q, (.02, .02, .02), N.math('MAXIMUM', bar, dot)); return N.mix((.36, .37, .37), q, N.step(sep.outputs[2], 1.70, 1.72))
print('modelling', flush=True)
T = {}
if SET == 'solucan': T['govde'] = (body(1), body(0), skin, .16); T['kafa'] = (head(1), head(0), lambda: skin(True), .24)
for n, a, t in (() if SET == 'solucan' else (('kaya1', (3, 1.25, 1.0, 1.05, 9, 3.2), 420), ('kaya2', (8, 1.5, 1.15, .62, 7, 4.5), 340), ('kaya3', (15, .82, .78, 1.75, 11, 4.0), 420))): h = rock(n, *a); T[n] = (h, light(h, n, t), stone, .22)
if SET == 'esya':
    T['konteyner'] = (container(1), container(0), lambda: iron('i1', (.045, .15, .19), .55), .16)
    T['varil'] = (barrel(1), barrel(0), lambda: iron('i2', (.52, .045, .028), 2.6, stripes), .05)
    T['depo'] = (tank(1), tank(0), lambda: iron('i3', (.42, .44, .43), 1., None, .035), .08)
    T['levha'] = (sign(1), sign(0), lambda: iron('i4', (.4, .4, .4), 2.4, warn, -.05), .04)
    T['kaktus'] = (cactus(1), cactus(0), plant, .07); T['kemik'] = (bones(1), bones(0), bone, .07)
# ---------------------------------------------------------------- pictures
img = {k: bpy.data.images.new(k, SIZE, SIZE, float_buffer=False, alpha=False) for k in ('color', 'rough', 'metal', 'normal', 'ao')}
for k in ('rough', 'metal', 'normal', 'ao'): img[k].colorspace_settings.name = 'Non-Color'
img['normal'].generated_color = (.5, .5, 1, 1); img['ao'].generated_color = (1, 1, 1, 1)
for n, (hi, lo, mk, cage) in T.items():
    active(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60 if n[:4] == 'kaya' else 50), island_margin=.012, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT'); uv = lo.data.uv_layers.active.data; q = np.empty(len(uv) * 2, 'f4'); uv.foreach_get('uv', q); q = q.reshape(-1, 2); q = (q - q.min(0)) / (q.max(0) - q.min(0)); x, y, w, h = RECT[n]; pad = 5 / SIZE; q = q * (w - 2 * pad, h - 2 * pad) + (x + pad, y + pad)
    if n == 'govde':  # a strip: along the body, once round it
        for p in lo.data.polygons:
            for i in p.loop_indices: k = lo.data.loops[i].vertex_index; q[i] = (k // 15 / 12, .01 + k % 15 / 14 * .48)
    uv.foreach_set('uv', q.ravel().astype('f4'))
    N = mk(); hi.data.materials.clear(); hi.data.materials.append(N.m); t = Nodes('target_' + n); lo.data.materials.clear(); lo.data.materials.append(t.m); tex = t.n('ShaderNodeTexImage'); t.t.nodes.active = tex; tex.select = True
    for o in T.values():
        for z in o[:2]: z.hide_render = z not in (hi, lo)
    for k, ty in (('color', 'EMIT'), ('rough', 'EMIT'), ('metal', 'EMIT'), ('normal', 'NORMAL'), ('ao', 'AO')):
        N.show('surface' if ty in ('NORMAL', 'AO') else k); tex.image = img[k]; S.cycles.samples = 64 if ty == 'AO' else 8
        active(lo, hi); bpy.ops.object.bake(type=ty, use_clear=False, margin=6, use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.4)
    print('baked', n, len(lo.data.polygons), flush=True)
# ---------------------------------------------------------------- one material, light copies for far away, one file
def px(i): a = np.empty(SIZE * SIZE * 4, 'f4'); i.pixels.foreach_get(a); return a.reshape(-1, 4)
orm = px(img['ao']).copy(); orm[:, 1] = px(img['rough'])[:, 0]; orm[:, 2] = px(img['metal'])[:, 0]; im = bpy.data.images.new('orm', SIZE, SIZE, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(orm.ravel()); im.update()
M = Nodes('bake'); M.l(M.bs.outputs[0], M.out.inputs[0]); tc, tn, to = (M.n('ShaderNodeTexImage', image=i) for i in (img['color'], img['normal'], im)); M.l(tc.outputs[0], M.bs.inputs['Base Color']); nm = M.n('ShaderNodeNormalMap'); M.l(tn.outputs[0], nm.inputs['Color']); M.l(nm.outputs[0], M.bs.inputs['Normal']); sp = M.n('ShaderNodeSeparateColor'); M.l(to.outputs[0], sp.inputs[0]); M.l(sp.outputs[1], M.bs.inputs['Roughness']); M.l(sp.outputs[2], M.bs.inputs['Metallic'])
g = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat'); gn = M.n('ShaderNodeGroup'); gn.node_tree = g; M.l(sp.outputs[0], gn.inputs[0])
keep = []
for n, (hi, lo, mk, cage) in T.items():
    bpy.data.objects.remove(hi); lo.hide_render = False; lo.data.materials.clear(); lo.data.materials.append(M.m); keep.append(lo)
    if SET == 'esya' and len(lo.data.polygons) > 120: active(lo); bpy.ops.object.duplicate(); o = C.active_object; mod(o, 'DECIMATE', ratio=.24); o.name = n + '_far'; keep.append(o)
if SET == 'solucan':
    b, h = keep; parts = [h]
    for k in range(4):
        active(b); bpy.ops.object.duplicate(); o = C.active_object; d = o.data
        for v in d.vertices: x = v.co.x if k % 2 == 0 else WL - v.co.x; v.co.x = x - (k + 1) * WL
        if k % 2: d.flip_normals()
        parts.append(o)
    bpy.data.objects.remove(b); o = join(parts, 'solucan'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.002); bpy.ops.object.mode_set(mode='OBJECT'); smooth(o, 60); keep = [o]
active(keep[0], *keep[1:])
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=78, export_yup=True, export_apply=False, export_animations=False, export_skins=False, export_morph=False, export_tangents=False, export_vertex_color='NONE')
print('done', [(o.name, len(o.data.polygons)) for o in keep])
