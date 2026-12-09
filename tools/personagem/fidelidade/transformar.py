#!/usr/bin/env python3
"""
FIDELIDADE AO CONCEITO — personagem chibi em GLB real.

Transforma os modelos modulares existentes (heroi-{feminino,masculino}{,-leve}.glb,
gerados por ../modular/montar.sh) nas proporções da imagem-conceito aprovada:
cabeça grande (~1/3 da altura), corpo pequeno, rosto suave de olhos grandes.

Método (sem Blender, só Python + numpy + Pillow + gltfpack, o mesmo do pipeline):
1. gltfpack descomprime o GLB (meshopt) sem requantizar a grade existente;
2. uma deformação suave F(x,y,z), ancorada nos marcos anatômicos do próprio
   esqueleto (tornozelo, joelho, quadril, cintura, peito, pescoço, cabeça, topo),
   é aplicada a TODAS as posições de repouso, normais (pela jacobiana), deltas de
   morph target, posições mundiais das juntas, matrizes inversas de bind e à
   translação animada da raiz. Rotações de animação, pesos, UVs, peças nomeadas,
   materiais e personalização ficam intactos — o esqueleto continua o mesmo,
   só muda onde cada junta fica. Acessórios de mão (cajado, cesto, lamparina,
   pergaminho) são escalados rigidamente em torno da mão, para não esticarem;
3. peças estruturais novas entram como geometria de verdade no GLB:
   - Faixa_cabeca: faixa tecida vinho (textura gerada aqui, fio dourado);
   - Colete: colete bege aberto na frente, com acabamento bordado nas bordas;
   - Botas ganham cano alto com dobra (primitiva extra na mesma peça);
   - Bolsa (já transversal) ganha aba e fivela;
4. o rosto é repintado na textura da pele (olhos maiores, íris cheia, cílios,
   bochechas e lábios suaves), rasterizando os triângulos do Corpo no espaço UV;
   cabelos ganham contraste de fios. Na variante leve a pele desce para 1024px;
5. gltfpack recomprime (meshopt, -cc -kn -km -ke -vp 14 -vt 12, como o pipeline).

Uso:
    python3 transformar.py [--origem DIR] [--destino DIR] [arquivo.glb ...]
Sem argumentos: lê e sobrescreve public/models/personagem/heroi-*.glb.
O arquivo gerado leva extras.fidelidade na cena; rodar de novo sobre ele é
recusado (a deformação não é idempotente) — regenere a origem com
../modular/montar.sh (Blender) ou restaure do Git antes de transformar outra vez.
"""
import argparse
import copy
import io
import json
import os
import struct
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..', '..'))
GLTFPACK = ['npx', '-y', 'gltfpack@0.25.0']


def gltfpack(*args):
    r = subprocess.run(GLTFPACK + list(args), capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(f'gltfpack falhou: {r.stderr.strip() or r.stdout.strip()}')

MARCA = 'chibi-2'

# ------------------------------------------------------------------ GLB básico

def ler_glb(caminho):
    d = open(caminho, 'rb').read()
    assert d[:4] == b'glTF', caminho
    ln = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack('<I', d[off:off + 4])[0]
    return j, bytearray(d[off + 8:off + 8 + bln])


def escrever_glb(caminho, j, binario):
    binario = bytes(binario) + b'\0' * (-len(binario) % 4)
    j['buffers'][0]['byteLength'] = len(binario)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binario)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack('<II', len(binario), 0x004E4942))
        f.write(binario)


DT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def ler_accessor(j, binario, idx):
    a = j['accessors'][idx]
    bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(DT[a['componentType']])
    nc = NC[a['type']]
    stride = bv.get('byteStride', dt.itemsize * nc)
    ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    raw = np.frombuffer(bytes(binario), dtype=np.uint8, count=stride * a['count'], offset=ini)
    arr = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], stride), strides=(stride, 1))
    return arr[:, :dt.itemsize * nc].copy().view(dt).reshape(a['count'], nc)


def gravar_accessor(j, binario, idx, valores):
    """Grava no lugar (mesmo tipo/stride do accessor original)."""
    a = j['accessors'][idx]
    bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(DT[a['componentType']])
    nc = NC[a['type']]
    stride = bv.get('byteStride', dt.itemsize * nc)
    ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    v = np.asarray(valores, dtype=dt).reshape(a['count'], nc)
    base = np.frombuffer(binario, dtype=np.uint8)
    vista = np.lib.stride_tricks.as_strided(
        base[ini:], shape=(a['count'], stride), strides=(stride, 1))
    vista[:, :dt.itemsize * nc] = v.view(np.uint8).reshape(a['count'], dt.itemsize * nc)


def anexar(j, binario, dados, alvo=None):
    """Anexa bytes ao buffer e devolve o índice do bufferView novo."""
    while len(binario) % 4:
        binario.append(0)
    bv = {'buffer': 0, 'byteOffset': len(binario), 'byteLength': len(dados)}
    if alvo:
        bv['target'] = alvo
    binario.extend(dados)
    j['bufferViews'].append(bv)
    return len(j['bufferViews']) - 1


def novo_accessor(j, binario, valores, tipo, componente, normalizado=False, alvo=34962):
    v = np.asarray(valores, dtype=np.dtype(DT[componente]))
    bv = anexar(j, binario, v.tobytes(), alvo)
    a = {'bufferView': bv, 'componentType': componente, 'count': len(v), 'type': tipo}
    if normalizado:
        a['normalized'] = True
    if tipo == 'VEC3':
        a['min'] = [float(x) for x in v.min(0)]
        a['max'] = [float(x) for x in v.max(0)]
    j['accessors'].append(a)
    return len(j['accessors']) - 1


# ------------------------------------------------------------------ matemática

def quat_mat(q):
    x, y, z, w = q
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def mat_quat(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        return np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s,
                         (m[1, 0] - m[0, 1]) / s, s / 4])
    i = int(np.argmax(np.diag(m)))
    a, b, c = i, (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(1 + m[a, a] - m[b, b] - m[c, c]) * 2
    q = np.empty(4)
    q[a] = s / 4
    q[b] = (m[a, b] + m[b, a]) / s
    q[c] = (m[a, c] + m[c, a]) / s
    q[3] = (m[c, b] - m[b, c]) / s
    return q


def suave(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


class Deformacao:
    """F(x,y,z): altura por marcos anatômicos; largura com 'cabeça grande' suave.

    A largura usa um clamp suave (tanh): perto do eixo, na altura da cabeça, a
    escala é a da cabeça; longe do eixo (ombros, braços) vira um deslocamento
    constante, sem engrossar os braços. O corpo abaixo do pescoço é comprimido
    na vertical e levemente alargado (corpo pequeno e cheio do conceito).
    """

    def __init__(self, marcos, alvo, cabeca_x, cabeca_z, corpo_x, corpo_z):
        # marcos/alvo: alturas de entrada/saída dos mesmos pontos anatômicos
        self.x = np.asarray(marcos, float)
        self.y = np.asarray(alvo, float)
        # inclinações monótonas (PCHIP simplificado: média harmônica das secantes)
        d = np.diff(self.y) / np.diff(self.x)
        m = np.empty_like(self.x)
        m[0], m[-1] = d[0], d[-1]
        for i in range(1, len(self.x) - 1):
            m[i] = 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])
        self.m = m
        self.cabeca_x, self.cabeca_z = cabeca_x, cabeca_z
        self.corpo_x, self.corpo_z = corpo_x, corpo_z
        # peso da cabeça: 0 no peito, 1 do queixo para cima
        self.y_peito, self.y_queixo = marcos[6], marcos[8]
        self.y_quadril = marcos[4]

    def altura(self, y):
        y = np.asarray(y, float)
        i = np.clip(np.searchsorted(self.x, y) - 1, 0, len(self.x) - 2)
        h = self.x[i + 1] - self.x[i]
        t = (y - self.x[i]) / h
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * self.y[i] + (t3 - 2 * t2 + t) * h * self.m[i]
                + (-2 * t3 + 3 * t2) * self.y[i + 1] + (t3 - t2) * h * self.m[i + 1])

    def _peso_cabeca(self, y):
        return suave((y - self.y_peito) / (self.y_queixo - self.y_peito))

    def _escala_corpo(self, y, perna, tronco):
        return perna + (tronco - perna) * suave((y - self.y_quadril * 0.55) / (self.y_quadril * 0.7))

    def __call__(self, p):
        p = np.asarray(p, float)
        unico = p.ndim == 1
        p = np.atleast_2d(p)
        y = p[:, 1]
        w = self._peso_cabeca(y)
        bx = self._escala_corpo(y, self.corpo_x[0], self.corpo_x[1])
        bz = self._escala_corpo(y, self.corpo_z[0], self.corpo_z[1])
        wx, wz, zc = 0.118, 0.102, 0.01
        x = bx * p[:, 0] + (self.cabeca_x - bx) * w * wx * np.tanh(p[:, 0] / wx)
        z = bz * p[:, 2] + (self.cabeca_z - bz) * w * wz * np.tanh((p[:, 2] - zc) / wz) \
            + zc * (1 - bz) * 0  # centro da cabeça fica onde está
        out = np.stack([x, self.altura(y), z], 1)
        return out[0] if unico else out

    def jacobiana(self, p):
        """Jacobiana numérica por ponto (n,3,3)."""
        p = np.atleast_2d(np.asarray(p, float))
        e = 1e-4
        jac = np.empty((len(p), 3, 3))
        for k in range(3):
            dp = np.zeros(3)
            dp[k] = e
            jac[:, :, k] = (self(p + dp) - self(p - dp)) / (2 * e)
        return jac


# ------------------------------------------------------------------ peças novas

def normais_de(pos, idx):
    n = np.zeros_like(pos)
    tri = pos[idx.reshape(-1, 3)]
    fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    for k in range(3):
        np.add.at(n, idx.reshape(-1, 3)[:, k], fn)
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    return n / np.maximum(ln, 1e-9)


def _uv_normalizada(uv):
    uv = np.asarray(uv, float)
    frac = uv - np.floor(uv)
    return np.where((uv > 0) & (frac == 0), 0.999, frac)


class Peca:
    """Geometria nova em coordenadas do mundo de repouso (antes da deformação)."""

    def __init__(self):
        self.pos, self.uv, self.juntas, self.pesos, self.idx = [], [], [], [], []

    def vert(self, p, uv, juntas_pesos):
        self.pos.append(p)
        self.uv.append(uv)
        js = [j for j, _ in juntas_pesos] + [0] * (4 - len(juntas_pesos))
        ws = [w for _, w in juntas_pesos] + [0.0] * (4 - len(juntas_pesos))
        self.juntas.append(js[:4])
        self.pesos.append(ws[:4])
        return len(self.pos) - 1

    def quad(self, a, b, c, d):
        self.idx += [a, b, c, b, d, c]

    def tubo(self, pontos, raio, juntas_pesos, lados=6, uv_repete=8.0):
        """Tubo ao longo de uma polilinha (acabamentos do colete, dobra da bota)."""
        pts = [np.asarray(p, float) for p in pontos]
        aneis = []
        for i, p in enumerate(pts):
            tang = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            tang /= max(np.linalg.norm(tang), 1e-9)
            ref = np.array([0, 0, 1.0]) if abs(tang[2]) < 0.9 else np.array([1.0, 0, 0])
            u = np.cross(tang, ref)
            u /= max(np.linalg.norm(u), 1e-9)
            v = np.cross(tang, u)
            jp = juntas_pesos(i / max(len(pts) - 1, 1)) if callable(juntas_pesos) else juntas_pesos
            r = raio(i / max(len(pts) - 1, 1)) if callable(raio) else raio
            aneis.append([self.vert(p + r * (np.cos(a) * u + np.sin(a) * v),
                                    (i / max(len(pts) - 1, 1) * uv_repete, k / lados), jp)
                          for k, a in enumerate(np.linspace(0, 2 * np.pi, lados, endpoint=False))])
        for i in range(len(aneis) - 1):
            for k in range(lados):
                self.quad(aneis[i][k], aneis[i][(k + 1) % lados],
                          aneis[i + 1][k], aneis[i + 1][(k + 1) % lados])

    def primitiva(self, j, binario, material, quant, deformar):
        pos = deformar(np.array(self.pos, float))
        idx = np.array(self.idx, dtype=np.uint32)
        nor = normais_de(pos, idx)
        attrs = {
            'POSITION': novo_accessor(j, binario, pos.astype(np.float32), 'VEC3', 5126),
            'NORMAL': novo_accessor(j, binario, nor.astype(np.float32), 'VEC3', 5126),
            # UV inteiro positivo (v=1 da faixa/colete) NÃO pode virar 0: a
            # interpolação amostaria só a borda da textura (faixa dourada/clara
            # em vez de vinho). Inteiros viram 0,999; repetições de tubo idem.
            'TEXCOORD_0': novo_accessor(j, binario,
                                        np.clip(np.round(_uv_normalizada(self.uv) * 65535), 0, 65535).astype(np.uint16),
                                        'VEC2', 5123, True),
            'JOINTS_0': novo_accessor(j, binario, np.array(self.juntas, np.uint8), 'VEC4', 5121),
            'WEIGHTS_0': novo_accessor(j, binario,
                                       np.round(np.array(self.pesos) * 255).astype(np.uint8), 'VEC4', 5121, True),
        }
        return {'attributes': attrs,
                'indices': novo_accessor(j, binario, idx.astype(np.uint16), 'SCALAR', 5123, alvo=34963),
                'material': material}


def faixa_cabeca(junta_head, centro_y, rx, rz):
    """Banda tecida em volta da cabeça, alta na testa e descendo nas laterais."""
    p = Peca()
    seg, meia = 56, 0.0120
    aneis = []
    for escala, dy in ((1.0, -meia), (0.985, meia), (0.93, meia), (0.945, -meia)):
        anel = []
        for i in range(seg + 1):
            a = i / seg * 2 * np.pi
            x = np.sin(a) * rx * escala
            z = np.cos(a) * rz * escala + 0.004
            y = centro_y + dy + 0.005 * np.cos(a)  # frente mais alta
            anel.append(p.vert((x, y, z), (i / seg, (dy / meia + 1) / 2), [(junta_head, 1.0)]))
        aneis.append(anel)
    for r in range(4):
        r2 = (r + 1) % 4
        for i in range(seg):
            p.quad(aneis[r][i], aneis[r][i + 1], aneis[r2][i], aneis[r2][i + 1])
    return p


def colete(juntas, y_base, y_topo, perfil):
    """Colete aberto na frente: casca sobre a túnica + acabamento nas bordas.

    perfil: lista (t, rx, rz, cz) da barra ao ombro. juntas: função t->pesos.
    """
    abertura = 0.25
    seg, niveis = 44, 12
    casca, acabamento = Peca(), Peca()

    def ponto(phi, t):
        rx = np.interp(t, [q[0] for q in perfil], [q[1] for q in perfil]) + 0.013
        rz = np.interp(t, [q[0] for q in perfil], [q[2] for q in perfil]) + 0.013
        cz = np.interp(t, [q[0] for q in perfil], [q[3] for q in perfil])
        # topo acompanha o ombro: alto perto do pescoço, descendo para o braço;
        # cantos da abertura arredondados
        borda = min(phi - abertura, 2 * np.pi - abertura - phi)
        topo = y_topo - 0.018 - 0.06 * np.sin(phi) ** 2 - 0.035 * np.exp(-(borda / 0.22) ** 2)
        y = y_base + (topo - y_base) * t
        return np.array([np.sin(phi) * rx, y, cz + np.cos(phi) * rz])

    grade = []
    for niv in range(niveis + 1):
        t = niv / niveis
        linha = []
        for i in range(seg + 1):
            phi = abertura + i / seg * (2 * np.pi - 2 * abertura)
            linha.append(casca.vert(ponto(phi, t), (i / seg, t), juntas(t)))
        grade.append(linha)
    for niv in range(niveis):
        for i in range(seg):
            casca.quad(grade[niv][i], grade[niv][i + 1], grade[niv + 1][i], grade[niv + 1][i + 1])
    for phi in (abertura, 2 * np.pi - abertura):
        pts = [ponto(phi, t / 10) for t in range(11)]
        acabamento.tubo(pts, 0.0075, lambda t: juntas(t), lados=6, uv_repete=1)
    pts = [ponto(abertura + i / 28 * (2 * np.pi - 2 * abertura), 0.0) for i in range(29)]
    acabamento.tubo(pts, 0.0075, lambda t: juntas(0.0), lados=6, uv_repete=1)
    return casca, acabamento


def cano_botas(juntas_perna, centros_x, y_topo):
    """Cano alto com dobra para as botas (a peça atual é só o pé)."""
    p = Peca()
    for lado, cx in enumerate(centros_x):
        seg = 20
        aneis = []
        # (altura, raio_x, raio_z, centro_z): sobe do pé, abre na dobra
        perfil = [(0.02, 0.046, 0.056, 0.016), (0.08, 0.044, 0.052, 0.010),
                  (0.13, 0.046, 0.054, 0.006), (y_topo - 0.024, 0.050, 0.058, 0.004),
                  (y_topo, 0.055, 0.063, 0.004), (y_topo + 0.010, 0.053, 0.061, 0.004)]
        for y, rx, rz, cz in perfil:
            anel = []
            for i in range(seg + 1):
                a = i / seg * 2 * np.pi
                anel.append(p.vert((cx + np.sin(a) * rx, y, cz + np.cos(a) * rz),
                                   (i / seg, y * 4 % 1), juntas_perna(lado, y)))
            aneis.append(anel)
        for r in range(len(aneis) - 1):
            for i in range(seg):
                p.quad(aneis[r][i], aneis[r][i + 1], aneis[r + 1][i], aneis[r + 1][i + 1])
        # biqueira: calota sobre os dedos (a peça atual deixa os dedos à mostra)
        grade = []
        for niv in range(7):
            v = niv / 6  # do tornozelo à ponta
            y = 0.075 - 0.052 * v ** 1.4
            z = 0.035 + 0.148 * v
            rx = 0.047 * (1 - 0.22 * v)
            linha = []
            for i in range(11):
                a = (i / 10 - 0.5) * np.pi
                linha.append(p.vert((cx + np.sin(a) * rx, max(0.012, y - 0.045 * abs(np.sin(a)) ** 2), z),
                                    (i / 10, v), juntas_perna(lado, 0.03)))
            grade.append(linha)
        for niv in range(6):
            for i in range(10):
                p.quad(grade[niv][i], grade[niv][i + 1], grade[niv + 1][i], grade[niv + 1][i + 1])
    return p


def aba_bolsa(juntas, caixa):
    """Aba frontal e fivela da bolsa transversal (a bolsa já existe no modelo)."""
    x0, x1, y0, y1, z = caixa
    aba, fivela = Peca(), Peca()
    # aba: placa levemente curvada sobre a frente da bolsa
    grade = []
    for niv, y in enumerate((y1, (y0 + y1) / 2, y0)):
        linha = []
        for i in range(9):
            x = x0 + (x1 - x0) * i / 8
            zz = z + 0.010 * np.sin(i / 8 * np.pi) - 0.004 * niv
            linha.append(aba.vert((x, y, zz), (i / 8, niv / 2), juntas))
        grade.append(linha)
    for niv in range(2):
        for i in range(8):
            aba.quad(grade[niv][i], grade[niv][i + 1], grade[niv + 1][i], grade[niv + 1][i + 1])
    cx, cy = (x0 + x1) / 2, y0 + 0.012
    pts = [(cx - 0.016, cy - 0.014, z + 0.012), (cx + 0.016, cy - 0.014, z + 0.012),
           (cx + 0.016, cy + 0.014, z + 0.012), (cx - 0.016, cy + 0.014, z + 0.012),
           (cx - 0.016, cy - 0.014, z + 0.012)]
    fivela.tubo(pts, 0.0035, juntas, lados=5, uv_repete=1)
    return aba, fivela


def trancas_frontais(junta_head, junta_peito, y_topo, y_fim, x0):
    """Duas tranças na frente dos ombros (a do modelo é única e atrás).

    Tubos segmentados (raio ondulado = gomos da trança) descendo de ao lado
    das orelhas até o peito, sobre a túnica/colete, como no conceito.
    """
    p = Peca()
    for lado in (-1, 1):
        pts = []
        for i in range(15):
            t = i / 14
            pts.append((lado * (x0 + 0.020 * np.sin(t * np.pi * 0.85) + 0.004 * np.sin(t * np.pi * 7)),
                        y_topo + (y_fim - y_topo) * t,
                        0.048 + 0.108 * suave(t * 1.15)))
        p.tubo(pts, lambda t: (0.0210 - 0.0080 * t) * (1 + 0.20 * np.sin(t * np.pi * 7)),
               lambda t: [(junta_head, 1 - 0.65 * t), (junta_peito, 0.65 * t)],
               lados=8, uv_repete=3.0)
    return p


def alca_bolsa(juntas, inicio, meio, fim):
    """Alça transversal larga sobre o colete (a do modelo é um fio fino)."""
    p = Peca()
    pts = []
    for i in range(13):
        t = i / 12
        a = np.array(inicio) * (1 - t) ** 2 + np.array(meio) * 2 * t * (1 - t) + np.array(fim) * t ** 2
        pts.append(tuple(a))
    p.tubo(pts, 0.0165, juntas, lados=7, uv_repete=2.0)
    return p


# ------------------------------------------------------------------ texturas

def textura_faixa():
    """Faixa tecida: R = claro-escuro do tecido, G = desenho do fio (losangos)."""
    w, h = 256, 64
    yy, xx = np.mgrid[0:h, 0:w]
    trama = 0.82 + 0.18 * ((xx // 2 + yy // 2) % 2)
    u = (xx / w * 6) % 1
    v = yy / h
    # fio fino: a faixa é vinho com desenho dourado discreto, não o contrário
    losango = (np.abs(u - 0.5) * 1.6 + np.abs(v - 0.5)) < 0.20
    borda = (v < 0.045) | (v > 0.955)
    fio = np.where(losango | borda, 1.0, 0.0)
    img = np.zeros((h, w, 3), np.uint8)
    img[:, :, 0] = np.clip(trama * 255, 0, 255)
    img[:, :, 1] = fio * 255
    img[:, :, 2] = 128
    buf = io.BytesIO()
    Image.fromarray(img).save(buf, 'WEBP', quality=82)
    return buf.getvalue()


def repintar_rosto(j, binario, genero, quant, pos_corpo, uv_corpo, nor_corpo, idx_corpo):
    """Olhos maiores e rosto suave, pintados no espaço UV da textura da pele.

    Reaproveita as medidas de ../modular/rosto-<genero>.json (olhos, boca) e o
    desenho de pintar.py, com olhos ~35% maiores: depois da deformação a cabeça
    cresce, mas o olho precisa crescer mais que ela para ler como no conceito.
    """
    caminho = os.path.join(AQUI, '..', 'modular', f'rosto-{genero}.json')
    R = json.load(open(caminho))
    fem = genero == 'feminino'
    # imagem da pele
    pele_mat = next(m for m in j['materials'] if m['name'].startswith('Pele__'))
    tex_idx = pele_mat['pbrMetallicRoughness']['baseColorTexture']['index']
    img_idx = j['textures'][tex_idx]['extensions']['EXT_texture_webp']['source']
    bv = j['bufferViews'][j['images'][img_idx]['bufferView']]
    dados = bytes(binario[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
    img = Image.open(io.BytesIO(dados)).convert('RGBA')
    W, H = img.size
    px = np.asarray(img).astype(np.float32) / 255.0
    # UV real (desfaz a quantização do gltfpack gravada no material)
    tr = pele_mat['pbrMetallicRoughness']['baseColorTexture'].get('extensions', {}) \
        .get('KHR_texture_transform', {})
    escala = np.array(tr.get('scale', [1, 1]), float)
    desloc = np.array(tr.get('offset', [0, 0]), float)
    uv = uv_corpo * escala + desloc

    olho_y = (R['olho_R'][1] + R['olho_L'][1]) / 2
    # só triângulos da frente do rosto entram na rasterização
    tri = idx_corpo.reshape(-1, 3)
    centro = pos_corpo[tri].mean(1)
    sel = np.where((centro[:, 1] > R['boca'][1] - 0.09) & (centro[:, 1] < olho_y + 0.09)
                   & (np.abs(centro[:, 0]) < 0.11) & (centro[:, 2] > 0.0))[0]
    IY, IX, P, N = [], [], [], []
    for t in sel:
        a, b, c = uv[tri[t]] * [W, H]
        if max(a[0], b[0], c[0]) - min(a[0], b[0], c[0]) > 220:
            continue
        if max(a[1], b[1], c[1]) - min(a[1], b[1], c[1]) > 220:
            continue
        x0, x1 = int(np.floor(min(a[0], b[0], c[0]))), int(np.ceil(max(a[0], b[0], c[0])))
        y0, y1 = int(np.floor(min(a[1], b[1], c[1]))), int(np.ceil(max(a[1], b[1], c[1])))
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        gx, gy = gx.ravel(), gy.ravel()
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9:
            continue
        l1 = ((b[1] - c[1]) * (gx - c[0]) + (c[0] - b[0]) * (gy - c[1])) / den
        l2 = ((c[1] - a[1]) * (gx - c[0]) + (a[0] - c[0]) * (gy - c[1])) / den
        l3 = 1 - l1 - l2
        m = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
        if not m.any():
            continue
        L = np.stack([l1[m], l2[m], l3[m]], 1)
        IX.append(np.clip(gx[m].astype(int), 0, W - 1))
        IY.append(np.clip(gy[m].astype(int), 0, H - 1))
        P.append(L @ pos_corpo[tri[t]])
        N.append(L @ nor_corpo[tri[t]])
    iy = np.concatenate(IY)
    ix = np.concatenate(IX)
    P = np.concatenate(P)
    N = np.concatenate(N)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    chave = iy * W + ix
    _, unico = np.unique(chave, return_index=True)
    iy, ix, P, N = iy[unico], ix[unico], P[unico], N[unico]
    x, z = P[:, 0], P[:, 1]  # z aqui é a altura (y do glTF)
    frente = suave((N[:, 2] - 0.05) / 0.35)
    lado_ok = suave((N[:, 2] + 0.45) / 0.3)
    cor = px[iy, ix, :3].copy()

    def elipse(cx, cz, rx, rz):
        return np.sqrt(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2)

    def misturar(c, alvo, w):
        w = np.clip(w, 0, 1)[:, None]
        return c * (1 - w) + np.asarray(alvo, float) * w

    rx0, rz0 = R['olho_raio']
    rx, rz = rx0 * (1.52 if fem else 1.40), rz0 * (1.30 if fem else 1.20)
    # tom de pele de referência: mediana da frente do rosto longe dos traços
    longe = (frente > 0.7) & (np.abs(x) < 0.075) & (z > R['boca'][1] - 0.02) & (z < olho_y + 0.035)
    for o in ('olho_R', 'olho_L'):
        longe &= elipse(R[o][0], R[o][1], rx * 1.5, rz * 1.6) > 1
    lum = cor.sum(1)
    ref = longe & (lum > np.percentile(lum[longe], 25)) if longe.sum() > 200 else longe
    pele = np.median(cor[ref], axis=0) if ref.sum() > 50 else np.array([0.85, 0.56, 0.44])
    # pele mais clara e quente que a textura de origem (o conceito é luminoso;
    # o tom escolhido pelo jogador continua mandando via tingirRegiao no jogo)
    pele = np.clip(pele * 1.13 + np.array([0.055, 0.032, 0.012]), 0, 1)
    # 1. limpar o rosto inteiro: a textura de origem tem manchas/sombras
    # pintadas que liam como sujeira; pele lisa com leve gradiente de luz
    rosto_cz = (olho_y + R['boca'][1]) / 2 + 0.012
    limpar = (1 - suave((elipse(0.0, rosto_cz, 0.088, 0.098) - 0.55) / 0.55)) * 0.92
    cor = misturar(cor, pele[None, :] * (0.94 + 0.08 * np.clip(N[:, 2], 0, 1))[:, None],
                   limpar * suave((N[:, 2] + 0.35) / 0.35))
    apagar = np.zeros(len(x))
    for o in ('olho_R', 'olho_L'):
        # apaga também o olho antigo inteiro (maior que o novo no feminino)
        ax, az = R['antigos']['olho_raio']
        apagar = np.maximum(apagar, 1 - suave(
            (elipse(R[o][0], R[o][1] - 0.008, max(rx * 1.35, ax * 1.08), max(rz * 1.5, az * 1.28)) - 0.8) / 0.3))
    bw, bz0, bz1 = R['boca'][2], R['boca'][1] - 0.016, R['boca'][1] + 0.016
    apagar = np.maximum(apagar, 1 - suave((elipse(R['boca'][0], R['boca'][1], bw * 1.15, 0.02) - 0.8) / 0.4))
    cor = misturar(cor, pele[None, :] * (0.97 + 0.03 * np.clip(N[:, 2], 0, 1))[:, None],
                   apagar * suave((N[:, 2] + 0.65) / 0.3))
    # 2. bochechas e lábios suaves
    for s, o in ((-1, 'olho_R'), (1, 'olho_L')):
        cx = R[o][0] + s * 0.008
        cz = olho_y - (0.052 if fem else 0.056)
        w = (1 - suave(elipse(cx, cz, 0.032, 0.020))) * (0.46 if fem else 0.18) * frente
        cor = misturar(cor, cor * np.array([1.06, 0.78, 0.80]), w)
    # sardas sutis sobre nariz e bochechas (pontos determinísticos, sem sujeira)
    for k in range(34):
        fx = -0.052 + 0.104 * ((k * 0.6180339887) % 1)
        fz = olho_y - 0.040 - 0.026 * ((k * 0.7548776662) % 1) + 0.010 * np.exp(-(fx / 0.018) ** 2)
        w = (1 - suave((elipse(fx, fz, 0.0016, 0.0013) - 0.4) / 0.6)) * 0.18 * frente
        cor = misturar(cor, pele * np.array([0.72, 0.52, 0.44]), w)
    # nariz: sombra suave e ponta, sem traço duro
    nz = olho_y - 0.052
    w = (1 - suave((elipse(0.0, nz, 0.009, 0.013) - 0.5) / 0.6)) * 0.16 * frente
    cor = misturar(cor, pele * np.array([0.88, 0.74, 0.70]), w)
    mx, mz, mw = R['boca'][0], R['boca'][1], R['boca'][2] * 0.92
    u = (x - mx) / mw
    lab = np.clip(1 - u ** 2, 0, 1)
    top = mz + 0.0082 * lab ** 0.7
    bot = mz - 0.0098 * lab ** 0.55
    dentro = (z < top) & (z > bot) & (np.abs(u) < 1)
    borda = np.minimum(np.abs(z - top), np.abs(z - bot))
    w_lab = np.where(dentro, suave(borda / 0.0024), 0) * suave((1 - np.abs(u)) / 0.18) * frente
    tom = np.array([0.86, 0.47, 0.47]) if fem else np.array([0.84, 0.56, 0.5])
    cor = misturar(cor, tom * (pele / pele.max()) * 1.02, w_lab * (0.8 if fem else 0.45))
    linha = mz - 0.0006 + 0.0016 * u ** 2  # sorriso leve
    w_l = (1 - suave(np.abs(z - linha) / 0.0011)) * suave((1.05 - np.abs(u)) / 0.15) * frente
    cor = misturar(cor, pele * 0.42, w_l * 0.85)
    # 3. olhos grandes: branco, íris cheia, pupila, brilhos, cílios
    ESCLERA = np.array([0.99, 0.97, 0.94])
    IRIS_BORDA = np.array([0.16, 0.09, 0.05])
    IRIS = np.array([0.42, 0.26, 0.14])
    IRIS_CLARA = np.array([0.72, 0.48, 0.24])
    CILIOS = np.array([0.07, 0.045, 0.03])
    for o, lado in (('olho_R', -1), ('olho_L', 1)):
        ex, ez = R[o]
        uu = np.clip((x - ex) / rx * lado, -1, 1)
        v = (z - ez) / rz
        sup = 0.98 * (1 - uu ** 2) ** 0.5 + 0.10 * uu
        inf = -0.86 * (1 - uu ** 2) ** 0.7 + 0.05 * uu
        dentro = (np.abs((x - ex) / rx) < 1) & (v < sup) & (v > inf)
        dist = np.minimum(sup - v, v - inf) * rz
        w_esc = np.where(dentro, suave(dist / 0.0009), 0) * lado_ok
        esc = ESCLERA[None, :] * (1 - 0.18 * suave((v - (sup - 0.55)) / 0.55)[:, None])
        cor = misturar(cor, esc, w_esc)
        # íris menor que a abertura: branco visível nos cantos, como no conceito
        ri = rz * 0.96
        d = np.sqrt((x - ex) ** 2 + (z - (ez - rz * 0.04)) ** 2) / ri
        t = np.clip(d, 0, 1)
        ic = IRIS[None, :] * (1 - t[:, None]) + IRIS_BORDA[None, :] * t[:, None]
        baixo = suave(((ez - rz * 0.04) - z) / (ri * 0.9)) * (1 - suave((d - 0.45) / 0.4))
        ic = ic * (1 - 0.65 * baixo[:, None]) + IRIS_CLARA[None, :] * 0.65 * baixo[:, None]
        cor = misturar(cor, ic, (1 - suave((d - 0.97) / 0.05)) * w_esc)
        cor = misturar(cor, np.array([0.03, 0.02, 0.015]), (1 - suave((d - 0.40) / 0.05)) * w_esc)
        for hx, hz, hr in ((-0.32, 0.40, 0.30), (0.40, -0.34, 0.14)):
            dh = np.sqrt((x - (ex + lado * hx * ri)) ** 2
                         + (z - (ez - rz * 0.04 + hz * ri)) ** 2) / (hr * ri)
            cor = misturar(cor, np.array([1.0, 1.0, 0.98]),
                           (1 - suave((dh - 0.8) / 0.25)) * w_esc)
        esp = (0.0018 + 0.0018 * suave((uu + 0.2) / 1.2)) * (1.9 if fem else 1.25)
        dz = z - (ez + sup * rz)
        w_c = (1 - suave((np.abs(dz - esp * 0.35) - esp * 0.5) / 0.0006)) * (np.abs((x - ex) / rx) < 1.03)
        cor = misturar(cor, CILIOS, w_c * lado_ok)
        dzi = z - (ez + inf * rz)
        w_i = (1 - suave((np.abs(dzi + 0.0004) - 0.0004) / 0.0006)) * suave((1 - np.abs(uu)) / 0.4) * 0.4
        cor = misturar(cor, pele * 0.55, w_i * frente)
        # sobrancelha pintada (arco suave acima do olho; a peça 3D reforça)
        bx = np.clip((x - ex) / (rx * 1.08), -1, 1)
        bz = ez + rz + 0.0135 + 0.006 * (1 - bx ** 2) + 0.002 * bx * lado
        w_b = (1 - suave((np.abs(z - bz) - 0.0026) / 0.0016)) \
            * suave((1.02 - np.abs((x - ex) / (rx * 1.08))) / 0.25)
        cor = misturar(cor, np.array([0.23, 0.14, 0.09]), w_b * 0.82 * frente)
    px[iy, ix, :3] = np.clip(cor, 0, 1)
    nova = Image.fromarray((px * 255).astype(np.uint8), 'RGBA')
    return img_idx, nova


def trocar_imagem(j, binario, img_idx, imagem, qualidade=86):
    buf = io.BytesIO()
    imagem.save(buf, 'WEBP', quality=qualidade)
    bv = anexar(j, binario, buf.getvalue())
    j['images'][img_idx]['bufferView'] = bv
    j['images'][img_idx]['mimeType'] = 'image/webp'
    return len(buf.getvalue())


# ------------------------------------------------------------------ transformação

def transformar(origem, destino, genero, leve):
    with tempfile.TemporaryDirectory() as tmp:
        dec = os.path.join(tmp, 'dec.glb')
        gltfpack('-i', origem, '-o', dec, '-kn', '-km', '-ke', '-vp', '14', '-vt', '12')
        j, binario = ler_glb(dec)
        if j['scenes'][0].get('extras', {}).get('fidelidade'):
            raise SystemExit(f'{origem}: já transformado ({MARCA}); regenere a origem antes.')
        if j['scenes'][0].get('extras', {}).get('estilo') != 'modular':
            raise SystemExit(f'{origem}: não é o modelo modular esperado.')

        pai = {}
        for i, n in enumerate(j['nodes']):
            for c in n.get('children', []):
                pai[c] = i
        nome_no = {n.get('name'): i for i, n in enumerate(j['nodes']) if n.get('name')}
        mundo = {}

        def matriz_mundo(i):
            if i not in mundo:
                n = j['nodes'][i]
                m = np.eye(4)
                m[:3, :3] = quat_mat(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1]))
                m[:3, 3] = n.get('translation', [0, 0, 0])
                mundo[i] = matriz_mundo(pai[i]) @ m if i in pai else m
            return mundo[i]

        pos_junta = {nome: matriz_mundo(i)[:3, 3].copy() for nome, i in nome_no.items()}
        # quantização comum das malhas (nó da malha: T + S*q = mundo de repouso)
        no_malha = next(n for n in j['nodes'] if 'mesh' in n)
        T = np.array(no_malha['translation'], float)
        S = np.array(no_malha['scale'], float)
        assert np.allclose(S, S[0])
        quant = (T, S[0])

        def peca_de_prim(p):
            return j['materials'][p['material']]['name'].split('__')[-1]

        corpo_prim = next(p for m in j['meshes'] for p in m['primitives']
                          if peca_de_prim(p) == 'Corpo')
        pos_corpo = T + S * ler_accessor(j, binario, corpo_prim['attributes']['POSITION']).astype(float)
        topo = float(pos_corpo[:, 1].max())
        marcos = [0.0, pos_junta['foot.L'][1], pos_junta['lowerleg01.L'][1],
                  pos_junta['root'][1], pos_junta['spine03'][1], pos_junta['spine01'][1],
                  pos_junta['neck01'][1], pos_junta['head'][1], topo]
        # índices usados em Deformacao: 4=quadril(spine03 aqui), 6=pescoço, 8=topo
        # (a lista acima tem 9 marcos: chão, tornozelo, joelho, raiz, cintura,
        #  peito, pescoço, cabeça, topo)
        # corpo mais alto e estreito, cabeça grande mas redonda (menos esticada
        # na vertical que a chibi-1, que lia larga/baixo e de rosto comprido)
        alvo = [0.0, 0.07, 0.36, 0.64, 0.80, 0.95, 1.05, 1.11, 1.50]
        fem = genero == 'feminino'
        deform = Deformacao(marcos, alvo,
                            cabeca_x=1.92 if fem else 1.72,
                            cabeca_z=1.56 if fem else 1.44,
                            corpo_x=(1.03, 1.01) if fem else (0.99, 0.98),
                            corpo_z=(1.01, 0.99) if fem else (0.99, 0.98))
        # peso da cabeça deve começar no peito (marco 5) e fechar no queixo (~pescoço+)
        deform.y_peito = marcos[5]
        deform.y_queixo = marcos[6] + 0.35 * (marcos[7] - marcos[6])

        juntas_skin = j['skins'][0]['joints']
        idx_junta = {j['nodes'][i]['name']: k for k, i in enumerate(juntas_skin)}

        # ---- peças novas (coordenadas originais; deformadas junto com o resto)
        novas = []  # (nome_da_peça, [(Peca, material)], primitiva_extra_em_peça_existente)
        # materiais novos
        def material_novo(nome, textura_img=None, cor=None, dupla=False, escala_uv=None):
            m = {'name': nome, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.82}}
            if cor:
                m['pbrMetallicRoughness']['baseColorFactor'] = cor
            if textura_img is not None:
                bv = anexar(j, binario, textura_img)
                j['images'].append({'name': nome.split('__')[0].lower(), 'mimeType': 'image/webp',
                                    'bufferView': bv})
                j['textures'].append({'sampler': 0,
                                      'extensions': {'EXT_texture_webp': {'source': len(j['images']) - 1}}})
                tex = {'index': len(j['textures']) - 1}
                if escala_uv:
                    tex['extensions'] = {'KHR_texture_transform': {'offset': [0, 0], 'scale': escala_uv}}
                m['pbrMetallicRoughness']['baseColorTexture'] = tex
            if dupla:
                m['doubleSided'] = True
            j['materials'].append(m)
            return len(j['materials']) - 1

        def textura_existente(nome_img):
            i = next(k for k, im in enumerate(j['images']) if im.get('name') == nome_img)
            return next(k for k, t in enumerate(j['textures'])
                        if t.get('extensions', {}).get('EXT_texture_webp', {}).get('source') == i)

        # baseColorFactor vinho: mesmo sem o shader do jogo, a faixa é vinho
        mat_faixa = material_novo('FaixaTecida__Faixa_cabeca', textura_faixa(),
                                  cor=[0.50, 0.17, 0.20, 1], escala_uv=[1, 1])
        mat_colete = {'name': 'Colete__Colete', 'doubleSided': True,
                      'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.88,
                                               'baseColorFactor': [0.90, 0.80, 0.62, 1],
                                               'baseColorTexture': {'index': textura_existente('linho'),
                                                                    'extensions': {'KHR_texture_transform':
                                                                                   {'offset': [0, 0], 'scale': [3, 2]}}}}}
        j['materials'].append(mat_colete)
        mat_colete = len(j['materials']) - 1
        mat_barra_colete = {'name': 'Barra__Colete',
                            'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': 0.7,
                                                     'baseColorTexture': {'index': textura_existente('bordado'),
                                                                          'extensions': {'KHR_texture_transform':
                                                                                         {'offset': [0, 0], 'scale': [10, 1]}}}}}
        j['materials'].append(mat_barra_colete)
        mat_barra_colete = len(j['materials']) - 1
        mat_couro_botas = next(k for k, m in enumerate(j['materials']) if m['name'] == 'Couro__Botas')
        mat_couro_bolsa = next(k for k, m in enumerate(j['materials']) if m['name'] == 'Couro__Bolsa')
        mat_metal_bolsa = copy.deepcopy(next(m for m in j['materials'] if m['name'] == 'Metal__Cinto_fivela'))
        mat_metal_bolsa['name'] = 'Metal__Bolsa'
        j['materials'].append(mat_metal_bolsa)
        mat_metal_bolsa = len(j['materials']) - 1

        faixa_y = marcos[6] + 0.79 * (topo - marcos[6])
        faixa = faixa_cabeca(idx_junta['head'], faixa_y,
                             0.126 if fem else 0.138, 0.115 if fem else 0.125)
        novas.append(('Faixa_cabeca', [(faixa, mat_faixa)], None))

        def pesos_colete(t):
            # da barra (cintura) ao ombro (peito/pescoço)
            nomes = ['root', 'spine03', 'spine02', 'spine01', 'neck01']
            pos = t * (len(nomes) - 1)
            k = min(int(pos), len(nomes) - 2)
            f = pos - k
            return [(idx_junta[nomes[k]], 1 - f), (idx_junta[nomes[k + 1]], f)]

        # colete evidente: do ombro ao quadril (antes parava no meio do peito)
        y_base = marcos[3] + 0.02
        y_topo = marcos[6] - 0.015
        if fem:
            perfil = [(0, 0.170, 0.142, -0.012), (0.35, 0.174, 0.134, -0.004),
                      (0.7, 0.178, 0.122, 0.0), (1, 0.160, 0.104, 0.0)]
        else:
            perfil = [(0, 0.214, 0.160, -0.016), (0.35, 0.226, 0.150, -0.008),
                      (0.7, 0.232, 0.138, -0.002), (1, 0.208, 0.118, 0.0)]
        casca, acab = colete(pesos_colete, y_base, y_topo, perfil)
        novas.append(('Colete', [(casca, mat_colete), (acab, mat_barra_colete)], None))

        def pesos_bota(lado, y):
            pe = idx_junta['foot.L' if lado == 0 else 'foot.R']
            canela = idx_junta['lowerleg01.L' if lado == 0 else 'lowerleg01.R']
            f = float(np.clip((y - 0.045) / 0.09, 0, 1))
            return [(pe, 1 - f), (canela, f)]

        centros = [pos_junta['foot.L'][0] + 0.015, pos_junta['foot.R'][0] - 0.015]
        cano = cano_botas(pesos_bota, centros, 0.19 if fem else 0.185)
        novas.append(('Botas', [(cano, mat_couro_botas)], 'Botas'))

        # caixa da bolsa (frente da parte baixa) a partir da geometria atual
        bolsa_prim = next(p for m in j['meshes'] for p in m['primitives'] if peca_de_prim(p) == 'Bolsa')
        pos_bolsa = T + S * ler_accessor(j, binario, bolsa_prim['attributes']['POSITION']).astype(float)
        baixa = pos_bolsa[pos_bolsa[:, 1] < marcos[3] + 0.02]
        # caixa alargada/adiantada: a bolsa cresce e vem para a frente no
        # passo de deformação abaixo; aba e alça acompanham esse lugar novo
        caixa = (float(np.percentile(baixa[:, 0], 8)) - 0.012, float(np.percentile(baixa[:, 0], 92)) + 0.012,
                 float(np.percentile(baixa[:, 1], 12)), float(np.percentile(baixa[:, 1], 86)),
                 float(np.percentile(baixa[:, 2], 96)) + 0.045)
        pesos_bolsa = [(idx_junta['root'], 0.55), (idx_junta['spine04'], 0.45)]
        aba, fivela = aba_bolsa(pesos_bolsa, caixa)
        z_frente = 0.135 if fem else 0.150
        alca = alca_bolsa(lambda t: [(idx_junta['spine01'], 1 - t), (idx_junta['root'], t)],
                          (-0.105 if fem else -0.125, marcos[5] + 0.055, z_frente),
                          (0.015, marcos[4] + 0.01, z_frente + 0.030),
                          ((caixa[0] + caixa[1]) / 2, caixa[3] + 0.035, caixa[4] - 0.01))
        novas.append(('Bolsa', [(aba, mat_couro_bolsa), (fivela, mat_metal_bolsa),
                                (alca, mat_couro_bolsa)], 'Bolsa'))

        # tranças frontais na peça Cabelo_tranca (visíveis só com esse estilo)
        mat_tranca = next(k for k, m in enumerate(j['materials'])
                          if m['name'].split('__')[-1] == 'Cabelo_tranca')
        trancas = trancas_frontais(idx_junta['head'], idx_junta['spine01'],
                                   marcos[7] + 0.015, marcos[5] - 0.09,
                                   0.088 if fem else 0.100)
        novas.append(('Cabelo_tranca', [(trancas, mat_tranca)], 'Cabelo_tranca'))

        # ---- deformação das malhas existentes
        rigidos = {'Acessorio_cajado': 0.84, 'Acessorio_cesto': 0.9,
                   'Acessorio_lamparina': 0.9, 'Acessorio_pergaminho': 0.92}
        mao = pos_junta['wrist.R']
        for m in j['meshes']:
            for p in m['primitives']:
                peca = peca_de_prim(p)
                ai = p['attributes']['POSITION']
                q = ler_accessor(j, binario, ai).astype(float)
                pos = T + S * q
                if peca.startswith('Cabelo_') and peca != 'Cabelo_raspado':
                    # cabelo volumoso (não capacete colado): expande do centro
                    # da cabeça e levanta o topo
                    pos[:, 0] *= 1.09
                    pos[:, 2] = 0.01 + (pos[:, 2] - 0.01) * 1.09
                    pos[:, 1] += 0.020 * suave((pos[:, 1] - marcos[7]) / 0.10)
                if peca == 'Bolsa':
                    # bolsa maior e na frente do quadril; alça antiga adiantada
                    baixa_m = pos[:, 1] < marcos[3] + 0.06
                    if baixa_m.any():
                        centro_b = pos[baixa_m].mean(0)
                        pos[baixa_m, 0] = centro_b[0] + (pos[baixa_m, 0] - centro_b[0]) * 1.20
                        pos[baixa_m, 1] = centro_b[1] + (pos[baixa_m, 1] - centro_b[1]) * 1.18
                        pos[baixa_m, 2] += 0.045
                    pos[~baixa_m & (pos[:, 2] > 0), 2] += 0.025
                if peca in rigidos:
                    ancora = mao if peca != 'Acessorio_pergaminho' else pos.mean(0)
                    novo = deform(ancora) + (pos - ancora) * rigidos[peca]
                    jac = np.repeat(np.eye(3)[None] * rigidos[peca], len(pos), 0)
                else:
                    novo = deform(pos)
                    jac = deform.jacobiana(pos)
                    # bainha mais alta (canela e botas à mostra, como no conceito)
                    levanta = {'Tunica_saia': 0.17, 'Tunica_barra': 0.17,
                               'Tunica_saia_curta': 0.05, 'Tunica_barra_curta': 0.05,
                               'Manto_longo': 0.09}.get(peca, 0.0)
                    if levanta:
                        novo[:, 1] += levanta * suave((0.48 - pos[:, 1]) / 0.42)
                    if peca == 'Cabelo_tranca':
                        # tranças para a frente dos ombros, como no conceito
                        frente = suave((marcos[6] - pos[:, 1]) / 0.25) * \
                            suave((np.abs(pos[:, 0]) - 0.04) / 0.05)
                        novo[:, 2] += 0.075 * frente
                        novo[:, 0] *= 1 + 0.08 * frente
                # posições em float no mundo: o gltfpack quantiza uma vez só,
                # como faz com a saída do Blender (sem dupla quantização)
                p['attributes']['POSITION'] = novo_accessor(
                    j, binario, novo.astype(np.float32), 'VEC3', 5126)
                if 'NORMAL' in p['attributes']:
                    ni = p['attributes']['NORMAL']
                    n = ler_accessor(j, binario, ni).astype(float) / 127.0
                    # normal nova = J^-T n (aproximação diagonal basta: J é quase diagonal)
                    inv = 1.0 / np.maximum(np.diagonal(jac, axis1=1, axis2=2), 1e-6)
                    nn = n * inv
                    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
                    p['attributes']['NORMAL'] = novo_accessor(
                        j, binario, nn.astype(np.float32), 'VEC3', 5126)
                for alvo_morph in p.get('targets', []):
                    if 'POSITION' not in alvo_morph:
                        continue
                    mi = alvo_morph['POSITION']
                    a = j['accessors'][mi]
                    delta = ler_accessor(j, binario, mi).astype(float) * S[0]
                    novo_delta = np.einsum('nij,nj->ni', jac, delta)
                    alvo_morph['POSITION'] = novo_accessor(
                        j, binario, novo_delta.astype(np.float32), 'VEC3', 5126)

        # ---- peças novas entram (já deformadas)
        raiz = nome_no['Esqueleto']
        for nome_peca, partes, existente in novas:
            prims = [peca.primitiva(j, binario, mat, quant, deform) for peca, mat in partes]
            if existente:
                alvo_mesh = next(m for m in j['meshes']
                                 if any(peca_de_prim(p) == existente for p in m['primitives']))
                alvo_mesh['primitives'].extend(prims)
            else:
                j['meshes'].append({'primitives': prims})
                j['nodes'].append({'name': nome_peca, 'children': [len(j['nodes']) + 1]})
                j['nodes'].append({'mesh': len(j['meshes']) - 1, 'skin': 0})
                j['nodes'][raiz].setdefault('children', []).append(len(j['nodes']) - 2)

        # ---- esqueleto: juntas nos lugares novos, rotações intactas
        novo_pos = {nome: deform(p) for nome, p in pos_junta.items()}
        # empties de acessório desenhados na origem continuam na origem
        for nome in ('Acessorio_louros', 'Acessorio_cajado', 'Acessorio_cesto',
                     'Acessorio_lamparina', 'neutral_bone'):
            if nome in novo_pos and np.linalg.norm(pos_junta[nome]) < 1e-6:
                novo_pos[nome] = pos_junta[nome].copy()
        for nome, i in nome_no.items():
            n = j['nodes'][i]
            if 'mesh' in n or nome == 'Esqueleto':
                continue
            if i in pai and j['nodes'][pai[i]].get('name') == 'Esqueleto' and 'translation' not in n:
                continue  # empties das peças (identidade)
            pai_nome = j['nodes'][pai[i]].get('name') if i in pai else None
            pai_pos = novo_pos.get(pai_nome, np.zeros(3))
            pai_rot = matriz_mundo(pai[i])[:3, :3] if i in pai else np.eye(3)
            # escala dos pais é ~1; a translação local nova põe a junta em F(pos)
            n['translation'] = [float(v) for v in pai_rot.T @ (novo_pos[nome] - pai_pos)]
        # malhas não-esqueletizadas (acessórios presos a ossos): recoloca o nó
        # para a geometria deformada cair no lugar certo em repouso
        for i, n in enumerate(j['nodes']):
            if 'mesh' not in n:
                continue
            if 'skin' in n:
                # geometria já está no mundo de repouso; o nó fica identidade
                for k in ('translation', 'rotation', 'scale'):
                    n.pop(k, None)
                continue
            pai_nome = j['nodes'][pai[i]].get('name')
            pai_pos = novo_pos.get(pai_nome, np.zeros(3))
            pai_rot = matriz_mundo(pai[i])[:3, :3]
            n['translation'] = [float(v) for v in pai_rot.T @ (-pai_pos)]
            q = mat_quat(pai_rot.T)
            if np.linalg.norm(q - np.array([0, 0, 0, 1.0])) > 1e-6:
                n['rotation'] = [float(v) for v in q]
            else:
                n.pop('rotation', None)
            n.pop('scale', None)
        # matrizes inversas de bind
        ibm_idx = j['skins'][0]['inverseBindMatrices']
        ibm = np.zeros((len(juntas_skin), 16), np.float32)
        for k, ji in enumerate(juntas_skin):
            nome = j['nodes'][ji]['name']
            rot = matriz_mundo(ji)[:3, :3]
            # remove a escala ~1 dos nós para a rotação ficar ortonormal
            u, _, vt = np.linalg.svd(rot)
            rot = u @ vt
            m = np.eye(4)
            m[:3, :3] = rot.T
            m[:3, 3] = -rot.T @ novo_pos[nome]
            ibm[k] = m.T.reshape(-1)  # coluna-major
        gravar_accessor(j, binario, ibm_idx, ibm)
        # translação animada da raiz
        for anim in j['animations']:
            for canal in anim['channels']:
                if canal['target']['path'] != 'translation':
                    continue
                saida = anim['samplers'][canal['sampler']]['output']
                valores = ler_accessor(j, binario, saida).astype(float)
                gravar_accessor(j, binario, saida, deform(valores).astype(np.float32))
                a = j['accessors'][saida]
                nv = deform(valores)
                a['min'] = [float(v) for v in nv.min(0)]
                a['max'] = [float(v) for v in nv.max(0)]

        # ---- texturas: rosto repintado, fios do cabelo, pele leve menor
        uv_corpo = ler_accessor(j, binario, corpo_prim['attributes']['TEXCOORD_0']).astype(float) / 65535
        nor_corpo = ler_accessor(j, binario, corpo_prim['attributes']['NORMAL']).astype(float) / 127
        idx_corpo = ler_accessor(j, binario, corpo_prim['indices']).reshape(-1).astype(int)
        img_idx, rosto = repintar_rosto(j, binario, genero, quant, pos_corpo,
                                        uv_corpo, nor_corpo, idx_corpo)
        rosto = ImageEnhance.Color(ImageEnhance.Brightness(rosto).enhance(1.05)).enhance(1.06)
        limite = 1024 if leve else 1536
        if max(rosto.size) > limite:
            rosto = rosto.resize((limite, limite), Image.LANCZOS)
        trocar_imagem(j, binario, img_idx, rosto, qualidade=84 if not leve else 80)
        for k, im in enumerate(j['images']):
            if im.get('name', '').startswith(('Cabelo_', 'Barba_')) and im['name'].endswith('_tex'):
                bv = j['bufferViews'][im['bufferView']]
                dados = bytes(binario[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
                cabelo = Image.open(io.BytesIO(dados)).convert('RGB')
                # levanta as sombras: a textura escura lia como capacete preto
                # depois do tingimento por luminância no jogo; fios mantidos
                arr = np.asarray(cabelo).astype(float) / 255.0
                cabelo = Image.fromarray((np.clip(arr ** 0.58 * 1.02, 0, 1) * 255).astype(np.uint8))
                cabelo = ImageEnhance.Contrast(cabelo).enhance(1.06)
                cabelo = cabelo.filter(ImageFilter.UnsharpMask(radius=2, percent=42, threshold=2))
                trocar_imagem(j, binario, k, cabelo, qualidade=72)

        j['scenes'][0].setdefault('extras', {})['fidelidade'] = MARCA
        bruto = os.path.join(tmp, 'bruto.glb')
        escrever_glb(bruto, j, binario)
        gltfpack('-i', bruto, '-o', destino, '-cc', '-kn', '-km', '-ke', '-vp', '14', '-vt', '12')
    return os.path.getsize(destino)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--origem', default=os.path.join(RAIZ, 'public', 'models', 'personagem'))
    ap.add_argument('--destino', default=None)
    ap.add_argument('arquivos', nargs='*')
    args = ap.parse_args()
    destino = args.destino or args.origem
    nomes = args.arquivos or [f'heroi-{g}{s}.glb' for g in ('feminino', 'masculino')
                              for s in ('', '-leve')]
    os.makedirs(destino, exist_ok=True)
    for nome in nomes:
        base = os.path.basename(nome)
        genero = 'feminino' if 'feminino' in base else 'masculino'
        leve = base.endswith('-leve.glb')
        tam = transformar(os.path.join(args.origem, base), os.path.join(destino, base),
                          genero, leve)
        print(f'{base}: {tam} bytes')


if __name__ == '__main__':
    main()
