"""Mapa interno no estilo SamoelColt (Blender, sem IA): paredes cortadas, sem teto, vista isométrica.

Uso: blender -b --factory-startup -P tools/samoel_interior.py -- <pasta_mapa> <saida.png> [largura altura]
Lê <pasta>/cena.json (de tools/samoel_mall.py) e chao_samoel.png (4 px por px da planta).
Grava a imagem (fundo transparente) e <saida>.json com a projeção px da planta -> px da imagem.
"""
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
D = Path(argv[0]).resolve()
OUT = str(Path(argv[1]).resolve())
RW, RH = (int(argv[2]), int(argv[3])) if len(argv) > 3 else (3840, 2160)
cena = json.loads((D / "cena.json").read_text(encoding="utf-8"))
K = 0.12                 # metros por px da planta (estimativa de escala; só muda o tamanho geral)
HP = 0.8                 # paredes bem baixas: não escondem os números do layout no chão
W0, H0 = cena["tam"]


def P(x, y, z=0.0):
    return Vector((x * K, -y * K, z))


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def mat(nome, cor, rough=0.9, emit=None, emit_forca=0.0, alpha=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*cor, 1)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = emit_forca
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


def mat_pintado(nome, cor, var=0.12, escala=0.35):
    m = mat(nome, cor, 0.95)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = escala
    nz.inputs["Detail"].default_value = 6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].color = (*[c * (1 - var) for c in cor], 1)
    rp.color_ramp.elements[1].color = (*[min(1, c * (1 + var)) for c in cor], 1)
    nt.links.new(nz.outputs["Fac"], rp.inputs[0])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    return m


def obj_from_bm(bm, nome, mats):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nome, me)
    for m in mats:
        o.data.materials.append(m)
    sc.collection.objects.link(o)
    return o


def extrudar(pts, h, mats, nome):
    bm = bmesh.new()
    vb = [bm.verts.new(P(*q)) for q in pts]
    try:
        face = bm.faces.new(vb)
    except ValueError:
        bm.free()
        return None
    bmesh.ops.recalc_face_normals(bm, faces=[face])
    if face.normal.z < 0:
        face.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, h))
    for fc in bm.faces:
        fc.material_index = 1 if fc.normal.z > 0.5 else 0
    return obj_from_bm(bm, nome, mats)


# ---------------- piso ----------------
img = bpy.data.images.load(str(D / "chao_samoel.png"))
mc = bpy.data.materials.new("piso")
mc.use_nodes = True
nt = mc.node_tree
b = nt.nodes["Principled BSDF"]
b.inputs["Roughness"].default_value = 1.0
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = img
tex.interpolation = "Cubic"
nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
try:
    mc.surface_render_method = "DITHERED"
except Exception:
    pass
bm = bmesh.new()
vs = [bm.verts.new(P(*c)) for c in [(0, 0), (W0, 0), (W0, H0), (0, H0)]]
f = bm.faces.new(vs)
uv = bm.loops.layers.uv.new()
for lp, (u, v) in zip(f.loops, [(0, 1), (1, 1), (1, 0), (0, 0)]):
    lp[uv].uv = (u, v)
obj_from_bm(bm, "piso", [mc])

# ---------------- paredes (cortadas, topo escuro como nos mapas internos do SamoelColt) ----------------
M_PAREDE = mat_pintado("parede", srgb("#c4bcae"), 0.08, 0.5)
M_TOPO = mat("topo", srgb("#2a2f3a"), 0.9)
M_PILAR = mat_pintado("pilar", srgb("#a99f90"), 0.08, 0.5)
for i, p in enumerate(cena["paredes"]):
    extrudar(p["pts"], HP, [M_PAREDE, M_TOPO], f"parede{i}")
for i, p in enumerate(cena["pilares"]):
    extrudar(p["pts"], HP + 0.5, [M_PILAR, M_TOPO], f"pilar{i}")
# parede externa: faixa ao longo do contorno da planta
cont = cena["contorno"]
for k in range(len(cont)):
    a, bb = P(*cont[k]), P(*cont[(k + 1) % len(cont)])
    d = bb - a
    if d.length < 0.05:
        continue
    bpy.ops.mesh.primitive_cube_add(size=1, location=((a + bb) / 2) + Vector((0, 0, (HP + 0.4) / 2)),
                                    rotation=(0, 0, math.atan2(d.y, d.x)))
    o = bpy.context.active_object
    o.scale = (d.length + 0.4, 0.4, HP + 0.4)
    o.data.materials.append(M_PAREDE)

# ---------------- vão do átrio: poço até o andar de baixo (plantas de C3_laTooth) ----------------
ZB = -4.0
antes = set(bpy.data.objects)
if cena.get("vao"):
    vp = cena["vao"]
    M_BAIXO = mat_pintado("piso_baixo", srgb("#566270"), 0.08, 0.4)
    M_GRADE = mat("grade", srgb("#2a2f3a"), 0.6)
    bm = bmesh.new()
    vb = [bm.verts.new(P(q[0], q[1], ZB)) for q in vp]
    bm.faces.new(vb)
    obj_from_bm(bm, "piso_baixo", [M_BAIXO])
    for k in range(len(vp)):
        a, bb = P(*vp[k]), P(*vp[(k + 1) % len(vp)])
        d = bb - a
        if d.length < 0.05:
            continue
        ang = math.atan2(d.y, d.x)
        bpy.ops.mesh.primitive_cube_add(size=1, location=((a + bb) / 2) + Vector((0, 0, ZB / 2)), rotation=(0, 0, ang))
        o = bpy.context.active_object
        o.scale = (d.length + 0.2, 0.2, -ZB)
        o.data.materials.append(M_PAREDE)
        bpy.ops.mesh.primitive_cube_add(size=1, location=((a + bb) / 2) + Vector((0, 0, 0.45)), rotation=(0, 0, ang))
        o = bpy.context.active_object
        o.scale = (d.length + 0.1, 0.08, 0.9)
        o.data.materials.append(M_GRADE)

# ---------------- marco: fonte do átrio (ícone oficial T_UI_iconMap_Lm_Liminal: bacia octogonal de tijolo + escultura de água em anel) ----------------
fa = cena["fonte_atrio"]
c = P(*fa["centro"])
antes_fonte = set(bpy.data.objects)
r = fa["raio"] * K
m_tijolo = mat_pintado("tijolo", srgb("#9a5a45"), 0.10, 2.0)
m_agua = mat("agua", srgb("#3fb7b0"), 0.1, emit=srgb("#3fd8cc"), emit_forca=1.2)
m_escultura = mat("escultura", srgb("#5fe0d4"), 0.15, emit=srgb("#5fe0d4"), emit_forca=2.5, alpha=0.85)
m_canteiro = mat("canteiro", srgb("#5d7a3a"), 0.9)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r, depth=0.9, location=(c.x, c.y, 0.45), rotation=(0, 0, math.pi / 8))
bpy.context.active_object.data.materials.append(m_tijolo)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r * 0.86, depth=0.1, location=(c.x, c.y, 0.86), rotation=(0, 0, math.pi / 8))
bpy.context.active_object.data.materials.append(m_canteiro)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r * 0.62, depth=1.4, location=(c.x, c.y, 1.2), rotation=(0, 0, math.pi / 8))
bpy.context.active_object.data.materials.append(m_tijolo)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=r * 0.55, depth=0.1, location=(c.x, c.y, 1.92), rotation=(0, 0, math.pi / 8))
bpy.context.active_object.data.materials.append(m_agua)
bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.42, minor_radius=r * 0.09, location=(c.x, c.y, 1.9 + r * 0.5), rotation=(math.radians(90), 0, math.radians(45)))
bpy.context.active_object.data.materials.append(m_escultura)
for k, ang in enumerate((-25, 25)):
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=r * 0.12, radius2=0.02, depth=r * 1.1,
                                    location=(c.x, c.y, 1.9 + r * 0.95), rotation=(math.radians(ang), 0, math.radians(45)))
    bpy.context.active_object.data.materials.append(m_escultura)
if fa.get("nivel") == -1:          # a fonte fica no andar de baixo
    for o in set(bpy.data.objects) - antes_fonte:
        o.location.z += ZB

# ---------------- objetos ilustrativos (posições livres calculadas em samoel_mall.py) ----------------
m_mesa = mat("mesa", srgb("#d9d4c8"), 0.6)
m_cadeira = mat("cadeira", srgb("#b5523b"), 0.7)
m_vaso = mat("vaso", srgb("#8a6a52"), 0.8)
m_planta = [mat(f"planta{i}", srgb(h), 0.85) for i, h in enumerate(["#5f7d3a", "#6e8c40"])]
m_banco = mat("banco", srgb("#6b4a33"), 0.8)
for i, o in enumerate(cena.get("objetos", [])):
    p0 = P(o["x"], o["y"])
    antes_obj = set(bpy.data.objects)
    criar_objeto = True
    if o["tipo"] == "mesa":
        cilindro_args = dict(vertices=16, radius=0.55, depth=0.08, location=(p0.x, p0.y, 0.75))
        bpy.ops.mesh.primitive_cylinder_add(**cilindro_args)
        bpy.context.active_object.data.materials.append(m_mesa)
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.07, depth=0.75, location=(p0.x, p0.y, 0.375))
        bpy.context.active_object.data.materials.append(m_mesa)
        for dx, dy in ((0.85, 0), (-0.85, 0)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(p0.x + dx, p0.y + dy, 0.25))
            ob = bpy.context.active_object
            ob.scale = (0.4, 0.4, 0.5)
            ob.data.materials.append(m_cadeira)
    elif o["tipo"] == "vaso":
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.45, depth=0.6, location=(p0.x, p0.y, 0.3))
        bpy.context.active_object.data.materials.append(m_vaso)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.65, location=(p0.x, p0.y, 1.0))
        bpy.context.active_object.data.materials.append(m_planta[i % 2])
        bpy.ops.object.shade_smooth()
    elif o["tipo"] == "banco":
        bpy.ops.mesh.primitive_cube_add(size=1, location=(p0.x, p0.y, 0.25),
                                        rotation=(0, 0, -math.radians(o.get("giro", 0)) + math.pi / 2))
        ob = bpy.context.active_object
        ob.scale = (1.8, 0.55, 0.45)
        ob.data.materials.append(m_banco)
    if o.get("nivel") == -1:
        for ob in set(bpy.data.objects) - antes_obj:
            ob.location.z += ZB

# ---------------- luz, câmera, render ----------------
sun = bpy.data.lights.new("sol", "SUN")
sun.energy = 4.2
sun.angle = math.radians(4)
so = bpy.data.objects.new("sol", sun)
GIRO_VISTA = cena.get("vista_giro", 0)
so.rotation_euler = (math.radians(40), 0, math.radians(-35 + GIRO_VISTA))
sc.collection.objects.link(so)
world = bpy.data.worlds.new("mundo")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("#7d8ea3"), 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.95
sc.world = world
cam_d = bpy.data.cameras.new("cam")
cam_d.type = "ORTHO"
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam
xs = [q[0] for q in cont]
ys = [q[1] for q in cont]
cx, cy = (min(xs) + max(xs)) / 2 * K, -(min(ys) + max(ys)) / 2 * K
cam.rotation_euler = (math.radians(60), 0, math.radians(45 + GIRO_VISTA))
dirv = cam.rotation_euler.to_matrix() @ Vector((0, 0, 1))
cam.location = Vector((cx, cy, 2)) + dirv * 200
cam_d.ortho_scale = ((max(xs) - min(xs)) + (max(ys) - min(ys))) * K * 0.7071 * 1.08
cam_d.clip_end = 1000
sc.render.resolution_x, sc.render.resolution_y = RW, RH
sc.render.film_transparent = True
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        sc.render.engine = eng
        break
    except Exception:
        pass
try:
    sc.eevee.taa_render_samples = 64
except Exception:
    pass
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.render.use_freestyle = True
sc.render.line_thickness_mode = "ABSOLUTE"
fs = sc.view_layers[0].freestyle_settings
ls = fs.linesets[0] if fs.linesets else fs.linesets.new("contorno")
ls.select_by_visibility = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("traco")
ls.linestyle.color = srgb("#0d1322")
ls.linestyle.thickness = 1.4 * RW / 3840
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
proj = {}
for nome, (x, y) in {"a": (0, 0), "b": (W0, 0), "c": (0, H0)}.items():
    v = world_to_camera_view(sc, cam, P(x, y))
    proj[nome] = [x, y, v.x * RW, (1 - v.y) * RH]
Path(OUT).with_suffix(".json").write_text(json.dumps(proj))
print("OK", OUT)
