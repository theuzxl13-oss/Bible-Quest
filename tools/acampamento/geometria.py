#!/usr/bin/env python3
"""Geometria e escrita de GLB dos elementos do acampamento (sem Blender).

Malhas são construídas por primitivas com bevel/lathe/extrusão e normais
suaves calculadas por média das faces que partilham o vértice; arestas vivas
usam vértices duplicados. Só biblioteca padrão: o GLB (glTF 2.0 binário) é
escrito aqui, com texturas embutidas.
"""
import json
import math
import struct

# ---------- vetores / matrizes 4x4 (tuplas, linha maior) ----------

def identidade():
    return (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)


def multiplicar(a, b):
    return tuple(sum(a[r * 4 + k] * b[k * 4 + c] for k in range(4))
                 for r in range(4) for c in range(4))


def translacao(x, y, z):
    return (1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1)


def escala(x, y=None, z=None):
    return (x, 0, 0, 0, 0, x if y is None else y, 0, 0,
            0, 0, x if z is None else z, 0, 0, 0, 0, 1)


def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return (1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1)


def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return (c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1)


def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return (c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)


def compor(*ms):
    """compõe da esquerda para a direita: compor(T, R) aplica R e depois T."""
    r = identidade()
    for m in ms:
        r = multiplicar(r, m)
    return r


def aplicar(m, p):
    x, y, z = p
    return (m[0] * x + m[1] * y + m[2] * z + m[3],
            m[4] * x + m[5] * y + m[6] * z + m[7],
            m[8] * x + m[9] * y + m[10] * z + m[11])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def cruz(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0])


def norma(a):
    return math.sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2) or 1.0


def unitario(a):
    n = norma(a)
    return (a[0] / n, a[1] / n, a[2] / n)


def ruido(x, y, z, semente=0.0):
    """Ruído determinístico suave em [-1, 1] (senos combinados)."""
    return (math.sin(x * 3.1 + semente) * math.cos(y * 2.7 - semente * 1.3)
            + math.sin(z * 4.3 + x * 1.7 + semente * 2.1)) / 2.0


# ---------- malha ----------

class Malha:
    def __init__(self, nome, material):
        self.nome = nome
        self.material = material
        self.pos = []      # (x, y, z)
        self.uv = []       # (u, v)
        self.cor = []      # (r, g, b) ou vazio
        self.idx = []      # triângulos (a, b, c)
        self.normais = None

    def vertice(self, p, uv=(0.0, 0.0), cor=None):
        self.pos.append(p)
        self.uv.append(uv)
        if cor is not None:
            while len(self.cor) < len(self.pos) - 1:
                self.cor.append((1.0, 1.0, 1.0))
            self.cor.append(cor)
        return len(self.pos) - 1

    def tri(self, a, b, c):
        self.idx.append((a, b, c))

    def quad(self, a, b, c, d):
        self.tri(a, b, c)
        self.tri(a, c, d)

    def transformar(self, m):
        self.pos = [aplicar(m, p) for p in self.pos]
        self.normais = None
        return self

    def calcular_normais(self):
        n = [[0.0, 0.0, 0.0] for _ in self.pos]
        for a, b, c in self.idx:
            pa, pb, pc = self.pos[a], self.pos[b], self.pos[c]
            f = cruz(sub(pb, pa), sub(pc, pa))
            for i in (a, b, c):
                n[i][0] += f[0]
                n[i][1] += f[1]
                n[i][2] += f[2]
        self.normais = [unitario(tuple(v))
                        if (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) > 1e-18
                        else (0, 1, 0) for v in n]
        return self

    @property
    def triangulos(self):
        return len(self.idx)


def _uv_plano(p, eixo, esc):
    if eixo == 'xy':
        return (p[0] * esc, p[1] * esc)
    if eixo == 'xz':
        return (p[0] * esc, p[2] * esc)
    return (p[2] * esc, p[1] * esc)


# ---------- primitivas ----------

def caixa(nome, material, w, h, d, raio=0.02, uv_esc=1.0, eixo_uv='xy'):
    """Caixa com cantos arredondados: extrusão de retângulo arredondado (XY)
    ao longo de Z, com anéis de bevel nas duas tampas."""
    r = max(0.001, min(raio, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
    # contorno do retângulo arredondado
    contorno = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90),
                       (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(3):
            a = math.radians(a0 + i * 30)
            contorno.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    m = Malha(nome, material)
    # anéis: (z, recuo do contorno) — bevel suave nas extremidades
    aneis = [(-d/2, r), (-d/2 + r, 0.0), (d/2 - r, 0.0), (d/2, r)]
    aneis = [a for i, a in enumerate(aneis)
             if i == 0 or a[0] > aneis[i-1][0] + 1e-6]
    base_aneis = []
    for z, recuo in aneis:
        k = 1.0
        base = len(m.pos)
        for x, y in contorno:
            px = math.copysign(max(0.0, abs(x) - recuo), x) if abs(x) > recuo else 0.0
            py = math.copysign(max(0.0, abs(y) - recuo), y) if abs(y) > recuo else 0.0
            p = (px, py, z)
            m.vertice(p, _uv_plano(p, eixo_uv, uv_esc))
        base_aneis.append(base)
    nc = len(contorno)
    for j in range(len(aneis) - 1):
        b0, b1 = base_aneis[j], base_aneis[j + 1]
        for i in range(nc):
            i2 = (i + 1) % nc
            m.quad(b0 + i, b0 + i2, b1 + i2, b1 + i)
    # tampas (leque, vértices próprios para a normal ficar plana)
    for z, recuo, inverter in ((-d/2, r, True), (d/2, r, False)):
        centro = m.vertice((0, 0, z), _uv_plano((0, 0, z), eixo_uv, uv_esc))
        ring = []
        for x, y in contorno:
            px = math.copysign(max(0.0, abs(x) - recuo), x) if abs(x) > recuo else 0.0
            py = math.copysign(max(0.0, abs(y) - recuo), y) if abs(y) > recuo else 0.0
            p = (px, py, z)
            ring.append(m.vertice(p, _uv_plano(p, eixo_uv, uv_esc)))
        for i in range(nc):
            i2 = (i + 1) % nc
            if inverter:
                m.tri(centro, ring[i2], ring[i])
            else:
                m.tri(centro, ring[i], ring[i2])
    return m


def extrudir(nome, material, pontos, profundidade, bevel=0.012, uv_esc=1.0):
    # uv_esc: escalar ou (esc_x, esc_y) para a textura cobrir a forma toda
    if not isinstance(uv_esc, tuple):
        uv_esc = (uv_esc, uv_esc)
    """Extrude um polígono 2D (XY, sentido anti-horário) ao longo de Z com bevel."""
    m = Malha(nome, material)
    cx = sum(p[0] for p in pontos) / len(pontos)
    cy = sum(p[1] for p in pontos) / len(pontos)
    aneis = [(-profundidade/2, bevel), (-profundidade/2 + bevel, 0.0),
             (profundidade/2 - bevel, 0.0), (profundidade/2, bevel)]
    bases = []
    for z, recuo in aneis:
        base = len(m.pos)
        for x, y in pontos:
            d = norma((x - cx, y - cy, 0))
            k = max(0.0, (d - recuo) / d) if d else 1.0
            p = (cx + (x - cx) * k, cy + (y - cy) * k, z)
            m.vertice(p, (p[0] * uv_esc[0] + 0.5, 0.5 - p[1] * uv_esc[1]))
        bases.append(base)
    n = len(pontos)
    for j in range(len(aneis) - 1):
        for i in range(n):
            i2 = (i + 1) % n
            m.quad(bases[j] + i, bases[j] + i2, bases[j+1] + i2, bases[j+1] + i)
    for z, recuo, inverter in ((-profundidade/2, bevel, True),
                               (profundidade/2, bevel, False)):
        centro = m.vertice((cx, cy, z), (cx * uv_esc[0] + 0.5, 0.5 - cy * uv_esc[1]))
        ring = []
        for x, y in pontos:
            d = norma((x - cx, y - cy, 0))
            k = max(0.0, (d - recuo) / d) if d else 1.0
            p = (cx + (x - cx) * k, cy + (y - cy) * k, z)
            ring.append(m.vertice(p, (p[0] * uv_esc[0] + 0.5, 0.5 - p[1] * uv_esc[1])))
        for i in range(n):
            i2 = (i + 1) % n
            if inverter:
                m.tri(centro, ring[i2], ring[i])
            else:
                m.tri(centro, ring[i], ring[i2])
    return m


def lathe(nome, material, perfil, segmentos=20, phi0=0.0, phi1=math.tau,
          uv_rep=(1.0, 1.0), ondulacao=None, fechar_inicio=False,
          fechar_fim=False, cor_fn=None):
    """Revolução de um perfil [(raio, y), ...] em torno do eixo Y.

    ondulacao(angulo, raio, y) -> (raio, y) permite bordas recortadas
    (copas de pinheiro) e superfícies orgânicas.
    """
    m = Malha(nome, material)
    fechado = abs((phi1 - phi0) - math.tau) < 1e-6
    cols = segmentos + 1
    for j, (r, y) in enumerate(perfil):
        for i in range(cols):
            a = phi0 + (phi1 - phi0) * i / segmentos
            rr, yy = (ondulacao(a, r, y) if ondulacao else (r, y))
            p = (rr * math.sin(a), yy, rr * math.cos(a))
            cor = cor_fn(a, r, y) if cor_fn else None
            m.vertice(p, (i / segmentos * uv_rep[0],
                          j / max(1, len(perfil) - 1) * uv_rep[1]), cor)
    for j in range(len(perfil) - 1):
        for i in range(segmentos):
            a = j * cols + i
            m.quad(a, a + 1, a + cols + 1, a + cols)
    # tampas em leque quando o perfil não fecha no eixo
    for perfil_idx, inverter, fechar in ((0, True, fechar_inicio),
                                         (len(perfil) - 1, False, fechar_fim)):
        r, y = perfil[perfil_idx]
        if not fechar or r < 1e-4:
            continue
        centro = m.vertice((0, y, 0), (0.5, 0.5))
        base = perfil_idx * cols
        ring = []
        for i in range(cols):
            p = m.pos[base + i]
            ring.append(m.vertice(p, (0.5 + p[0] / (2 * r), 0.5 + p[2] / (2 * r))))
        for i in range(segmentos):
            if inverter:
                m.tri(centro, ring[i + 1], ring[i])
            else:
                m.tri(centro, ring[i], ring[i + 1])
    return m


def cilindro(nome, material, r0, r1, altura, segmentos=14, uv_rep=(1.0, 1.0),
             tampas=True):
    perfil = [(r0, -altura / 2), (r1, altura / 2)]
    return lathe(nome, material, perfil, segmentos, uv_rep=uv_rep,
                 fechar_inicio=tampas, fechar_fim=tampas)


def tubo_entre(nome, material, a, b, r0, r1=None, segmentos=8, uv_rep=(1.0, 1.0)):
    """Cilindro orientado de a até b (cordas, mastros inclinados, troncos)."""
    r1 = r0 if r1 is None else r1
    d = sub(b, a)
    comp = norma(d)
    m = cilindro(nome, material, r0, r1, comp, segmentos, uv_rep)
    eixo = unitario(d)
    # rotação que leva +Y ao eixo
    ref = (1, 0, 0) if abs(eixo[1]) > 0.9 else (0, 1, 0)
    x = unitario(cruz(ref, eixo))
    z = cruz(x, eixo)
    meio = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    mat = (x[0], eixo[0], z[0], meio[0],
           x[1], eixo[1], z[1], meio[1],
           x[2], eixo[2], z[2], meio[2],
           0, 0, 0, 1)
    return m.transformar(mat)


def esfera(nome, material, raio=0.5, seg=11, aneis=8, deformar=None,
           cor_fn=None, uv_esc=1.0):
    m = Malha(nome, material)
    for j in range(aneis + 1):
        theta = math.pi * j / aneis
        for i in range(seg + 1):
            phi = math.tau * i / seg
            p = (raio * math.sin(theta) * math.sin(phi),
                 raio * math.cos(theta),
                 raio * math.sin(theta) * math.cos(phi))
            if deformar:
                p = deformar(p)
            cor = cor_fn(p) if cor_fn else None
            m.vertice(p, (i / seg * uv_esc, j / aneis * uv_esc), cor)
    cols = seg + 1
    for j in range(aneis):
        for i in range(seg):
            a = j * cols + i
            m.quad(a, a + cols, a + cols + 1, a + 1)
    return m


def pedra_malha(nome, material, raio, semente, achatamento=0.72):
    def deformar(p):
        n = 1.0 + 0.23 * ruido(p[0] * 2.2, p[1] * 2.2, p[2] * 2.2, semente)
        return (p[0] * n * 1.08, p[1] * n * achatamento, p[2] * n * 0.92)
    def cor(p):
        v = 0.66 + 0.3 * (ruido(p[0] * 3, p[1] * 3, p[2] * 3, semente + 9) * 0.5 + 0.5)
        return (v, v * 0.98, v * 0.94)
    return esfera(nome, material, raio, seg=10, aneis=7, deformar=deformar,
                  cor_fn=cor, uv_esc=1.6)


def toro(nome, material, raio, tubo, seg=15, seg_tubo=7, arco=math.tau,
         uv_rep=(3.0, 1.0)):
    m = Malha(nome, material)
    for i in range(seg + 1):
        a = arco * i / seg
        for j in range(seg_tubo + 1):
            b = math.tau * j / seg_tubo
            rr = raio + tubo * math.cos(b)
            p = (rr * math.cos(a), tubo * math.sin(b), rr * math.sin(a))
            m.vertice(p, (i / seg * uv_rep[0], j / seg_tubo * uv_rep[1]))
    cols = seg_tubo + 1
    for i in range(seg):
        for j in range(seg_tubo):
            a = i * cols + j
            m.quad(a, a + 1, a + cols + 1, a + cols)
    return m


def superficie(nome, material, nx, ny, ponto, uv_esc=(1.0, 1.0), cor_fn=None):
    """Grade paramétrica ponto(u, v) -> (x, y, z), u,v em [0,1]."""
    m = Malha(nome, material)
    for j in range(ny + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            p = ponto(u, v)
            cor = cor_fn(u, v, p) if cor_fn else None
            m.vertice(p, (u * uv_esc[0], (1 - v) * uv_esc[1]), cor)
    cols = nx + 1
    for j in range(ny):
        for i in range(nx):
            a = j * cols + i
            m.quad(a, a + 1, a + cols + 1, a + cols)
    return m


def disco(nome, material, raio, segmentos=20, uv_esc=1.0, relevo=None):
    """Disco no plano XZ (normal +Y), com relevo opcional relevo(x, z)."""
    m = Malha(nome, material)
    aneis = 4
    centro = m.vertice((0, relevo(0, 0) if relevo else 0, 0), (0.5, 0.5))
    bases = []
    for j in range(1, aneis + 1):
        r = raio * j / aneis
        base = len(m.pos)
        for i in range(segmentos):
            a = math.tau * i / segmentos
            x, z = r * math.sin(a), r * math.cos(a)
            y = relevo(x, z) if relevo else 0
            m.vertice((x, y, z), (0.5 + x / (2 * raio) * uv_esc,
                                  0.5 + z / (2 * raio) * uv_esc))
        bases.append(base)
    for i in range(segmentos):
        m.tri(centro, bases[0] + i, bases[0] + (i + 1) % segmentos)
    for j in range(aneis - 1):
        for i in range(segmentos):
            i2 = (i + 1) % segmentos
            m.quad(bases[j] + i, bases[j+1] + i, bases[j+1] + i2, bases[j] + i2)
    return m


# ---------- nó / modelo / GLB ----------

class No:
    def __init__(self, nome, malhas=None, filhos=None, translacao_v=(0, 0, 0)):
        self.nome = nome
        self.malhas = malhas or []
        self.filhos = filhos or []
        self.translacao = translacao_v


class Modelo:
    """raiz: No; materiais: {nome: dict glTF}; imagens: {nome: (bytes, mime)}"""

    def __init__(self, nome, raiz, materiais, imagens):
        self.nome = nome
        self.raiz = raiz
        self.materiais = materiais
        self.imagens = imagens

    def todas_malhas(self):
        def andar(no):
            yield from no.malhas
            for f in no.filhos:
                yield from andar(f)
        return list(andar(self.raiz))


def _alinhar(buf, n=4):
    while len(buf) % n:
        buf.append(0)


def escrever_glb(modelo, caminho):
    binario = bytearray()
    views, accessors = [], []

    def adicionar(dados, alvo=None):
        _alinhar(binario)
        inicio = len(binario)
        binario.extend(dados)
        view = {'buffer': 0, 'byteOffset': inicio, 'byteLength': len(dados)}
        if alvo:
            view['target'] = alvo
        views.append(view)
        return len(views) - 1

    def accessor(view, tipo, comp, contagem, minmax=None, normalizado=False):
        acc = {'bufferView': view, 'componentType': comp, 'count': contagem,
               'type': tipo}
        if normalizado:
            acc['normalized'] = True
        if minmax:
            acc['min'], acc['max'] = minmax
        accessors.append(acc)
        return len(accessors) - 1

    # imagens / texturas
    imagens_json, texturas_json, indice_textura = [], [], {}
    for nome_img, (dados, mime) in modelo.imagens.items():
        view = adicionar(dados)
        imagens_json.append({'bufferView': view, 'mimeType': mime, 'name': nome_img})
        texturas_json.append({'source': len(imagens_json) - 1, 'sampler': 0,
                              'name': nome_img})
        indice_textura[nome_img] = len(texturas_json) - 1

    materiais_json, indice_material = [], {}
    for nome_mat, spec in modelo.materiais.items():
        mat = {'name': nome_mat, 'pbrMetallicRoughness': {
            'baseColorFactor': spec.get('cor', [1, 1, 1, 1]),
            'metallicFactor': spec.get('metalico', 0.0),
            'roughnessFactor': spec.get('rugosidade', 0.85)}}
        if spec.get('textura'):
            mat['pbrMetallicRoughness']['baseColorTexture'] = {
                'index': indice_textura[spec['textura']]}
        if spec.get('emissivo'):
            mat['emissiveFactor'] = spec['emissivo']
        if spec.get('dupla_face'):
            mat['doubleSided'] = True
        if spec.get('alpha') == 'MASK':
            mat['alphaMode'] = 'MASK'
            mat['alphaCutoff'] = spec.get('alpha_corte', 0.45)
        indice_material[nome_mat] = len(materiais_json)
        materiais_json.append(mat)

    malhas_json = {}
    primitivas_cache = {}

    def malha_json(m):
        if id(m) in malhas_json:
            return malhas_json[id(m)], primitivas_cache[id(m)]
        if m.normais is None:
            m.calcular_normais()
        pos = b''.join(struct.pack('<3f', *p) for p in m.pos)
        nor = b''.join(struct.pack('<3b', *[max(-127, min(127, round(v * 127))) for v in p]) for p in m.normais)
        uv = b''.join(struct.pack('<2f', *p) for p in m.uv)
        idx_flat = [i for t in m.idx for i in t]
        if len(m.pos) > 65535:
            idx = b''.join(struct.pack('<I', i) for i in idx_flat)
            comp = 5125
        else:
            idx = b''.join(struct.pack('<H', i) for i in idx_flat)
            comp = 5123
        mins = [min(p[k] for p in m.pos) for k in range(3)]
        maxs = [max(p[k] for p in m.pos) for k in range(3)]
        attrs = {
            'POSITION': accessor(adicionar(pos, 34962), 'VEC3', 5126,
                                 len(m.pos), (mins, maxs)),
            'NORMAL': accessor(adicionar(nor, 34962), 'VEC3', 5120, len(m.pos), normalizado=True),
            'TEXCOORD_0': accessor(adicionar(uv, 34962), 'VEC2', 5126, len(m.pos)),
        }
        if m.cor:
            cores = b''.join(struct.pack('<3B', *[max(0, min(255, round(v * 255))) for v in c]) for c in m.cor)
            attrs['COLOR_0'] = accessor(adicionar(cores, 34962), 'VEC3', 5121,
                                        len(m.cor), normalizado=True)
        prim = {'attributes': attrs,
                'indices': accessor(adicionar(idx, 34963), 'SCALAR', comp,
                                    len(idx_flat)),
                'material': indice_material[m.material]}
        malhas_json[id(m)] = len(malhas_json)
        primitivas_cache[id(m)] = prim
        return malhas_json[id(m)], prim

    # recolhe primitivas na ordem dos nós
    primitivas = {}

    def recolher(no):
        for m in no.malhas:
            indice, prim = malha_json(m)
            primitivas[indice] = {'name': m.nome, 'primitives': [prim]}
        for f in no.filhos:
            recolher(f)
    recolher(modelo.raiz)
    meshes = [primitivas[i] for i in sorted(primitivas)]

    nos_json = []

    def no_json(no):
        entrada = {'name': no.nome}
        if no.translacao != (0, 0, 0):
            entrada['translation'] = list(no.translacao)
        # várias malhas num nó: um nó-filho por malha (parte nomeada)
        filhos = []
        for m in no.malhas:
            filhos.append(len(nos_json))
            nos_json.append({'name': m.nome, 'mesh': malhas_json[id(m)]})
        for f in no.filhos:
            filhos.append(no_json(f))
        if filhos:
            entrada['children'] = filhos
        nos_json.append(entrada)
        return len(nos_json) - 1

    raiz_idx = no_json(modelo.raiz)
    gltf = {
        'asset': {'version': '2.0',
                  'generator': 'Bible Quest tools/acampamento (Python + Pillow)'},
        'scene': 0,
        'scenes': [{'name': modelo.nome, 'nodes': [raiz_idx]}],
        'nodes': nos_json,
        'meshes': meshes,
        'materials': materiais_json,
        'textures': texturas_json,
        'images': imagens_json,
        'samplers': [{'magFilter': 9729, 'minFilter': 9987,
                      'wrapS': 10497, 'wrapT': 10497}],
        'accessors': accessors,
        'bufferViews': views,
        'buffers': [{'byteLength': len(binario)}],
    }
    texto = json.dumps(gltf, separators=(',', ':'), ensure_ascii=False).encode()
    while len(texto) % 4:
        texto += b' '
    _alinhar(binario)
    gltf['buffers'][0]['byteLength'] = len(binario)
    # o comprimento do buffer pode mudar o JSON: re-serializa uma vez
    texto = json.dumps(gltf, separators=(',', ':'), ensure_ascii=False).encode()
    while len(texto) % 4:
        texto += b' '
    total = 12 + 8 + len(texto) + 8 + len(binario)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(texto), 0x4E4F534A))
        f.write(texto)
        f.write(struct.pack('<II', len(binario), 0x004E4942))
        f.write(bytes(binario))
    return total


def juntar(malhas, nome, material):
    """Une malhas do mesmo material numa só (rebites, galhos, pinhas...)."""
    m = Malha(nome, material)
    tem_cor = any(x.cor for x in malhas)
    for x in malhas:
        base = len(m.pos)
        m.pos.extend(x.pos)
        m.uv.extend(x.uv)
        if tem_cor:
            m.cor.extend(x.cor or [(1.0, 1.0, 1.0)] * len(x.pos))
        m.idx.extend((a + base, b + base, c + base) for a, b, c in x.idx)
    return m
