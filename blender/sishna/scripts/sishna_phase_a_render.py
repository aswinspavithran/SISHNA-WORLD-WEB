# SISHNA-WORLD — Phase A verify + render: reopens the milestone .blend and renders every camera.
import bpy, os, sys

BLEND = "/home/z/my-project/sishna-world/blender/sishna/blend/Sishna_01_Blockout.blend"
OUT = "/home/z/my-project/sishna-world/blender/sishna/previews/phase_a"
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=BLEND)
sc = bpy.context.scene
print("REOPENED:", BLEND)
print("collections:", sorted(c.name for c in bpy.data.collections))
print("objects:", len(bpy.data.objects), " meshes:", len(bpy.data.meshes))

# structural checks
need = ["SISHNA_BODY", "SISHNA_HEAD", "SISHNA_EYES", "SISHNA_HAIR", "SISHNA_CLOTHING",
        "SISHNA_ACCESSORIES", "SISHNA_ARMATURE", "SISHNA_FACIAL_CONTROLS",
        "SISHNA_LIGHTING", "SISHNA_CAMERAS"]
missing = [n for n in need if n not in bpy.data.collections]
print("missing collections:", missing or "NONE")
tot = sum(len(m.vertices) for m in bpy.data.meshes)
print("total verts (all meshes):", tot)
zs = [o.matrix_world.translation.z for o in bpy.data.objects if o.type == 'MESH']
print("ground clearance check: min object z =", round(min(zs), 4))

CAMS = ["CAM_Front", "CAM_Side", "CAM_Back", "CAM_ThreeQuarter", "CAM_HeadCloseup"]
sc.render.image_settings.file_format = 'PNG'
sc.render.resolution_x = 560
sc.render.resolution_y = 760
for nm in CAMS:
    cam = bpy.data.objects.get(nm)
    if not cam:
        print("MISSING CAMERA:", nm)
        continue
    sc.camera = cam
    sc.render.filepath = os.path.join(OUT, f"Sishna_01_{nm[4:]}.png")
    bpy.ops.render.render(write_still=True)
    p = sc.render.filepath
    print("RENDERED:", p, os.path.getsize(p), "bytes")
print("VERIFY DONE")
