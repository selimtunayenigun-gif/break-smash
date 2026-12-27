#!/usr/bin/env python3
"""The crash test dummy of the opening screen, modelled and baked in Blender: python tools/manken.py a/manken.glb [size] (pip install bpy pillow)
Light cages rounded by subdivision surfaces: twice for the game, four times (plus bolts and seams) for the pictures. Every point knows its bones."""
import bpy, sys, math, json, struct, io
import numpy as np
from mathutils import Vector, noise
from PIL import Image
OUT = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; C = bpy.context
if not S.world: S.world = bpy.data.worlds.new('w')
# ---------------------------------------------------------------- bones: name, parent, joint (Blender axes: z up, the dummy looks along -y, its left is +x)
AX, HX = .203, .096
B = [('kalca', -1, (0, 0, .96)), ('bel', 0, (0, .005, 1.06)), ('gogus', 1, (0, .005, 1.19)), ('boyun', 2, (0, .01, 1.465)), ('kafa', 3, (0, -.005, 1.565))]
for s, k in ((1, 'L'), (-1, 'R')):
    n = len(B); B += [('ustkol' + k, 2, (s * AX, .01, 1.405)), ('onkol' + k, n, (s * (AX + .012), .012, 1.125)), ('el' + k, n + 1, (s * (AX + .012), .002, .880)), ('parmak' + k, n + 2, (s * (AX + .012), -.006, .790)), ('uyluk' + k, 0, (s * HX, 0, .905)), ('baldir' + k, n + 4, (s * HX, -.004, .500)), ('ayak' + k, n + 5, (s * HX, .012, .092))]
ID = {b[0]: i for i, b in enumerate(B)}
SKIN, RUBBER, STEEL = 0, 1, 2
lows, highs = [], []
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active = o
def mesh(v, f):
    m = bpy.data.meshes.new('p'); m.from_pydata([tuple(x) for x in v], [], f); m.update(); o = bpy.data.objects.new('p', m); C.collection.objects.link(o); return o
def sub(o, n):
    if n: active(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; m.subdivision_type = 'CATMULL_CLARK'; bpy.ops.object.modifier_apply(modifier='s')
    return o
def put(v, f, bone, mat, lo=1, hi=3, extra=None, sharp=None):
    """one part: the same cage twice. bone: a name, or a function of the point -> (bone a, bone b, share of b)"""
    fn = bone if callable(bone) else (lambda p, i=ID[bone]: (i, i, 0.))
    for n, L in ((lo, lows), (hi, highs)):
        o = sub(mesh(v, f), n)
        if extra and L is highs: extra(o)
        active(o); bpy.ops.object.shade_smooth() if sharp is None else bpy.ops.object.shade_smooth_by_angle(angle=math.radians(sharp))
        o['mat'] = mat; o['bone'] = json.dumps([fn(x.co) for x in o.data.vertices]) if L is lows else ''; L.append(o)
def loft(rings, seg=8, cap=True):
    """rings: (x, y, z, half width, half depth, squareness 2 = round) from top to bottom"""
    v, f = [], []
    for x, y, z, a, b, *q in rings:
        e = 2. / (q[0] if q else 2.)
        for j in range(seg):
            t = 6.28318 * (j + .5) / seg; c, s = math.cos(t), math.sin(t); v.append((x + a * math.copysign(abs(c) ** e, c), y + b * math.copysign(abs(s) ** e, s), z))
    n = len(rings)
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; f.append((i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k))
    if cap: f.append(tuple(range(seg))); f.append(tuple((n - 1) * seg + j for j in range(seg - 1, -1, -1)))
    return v, f
def disc(c, axis, r, h, seg=14, bev=.18):
    """a flat round joint: axis x, y or z"""
    v, f = loft([(0, 0, h * 1.0, r * (1 - bev), r * (1 - bev)), (0, 0, h * .8, r, r), (0, 0, -h * .8, r, r), (0, 0, -h * 1.0, r * (1 - bev), r * (1 - bev))], seg)
    T = {'x': lambda p: (p[2], p[0], p[1]), 'y': lambda p: (p[1], p[2], p[0]), 'z': lambda p: p}[axis]; return [tuple(a + b for a, b in zip(c, T(p))) for p in v], f
def flip(v, f): return [(-x, y, z) for x, y, z in v], [tuple(reversed(q)) for q in f]
def both(v, f, bone, *a, **k):
    put(v, f, bone + 'L', *a, **k); v, f = flip(v, f); put(v, f, bone + 'R', *a, **k)
def grain(o, amp=.0007, sc=26):
    for x in o.data.vertices: n = x.normal; x.co += n * amp * (noise.noise(x.co * sc) + .5 * noise.noise(x.co * sc * 2.7))
def seam(axis, at=0., deep=.0016):
    """the mould leaves a line where its halves met"""
    def f(o):
        grain(o)
        for x in o.data.vertices: x.co -= x.normal * deep * math.exp(-((x.co[axis] - at) / .0022) ** 2)
    return f
# ---------------------------------------------------------------- head: an egg with brow, nose and jaw, no mouth: nobody has to talk here
def head(n):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n, radius=1); o = C.active_object
    for v in o.data.vertices:
        x, y, z = v.co; f = -y; w = .084 * (1 - .24 * max(0, -z) ** 1.4 - .05 * max(0, z)); d = .106 if f < 0 else .098
        X, Y, Z = x * w, y * d, z * .128
        if f > 0:
            g = lambda a, b, s, t: math.exp(-((x - a) / s) ** 2 - ((z - b) / t) ** 2)
            Y -= .010 * g(0, .06, .11, .22) + .021 * g(0, -.17, .135, .125)  # nose: a bridge and a tip
            Y -= .0045 * g(0, .27, .55, .09); Y += .0085 * (g(.37, .09, .19, .11) + g(-.37, .09, .19, .11))  # brow and the hollows of the eyes
            Y -= .0110 * g(0, -.80, .30, .17) + .0055 * g(0, -.47, .27, .10); Y += .0050 * g(0, -.62, .30, .055)  # chin, lips that are only hinted at
            Y -= .0035 * (g(.46, -.16, .20, .16) + g(-.46, -.16, .20, .16))  # cheeks
        for s in (1, -1):  # ears
            e = math.exp(-((y - .12) / .20) ** 2 - ((z + .02) / .24) ** 2) * max(0, s * x) ** 6; X += s * .013 * e
        v.co = (X, Y - .012, Z + 1.680)
    return o
for n, L in ((3, lows), (6, highs)):
    o = head(n)
    if L is highs: seam(0)(o)
    active(o); bpy.ops.object.shade_smooth(); o['mat'] = SKIN; o['bone'] = json.dumps([(4, 4, 0.)] * len(o.data.vertices)) if L is lows else ''; L.append(o)
# ---------------------------------------------------------------- neck: rubber discs between steel plates, bends as a whole
def neck(p): t = min(1, max(0, (p.z - 1.46) / .10)); return (3, 4, t * t * (3 - 2 * t))
R = []
for i in range(5):
    z = 1.572 - i * .0245; r = .041 + .0012 * i; R += [(0, .004, z, r, r), (0, .004, z - .013, r, r), (0, .004, z - .0165, r * .80, r * .80), (0, .004, z - .0215, r * .80, r * .80)]
put(*loft(R, 12), neck, RUBBER, 0, 2)
put(*disc((0, .004, 1.452), 'z', .056, .010), 'boyun', STEEL, 0, 1, sharp=40)
# ---------------------------------------------------------------- trunk: ribs, belly and hips bend into each other
def trunk(p):
    if p.z > 1.13: t = min(1, max(0, (p.z - 1.13) / .11)); return (1, 2, t * t * (3 - 2 * t))
    t = min(1, max(0, (p.z - .99) / .09)); return (0, 1, t * t * (3 - 2 * t))
def ribs(o):
    seam(0)(o)
    for x in o.data.vertices:
        z = x.co.z; x.co -= x.normal * (.0030 * math.exp(-((z - 1.165) / .0045) ** 2) + .0030 * math.exp(-((z - 1.035) / .0045) ** 2))  # where jacket, belly and hips meet
        if x.normal.y < -.35 and 1.19 < z < 1.40: x.co -= x.normal * .0020 * max(0, math.sin((z - 1.19) * 6.28318 / .042)) ** 3 * min(1, (abs(x.co.x) - .035) / .02 if abs(x.co.x) > .035 else 0)
put(*loft([(0, .008, 1.462, .070, .052, 2.2), (0, .006, 1.443, .150, .082, 2.4), (0, 0, 1.392, .180, .106, 2.6), (0, -.006, 1.300, .172, .119, 2.7), (0, 0, 1.210, .152, .110, 2.6), (0, .004, 1.135, .137, .098, 2.4), (0, .004, 1.060, .140, .099, 2.4), (0, .004, .990, .160, .108, 2.6), (0, .004, .925, .158, .105, 2.5), (0, .004, .870, .092, .078, 2.2)], 12), trunk, SKIN, 1, 3, ribs)
# ---------------------------------------------------------------- arms
def screw(o): pass
for s in (1,):
    x, X = AX, AX + .012
    both(*disc((x - .010, .01, 1.405), 'x', .050, .022), 'ustkol', STEEL, 0, 1, sharp=40)
    both(*loft([(x + .004, .010, 1.468, .026, .034), (x + .012, .010, 1.446, .050, .056, 2.3), (x + .014, .010, 1.385, .053, .058, 2.2), (x + .010, .010, 1.290, .046, .051), (x + .010, .011, 1.200, .041, .046), (x + .011, .012, 1.158, .034, .040)], 8), 'ustkol', SKIN, 1, 3, seam(1, .010))
    both(*disc((X, .012, 1.125), 'x', .036, .030), 'onkol', STEEL, 0, 1, sharp=40)
    both(*loft([(X, .012, 1.098, .036, .040), (X, .011, 1.060, .043, .047), (X, .008, .990, .038, .043), (X, .004, .925, .030, .036), (X, .002, .897, .026, .032)], 8), 'onkol', SKIN, 1, 3, seam(1, .008))
    both(*disc((X, .002, .884), 'z', .024, .014, 10), 'el', STEEL, 0, 1, sharp=40)
    both(*loft([(X, .002, .874, .018, .027), (X, .000, .855, .021, .038, 2.6), (X - .001, -.004, .815, .020, .045, 2.8), (X - .002, -.005, .784, .017, .043, 2.8)], 8), 'el', SKIN, 1, 3, grain)
    for i in range(4):  # fingers, a little bent and spread
        y = -.040 + i * .0235; L = (.066, .078, .073, .058)[i]; q = (i - 1.5) * .010; r = .0098 - .0006 * abs(i - 1.3); c = -.006
        both(*loft([(X - .002, y, .795, r * 1.02, r), (X - .002, y + q * .35, .787 - L * .33, r * 1.04, r), (X - .003 + c * .4, y + q * .7, .787 - L * .66, r * .98, r * .94), (X - .004 + c, y + q, .787 - L, r * .78, r * .72)], 6), 'parmak', SKIN, 1, 2)
    both(*loft([(X - .004, -.030, .862, .014, .013), (X - .010, -.052, .838, .0125, .0125), (X - .015, -.067, .812, .0115, .0115), (X - .018, -.075, .789, .009, .009)], 6), 'el', SKIN, 1, 2)
# ---------------------------------------------------------------- legs
    h = HX
    both(*disc((h + .012, .002, .905), 'x', .058, .052), 'uyluk', STEEL, 0, 1, sharp=40)
    both(*loft([(h + .006, .000, .905, .052, .060), (h + .008, .000, .872, .076, .084, 2.3), (h + .006, .000, .800, .076, .085, 2.2), (h + .002, -.003, .690, .064, .072), (h, -.004, .590, .053, .060), (h, -.004, .545, .044, .052)], 10), 'uyluk', SKIN, 1, 3, seam(1, -.002))
    both(*disc((h, -.004, .500), 'x', .045, .042), 'baldir', STEEL, 0, 1, sharp=40)
    both(*loft([(h, -.034, .548, .022, .010), (h, -.044, .530, .036, .017, 2.4), (h, -.048, .500, .038, .018, 2.4), (h, -.042, .468, .034, .016, 2.4), (h, -.032, .452, .020, .009)], 8), 'baldir', SKIN, 1, 3, grain)  # knee cap
    both(*loft([(h, -.004, .464, .041, .048), (h, .004, .415, .050, .059), (h, .012, .345, .052, .063), (h, .010, .240, .040, .049), (h, .010, .160, .032, .039), (h, .011, .128, .029, .035)], 8), 'baldir', SKIN, 1, 3, seam(1, .008))
    both(*disc((h, .012, .100), 'x', .028, .032, 12), 'ayak', STEEL, 0, 1, sharp=40)
    v, f = loft([(0, 0, .070, .033, .030, 2.3), (0, 0, .020, .046, .052, 2.6), (0, 0, -.060, .050, .060, 2.7), (0, 0, -.130, .052, .046, 2.7), (0, 0, -.178, .036, .026, 2.5)], 8)  # lying loft: its axis is the foot's length
    v = [(h + a, .012 + c * -1. if False else .012 + c, .046 + b * .80) for a, b, c in v]; v = [(a, b, max(.004, c)) for a, b, c in v]; both(v, f, 'ayak', RUBBER, 1, 3)
print('parts', len(lows), flush=True)
# ---------------------------------------------------------------- one light body, one heavy one; for the pictures the parts stand apart, so that no ray meets a neighbour
def join(L, hi):
    V, F, P, M, BN, sm = [], [], [], [], [], []
    for i, o in enumerate(L):
        a = len(V); off = Vector(((i % 7) * 2.5, (i // 7) * 2.5, 0))
        for x in o.data.vertices: V.append(tuple(x.co + off)); P.append(tuple(x.co)); M.append(o['mat'])
        BN += json.loads(o['bone']) if o['bone'] else [(0, 0, 0)] * len(o.data.vertices)
        for p in o.data.polygons: F.append(tuple(a + k for k in p.vertices))
    m = bpy.data.meshes.new('j'); m.from_pydata(V, [], F); m.update(); o = bpy.data.objects.new('hi' if hi else 'lo', m); C.collection.objects.link(o)
    q = m.attributes.new('opos', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', np.array(P, 'f4').ravel()); q = m.attributes.new('mat', 'FLOAT', 'POINT'); q.data.foreach_set('value', np.array(M, 'f4'))
    active(o); bpy.ops.object.shade_smooth() if hi else bpy.ops.object.shade_smooth_by_angle(angle=math.radians(62)); return o, np.array(P, 'f4'), np.array(BN, 'f4')
hi, _, _ = join(highs, 1); lo, P0, BN = join(lows, 0)
for o in lows + highs: bpy.data.objects.remove(o)
active(lo); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
print('low', len(lo.data.polygons), 'high', len(hi.data.polygons), flush=True)
def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t
m, t = mat('h'); hi.data.materials.append(m); out = t.nodes.new('ShaderNodeOutputMaterial'); em = t.nodes.new('ShaderNodeEmission'); bs = t.nodes.new('ShaderNodeBsdfPrincipled')
at, am, ge = t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeNewGeometry'); at.attribute_name = 'opos'; am.attribute_name = 'mat'
half = t.nodes.new('ShaderNodeVectorMath'); half.operation = 'MULTIPLY_ADD'; half.inputs[1].default_value = (.5,) * 3; half.inputs[2].default_value = (.5,) * 3; t.links.new(ge.outputs['Normal'], half.inputs[0])
cx = t.nodes.new('ShaderNodeCombineXYZ'); t.links.new(am.outputs['Fac'], cx.inputs[0]); t.links.new(ge.outputs['Pointiness'], cx.inputs[1])
offs = t.nodes.new('ShaderNodeVectorMath'); offs.operation = 'ADD'; offs.inputs[1].default_value = (1, 1, 0); t.links.new(at.outputs['Vector'], offs.inputs[0])
m2, t2 = mat('l'); lo.data.materials.append(m2); tex = t2.nodes.new('ShaderNodeTexImage'); b2 = t2.nodes.new('ShaderNodeBsdfPrincipled'); o2 = t2.nodes.new('ShaderNodeOutputMaterial'); t2.links.new(b2.outputs[0], o2.inputs[0]); t2.nodes.active = tex
def bake(kind, src, smp):
    im = bpy.data.images.new(kind, SIZE, SIZE, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; tex.image = im
    if src is not None: t.links.new(src, em.inputs[0]); t.links.new(em.outputs[0], out.inputs[0])
    else: t.links.new(bs.outputs[0], out.inputs[0])
    S.cycles.samples = smp; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); C.view_layer.objects.active = lo
    bpy.ops.object.bake(type='EMIT' if src is not None else kind, use_clear=True, margin=8, use_selected_to_active=True, cage_extrusion=.006, max_ray_distance=.02)
    a = np.empty(SIZE * SIZE * 4, 'f4'); im.pixels.foreach_get(a); print('baked', kind, flush=True); return a.reshape(SIZE, SIZE, 4)[..., :3]
pos = bake('pos', offs.outputs[0], 4) - np.array([1, 1, 0]); nor = bake('nor', half.outputs[0], 4) * 2 - 1; idm = bake('id', cx.outputs[0], 4); nmap = bake('NORMAL', None, 4); ao = bake('AO', None, 48)[..., 0]
# ---------------------------------------------------------------- colours, point by point
def vn(p, sc, seed=0):
    q = p * sc + seed * 17.3 + 100; i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = (i[..., 0] + a) * 374761393 + (i[..., 1] + b) * 668265263 + (i[..., 2] + c) * 2147483647; h = (h ^ (h >> 13)) * 1274126177; h = (h ^ (h >> 16)) & 0xffff
                r = r + h / 65535. * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return r
st = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mixc = lambda A, Bc, k: A * (1 - k[..., None]) + np.asarray(Bc) * k[..., None]
kind = np.round(idm[..., 0]); edge = idm[..., 1]; one = np.ones((SIZE, SIZE, 3)); a, b, c = vn(pos, 9), vn(pos, 38, 1), vn(pos, 130, 2)
vin = one * np.array([.630, .395, .215]); vin = vin * (.95 + .08 * a + .035 * (b - .5))[..., None]; ro = .40 + .10 * b + .05 * c; me = np.zeros((SIZE, SIZE))
# marks: centre, direction they face, radius
MK = [((s * .08, -.004, 1.684), (s, 0, 0), .043) for s in (1, -1)] + [((0, -.12, 1.325), (0, -1, 0), .056), ((0, .10, 1.325), (0, 1, 0), .056)]
MK += [((s * (AX + .06), .010, 1.405), (s, 0, 0), .037) for s in (1, -1)] + [((s * HX, -.07, .500), (0, -1, 0), .027) for s in (1, -1)] + [((s * (HX + .08), 0, .790), (s, 0, 0), .044) for s in (1, -1)] + [((0, -.108, 1.738), (0, -.93, .37), .026)] + [((s * (AX - .008), -.004, .834), (-s, 0, 0), .029) for s in (1, -1)]
for ce, d, r in MK:
    d = np.array(d, 'f4'); d /= np.linalg.norm(d); q = pos - np.array(ce); u = np.cross(d, (0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(u, d); U, W, N0 = q @ u, q @ w, q @ d; R0 = np.hypot(U, W); px = .0011
    on = st(nor @ d, .10, .22) * (np.abs(N0) < (.022 if r in (.044, .029) else .07)) * (kind == SKIN); chess = np.where(U * W > 0, 1., 0.); soft = st(np.minimum(np.abs(U), np.abs(W)), 0, px); chess = .5 + (chess - .5) * soft
    ink = np.asarray([.80, .52, .012]) * (1 - chess[..., None]) + np.asarray([.014, .014, .016]) * chess[..., None]; ring = st(R0, r * .86 - px, r * .86 + px); ink = mixc(ink, (.014, .014, .016), ring); k = on * (1 - st(R0, r - px, r + px)) * (1 - .55 * st(b * .6 + c * .4, .66, .74))
    vin = vin * (1 - k[..., None]) + ink * k[..., None]; ro = ro * (1 - k) + .38 * k
# many crashes: grey rubs, dirt in the hollows, dark scuffs, dusty feet
rub = st(vn(pos * np.array([1, 1, .5]), 34, 4) * .55 + b * .2 + a * .25, .62, .74) * .30; vin = mixc(vin, (.30, .235, .165), rub); wp = pos + .012 * np.stack([vn(pos, 30, 8), vn(pos, 30, 9), vn(pos, 30, 10)], -1); scf = st(vn(wp * np.array([.35, .35, 1]) @ np.array([[.87, 0, .5], [0, 1, 0], [-.5, 0, .87]]), 260, 5) * .5 + vn(pos, 11, 6) * .5, .74, .80) * .5; vin = mixc(vin, (.075, .065, .06), scf); ro = ro + .14 * rub + .10 * scf
vin = mixc(vin, (.10, .068, .040), (1 - st(ao, .35, .95)) * .55); vin = mixc(vin, (.66, .47, .28), st(edge, .515, .56) * .35)
rub_ = one * np.array([.020, .020, .021]) * (.8 + .5 * b)[..., None]; rub_ = mixc(rub_, (.20, .155, .11), st(.10 - pos[..., 2] + .03 * a, .02, .09) * .45)
stl = one * np.array([.32, .325, .335]) * (.75 + .4 * vn(pos * np.array([.2, 1, 1]), 90, 7))[..., None]; grease = 1 - st(ao, .30, .85); stl = mixc(stl, (.03, .026, .022), grease * .7)
col = np.where((kind == SKIN)[..., None], vin, np.where((kind == STEEL)[..., None], stl, rub_)); ro = np.where(kind == SKIN, ro, np.where(kind == STEEL, .30 + .22 * b + .3 * grease, .74 + .1 * b)); me = np.where(kind == STEEL, .92 * (1 - .6 * grease), 0.)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 1e-6, 1) ** (1 / 2.4) - .055)
def webp(a, q): f = io.BytesIO(); Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype('u1')).save(f, 'WEBP', quality=q, method=6); return f.getvalue()
pics = [webp(srgb(col), 82), webp(nmap, 84), webp(np.stack([ao, ro, me], -1), 78)]
# ---------------------------------------------------------------- the file: small numbers instead of long ones
d = lo.data; d.calc_loop_triangles(); uv = np.empty(len(d.loops) * 2, 'f4'); d.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); cn = np.array([x.vector for x in d.corner_normals], 'f4')
seen, V, I = {}, [], []
for tr in d.loop_triangles:
    for l in tr.loops:
        vi = d.loops[l].vertex_index; k = (vi, *np.round(uv[l] * 65535).astype(int), *np.round(cn[l] * 127).astype(int))
        if k not in seen: seen[k] = len(V); V.append(k)
        I.append(seen[k])
V = np.array(V); vi = V[:, 0]; yup = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
pq = np.round(yup(P0[vi]) / 2 * 32767).astype('<i2'); nq = np.clip(yup(V[:, 3:6]), -127, 127).astype('i1'); uq = np.stack([V[:, 1], 65535 - V[:, 2]], 1).clip(0, 65535).astype('<u2'); bq = np.stack([BN[vi, 0], BN[vi, 1], np.round(BN[vi, 2] * 255)], 1).astype('u1')
blob, views, acc = b'', [], []
def add(b):
    global blob
    blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}); blob += b; return len(views) - 1
def accs(a, ty, comp, norm=False): acc.append({'bufferView': add(a.tobytes()), 'componentType': comp, 'count': len(a), 'type': ty, **({'normalized': True} if norm else {})}); return len(acc) - 1
A = {'POSITION': accs(pq, 'VEC3', 5122, True), 'NORMAL': accs(nq, 'VEC3', 5120, True), 'TEXCOORD_0': accs(uq, 'VEC2', 5123, True), '_BONE': accs(bq, 'VEC3', 5121)}; ix = accs(np.array(I, '<u2'), 'SCALAR', 5123)
imgs = [{'bufferView': add(p), 'mimeType': 'image/webp'} for p in pics]
J = {'asset': {'version': '2.0', 'generator': 'tools/manken.py'}, 'nodes': [{'mesh': 0, 'name': 'manken', 'extras': {'bones': [[n, p, round(x, 4), round(z, 4), round(-y, 4)] for n, p, (x, y, z) in B]}}], 'meshes': [{'primitives': [{'attributes': A, 'indices': ix, 'material': 0}]}], 'accessors': acc, 'bufferViews': views, 'images': imgs, 'textures': [{'source': i} for i in range(3)],
     'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 2}}, 'normalTexture': {'index': 1}}], 'buffers': [{'byteLength': len(blob)}]}
j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); blob += b'\0' * (-len(blob) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
print('done', len(V), 'points', len(I) // 3, 'triangles', [len(p) for p in pics], 'file', 28 + len(j) + len(blob))
