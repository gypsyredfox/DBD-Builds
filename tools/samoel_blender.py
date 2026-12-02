"""Cena isométrica no estilo SamoelColt (Blender, sem IA).

Uso: blender -b --factory-startup -P tools/samoel_blender.py -- <pasta_mapa> <saida.png> [largura altura]
Lê <pasta>/cena.json, chao_samoel.png, arvores.json. Coordenadas da cena em px do recorte (1 px = 0,05 m).
Grava a imagem (fundo transparente) e <saida>.json com a projeção px do recorte -> px da imagem.
"""
import json
import math
import random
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
K = 0.05          # metros por px do recorte
ANDAR = 2.6
random.seed(11)


def P(x, y, z=0.0):
    return Vector((x * K, -y * K, z))


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------- materiais ----------------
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


def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def fachada(nome, parede, janela, luz):
    """Parede com janelas por andar (textura de tijolo em coordenadas do mundo)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(sep.outputs[0], add.inputs[0])
    nt.links.new(sep.outputs[1], add.inputs[1])
    nt.links.new(add.outputs[0], comb.inputs[0])
    nt.links.new(sep.outputs[2], comb.inputs[1])
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.45
    br.inputs["Brick Width"].default_value = 2.2
    br.inputs["Row Height"].default_value = ANDAR
    br.inputs["Color1"].default_value = (*janela, 1)
    br.inputs["Color2"].default_value = (*janela, 1)
    br.inputs["Mortar"].default_value = (*parede, 1)
    nt.links.new(comb.outputs[0], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    # algumas janelas acesas
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 0.6
    nt.links.new(comb.outputs[0], noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.6
    ramp.color_ramp.elements[1].position = 0.62
    nt.links.new(noise.outputs["Fac"], ramp.inputs[0])
    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(br.outputs["Fac"], inv.inputs[1])
    nt.links.new(ramp.outputs["Color"], mul.inputs[0])
    nt.links.new(inv.outputs[0], mul.inputs[1])
    b.inputs["Emission Color"].default_value = (*luz, 1)
    nt.links.new(mul.outputs[0], b.inputs["Emission Strength"])
    return m


PAREDES = ["#8a6a58", "#a49686", "#7b8088", "#9a7b67", "#b8ad9c", "#6f7a7c", "#8e5f50", "#c2b8a6"]
NEON = [srgb(h) for h in ["#ff3cac", "#21d4fd", "#b721ff", "#ffd319", "#00f5a0", "#ff6a00"]]
def mat_pintado(nome, cor, var=0.12, escala=0.35):
    """Cor com manchas suaves (aspecto de pintura à mão, como os telhados do SamoelColt)."""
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


M_TELHADO = mat_pintado("telhado", srgb("#6a6e72"), 0.18, 0.5)
M_TELHADO_CLUBE = mat_pintado("telhado_clube", srgb("#232838"), 0.12, 0.5)   # telhado azul-noite da vista oficial
M_PARAPEITO = mat("parapeito", srgb("#4a4e53"), 0.95)
M_AC = mat("ar_cond", srgb("#b9bcbf"), 0.6)
M_CAIXA = mat("caixa_agua", srgb("#3f6f8f"), 0.5)
M_LOJA = mat("loja", srgb("#2a2d36"), 0.4)
M_TOLDO = [mat(f"toldo{i}", srgb(h), 0.8) for i, h in enumerate(["#c0392b", "#2e86c1", "#27ae60", "#d4ac0d"])]
M_NEON = [mat(f"neon{i}", c, 0.4, emit=c, emit_forca=6.0) for i, c in enumerate(NEON)]

# ---------------- chão ----------------
img = bpy.data.images.load(str(D / "chao_samoel.png"))
mc = bpy.data.materials.new("chao")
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
W0, H0 = 1920, 2112
bm = bmesh.new()
vs = [bm.verts.new(P(*c)) for c in [(0, 0), (W0, 0), (W0, H0), (0, H0)]]
f = bm.faces.new(vs)
uv = bm.loops.layers.uv.new()
for lp, (u, v) in zip(f.loops, [(0, 1), (1, 1), (1, 0), (0, 0)]):
    lp[uv].uv = (u, v)
me = bpy.data.meshes.new("chao")
bm.to_mesh(me)
chao = bpy.data.objects.new("chao", me)
chao.data.materials.append(mc)
sc.collection.objects.link(chao)


def obj_from_bm(bm, nome, mats):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nome, me)
    for m in mats:
        o.data.materials.append(m)
    sc.collection.objects.link(o)
    return o


def caixa(c, s, m, rz=0.0, nome="caixa"):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(0, 0, rz))
    o = bpy.context.active_object
    o.scale = s
    o.name = nome
    o.data.materials.append(m)
    return o


def cilindro(c, r, h, m, n=16, nome="cil"):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(c[0], c[1], c[2] + h / 2))
    o = bpy.context.active_object
    o.name = nome
    o.data.materials.append(m)
    return o


# ---------------- prédios ----------------
def predio(p, i):
    pts = [P(*q) for q in p["pts"]]
    h = p["andares"] * ANDAR
    clube = p.get("tipo") == "clube"
    # só marcos reais: fachada lisa escura (a vista oficial não mostra janelas no clube)
    mf = mat_pintado(f"fach{i}", srgb("#2b2a36" if clube else "#6f7378"), 0.10, 0.4)
    bm = bmesh.new()
    vb = [bm.verts.new(v) for v in pts]
    face = bm.faces.new(vb)
    bmesh.ops.recalc_face_normals(bm, faces=[face])
    if face.normal.z < 0:
        face.normal_flip()
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    top = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0, 0, h))
    for fc in bm.faces:
        fc.material_index = 1 if abs(fc.normal.z) > 0.5 else 0
    o = obj_from_bm(bm, p["nome"], [mf, M_TELHADO_CLUBE if clube else M_TELHADO])
    # parapeito
    bm = bmesh.new()
    vb = [bm.verts.new(v + Vector((0, 0, h))) for v in pts]
    face = bm.faces.new(vb)
    ins = bmesh.ops.inset_region(bm, faces=[face], thickness=0.35)
    bmesh.ops.delete(bm, geom=[face], context="FACES")
    ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    bmesh.ops.translate(bm, verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)], vec=(0, 0, 0.8))
    obj_from_bm(bm, p["nome"] + " parapeito", [M_PARAPEITO])
    return o


for i, p in enumerate(cena["predios"]):
    predio(p, i)

# ---------------- Night Club: cúpula da entrada ----------------
cu = cena["cupula"]
c = P(*cu["centro"])
# torre redonda no canto do clube (círculo com nervuras na vista oficial), tampa em cúpula no nível do telhado
HC = cena["predios"][0]["andares"] * ANDAR
cilindro((c.x, c.y, 0), cu["raio"] * K, HC, mat_pintado("torre", srgb("#2b2a36"), 0.1, 0.4), 48, "torre_cupula")
bpy.ops.mesh.primitive_uv_sphere_add(radius=cu["raio"] * K, location=(c.x, c.y, HC), segments=48, ring_count=24)
dome = bpy.context.active_object
dome.scale.z = 0.45
dome.data.materials.append(mat("cupula", srgb("#1b1f2e"), 0.15))
# marquise branca curva em volta da cúpula (arco medido na vista oficial; ângulos em px, y para baixo)
m_marq = mat("marquise", srgb("#dfe8f0"), 0.4, emit=srgb("#bfe6ff"), emit_forca=0.6)
R = cu["marquise_raio"] * K
a0, a1 = math.radians(cu["marquise_de"]), math.radians(cu["marquise_ate"])
bm = bmesh.new()
N = 40
ring = []
for s in range(N + 1):
    t_ = a0 + (a1 - a0) * s / N
    dx, dy = math.cos(t_), math.sin(t_)
    z = 3.2 + 1.2 * math.sin(math.pi * s / N)            # sobe no meio, como a aba da foto
    ring.append((bm.verts.new((c.x + dx * (R - 1.6), c.y - dy * (R - 1.6), z)),
                 bm.verts.new((c.x + dx * (R + 1.6), c.y - dy * (R + 1.6), z - 0.4))))
for (i0, o0), (i1, o1) in zip(ring, ring[1:]):
    bm.faces.new((i0, o0, o1, i1))
obj_from_bm(bm, "marquise", [m_marq])
for s in range(0, N + 1, 8):
    t_ = a0 + (a1 - a0) * s / N
    cilindro((c.x + math.cos(t_) * R, c.y - math.sin(t_) * R, 0), 0.15, 3.2, m_marq, 8, "pilar_marquise")
# luminárias reais nas fachadas oeste e sul (pontos brancos da vista oficial)
m_lampada = mat("lampada_clube", srgb("#ffffff"), 0.3, emit=srgb("#f4f8ff"), emit_forca=9)
for x, y in cena.get("luzes_clube", []):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.35, location=P(x, y, 3.0))
    bpy.context.active_object.data.materials.append(m_lampada)

# ---------------- Killer Shack: pavilhão coreano ----------------
sh = cena["shack"]
c = P(*sh["centro"])
r = sh["raio"] * K
m_pedra = mat("pedra", srgb("#8d8f93"), 0.95)
m_madeira = mat("madeira", srgb("#9b3b2c"), 0.7)
m_telha = mat("telha", srgb("#2f3438"), 0.8)
m_vermelho = mat("piso_vermelho", srgb("#c4513f"), 0.9)
# vista oficial: anel octogonal coberto (telhas em ripas) em volta de um pátio aberto com piso vermelho
ri = sh["raio_interno"] * K
GIRO = math.pi / 8


def octo(rad, z):
    # octógono com lados alinhados aos eixos (como na vista oficial)
    return [Vector((c.x + math.cos(GIRO + k * math.pi / 4) * rad / math.cos(math.pi / 8),
                    c.y + math.sin(GIRO + k * math.pi / 4) * rad / math.cos(math.pi / 8), z)) for k in range(8)]


bm = bmesh.new()
camadas = [octo(r, 0), octo(r, 3.4), octo((r + ri) / 2, 5.4), octo(ri, 3.4), octo(ri, 0)]
vv = [[bm.verts.new(p) for p in cam] for cam in camadas]
for la, lb in zip(vv, vv[1:]):
    for k in range(8):
        bm.faces.new((la[k], la[(k + 1) % 8], lb[(k + 1) % 8], lb[k]))
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
o = obj_from_bm(bm, "shack_anel", [m_madeira, m_telha])
for fc in o.data.polygons:
    fc.material_index = 1 if abs(fc.normal.z) > 0.3 else 0
(a, b2) = sh["centro_vermelho"]
caixa(P((a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2, 0.03), ((b2[0] - a[0]) * K, (b2[1] - a[1]) * K, 0.06), m_vermelho, nome="piso")
# fachos de luz nos 8 cantos (vista oficial)
m_facho = mat("facho", srgb("#cfe6ff"), 0.3, emit=srgb("#cfe6ff"), emit_forca=7)
for p in octo(r + 0.4, 3.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=p)
    bpy.context.active_object.data.materials.append(m_facho)

# ---------------- Market: galpão de treliça e vidro ----------------
q = [P(*v) for v in cena["mercado"]["cantos"]]
m_aco = mat("aco", srgb("#3b4250"), 0.5)
m_vidro = mat("vidro", srgb("#9ec9de"), 0.05, alpha=0.45)
HM = 6.0
for v in q:
    cilindro((v.x, v.y, 0), 0.25, HM, m_aco, 8, "pilar")
for k in range(4):
    a, bb = q[k], q[(k + 1) % 4]
    L = (bb - a).length
    t = (bb - a).normalized()
    for s in range(1, int(L // 4)):
        p0 = a + t * (s * 4)
        cilindro((p0.x, p0.y, 0), 0.18, HM, m_aco, 8, "pilar")
    mid = (a + bb) / 2
    caixa((mid.x, mid.y, HM), (L, 0.35, 0.5), m_aco, math.atan2(t.y, t.x), "viga")
# cobertura de vidro com caibros
bm = bmesh.new()
vv = [bm.verts.new(v + Vector((0, 0, HM + 0.3))) for v in q]
bm.faces.new(vv)
obj_from_bm(bm, "cobertura", [m_vidro])
u = q[1] - q[0]
w_ = q[3] - q[0]
for s in range(0, 17):
    p0 = q[0] + u * (s / 16)
    p1 = p0 + w_
    mid = (p0 + p1) / 2
    caixa((mid.x, mid.y, HM + 0.35), (w_.length, 0.18, 0.25), m_aco, math.atan2(w_.y, w_.x), "caibro")
for s in range(0, 13):
    p0 = q[0] + w_ * (s / 12)
    mid = p0 + u / 2
    caixa((mid.x, mid.y, HM + 0.4), (u.length, 0.15, 0.2), m_aco, math.atan2(u.y, u.x), "terca")
# bancas em fileiras sob a cobertura (objetos ilustrativos, alinhados à grade do vidro)
m_banca = mat("banca", srgb("#8b6b4a"), 0.9)
m_lona = mat("lona", srgb("#b5523b"), 0.8)
for i_ in range(2, 15, 3):
    for j_ in range(2, 11, 4):
        p0 = q[0] + u * (i_ / 16) + w_ * (j_ / 12)
        ang = math.atan2(u.y, u.x)
        caixa((p0.x, p0.y, 0.45), (2.2, 1.1, 0.9), m_banca, ang, "banca")
        caixa((p0.x, p0.y, 2.1), (2.6, 1.6, 0.12), m_lona, ang, "lona")
# food trucks e quiosque nos lugares da vista oficial
m_rodas = mat("rodas", srgb("#15181d"), 0.8)
for x, y, a, L_, W_, cor in cena.get("food_trucks", []) + cena.get("quiosques", []):
    p0 = P(x, y)
    ang = -math.radians(a)
    L_, W_ = L_ * K, W_ * K
    caixa(p0 + Vector((0, 0, 1.5)), (L_, W_, 2.4), mat("truck", srgb(cor), 0.5), ang, "truck")
    caixa(p0 + Vector((0, 0, 0.25)), (L_ * 0.9, W_ * 1.02, 0.5), m_rodas, ang, "chassi")

# ---------------- árvores ----------------
m_tronco = mat("tronco", srgb("#5a4030"), 0.9)
m_folhas = [mat(f"folha{i}", srgb(h), 0.85) for i, h in enumerate(["#5f7d3a", "#6e8c40", "#557235"])]
arv = json.loads((D / "arvores.json").read_text()) if (D / "arvores.json").exists() else []
for x, y, rr in arv:
    p0 = P(x, y)
    s = max(1.6, min(3.6, rr * K * 0.9))
    cilindro((p0.x, p0.y, 0), 0.22, s * 1.4, m_tronco, 8, "tronco")
    for j in range(4):
        off = Vector((random.uniform(-0.5, 0.5) * s, random.uniform(-0.5, 0.5) * s, s * 1.5 + random.uniform(0, s * 0.6)))
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s * random.uniform(0.6, 0.85), location=p0 + off)
        o = bpy.context.active_object
        o.data.materials.append(random.choice(m_folhas))
        bpy.ops.object.shade_smooth()

# ---------------- carros ----------------
CORES_CARRO = ["#d9d9d9", "#2d4f8a", "#9c2a2a", "#e3c34a", "#3a3a3a", "#f2f2f2", "#6a8f5e"]
m_vidro_carro = mat("vidro_carro", srgb("#1d2633"), 0.2)
for x, y, a in cena.get("carros", []):
    p0 = P(x, y)
    ang = math.radians(a)
    mc_ = mat("carro", srgb(random.choice(CORES_CARRO)), 0.35)
    caixa(p0 + Vector((0, 0, 0.55)), (4.1, 1.8, 0.75), mc_, ang, "carro")
    caixa(p0 + Vector((-0.2 * math.cos(ang), -0.2 * math.sin(ang), 1.2)), (2.3, 1.6, 0.6), m_vidro_carro, ang, "cabine")
    for o in bpy.context.selected_objects:
        pass

# ---------------- postes com fiação e luminárias (marca das ruas do mapa) ----------------
m_poste = mat("poste", srgb("#4b4f55"), 0.6)
m_fio = mat("fio", srgb("#15181d"), 0.8)
m_lamp = mat("lampada", srgb("#fff2c4"), 0.3, emit=srgb("#ffe7a3"), emit_forca=8)
postes = []
for p in []:   # desligado: postes eram derivados dos prédios genéricos (inventados)
    pts = [P(*q) for q in p["pts"]]
    xs = [v.x for v in pts]
    ys = [v.y for v in pts]
    cx_, cy_ = sum(xs) / len(xs), sum(ys) / len(ys)
    for k in range(len(pts)):
        a, bb = pts[k], pts[(k + 1) % len(pts)]
        L = (bb - a).length
        if L < 10:
            continue
        t = (bb - a).normalized()
        nrm = Vector((t.y, -t.x, 0))
        mid = (a + bb) / 2
        if (mid + nrm - Vector((cx_, cy_, 0))).length < (mid - Vector((cx_, cy_, 0))).length:
            nrm = -nrm
        linha = []
        for s in range(int(L // 14) + 1):
            p0 = a + t * min(L - 1, 1 + s * 14) + nrm * 2.2
            cilindro((p0.x, p0.y, 0), 0.12, 6.5, m_poste, 8, "poste")
            caixa(p0 + Vector((0, 0, 6.3)), (1.2, 0.15, 0.15), m_poste, math.atan2(nrm.y, nrm.x), "travessa")
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.25, location=p0 + nrm * 0.6 + Vector((0, 0, 6.1)))
            bpy.context.active_object.data.materials.append(m_lamp)
            linha.append(p0 + Vector((0, 0, 6.3)))
        for u0, u1 in zip(linha, linha[1:]):
            d = u1 - u0
            mid = (u0 + u1) / 2 - Vector((0, 0, 0.4))
            bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.03, depth=d.length, location=mid)
            fio = bpy.context.active_object
            fio.rotation_mode = "QUATERNION"
            fio.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
            fio.data.materials.append(m_fio)

# ---------------- luz, câmera, render ----------------
sun = bpy.data.lights.new("sol", "SUN")
sun.energy = 4.6
sun.angle = math.radians(4)
so = bpy.data.objects.new("sol", sun)
so.rotation_euler = (math.radians(42), 0, math.radians(-35))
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
cx, cy = W0 * K / 2, -H0 * K / 2
GIRO_VISTA = cena.get("vista_giro", 0)      # 180 = convenção Shack embaixo (numpad 1-2-3) com o Main em cima
cam.rotation_euler = (math.radians(60), 0, math.radians(45 + GIRO_VISTA))
so.rotation_euler = (math.radians(42), 0, math.radians(-35 + GIRO_VISTA))
dirv = cam.rotation_euler.to_matrix() @ Vector((0, 0, 1))
cam.location = Vector((cx, cy, 6)) + dirv * 200
cam_d.ortho_scale = (W0 + H0) * K * 0.7071 * 1.10
cam_d.shift_y = -0.02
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
    sc.eevee.use_shadows = True
except Exception:
    pass
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
# contorno escuro (Freestyle), como nas linhas da arte do SamoelColt
sc.render.use_freestyle = True
sc.render.line_thickness_mode = "ABSOLUTE"
sc.render.line_thickness = 1.6 * RW / 3840
ls = sc.view_layers[0].freestyle_settings.linesets[0] if sc.view_layers[0].freestyle_settings.linesets else sc.view_layers[0].freestyle_settings.linesets.new("contorno")
ls.select_by_visibility = True
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = True
if ls.linestyle is None:
    ls.linestyle = bpy.data.linestyles.new("traco")
ls.linestyle.color = srgb("#0d1322")
ls.linestyle.thickness = 1.6 * RW / 3840
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)

# projeção px do recorte -> px da imagem (para colocar a numeração exatamente)
proj = {}
for nome, (x, y) in {"a": (0, 0), "b": (W0, 0), "c": (0, H0)}.items():
    v = world_to_camera_view(sc, cam, P(x, y))
    proj[nome] = [x, y, v.x * RW, (1 - v.y) * RH]
Path(OUT).with_suffix(".json").write_text(json.dumps(proj))
print("OK", OUT)
