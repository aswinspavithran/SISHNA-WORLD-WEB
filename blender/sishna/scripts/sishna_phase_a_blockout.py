# SISHNA-WORLD — Phase A: Sishna body + head blockout (real Blender geometry)
# Run: blender --background --factory-startup --python scripts/sishna_phase_a_blockout.py
# Builds a proportioned A-pose blockout from landmark measurements, organizes the
# required collections, adds studio cameras/lights, saves milestone .blend files.
import bpy, os, math
from mathutils import Vector, Euler

# ---------------------------------------------------------------- config
BLEND_DIR = "/home/z/my-project/sishna-world/blender/sishna/blend"
REF_IMG = "/home/z/my-project/upload/Sishna and Aswin Character Sheets.png"
os.makedirs(BLEND_DIR, exist_ok=True)

H = 1.65  # total height (m), ~7.9 heads

vclean_done = False
def vclean():
    global vclean_done
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)
    vclean_done = True

vclean()  # clear factory startup scene (Cube, Camera, Light)

# landmark heights
Z = dict(sole=0.0, ankle=0.078, knee=0.455, mid_thigh=0.68, crotch=0.815,
         hip=0.92, navel=1.01, waist=1.06, underbust=1.145, bust=1.205,
         armpit=1.29, shoulder=1.385, neck_base=1.415, chin=1.452,
         mouth=1.504, nose_tip=1.522, eye=1.545, brow=1.573, vertex=1.65)

# ---------------------------------------------------------------- mesh helpers
def finish(obj, smooth=True, subsurf=1):
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    if subsurf:
        m = obj.modifiers.new("Subsurf", 'SUBSURF')
        m.levels = 1
        m.render_levels = 1
    return obj

def loft_rings(name, rings, seg=24, mat=None, coll=None, caps=True):
    """rings: list of (center:Vector, u:Vector semi-axis, v:Vector semi-axis).
    u/v are the two ellipse semi-axis VECTORS (direction*length). Bridges rings, caps ends."""
    verts, faces = [], []
    for (c, u, vv) in rings:
        for i in range(seg):
            a = 2 * math.pi * i / seg
            verts.append(tuple(c + u * math.cos(a) + vv * math.sin(a)))
    n = len(rings)
    for r in range(n - 1):
        for i in range(seg):
            i2 = (i + 1) % seg
            faces.append((r * seg + i, r * seg + i2, (r + 1) * seg + i2, (r + 1) * seg + i))
    if caps:
        for idx, r in ((len(verts), 0), (len(verts) + 1, n - 1)):
            c = rings[r][0]
            verts.append(tuple(c))
            ci = idx
            base = r * seg
            for i in range(seg):
                i2 = (i + 1) % seg
                if r == 0:  # start cap: reversed winding for outward normal
                    faces.append((ci, base + i2, base + i, ci))
                else:
                    faces.append((ci, base + i, base + i2, ci))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    ob = bpy.data.objects.new(name, me)
    if mat:
        ob.data.materials.append(mat)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return finish(ob)

def capsule(name, p0, p1, r0, r1, seg=20, mat=None, coll=None, cap_seg=3):
    """Tapered capsule with rounded hemispherical ends between two points."""
    p0, p1 = Vector(p0), Vector(p1)
    axis = (p1 - p0)
    L = axis.length
    axis_n = axis.normalized()
    up = Vector((0, 0, 1)) if abs(axis_n.z) < 0.95 else Vector((1, 0, 0))
    u = axis_n.cross(up).normalized()
    vv = axis_n.cross(u).normalized()
    rings = []
    # start cap (shrink toward p0 - axis*?)
    for s in range(cap_seg, 0, -1):
        t = s / (cap_seg + 1)          # 1..>0 ; radius factor sin, offset -cos
        ang = t * (math.pi / 2)
        rr = r0 * math.cos(ang) * 0.98
        off = -r0 * math.sin(ang)
        rings.append((p0 + axis_n * off, u * rr, vv * rr))
    body = 5
    for s in range(body + 1):
        f = s / body
        rr = r0 + (r1 - r0) * f
        rings.append((p0 + axis * f, u * rr, vv * rr))
    for s in range(1, cap_seg + 1):
        ang = s / (cap_seg + 1) * (math.pi / 2)
        rr = r1 * math.cos(ang) * 0.98
        off = r1 * math.sin(ang)
        rings.append((p1 + axis_n * off, u * rr, vv * rr))
    return loft_rings(name, rings, seg=seg, mat=mat, coll=coll)

def ellipsoid(name, center, axes, seg=24, rings=16, mat=None, coll=None, rot=None):
    """center: Vector; axes: (u,v,w) semi-axis VECTORS; rot: (rx,ry,rz) radians
    applied to the vertex offsets around the ellipsoid center (baked, not object rotation)."""
    verts, faces = [], []
    u, vv, w = [Vector(a) for a in axes]
    rotm = Euler(rot, 'XYZ').to_matrix() if rot else None
    for j in range(1, rings - 1):
        phi = math.pi * j / (rings - 1) - math.pi / 2   # -pi/2..pi/2
        cp, sp = math.cos(phi), math.sin(phi)
        for i in range(seg):
            a = 2 * math.pi * i / seg
            off = u * cp * math.cos(a) + vv * cp * math.sin(a) + w * sp
            if rotm:
                off = rotm @ off
            verts.append(tuple(Vector(center) + off))
    # poles
    bot = len(verts); verts.append(tuple(Vector(center) - w))
    top = len(verts); verts.append(tuple(Vector(center) + w))
    for i in range(seg):
        i2 = (i + 1) % seg
        faces.append((bot, i, i2, bot))
        row0 = (rings - 3) * seg
        faces.append((top, row0 + i2, row0 + i, top))
    for j in range(rings - 3):
        for i in range(seg):
            i2 = (i + 1) % seg
            faces.append((j * seg + i, j * seg + i2, (j + 1) * seg + i2, (j + 1) * seg + i))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    ob = bpy.data.objects.new(name, me)
    if mat:
        ob.data.materials.append(mat)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return finish(ob)

# ---------------------------------------------------------------- materials
def pmat(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    return m

MAT = dict(
    clay=pmat("Mat_Blockout_Clay", (0.612, 0.545, 0.492), 0.62),
    eye=pmat("Mat_Eye_Blockout", (0.82, 0.84, 0.86), 0.12),
    brow=pmat("Mat_Brow_Hair", (0.129, 0.088, 0.066), 0.45),
    lips=pmat("Mat_Lips_Blockout", (0.475, 0.267, 0.247), 0.35),
)

# ---------------------------------------------------------------- collections
def coll_of(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c

C_BODY = coll_of("SISHNA_BODY")
C_HEAD = coll_of("SISHNA_HEAD")
C_EYES = coll_of("SISHNA_EYES")
C_HAIR = coll_of("SISHNA_HAIR")
C_CLOTH = coll_of("SISHNA_CLOTHING")
C_ACC = coll_of("SISHNA_ACCESSORIES")
C_ARM = coll_of("SISHNA_ARMATURE")
C_FACEC = coll_of("SISHNA_FACIAL_CONTROLS")
C_LIGHT = coll_of("SISHNA_LIGHTING")
C_CAM = coll_of("SISHNA_CAMERAS")
C_REF = coll_of("REFERENCE_IMAGES")

def mark(coll, text):
    e = bpy.data.objects.new(f"NOTE_{coll.name}", None)
    e.empty_display_size = 0.02
    e.location = (0, 0, 0)
    coll.objects.link(e)
    e["phase_note"] = text

mark(C_HAIR, "Phase C: long wavy open hair, tied variant, bun variant")
mark(C_CLOTH, "Phase C: teal embroidered kurta + cream trousers (modular, unmerged)")
mark(C_ACC, "Phase C+: sandals, earrings, bindi, glasses etc.")
mark(C_ARM, "Phase E: humanoid skeleton (A-pose, deformation-ready)")
mark(C_FACEC, "Phase E: facial controls (blink, smile, surprise)")

# ---------------------------------------------------------------- torso
clay = MAT["clay"]
torso_rings = [
    (Vector((0, 0.004, 0.792)), Vector((0.072, 0, 0)), Vector((0, 0.064, 0))),
    (Vector((0, 0.004, 0.805)), Vector((0.100, 0, 0)), Vector((0, 0.086, 0))),
    (Vector((0, 0.014, 0.875)), Vector((0.138, 0, 0)), Vector((0, 0.108, 0))),
    (Vector((0, 0.018, Z['hip'])), Vector((0.146, 0, 0)), Vector((0, 0.106, 0))),
    (Vector((0, 0.012, 0.965)), Vector((0.134, 0, 0)), Vector((0, 0.096, 0))),
    (Vector((0, 0.006, Z['navel'])), Vector((0.124, 0, 0)), Vector((0, 0.088, 0))),
    (Vector((0, 0.002, Z['waist'])), Vector((0.108, 0, 0)), Vector((0, 0.076, 0))),
    (Vector((0, -0.004, Z['underbust'])), Vector((0.116, 0, 0)), Vector((0, 0.080, 0))),
    (Vector((0, -0.014, Z['bust'])), Vector((0.127, 0, 0)), Vector((0, 0.090, 0))),
    (Vector((0, -0.006, Z['armpit'])), Vector((0.127, 0, 0)), Vector((0, 0.080, 0))),
    (Vector((0, 0.000, 1.362)), Vector((0.112, 0, 0)), Vector((0, 0.062, 0))),
    (Vector((0, -0.004, Z['neck_base'])), Vector((0.056, 0, 0)), Vector((0, 0.046, 0))),
]
loft_rings("Body_Torso", torso_rings, seg=28, mat=clay, coll=C_BODY)

# chest + glutes as separate forms (keeps silhouette female, removable later)
for s, tag in ((+1, "L"), (-1, "R")):
    ellipsoid(f"Body_Breast_{tag}", (s * 0.055, -0.074, 1.198),
              ((0.055, 0, 0), (0, 0.053, 0), (0, 0, 0.055)), mat=clay, coll=C_BODY)
    ellipsoid(f"Body_Glute_{tag}", (s * 0.056, 0.052, 0.885),
              ((0.062, 0, 0), (0, 0.064, 0), (0, 0, 0.070)), mat=clay, coll=C_BODY)

# ---------------------------------------------------------------- neck & head
capsule("Body_Neck", (0, -0.008, 1.398), (0, -0.005, 1.478), 0.047, 0.051, mat=clay, coll=C_BODY)

ellipsoid("Head_Skull", (0, -0.006, 1.556),
          ((0.070, 0, 0), (0, 0.086, 0), (0, 0, 0.100)), mat=clay, coll=C_HEAD)
ellipsoid("Head_JawFace", (0, -0.026, 1.498),
          ((0.058, 0, 0), (0, 0.070, 0), (0, 0, 0.062)), mat=clay, coll=C_HEAD)
# nose: bridge wedge + tip ball + nostril base
capsule("Nose_Bridge", (0, -0.070, 1.575), (0, -0.093, 1.535), 0.010, 0.009,
        seg=14, mat=clay, coll=C_HEAD)
ellipsoid("Nose_Tip", (0, -0.096, 1.522), ((0.011, 0, 0), (0, 0.010, 0), (0, 0, 0.009)),
          seg=16, rings=10, mat=clay, coll=C_HEAD)
ellipsoid("Nose_Base", (0, -0.090, 1.516), ((0.019, 0, 0), (0, 0.009, 0), (0, 0, 0.007)),
          seg=16, rings=10, mat=clay, coll=C_HEAD)
# lips
ellipsoid("Lips_Upper", (0, -0.092, 1.505),
          ((0.015, 0, 0), (0, 0.006, 0), (0, 0, 0.0055)), seg=16, rings=10, mat=MAT['lips'], coll=C_HEAD)
ellipsoid("Lips_Lower", (0, -0.091, 1.495),
          ((0.012, 0, 0), (0, 0.007, 0), (0, 0, 0.007)), seg=16, rings=10, mat=MAT['lips'], coll=C_HEAD)
# brows + ears per side
for s, tag in ((+1, "L"), (-1, "R")):
    ellipsoid(f"Head_Brow_{tag}", (s * 0.033, -0.084, 1.570),
              ((0.0165, 0, 0), (0, 0.007, 0), (0, 0, 0.0045)), seg=14, rings=8,
              mat=MAT['brow'], coll=C_HEAD, rot=(0, math.radians(-10) * s, 0))
    ellipsoid(f"Head_Ear_{tag}", (s * 0.069, 0.006, 1.548),
              ((0.007, 0, 0), (0, 0.019, 0), (0, 0, 0.029)), seg=12, rings=10, mat=clay, coll=C_HEAD)

# ---------------------------------------------------------------- eyes (almond mounds + lash line; real lids in Phase B)
for s, tag in ((+1, "L"), (-1, "R")):
    ellipsoid(f"Head_EyeMound_{tag}", (s * 0.031, -0.079, Z['eye']),
              ((0.0155, 0, 0), (0, 0.010, 0), (0, 0, 0.009)), seg=16, rings=10,
              mat=clay, coll=C_HEAD, rot=(0, math.radians(-8) * s, 0))
    ellipsoid(f"Eyeball_{tag}", (s * 0.030, -0.070, Z['eye']),
              ((0.0118, 0, 0), (0, 0.0118, 0), (0, 0, 0.0118)), seg=20, rings=14, mat=MAT['eye'], coll=C_EYES)
    ellipsoid(f"Head_LashLine_{tag}", (s * 0.031, -0.084, Z['eye'] + 0.004),
              ((0.0150, 0, 0), (0, 0.005, 0), (0, 0, 0.0028)), seg=14, rings=8,
              mat=MAT['brow'], coll=C_HEAD, rot=(0, math.radians(-8) * s, 0))

# ---------------------------------------------------------------- arms (A-pose, frontal plane)
def arm(side, tag):
    S = Vector((side * 0.168, -0.006, Z['shoulder'] - 0.017))
    E = Vector((side * 0.338, -0.018, 1.190))
    W = Vector((side * 0.508, -0.030, 1.006))
    ellipsoid(f"Arm_Deltoid_{tag}", S + Vector((side * 0.012, 0, 0)),
              ((0.054, 0, 0), (0, 0.052, 0), (0, 0, 0.056)), mat=clay, coll=C_BODY)
    capsule(f"Arm_Upper_{tag}", S, E, 0.046, 0.038, mat=clay, coll=C_BODY)
    capsule(f"Arm_Lower_{tag}", E, W, 0.037, 0.027, mat=clay, coll=C_BODY)
    d = (W - E).normalized()
    up = Vector((0, 0, 1))
    u = d.cross(up).normalized() * side        # spread axis points outward
    vv = d.cross(u).normalized()
    # palm: flattened ellipsoid oriented along d
    pc = W + d * 0.052
    ellipsoid(f"Palm_{tag}", pc, (u * 0.031, vv * 0.014, d * 0.055), mat=clay, coll=C_BODY)
    # fingers along d, fanned along u
    tipbase = W + d * 0.098
    specs = [("Thumb", 0.024, 0.058, 0.0095, Vector((-side * 0.012, -0.030, -0.012))),
             ("Index", 0.013, 0.070, 0.0082, Vector((0, -0.006, 0))),
             ("Middle", 0.004, 0.077, 0.0085, Vector((0, -0.010, 0))),
             ("Ring", -0.005, 0.071, 0.0080, Vector((0, -0.008, 0))),
             ("Pinky", -0.014, 0.056, 0.0070, Vector((0, -0.005, 0)))]
    for nm, off, ln, r, tilt in specs:
        base = tipbase + u * off + Vector((0, 0, 0.004))
        tip = base + (d * ln + tilt * (0.9 if nm == "Thumb" else 0.35))
        capsule(f"Finger_{nm}_{tag}", base, tip, r, r * 0.62, seg=10, mat=clay, coll=C_BODY)

arm(+1, "L")
arm(-1, "R")

# ---------------------------------------------------------------- legs & feet
def leg(side, tag):
    Hip = Vector((side * 0.079, 0.002, 0.835))
    Kne = Vector((side * 0.070, -0.006, Z['knee']))
    Ank = Vector((side * 0.048, 0.004, Z['ankle']))
    capsule(f"Leg_Thigh_{tag}", Hip, Kne, 0.084, 0.055, mat=clay, coll=C_BODY)
    capsule(f"Leg_Calf_{tag}", Kne, Ank, 0.052, 0.030, mat=clay, coll=C_BODY)
    capsule(f"Leg_CalfBulge_{tag}", Vector((side * 0.064, -0.004, 0.375)),
            Vector((side * 0.058, 0.008, 0.235)), 0.038, 0.046, mat=clay, coll=C_BODY)
    # foot: loft along -Y (toes forward), heel sphere; toes modeled in Phase B
    X = Vector((1, 0, 0))
    foot_cx = side * 0.049
    fr = [(Vector((foot_cx, 0.075, 0.050)), X * 0.033, Vector((0, 0, 0.048))),
          (Vector((foot_cx, 0.010, 0.041)), X * 0.041, Vector((0, 0, 0.040))),
          (Vector((foot_cx, -0.070, 0.033)), X * 0.045, Vector((0, 0, 0.031))),
          (Vector((foot_cx, -0.140, 0.027)), X * 0.039, Vector((0, 0, 0.023))),
          (Vector((foot_cx, -0.158, 0.024)), X * 0.030, Vector((0, 0, 0.019))),
          (Vector((foot_cx, -0.170, 0.021)), X * 0.018, Vector((0, 0, 0.014))),
          (Vector((foot_cx, -0.176, 0.019)), X * 0.007, Vector((0, 0, 0.007)))]
    loft_rings(f"Foot_Body_{tag}", fr, seg=20, mat=clay, coll=C_BODY)
    ellipsoid(f"Foot_Heel_{tag}", (foot_cx, 0.058, 0.055),
              ((0.034, 0, 0), (0, 0.042, 0), (0, 0, 0.048)), seg=16, rings=12, mat=clay, coll=C_BODY)

leg(+1, "L")
leg(-1, "R")

# ---------------------------------------------------------------- reference image
if os.path.exists(REF_IMG):
    img = bpy.data.images.load(REF_IMG)
    e = bpy.data.objects.new("REF_Sishna_CharacterSheet", None)
    e.empty_display_type = 'IMAGE'
    e.data = img
    e.empty_display_size = 1.65
    e.rotation_euler = (math.radians(90), 0, math.radians(180))
    e.location = (0, -0.85, 0.825)
    C_REF.objects.link(e)

# ---------------------------------------------------------------- cameras & lights
def add_cam(name, loc, target, ortho=None, lens=60):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    if ortho:
        cd.type = 'ORTHO'
        cd.ortho_scale = ortho
    cam = bpy.data.objects.new(name, cd)
    cam.location = loc
    C_CAM.objects.link(cam)
    t = bpy.data.objects.new(f"TGT_{name[4:]}", None)
    t.empty_display_size = 0.05
    t.location = target
    C_CAM.objects.link(t)
    c = cam.constraints.new('TRACK_TO')
    c.target = t
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'
    return cam

add_cam("CAM_Front", (0, -4.2, 0.95), (0, 0, 0.88), ortho=1.9)
add_cam("CAM_Side", (4.2, 0, 0.95), (0, 0, 0.88), ortho=1.9)
add_cam("CAM_Back", (0, 4.2, 0.95), (0, 0, 0.88), ortho=1.9)
add_cam("CAM_ThreeQuarter", (2.7, -3.0, 1.20), (0, 0, 0.82), lens=55)
add_cam("CAM_HeadCloseup", (0.10, -0.60, 1.50), (0, -0.03, 1.528), lens=80)

def add_light(name, loc, energy, size):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    C_LIGHT.objects.link(lo)
    return lo

tgt = bpy.data.objects.new("Studio_Target", None)
tgt.location = (0, 0, 0.95)
C_LIGHT.objects.link(tgt)
for nm, loc, en, sz in (("Studio_Key", (-1.7, -2.5, 2.0), 95, 1.6),
                        ("Studio_Fill", (2.0, -1.9, 1.3), 42, 1.8),
                        ("Studio_Rim", (0.4, 2.4, 1.9), 70, 1.4)):
    lo = add_light(nm, loc, en, sz)
    c = lo.constraints.new('TRACK_TO')
    c.target = tgt
    c.track_axis = 'TRACK_NEGATIVE_Z'
    c.up_axis = 'UP_Y'

# ---------------------------------------------------------------- scene settings
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 32
sc.cycles.use_denoising = True
sc.cycles.sample_clamp_direct = 8.0
sc.cycles.sample_clamp_indirect = 8.0
sc.render.resolution_x = 560
sc.render.resolution_y = 760
sc.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new("Studio_World")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.72, 0.73, 0.75, 1)
bg.inputs[1].default_value = 0.55

# ---------------------------------------------------------------- save + report
bpy.ops.file.pack_all()
stats = {}
tot = 0
for c in (C_BODY, C_HEAD, C_EYES):
    n_mesh = 0
    for o in c.objects:
        if o.type == 'MESH':
            n_mesh += 1
            tot += len(o.data.vertices)
    stats[c.name] = n_mesh
dg = bpy.context.evaluated_depsgraph_get()
mins = Vector((9e9, 9e9, 9e9)); maxs = Vector((-9e9, -9e9, -9e9))
for o in list(C_BODY.objects) + list(C_HEAD.objects) + list(C_EYES.objects):
    if o.type != 'MESH':
        continue
    oe = o.evaluated_get(dg)
    for corner in oe.bound_box:
        wv = oe.matrix_world @ Vector(corner)
        mins = Vector(map(min, mins, wv)); maxs = Vector(map(max, maxs, wv))

print("=== PHASE A REPORT ===")
print("collections:", [c.name for c in bpy.data.collections])
print("mesh objects per collection:", stats)
print("total base verts:", tot)
print("bbox min", tuple(round(x, 3) for x in mins), "max", tuple(round(x, 3) for x in maxs))
print("height:", round(maxs.z - mins.z, 3), "m  width:", round(maxs.x - mins.x, 3), "m")

f01 = os.path.join(BLEND_DIR, "Sishna_01_Blockout.blend")
bpy.ops.wm.save_as_mainfile(filepath=f01, compress=True)
print("saved:", f01, os.path.getsize(f01), "bytes")
fM = os.path.join(BLEND_DIR, "Sishna_Master.blend")
bpy.ops.wm.save_as_mainfile(filepath=fM, compress=True)
print("saved:", fM, os.path.getsize(fM), "bytes")
