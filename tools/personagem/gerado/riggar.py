#!/usr/bin/env python3
"""
Rig simples para os modelos GERADOS a partir da imagem-conceito (peça única,
sem esqueleto): feminino/masculino da print.

Uso:
  python3 riggar.py ENTRADA.glb SAIDA.glb [--leve] [--altura 1.70]

O que faz (só biblioteca padrão + numpy + Pillow):
  1. Lê a malha única (POSITION/TEXCOORD_0/índices/textura) do GLB gerado.
  2. Normaliza: pés em y=0, centrado em x/z, altura final em metros e frente
     para +Z (detectada pela ponta das botas nos vértices mais baixos).
  3. Calcula normais suaves (o GLB gerado vem sem NORMAL).
  4. Cria esqueleto simples (quadril/tronco/peito/pescoco/cabeca, braços e
     pernas dos dois lados) e skinning por regiões: distância aos segmentos
     dos ossos com portões por região (cabeça/cabelo, braços sem a bolsa,
     saia da túnica presa ao quadril, pernas/botas). Máx. 4 influências.
  5. Grava animações no GLB: Idle (respiração), Aceno, Comemoracao,
     Caminhada e Reacao — amplitudes modestas, porque a malha é peça única
     fundida (manga/saia/bolsa deformam junto; gesto grande rasga a forma).
  6. Textura em JPEG (1024 na alta, 512 na leve). Na leve, decimação por
     agrupamento de vértices em grade (preserva costuras de UV) mirando
     ~metade dos triângulos; a malha de 20 mil triângulos já é mais leve
     que o personagem procedural leve (~36–42 mil).

Expressões: morph targets esparsos gerados por região do rosto (Piscar,
Sorriso, Alegria, Surpresa, Tristeza) — olhos/sobrancelhas/boca pintados na
textura se movem com a malha. A textura passa pelo passe de limpeza de
limpar_textura() (fundo do atlas preenchido, respingos, mancha da pele e
emendas harmonizadas no corpo todo — os riscos no rosto/túnica).
Limites honestos: não é rig de artista. Não há dedos nem peças separadas —
roupa/cabelo/cor continuam no personagem procedural (ver
src/data/character/modeloGerado.ts); expressão e rosto (sobrancelhas/sardas,
pintados no runtime) funcionam no gerado. As proporções dos ossos são frações da
altura medidas no modelo feminino; um modelo masculino com proporções muito
diferentes pode pedir ajuste das constantes OSSOS abaixo.
"""

import argparse
import heapq
import io
import json
import math
import struct
import sys

import numpy as np
from PIL import Image

# Ossos: nome -> (pai, posição em frações da altura [x, y, z]).
# x positivo = lado esquerdo do personagem (aparece à direita de frente).
# Medido no modelo feminino: queixo ~0,71; ombros ~0,67; cotovelos ~0,53;
# punhos ~0,43; quadril ~0,50; joelhos ~0,27; tornozelos ~0,09.
OSSOS = [
    ("quadril", None, (0.0, 0.50, 0.0)),
    ("tronco", "quadril", (0.0, 0.58, 0.0)),
    ("peito", "tronco", (0.0, 0.66, 0.0)),
    ("pescoco", "peito", (0.0, 0.705, 0.0)),
    ("cabeca", "pescoco", (0.0, 0.73, 0.0)),
    ("ombro-e", "peito", (0.128, 0.665, 0.0)),
    ("cotovelo-e", "ombro-e", (0.163, 0.53, 0.0)),
    ("punho-e", "cotovelo-e", (0.173, 0.43, 0.0)),
    ("ombro-d", "peito", (-0.128, 0.665, 0.0)),
    ("cotovelo-d", "ombro-d", (-0.163, 0.53, 0.0)),
    ("punho-d", "cotovelo-d", (-0.173, 0.43, 0.0)),
    ("quadril-e", "quadril", (0.068, 0.50, 0.0)),
    ("joelho-e", "quadril-e", (0.073, 0.27, 0.0)),
    ("tornozelo-e", "joelho-e", (0.078, 0.09, 0.0)),
    ("quadril-d", "quadril", (-0.068, 0.50, 0.0)),
    ("joelho-d", "quadril-d", (-0.073, 0.27, 0.0)),
    ("tornozelo-d", "joelho-d", (-0.078, 0.09, 0.0)),
]
NOMES = [o[0] for o in OSSOS]
POS = {o[0]: np.array(o[2], dtype=float) for o in OSSOS}

# Segmentos de influência: osso -> (início, fim, raio) em frações da altura.
SEGMENTOS = {
    "quadril": ((0, 0.42, 0), (0, 0.57, 0), 0.165),
    "tronco": ((0, 0.54, 0), (0, 0.635, 0), 0.15),
    "peito": ((0, 0.62, 0), (0, 0.705, 0), 0.15),
    "pescoco": ((0, 0.69, 0), (0, 0.74, 0), 0.065),
    "cabeca": ((0, 0.715, 0), (0, 0.93, 0), 0.175),
    "ombro-e": ((0.105, 0.675, 0), (0.163, 0.53, 0), 0.092),
    "cotovelo-e": ((0.163, 0.53, 0), (0.173, 0.43, 0), 0.070),
    "punho-e": ((0.173, 0.43, 0), (0.175, 0.335, 0), 0.060),
    "ombro-d": ((-0.105, 0.675, 0), (-0.163, 0.53, 0), 0.092),
    "cotovelo-d": ((-0.163, 0.53, 0), (-0.173, 0.43, 0), 0.070),
    "punho-d": ((-0.173, 0.43, 0), (-0.175, 0.335, 0), 0.060),
    "quadril-e": ((0.068, 0.50, 0), (0.073, 0.27, 0), 0.088),
    "joelho-e": ((0.073, 0.27, 0), (0.078, 0.09, 0), 0.072),
    "tornozelo-e": ((0.078, 0.09, 0), (0.078, 0.01, 0.02), 0.062),
    "quadril-d": ((-0.068, 0.50, 0), (-0.073, 0.27, 0), 0.088),
    "joelho-d": ((-0.073, 0.27, 0), (-0.078, 0.09, 0), 0.072),
    "tornozelo-d": ((-0.078, 0.09, 0), (-0.078, 0.01, 0.02), 0.062),
}


def ler_glb(caminho):
    dados = open(caminho, "rb").read()
    if dados[:4] != b"glTF":
        raise SystemExit(f"{caminho}: não é GLB")
    ln = struct.unpack("<I", dados[12:16])[0]
    gltf = json.loads(dados[20 : 20 + ln])
    off = 20 + ln
    bln = struct.unpack("<I", dados[off : off + 4])[0]
    buf = dados[off + 8 : off + 8 + bln]

    def acessor(i):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        dt = {5126: "f4", 5125: "u4", 5123: "u2", 5121: "u1"}[a["componentType"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        ini = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(buf, dtype=dt, count=a["count"] * n, offset=ini).reshape(-1, n).copy()

    prim = gltf["meshes"][0]["primitives"][0]
    pos = acessor(prim["attributes"]["POSITION"]).astype(float)
    uv = acessor(prim["attributes"]["TEXCOORD_0"]).astype(float)
    idx = acessor(prim["indices"]).ravel().astype(np.int64)
    img = None
    if gltf.get("images"):
        bv = gltf["bufferViews"][gltf["images"][0]["bufferView"]]
        ini = bv.get("byteOffset", 0)
        img = Image.open(io.BytesIO(buf[ini : ini + bv["byteLength"]])).convert("RGB")
    return pos, uv, idx, img


def normalizar(pos, altura, sem_girar=False):
    """Pés em y=0, centro x/z na origem, frente +Z, altura em metros."""
    pos = pos.copy()
    # frente: ponta das botas (vértices mais baixos) aponta para a frente.
    # --sem-girar: a detecção erra quando o cajado/bota enviesa os vértices
    # baixos (masculino Tripo de 15/12/2026 já vinha de frente para +Z e o
    # giro punha o personagem de costas, com a limpeza de rosto na nuca).
    baixo = pos[pos[:, 1] < np.percentile(pos[:, 1], 4)]
    if not sem_girar and baixo[:, 2].max() + baixo[:, 2].min() < 0:
        pos[:, 0] *= -1
        pos[:, 2] *= -1
        print("frente detectada em -Z: girado 180° para +Z")
    mn, mx = pos.min(0), pos.max(0)
    pos[:, 0] -= (mn[0] + mx[0]) / 2
    pos[:, 2] -= (mn[2] + mx[2]) / 2
    pos[:, 1] -= mn[1]
    pos *= altura / (mx[1] - mn[1])
    return pos


def normais(pos, idx):
    tri = pos[idx.reshape(-1, 3)]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    out = np.zeros_like(pos)
    for k in range(3):
        np.add.at(out, idx.reshape(-1, 3)[:, k], n)
    comp = np.linalg.norm(out, axis=1, keepdims=True)
    comp[comp == 0] = 1
    out = out / comp
    # vértices duplicados na costura do atlas têm a mesma posição: igualar as
    # normais senão o sombreamento desenha a linha da emenda no meio do rosto
    chave = np.round(pos / 0.0012).astype(np.int64)
    _, inv = np.unique(chave, axis=0, return_inverse=True)
    soma = np.zeros((inv.max() + 1, 3))
    np.add.at(soma, inv, out)
    # A malha gerada é "amassada" na escala do vértice (normais de
    # triângulos vizinhos divergem muito): com a normal crua, cada vértice
    # fora da curva vira um pontinho escuro no sombreamento — boa parte dos
    # "riscos" no rosto/túnica. Difundir as normais pela vizinhança da
    # malha soldada suaviza a luz sem mexer na geometria nem na textura;
    # o detalhe visual continua vindo da textura projetada.
    tri_soldado = inv[idx.reshape(-1, 3)]
    arestas = np.vstack([tri_soldado[:, [0, 1]], tri_soldado[:, [1, 2]], tri_soldado[:, [2, 0]]])
    arestas = np.unique(np.sort(arestas, axis=1), axis=0)
    arestas = np.vstack([arestas, arestas[:, ::-1]])
    grau = np.bincount(arestas[:, 0], minlength=len(soma)).astype(float)
    grau[grau == 0] = 1
    for _ in range(32):
        viz = np.zeros_like(soma)
        np.add.at(viz, arestas[:, 0], soma[arestas[:, 1]])
        soma = 0.5 * soma + 0.5 * (viz / grau[:, None])
        soma /= np.maximum(np.linalg.norm(soma, axis=1, keepdims=True), 1e-12)
    return soma[inv]


def suavizar_malha(pos, idx, voltas=8):
    """Suavização de Taubin na malha soldada (anti-risco geométrico).

    A malha gerada é fechada e orientada, mas tem centenas de triângulos
    "dobrados" (normal contra a vizinhança: 832 no feminino, 410 no
    masculino) — são os tracinhos escuros que sobram mesmo com a textura
    limpa: a dobra mostra o avesso sombreado. Suavizar as posições na
    topologia soldada (duplicados do atlas movem juntos) desdobra os
    slivers; Taubin (lambda/mu) preserva o volume melhor que Laplaciano
    puro. UV, textura e proporções ficam; rosto/olhos são textura.
    """
    if voltas <= 0:
        return pos
    chave = np.round(pos / 0.0008).astype(np.int64)
    _, inv = np.unique(chave, axis=0, return_inverse=True)
    n = inv.max() + 1
    pw = np.zeros((n, 3))
    np.add.at(pw, inv, pos)
    pw /= np.bincount(inv)[:, None]
    tri = inv[idx.reshape(-1, 3)]
    arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    arestas = np.unique(np.sort(arestas, axis=1), axis=0)
    arestas = np.vstack([arestas, arestas[:, ::-1]])
    grau = np.bincount(arestas[:, 0], minlength=n).astype(float)
    grau[grau == 0] = 1
    def taubin(p, n):
        for _ in range(n):
            for fator in (0.5, -0.53):
                soma = np.zeros_like(p)
                np.add.at(soma, arestas[:, 0], p[arestas[:, 1]])
                p = p + fator * (soma / grau[:, None] - p)
        return p

    # referência suavizada: vértice muito fora dela é cratera/espinho da
    # malha gerada (o "rasgo" escuro); puxa só esses, o resto fica intacto
    referencia = taubin(pw.copy(), voltas + 6)
    desloc = np.linalg.norm(pw - referencia, axis=1)
    peso = np.clip((desloc - 0.0018) / 0.0035, 0, 1) * 0.90
    print(f"suavização da malha: {int((peso > 0.05).sum())} vértices fora da referência puxados")
    pw = pw * (1 - peso[:, None]) + referencia * peso[:, None]
    # crateras: vértice côncavo bem abaixo do centroide dos vizinhos vira
    # um buraquinho escuro no sombreamento. Puxa só esses vértices (corpo,
    # fora do rosto) em direção ao centroide, algumas voltas.
    tri_soldado = inv[idx.reshape(-1, 3)]
    for _ in range(22):
        soma = np.zeros_like(pw)
        np.add.at(soma, arestas[:, 0], pw[arestas[:, 1]])
        centro = soma / grau[:, None]
        delta = centro - pw
        p = pw[tri_soldado]
        nrm = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
        vn = np.zeros_like(pw)
        for k in range(3):
            np.add.at(vn, tri_soldado[:, k], nrm)
        vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
        concavo = np.sum(delta * vn, axis=1)
        comp = np.linalg.norm(delta, axis=1)
        alvo = (pw[:, 1] / 1.70 < 0.72) & (concavo > 0.0007) & (comp > 0.0013)
        if not alvo.any():
            break
        pw[alvo] += 0.72 * delta[alvo]
    print(f"suavização da malha: crateras tratadas, {int(alvo.sum())} vértices na última volta")
    pw = taubin(pw, max(2, voltas // 3))
    # estatística honesta do efeito: triângulos contra a normal suave
    p = pw[tri]
    nrm = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    vn = np.zeros_like(pw)
    for k in range(3):
        np.add.at(vn, tri[:, k], nrm)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    cn = vn[tri].mean(1)
    cn /= np.maximum(np.linalg.norm(cn, axis=1, keepdims=True), 1e-12)
    nn = nrm / np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-12)
    dobrados = int((np.sum(nn * cn, axis=1) < 0).sum())
    print(f"suavização da malha: {voltas} voltas de Taubin, {dobrados} triângulos dobrados restantes")
    # a cura de crateras pode empurrar a sola para baixo do chão
    pw[:, 1] -= min(0.0, pw[:, 1].min())
    return pw[inv]


def suave(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _distancia_geodesica(pos_frac, idx, sementes):
    """Distância ao longo da malha soldada até as sementes (frações da altura)."""
    chave = np.round(pos_frac / 0.0006).astype(np.int64)
    _, inv = np.unique(chave, axis=0, return_inverse=True)
    n = inv.max() + 1
    tri = inv[idx.reshape(-1, 3)]
    arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    arestas = np.unique(np.sort(arestas, axis=1), axis=0)
    pw = np.zeros((n, 3))
    np.add.at(pw, inv, pos_frac)
    pw /= np.bincount(inv)[:, None]
    comp = np.linalg.norm(pw[arestas[:, 0]] - pw[arestas[:, 1]], axis=1)
    viz = [[] for _ in range(n)]
    for (a, b), c in zip(arestas, comp):
        viz[a].append((b, c))
        viz[b].append((a, c))
    dist = np.full(n, np.inf)
    fila = []
    for s in np.unique(inv[sementes]):
        dist[s] = 0.0
        heapq.heappush(fila, (0.0, s))
    while fila:
        d, a = heapq.heappop(fila)
        if d > dist[a]:
            continue
        for b, c in viz[a]:
            nd = d + c
            if nd < dist[b]:
                dist[b] = nd
                heapq.heappush(fila, (nd, b))
    return dist[inv]


def pesos(pos_frac, uv=None, img=None, idx=None, nativo=False, tripo=False):
    """Skinning por regiões. pos_frac: posições em frações da altura.

    uv/img (opcionais) servem para reconhecer a pele do antebraço/mão pela
    cor da textura: sem isso o osso do quadril (segmento largo) dominava a
    mão e ela ficava presa ao corpo quando o braço erguia, esticando o
    antebraço como uma lâmina. A saia (mesma altura, cor do tecido) e a
    bolsa (frente, lado direito) ficam fora dessa máscara.
    """
    x, y, z = pos_frac[:, 0], pos_frac[:, 1], pos_frac[:, 2]
    pele_braco = np.zeros(len(pos_frac))
    couro = np.zeros(len(pos_frac), bool)
    if uv is not None and img is not None:
        px = np.array(img).astype(int)
        u = np.clip((uv[:, 0] * (px.shape[1] - 1)).astype(int), 0, px.shape[1] - 1)
        v = np.clip((uv[:, 1] * (px.shape[0] - 1)).astype(int), 0, px.shape[0] - 1)
        cor = px[v, u]
        pele = (cor[:, 0] > 115) & (cor[:, 0] > cor[:, 1] + 16) & (cor[:, 1] > cor[:, 2] + 4)
        couro = ((cor[:, 0] > 70) & (cor[:, 0] < 175) & (cor[:, 0] > cor[:, 1] + 22)
                 & (cor[:, 1] > cor[:, 2] + 8) & (cor[:, 2] < 105))
        pele_braco = (
            pele
            * suave(np.abs(x), 0.115, 0.14)
            * suave(y, 0.32, 0.36)
            * (1 - suave(y, 0.52, 0.56))
            # bolsa transversal: couro também é "pele" na cor, mas fica no corpo
            * (1 - (x < 0) * suave(z, 0.06, 0.085))
        )
    # Manga (tecido acima da barra da manga) segue o braço com força; a
    # lateral da saia logo abaixo NÃO pode subir junto (virava uma "asa"
    # da túnica no aceno/comemoração). A fronteira é a altura da barra.
    manga = (
        suave(np.abs(x), 0.10, 0.13)
        * suave(y, 0.47 if nativo else 0.435, 0.51 if nativo else 0.475)
        * (1 - suave(y, 0.68, 0.72))
        * (1 - suave(z, 0.055, 0.08))  # alça da bolsa/colete na frente
        * suave(z, -0.05, -0.02)  # trança/cabelo nas costas
    )
    saia_lado = (
        suave(np.abs(x), 0.085 if nativo else 0.10, 0.11 if nativo else 0.13)
        * (1 - suave(y, 0.50 if nativo else 0.435, 0.56 if nativo else 0.475))
        * suave(y, 0.16, 0.22)
        * (1 - pele_braco)
    )
    # Suaviza as máscaras pela vizinhança da malha: sem isso, vértices
    # vizinhos caíam em 100% braço ou 90% quadril (corte seco da máscara
    # por cor) e os triângulos entre eles esticavam como uma lâmina.
    def suavizar_mascara(mascara, voltas):
        if idx is None or voltas == 0:
            return mascara
        tri = idx.reshape(-1, 3)
        arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
        arestas = np.vstack([arestas, arestas[:, ::-1]])
        grau = np.bincount(arestas[:, 0], minlength=len(mascara)).astype(float)
        grau[grau == 0] = 1
        m = mascara.astype(float).copy()
        for _ in range(voltas):
            soma = np.bincount(arestas[:, 0], weights=m[arestas[:, 1]], minlength=len(m))
            m = 0.5 * m + 0.5 * (soma / grau)
        return np.clip(m, 0, 1)

    pele_braco = suavizar_mascara(pele_braco, 10)
    manga = suavizar_mascara(manga, 6)
    saia_lado = suavizar_mascara(saia_lado, 6)
    infl = np.zeros((len(pos_frac), len(NOMES)))
    for j, nome in enumerate(NOMES):
        a, b, raio = SEGMENTOS[nome]
        a, b = np.array(a, float), np.array(b, float)
        ab = b - a
        t = np.clip(((pos_frac - a) @ ab) / (ab @ ab), 0, 1)
        d = np.linalg.norm(pos_frac - (a + t[:, None] * ab), axis=1)
        w = np.exp(-((d / raio) ** 2) * 1.6)
        # ---- portões por região ----
        if nome == "cabeca":
            # cabeça/cabelo de cima; tranças e cabelo das costas descem mais
            costas = suave(-z, 0.03, 0.10)
            w *= np.maximum(suave(y, 0.665, 0.72), costas * suave(y, 0.50, 0.62) * 0.75)
        elif nome == "pescoco":
            w *= suave(y, 0.65, 0.70) * (1 - suave(y, 0.74, 0.78))
        elif nome in ("ombro-e", "ombro-d", "cotovelo-e", "cotovelo-d", "punho-e", "punho-d"):
            lado = 1 if nome.endswith("-e") else -1
            w *= suave(lado * x, 0.10 if nativo else 0.082, 0.145 if nativo else 0.132)  # só fora do tronco
            w *= 1 - suave(y, 0.685, 0.73)  # não pega a cabeça
            # cabelo/tranças atrás do braço não seguem o braço
            w *= 1 - 0.65 * suave(-z, 0.05, 0.11) * suave(y, 0.48, 0.60)
            if lado < 0:
                # bolsa transversal (lado direito, frente, cintura): fica no corpo
                bolsa = suave(-x, 0.10, 0.15) * suave(z, 0.0, 0.05) * suave(y, 0.34, 0.40) * (1 - suave(y, 0.52, 0.58))
                w *= 1 - 0.92 * bolsa
            # antebraço/mão (pele): segue cotovelo/punho, não o quadril nem
            # o ombro (peso dividido entre ombro e cotovelo estica a pele
            # do antebraço como uma lâmina quando o cotovelo dobra)
            if nome.startswith("ombro-"):
                w *= 1 - 0.95 * pele_braco
            else:
                w *= 1 + 11.0 * pele_braco * (lado * x > 0)
            # manga alta é do ombro; cotovelo/punho só pegam a barra
            if not nome.startswith("ombro-"):
                w *= 1 - 0.8 * manga * suave(y, 0.50, 0.54)
            # manga acompanha o braço; lateral da saia fica no corpo
            w *= 1 + (3.0 if nativo else 6.0) * manga * (lado * x > 0)
            w *= 1 - (0.995 if nativo else 0.97) * saia_lado
        elif nome.startswith(("quadril-", "joelho-", "tornozelo-")):
            w *= 1 - suave(y, 0.50, 0.56)
            w *= 1 - 0.96 * pele_braco
            # casca da saia da túnica (longe do eixo, acima da barra) fica no quadril;
            # pernas/botas são a parte interna e abaixo da barra
            radial = np.hypot(x, z)
            saia = suave(radial, 0.115, 0.15) * suave(y, 0.135, 0.19)
            w *= 1 - 0.88 * saia
        else:  # quadril, tronco, peito
            # acima da cintura, não puxar os braços; a saia larga segue o quadril
            w *= 1 - 0.92 * suave(np.abs(x), 0.115, 0.17) * suave(y, 0.44, 0.52)
            # mão/antebraço de pele nunca fica presa ao tronco/quadril
            w *= 1 - 0.96 * pele_braco
            w *= 1 - 0.95 * manga
            if nome == "quadril":
                w *= 1 + 2.0 * saia_lado
            if nome in ("tronco", "peito"):
                w *= suave(y, 0.44, 0.52)
            if nome == "peito":
                w *= 1 - suave(y, 0.70, 0.75)
        infl[:, j] = w
    # suaviza as influencias pela vizinhanca: cortes secos entre vertices
    # vizinhos (100% braco x 90% quadril) esticavam triangulos como laminas
    # sob a manga nos gestos; 3 voltas leves mantem o gesto e tira a lamina
    if idx is not None:
        tri = idx.reshape(-1, 3)
        arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
        arestas = np.vstack([arestas, arestas[:, ::-1]])
        grau = np.bincount(arestas[:, 0], minlength=len(infl)).astype(float)
        grau[grau == 0] = 1
        for _ in range(3):
            soma = np.zeros_like(infl)
            np.add.at(soma, arestas[:, 0], infl[arestas[:, 1]])
            infl = 0.62 * infl + 0.38 * (soma / grau[:, None])
    # antebraço/mão (geometria): peso de quadril/tronco aqui é o que vira
    # "lâmina" no aceno — a máscara de pele por cor falha onde a textura
    # projetada escurece a mão. Transfere para cotovelo/punho do mesmo lado.
    for lado, suf in ((1, "-e"), (-1, "-d")):
        m = (suave(lado * x, 0.112, 0.132) * suave(y, 0.265, 0.32)
             * (1 - suave(y, 0.515, 0.555)) * (1 - suave(np.abs(z), 0.075, 0.105)))
        if nativo:
            m = m * suave(pele_braco, 0.15, 0.45)  # lateral da saia não é antebraço
        if not m.any():
            continue
        presos = ("quadril", "tronco", "peito", "quadril-e", "quadril-d")
        preso = sum(infl[:, NOMES.index(n)] for n in presos) * m
        for nome in presos:
            infl[:, NOMES.index(nome)] *= 1 - m
        punho = suave(y, 0.40, 0.47)  # acima: cotovelo; abaixo: punho
        infl[:, NOMES.index("cotovelo" + suf)] += preso * punho
        infl[:, NOMES.index("punho" + suf)] += preso * (1 - punho)
    # barra da manga sino: presa só ao ombro, estica como asa contra a mão
    # quando o cotovelo dobra; parte do peso passa ao cotovelo do mesmo lado
    for lado, suf in ((1, "-e"), (-1, "-d")):
        m = (suave(lado * x, 0.112, 0.138) * suave(y, 0.415, 0.455)
             * (1 - suave(y, 0.52, 0.60)) * (1 - suave(np.abs(z), 0.075, 0.105)))
        mover = infl[:, NOMES.index("ombro" + suf)] * m * (0.45 if nativo else 0.92)
        infl[:, NOMES.index("ombro" + suf)] -= mover
        infl[:, NOMES.index("cotovelo" + suf)] += mover
    # membrana braço↔saia da malha fundida: triângulos entre a manga e a
    # lateral da saia esticam como asa quando o braço ergue; a faixa externa
    # acompanha o braço em vez de ficar presa ao quadril
    for lado, suf in (() if nativo else ((1, "-e"), (-1, "-d"))):
        m = (suave(lado * x, 0.102, 0.145) * suave(y, 0.355, 0.44)
             * (1 - suave(y, 0.54, 0.60)) * (1 - suave(np.abs(z), 0.055, 0.088))) * 0.85
        preso = (infl[:, NOMES.index("quadril")] + infl[:, NOMES.index("tronco")]) * m
        for nome in ("quadril", "tronco"):
            infl[:, NOMES.index(nome)] *= 1 - m
        infl[:, NOMES.index("cotovelo" + suf)] += preso * 0.6
        infl[:, NOMES.index("ombro" + suf)] += preso * 0.4
    if tripo and idx is not None:
        # Tripo (15/12/2026): proporções mais largas e mãos mais baixas que
        # os modelos anteriores — a máscara de saia lateral prendia mão/
        # antebraço/manga ao quadril e o aceno esticava o braço como uma
        # lâmina (esticamento medido x31-52). Membro do braço por região +
        # cor de pele: manga acima da barra, antebraço/mão de pele ou bem
        # fora da silhueta da saia; a lateral da túnica fica no corpo.
        centros = (("ombro", 0.635), ("cotovelo", 0.525), ("punho", 0.395))
        for lado, suf in ((1, "-e"), (-1, "-d")):
            manga_r = (suave(lado * x, 0.105, 0.135) * suave(y, 0.50, 0.56)
                       * (1 - suave(y, 0.665, 0.71)) * (1 - suave(np.abs(z), 0.07, 0.10)))
            fora = (suave(lado * x, 0.138, 0.158) * suave(y, 0.27, 0.31)
                    * (1 - suave(y, 0.50, 0.55)) * (1 - suave(np.abs(z), 0.045, 0.07)))
            pele_r = pele_braco * (lado * x > 0)
            # membrana fundida entre manga e lateral alta da túnica:
            # acompanha o braço como tecido da manga, senão vira fio
            membrana = (suave(lado * x, 0.122, 0.148) * suave(y, 0.36, 0.43)
                        * (1 - suave(y, 0.54, 0.59)) * (1 - suave(np.abs(z), 0.085, 0.115))) * 0.9
            membro = np.maximum(np.maximum(np.maximum(manga_r, fora), pele_r), membrana)
            # bolsa transversal (frente, lado direito) fica no corpo
            if lado < 0:
                membro *= 1 - 0.95 * suave(z, 0.04, 0.07) * suave(y, 0.33, 0.40) * (1 - suave(y, 0.54, 0.60))
            membro = suave(suavizar_mascara(membro, 3), 0.16, 0.52)
            # cilindro ao redor do eixo do braço: inclui a parte de baixo
            # do antebraço (pele em sombra), que ficava presa e virava tira
            a = np.array([lado * 0.105, 0.675, 0.0])
            b = np.array([lado * 0.175, 0.335, 0.0])
            ab = b - a
            t = np.clip(((pos_frac - a) @ ab) / (ab @ ab), 0, 1)
            d_eixo = np.linalg.norm(pos_frac - (a + t[:, None] * ab), axis=1)
            cilindro = (1 - suave(d_eixo, 0.036, 0.052)) * suave(y, 0.30, 0.34) * (1 - suave(y, 0.66, 0.70))
            membro = np.maximum(membro, cilindro)
            # colete (frente, claro) não sobe com o braço
            colete = (z > 0.025) & (y > 0.47) & (lado * x > 0.04) & (lado * x < 0.16)
            membro = membro * (1 - 0.92 * suavizar_mascara(colete.astype(float), 2))
            dist_braco = np.zeros_like(infl)
            for nome_b, cy in centros:
                dist_braco[:, NOMES.index(nome_b + suf)] = np.exp(-((y - cy) / 0.062) ** 2)
            dist_braco /= np.maximum(dist_braco.sum(1, keepdims=True), 1e-9)
            a = (membro * 0.97)[:, None]
            infl = infl * (1 - a) + dist_braco * a
            print(f"tripo braço{suf}: {int((membro > 0.5).sum())} vértices do braço por região/pele")
        # centro da saia entre as pernas: peso dividido quadril-e/d rasgava
        # na caminhada; o centro segue o quadril, as pernas seguem as botas
        centro = (1 - suave(np.abs(x), 0.018, 0.042)) * suave(y, 0.17, 0.23) * (1 - suave(y, 0.32, 0.38))
        if centro.any():
            presos = ("quadril-e", "quadril-d", "joelho-e", "joelho-d", "tornozelo-e", "tornozelo-d")
            preso = sum(infl[:, NOMES.index(n)] for n in presos) * centro
            for nome in presos:
                infl[:, NOMES.index(nome)] *= 1 - centro
            infl[:, NOMES.index("quadril")] += preso
    # top 4 + normalizar
    ordem = np.argsort(-infl, axis=1)[:, :4]
    w4 = np.take_along_axis(infl, ordem, axis=1)
    soma = w4.sum(1, keepdims=True)
    soma[soma == 0] = 1
    return ordem.astype(np.uint8), (w4 / soma).astype(float)


def decimar(pos, uv, nor, juntas, pesos_, idx, celula):
    """Agrupamento em grade; a chave inclui UV quantizado p/ preservar costuras."""
    chave = np.hstack([np.floor(pos / celula), np.floor(uv * 24)]).astype(np.int64)
    _, inv = np.unique(chave, axis=0, return_inverse=True)
    n = inv.max() + 1

    def media(v):
        out = np.zeros((n, v.shape[1]))
        np.add.at(out, inv, v)
        cont = np.bincount(inv, minlength=n)[:, None]
        return out / np.maximum(cont, 1)

    pos2, uv2, nor2 = media(pos), media(uv), media(nor)
    nor2 /= np.maximum(np.linalg.norm(nor2, axis=1, keepdims=True), 1e-9)
    # pesos: soma por osso dentro do grupo, depois top 4
    completo = np.zeros((len(pos), len(NOMES)))
    linhas = np.arange(len(pos))
    for k in range(4):
        np.add.at(completo, (linhas, juntas[:, k]), pesos_[:, k])
    soma = np.zeros((n, len(NOMES)))
    np.add.at(soma, inv, completo)
    ordem = np.argsort(-soma, axis=1)[:, :4]
    w4 = np.take_along_axis(soma, ordem, axis=1)
    w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9)
    tri = inv[idx.reshape(-1, 3)]
    ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    tri = tri[ok]
    # remove duplicados mantendo a orientação original
    _, primeira = np.unique(np.sort(tri, axis=1), axis=0, return_index=True)
    tri = tri[np.sort(primeira)]
    usados = np.unique(tri)
    remapeia = -np.ones(n, dtype=np.int64)
    remapeia[usados] = np.arange(len(usados))
    return pos2[usados], uv2[usados], nor2[usados], ordem[usados].astype(np.uint8), w4[usados], remapeia[tri].ravel()


def quat_euler(x, y, z):
    """Euler XYZ (rad) -> quatérnio glTF [x, y, z, w]."""
    cx, sx = math.cos(x / 2), math.sin(x / 2)
    cy, sy = math.cos(y / 2), math.sin(y / 2)
    cz, sz = math.cos(z / 2), math.sin(z / 2)
    return [
        sx * cy * cz + cx * sy * sz,
        cx * sy * cz - sx * cy * sz,
        cx * cy * sz + sx * sy * cz,
        cx * cy * cz - sx * sy * sz,
    ]


def animacoes(altura):
    """
    Clipes: nome -> (duração, {osso: [(tempo, eulerXYZ)]}, {osso: [(tempo, deltaY)]})
    Amplitudes modestas de propósito (peça única fundida).
    """
    s = math.sin
    idle_t = [0, 0.8, 1.6, 2.4, 3.2]
    idle = {
        "peito": [(t, (0.022 * s(2 * math.pi * t / 3.2), 0, 0)) for t in idle_t],
        "cabeca": [(t, (0.015 * s(2 * math.pi * t / 3.2 + 1), 0.07 * s(2 * math.pi * t / 6.4), 0.02 * s(2 * math.pi * t / 3.2))) for t in idle_t],
        # respiração simétrica: os dois ombros abrem/fecham juntos, sem um
        # braço ficar mais afastado que o outro no Idle
        "ombro-e": [(t, (0.03 * s(2 * math.pi * t / 3.2), 0, 0.02 * s(2 * math.pi * t / 3.2))) for t in idle_t],
        "ombro-d": [(t, (0.03 * s(2 * math.pi * t / 3.2), 0, -0.02 * s(2 * math.pi * t / 3.2))) for t in idle_t],
        "tronco": [(t, (0, 0, 0.008 * s(2 * math.pi * t / 6.4))) for t in idle_t],
    }
    # Braço esquerdo erguido de verdade: ombro ~0,4 rad e cotovelo dobrado ~2,1 + cotovelo balançando
    # em z (antebraço para cima ao lado da cabeça). Amplitude menor que a do
    # procedural (2,35) porque a malha fundida estica sob a manga. Antes era ombro 1,30 + cotovelo -1,05: o
    # antebraço voltava a apontar para baixo com o cotovelo espetado para
    # fora (o "braço tortinho" visto na Central).
    aceno = {
        "ombro-e": [(0, (0, 0, 0)), (0.45, (-0.1, 0, 0.58)), (1.9, (-0.1, 0, 0.58)), (2.4, (0, 0, 0))],
        "cotovelo-e": [(0, (0, 0, 0)), (0.45, (-0.15, 0, 1.42)), (0.75, (-0.15, 0, 1.18)), (1.05, (-0.15, 0, 1.42)), (1.35, (-0.15, 0, 1.18)), (1.65, (-0.15, 0, 1.42)), (1.9, (-0.15, 0, 1.36)), (2.4, (0, 0, 0))],
        "cabeca": [(0, (0, 0, 0)), (0.45, (0, 0.12, -0.09)), (1.9, (0, 0.12, -0.09)), (2.4, (0, 0, 0))],
        "peito": [(0, (0, 0, 0)), (0.45, (-0.03, 0.06, 0)), (1.9, (-0.03, 0.06, 0)), (2.4, (0, 0, 0))],
    }
    comem = {
        # os dois braços para cima (ombro ~0,6 rad e cotovelos dobrados ~1,95) com flexão leve do
        # cotovelo em x; o sinal antigo em z fazia os antebraços caírem
        # para dentro das mangas com os cotovelos para fora
        "ombro-e": [(0, (0, 0, 0)), (0.3, (0, 0, 0.25)), (0.55, (-0.1, 0, 0.62)), (0.9, (-0.1, 0, 0.62)), (1.15, (0, 0, 0.25)), (1.4, (-0.1, 0, 0.62)), (1.75, (-0.1, 0, 0.62)), (2.0, (0, 0, 0))],
        "ombro-d": [(0, (0, 0, 0)), (0.3, (0, 0, -0.25)), (0.55, (-0.1, 0, -0.62)), (0.9, (-0.1, 0, -0.62)), (1.15, (0, 0, -0.25)), (1.4, (-0.1, 0, -0.62)), (1.75, (-0.1, 0, -0.62)), (2.0, (0, 0, 0))],
        "cotovelo-e": [(0, (0, 0, 0)), (0.55, (-0.15, 0, 1.45)), (0.9, (-0.15, 0, 1.45)), (1.4, (-0.15, 0, 1.45)), (1.75, (-0.15, 0, 1.45)), (2.0, (0, 0, 0))],
        "cotovelo-d": [(0, (0, 0, 0)), (0.55, (-0.15, 0, -1.45)), (0.9, (-0.15, 0, -1.45)), (1.4, (-0.15, 0, -1.45)), (1.75, (-0.15, 0, -1.45)), (2.0, (0, 0, 0))],
        "cabeca": [(0, (0, 0, 0)), (0.55, (-0.16, 0, 0)), (1.15, (0.05, 0, 0)), (1.4, (-0.16, 0, 0)), (2.0, (0, 0, 0))],
        "joelho-e": [(0, (0, 0, 0)), (0.3, (0.4, 0, 0)), (0.55, (0.15, 0, 0)), (1.15, (0.4, 0, 0)), (1.4, (0.15, 0, 0)), (2.0, (0, 0, 0))],
        "joelho-d": [(0, (0, 0, 0)), (0.3, (0.4, 0, 0)), (0.55, (0.15, 0, 0)), (1.15, (0.4, 0, 0)), (1.4, (0.15, 0, 0)), (2.0, (0, 0, 0))],
    }
    comem_y = {"quadril": [(0, 0), (0.3, -0.035), (0.55, 0.075), (0.9, 0), (1.15, -0.035), (1.4, 0.075), (1.75, 0), (2.0, 0)]}
    cam_t = [i * 0.125 for i in range(9)]
    def onda(t, fase=0.0):
        return s(2 * math.pi * t + fase)
    caminhada = {
        "quadril-e": [(t, (-0.38 * onda(t), 0, 0)) for t in cam_t],
        "quadril-d": [(t, (0.38 * onda(t), 0, 0)) for t in cam_t],
        "joelho-e": [(t, (0.55 * max(0.0, onda(t, -0.6)), 0, 0)) for t in cam_t],
        "joelho-d": [(t, (0.55 * max(0.0, onda(t, math.pi - 0.6)), 0, 0)) for t in cam_t],
        "tornozelo-e": [(t, (0.25 * onda(t, 0.8), 0, 0)) for t in cam_t],
        "tornozelo-d": [(t, (-0.25 * onda(t, 0.8), 0, 0)) for t in cam_t],
        "ombro-e": [(t, (0.30 * onda(t), 0, 0.03)) for t in cam_t],
        "ombro-d": [(t, (-0.16 * onda(t), 0, -0.03)) for t in cam_t],  # lado da bolsa balança menos
        # cotovelos levemente flexionados, acompanhando o balanço
        "cotovelo-e": [(t, (-0.22 - 0.08 * onda(t), 0, 0)) for t in cam_t],
        "cotovelo-d": [(t, (-0.22 + 0.05 * onda(t), 0, 0)) for t in cam_t],
        "tronco": [(t, (0.04, 0.06 * onda(t), 0)) for t in cam_t],
        "cabeca": [(t, (0.05, -0.04 * onda(t), 0)) for t in cam_t],
    }
    cam_y = {"quadril": [(t, 0.018 * abs(math.cos(2 * math.pi * t)) - 0.008) for t in cam_t]}
    reacao = {
        "peito": [(0, (0, 0, 0)), (0.35, (0.12, 0, 0)), (1.25, (0.12, 0, 0)), (1.6, (0, 0, 0))],
        "cabeca": [(0, (0, 0, 0)), (0.35, (0.06, 0, 0.14)), (1.25, (0.06, 0, 0.14)), (1.6, (0, 0, 0))],
        # mão erguida à frente do peito (descoberta); flexão menor que a
        # antiga (-1,7 escondia a mão atrás do corpo)
        "ombro-e": [(0, (0, 0, 0)), (0.35, (-0.35, 0, 0.25)), (1.25, (-0.35, 0, 0.25)), (1.6, (0, 0, 0))],
        "cotovelo-e": [(0, (0, 0, 0)), (0.35, (-0.65, 0, 0)), (1.25, (-0.65, 0, 0)), (1.6, (0, 0, 0))],
    }
    idle_y = {"quadril": [(t, 0.004 * s(2 * math.pi * t / 3.2)) for t in idle_t]}
    return [
        ("Idle", idle, idle_y),
        ("Aceno", aceno, {}),
        ("Comemoracao", comem, comem_y),
        ("Caminhada", caminhada, cam_y),
        ("Reacao", reacao, {}),
    ]


# ---------- expressões (morph targets) e cura de emenda do rosto ----------
# Centros medidos nos dois modelos (frações da altura): olhos x=±0,065
# y=0,855; sobrancelhas y=0,905; boca y=0,765. A textura pintada acompanha
# a malha, então deformar a região move o traço junto.
OLHO = (0.065, 0.855)
BOCA_Y = 0.765
MORPHS = ["Piscar", "Sorriso", "Alegria", "Surpresa", "Tristeza"]


def _gauss(x, y, cx, cy, rx, ry):
    return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))


def morphs(pos_frac):
    """Deltas (frações da altura) de cada expressão, só na frente do rosto."""
    x, y, z = pos_frac[:, 0], pos_frac[:, 1], pos_frac[:, 2]
    frente = suave(z, 0.015, 0.055) * suave(y, 0.66, 0.72) * (1 - suave(y, 0.95, 0.99)) * (1 - suave(np.abs(x), 0.125, 0.155))
    olho = {lado: _gauss(x, y, lado * OLHO[0], OLHO[1], 0.038, 0.034) * frente for lado in (-1, 1)}
    sobr = {lado: _gauss(x, y, lado * 0.062, 0.905, 0.042, 0.020) * frente for lado in (-1, 1)}
    canto = {lado: _gauss(x, y, lado * 0.034, BOCA_Y, 0.030, 0.026) * frente for lado in (-1, 1)}
    boca = _gauss(x, y, 0, BOCA_Y, 0.040, 0.028) * frente
    bochecha = {lado: _gauss(x, y, lado * 0.075, 0.795, 0.045, 0.040) * frente for lado in (-1, 1)}
    out = {}
    for nome in MORPHS:
        d = np.zeros_like(pos_frac)
        if nome == "Piscar":
            for lado in (-1, 1):
                w = olho[lado]
                d[:, 1] += -(y - OLHO[1]) * 0.92 * w  # pálpebra fecha sobre o olho pintado
                d[:, 0] += -(x - lado * OLHO[0]) * 0.10 * w
        elif nome in ("Sorriso", "Alegria"):
            forte = 1.0 if nome == "Alegria" else 0.85
            for lado in (-1, 1):
                d[:, 1] += 0.0145 * forte * canto[lado]          # cantos da boca sobem
                d[:, 0] += lado * 0.0055 * forte * canto[lado]   # e abrem um pouco
                d[:, 1] += 0.0085 * forte * bochecha[lado]       # bochechas sobem
                d[:, 1] += -(y - OLHO[1]) * 0.30 * forte * olho[lado]  # olhos sorriem
                d[:, 1] += 0.007 * forte * sobr[lado]
            if nome == "Alegria":
                d[:, 1] += -0.011 * boca  # boca abre (centro desce)
        elif nome == "Surpresa":
            for lado in (-1, 1):
                d[:, 1] += 0.023 * sobr[lado]                    # sobrancelhas sobem
                d[:, 1] += (y - OLHO[1]) * 0.32 * olho[lado]    # olhos arregalam
                d[:, 0] += (x - lado * OLHO[0]) * 0.16 * olho[lado]
            d[:, 1] += -0.022 * boca                             # boca abre em "o"
            d[:, 0] += -x * 0.35 * boca                          # e estreita
        elif nome == "Tristeza":
            for lado in (-1, 1):
                interno = _gauss(x, y, lado * 0.030, 0.908, 0.030, 0.018) * frente
                externo = _gauss(x, y, lado * 0.090, 0.900, 0.030, 0.018) * frente
                d[:, 1] += 0.011 * interno - 0.009 * externo     # sobrancelha de preocupação
                d[:, 1] += -0.013 * canto[lado]                  # cantos da boca descem
                d[:, 1] += -(y - (OLHO[1] + 0.012)) * 0.35 * olho[lado]  # pálpebras pesadas
            d[:, 1] += 0.004 * boca
        out[nome] = d
    return out


# ---------- limpeza da textura projetada (riscos/emendas/respingos) ----------
# Causa dos riscos (medido 12/12/2026): o atlas xatlas é muito fragmentado
# (cobertura ~60-65% em 1024) e o fundo entre cartas é quase preto
# (36-44% dos texels). Bilinear/mipmap perto da borda de cada carta amostra
# esse fundo e desenha tracinhos escuros no rosto, túnica, colete, bolsa e
# botas; a dilatação antiga (7 voltas) não vencia os vãos maiores e o JPEG
# com subamostragem de croma espalhava o halo. Além disso a projeção frontal
# mancha as laterais do rosto (cor do cabelo/da bolsa "vazando" na bochecha)
# e cartas vizinhas discordam de cor ao longo da costura.
# Limpeza reproduzível, nesta ordem:
#   1. preenchimento total do fundo do atlas (inpainting em pirâmide a
#      partir dos texels cobertos) — nenhum texel preto sobra para vazar;
#   2. remoção seletiva de respingos quase pretos cercados de cor clara
#      (mediana local; poupa cabelo/olhos/bordado, cujo entorno é escuro
#      ou dourado);
#   3. suavização da pele por difusão dentro da máscara de pele (posição 3D
#      rasterizada no atlas), só onde o texel é bem mais escuro que o
#      entorno suavizado — apaga a mancha da bochecha sem tocar olhos,
#      sobrancelhas e boca (excluídos por elipse) nem o rubor;
#   4. cura de emendas no corpo todo: ao longo de cada aresta de costura do
#      atlas com cores divergentes, os dois lados são pintados em direção à
#      média (no rosto, puxando para o lado mais claro), e os grupos de
#      vértices duplicados do rosto recebem a cor mediana.


def _rasterizar_posicao(pos_frac, uv, idx, lado):
    """Posição 3D (frações da altura) e cobertura por texel do atlas."""
    f = pos_frac.astype(np.float32)
    px = np.full((lado, lado, 3), np.nan, np.float32)
    uvp = uv * lado
    for t in idx.reshape(-1, 3):
        p = uvp[t]
        x0, x1 = int(max(0, np.floor(p[:, 0].min()))), int(min(lado - 1, np.ceil(p[:, 0].max())))
        y0, y1 = int(max(0, np.floor(p[:, 1].min()))), int(min(lado - 1, np.ceil(p[:, 1].max())))
        if x1 < x0 or y1 < y0:
            continue
        yy, xx = np.mgrid[y0:y1 + 1, x0:x1 + 1]
        cx, cy = xx + 0.5, yy + 0.5
        (ax, ay), (bx, by), (dx, dy) = p
        den = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy)
        if abs(den) < 1e-9:
            continue
        w0 = ((by - dy) * (cx - dx) + (dx - bx) * (cy - dy)) / den
        w1 = ((dy - ay) * (cx - dx) + (ax - dx) * (cy - dy)) / den
        dentro = (w0 >= -0.03) & (w1 >= -0.03) & (1 - w0 - w1 >= -0.03)
        if not dentro.any():
            continue
        val = w0[..., None] * f[t[0]] + w1[..., None] * f[t[1]] + (1 - w0 - w1)[..., None] * f[t[2]]
        sub = px[y0:y1 + 1, x0:x1 + 1]
        sub[dentro] = val[dentro]
    return px, ~np.isnan(px[:, :, 0])


def _media_vizinhos(px, valido):
    """Média dos 4 vizinhos válidos de cada texel (bordas replicadas)."""
    soma = np.zeros_like(px)
    conta = np.zeros(valido.shape, np.float32)
    pp = np.pad(px, ((1, 1), (1, 1), (0, 0)), mode="edge")
    vv = np.pad(valido, 1, mode="edge")
    for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
        v = vv[dy:dy + valido.shape[0], dx:dx + valido.shape[1]]
        soma += pp[dy:dy + valido.shape[0], dx:dx + valido.shape[1]] * v[..., None]
        conta += v
    return soma / np.maximum(conta, 1)[..., None], conta > 0


def _preencher_fundo(px, cob):
    """Inpainting do fundo do atlas em pirâmide: nenhum preto sobra."""
    niveis = [(px, cob)]
    while niveis[-1][0].shape[0] > 256 and niveis[-1][0].shape[0] % 2 == 0:
        p, c = niveis[-1]
        h, w = p.shape[:2]
        p4 = p.reshape(h // 2, 2, w // 2, 2, 3)
        c4 = c.reshape(h // 2, 2, w // 2, 2)
        soma = (p4 * c4[..., None]).sum(axis=(1, 3))
        conta = c4.sum(axis=(1, 3))
        niveis.append((soma / np.maximum(conta, 1)[..., None], conta > 0))
    # nível menor: difusão até cobrir tudo
    p, c = niveis[-1]
    p = p.copy()
    c = c.copy()
    while not c.all():
        media, tem = _media_vizinhos(p, c)
        novo = ~c & tem
        p[novo] = media[novo]
        c |= novo
    niveis[-1] = (p, c)
    # sobe de volta: texel descoberto herda o pai e suaviza por difusão
    for i in range(len(niveis) - 2, -1, -1):
        p, c = niveis[i]
        pai = niveis[i + 1][0]
        base = np.repeat(np.repeat(pai, 2, axis=0), 2, axis=1)[:p.shape[0], :p.shape[1]]
        p = p.copy()
        p[~c] = base[~c]
        for _ in range(10):
            media, _ = _media_vizinhos(p, np.ones_like(c))
            p[~c] = 0.5 * p[~c] + 0.5 * media[~c]
        niveis[i] = (p, np.ones_like(c))
    return niveis[0][0]


def _tirar_respingos(px, cob):
    """Remove texels quase pretos cercados de cor clara (tracinhos)."""
    from PIL import ImageFilter
    # só no interior das cartas: na borda quem manda é o preenchimento
    interior = cob.copy()
    interior[1:, :] &= cob[:-1, :]
    interior[:-1, :] &= cob[1:, :]
    interior[:, 1:] &= cob[:, :-1]
    interior[:, :-1] &= cob[:, 1:]
    total = 0
    for tamanho, lum_max, med_min, diff_min in ((3, 48, 90, 55), (5, 58, 100, 65)):
        img = Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))
        med = np.array(img.filter(ImageFilter.MedianFilter(tamanho))).astype(float)
        lum = px @ np.array([0.299, 0.587, 0.114])
        med_lum = med @ np.array([0.299, 0.587, 0.114])
        alvo = interior & (lum < lum_max) & (med_lum > med_min) & (med_lum - lum > diff_min)
        px[alvo] = med[alvo]
        total += int(alvo.sum())
    print(f"limpeza: {total} texels de respingo removidos")
    return px


def _suavizar_pele(px, pos_texel, cob):
    """Apaga manchas escuras da projeção na pele (bochecha/mãos/pescoço)."""
    x, y, z = pos_texel[:, :, 0], pos_texel[:, :, 1], pos_texel[:, :, 2]
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    lum = px @ np.array([0.299, 0.587, 0.114])
    rosto = cob & (z > -0.01) & (y > 0.695) & (y < 0.935) & (np.abs(x) < 0.132) & (lum > 50)
    olhos = ((np.abs(x) - OLHO[0]) / 0.048) ** 2 + ((y - OLHO[1]) / 0.042) ** 2 < 1
    sobrancelhas = (y > 0.885) & (y < 0.925) & (np.abs(x) > 0.015) & (np.abs(x) < 0.11)
    boca = (np.abs(x) < 0.052) & (y > 0.73) & (y < 0.795)
    nariz = (np.abs(x) < 0.02) & (y > 0.79) & (y < 0.835)
    linha_cabelo = (y > 0.91) & (np.abs(x) > 0.065)
    rosto &= ~(olhos | sobrancelhas | boca | nariz | linha_cabelo)
    # pele fora do rosto pela cor (mãos, antebraços, pescoço, pernas)
    zona = (((np.abs(x) > 0.125) & (y > 0.29) & (y < 0.57))
            | ((y > 0.64) & (y < 0.72) & (np.abs(x) < 0.09))
            | ((y > 0.09) & (y < 0.25) & (np.abs(x) < 0.115)))
    pele_cor = cob & zona & (r > g + 12) & (g > b + 4) & (r > 95)
    mascara = rosto | pele_cor
    if not mascara.any():
        return px
    # referência suavizada da própria pele em pirâmide mascarada: a escala
    # precisa ser maior que a mancha da projeção, senão a referência herda
    # a mancha e nada é corrigido
    niveis = [(px.astype(np.float32), mascara)]
    while niveis[-1][0].shape[0] > 256 and niveis[-1][0].shape[0] % 2 == 0:
        p, c = niveis[-1]
        h, w = p.shape[:2]
        p4 = p.reshape(h // 2, 2, w // 2, 2, 3)
        c4 = c.reshape(h // 2, 2, w // 2, 2)
        soma = (p4 * c4[..., None]).sum(axis=(1, 3))
        conta = c4.sum(axis=(1, 3))
        niveis.append((soma / np.maximum(conta, 1)[..., None], conta > 0))
    p, c = niveis[-1]
    p = p.copy()
    for _ in range(160):
        media, tem = _media_vizinhos(p, c)
        m = c & tem
        p[m] = 0.55 * p[m] + 0.45 * media[m]
    niveis[-1] = (p, c)
    for i in range(len(niveis) - 2, -1, -1):
        p, c = niveis[i]
        pai = niveis[i + 1][0]
        base = np.repeat(np.repeat(pai, 2, axis=0), 2, axis=1)[:p.shape[0], :p.shape[1]]
        p = np.where(c[..., None], base, p)
        for _ in range(14):
            media, tem = _media_vizinhos(p, c)
            m = c & tem
            p[m] = 0.55 * p[m] + 0.45 * media[m]
        niveis[i] = (p, c)
    suave_px = niveis[0][0]
    suave_lum = suave_px @ np.array([0.299, 0.587, 0.114], np.float32)
    escuro = suave_lum - lum
    dist = np.linalg.norm(px - suave_px, axis=2)
    alfa = np.zeros(lum.shape, np.float32)
    alfa = np.maximum(alfa, np.clip((escuro - 14) / 34, 0, 1) * 0.78)
    alfa = np.maximum(alfa, np.where((dist > 46) & (escuro > -6), 0.45, 0))
    alfa = np.where(mascara, alfa, 0)[..., None]
    print(f"limpeza: pele suavizada em {int((alfa[..., 0] > 0.05).sum())} texels")
    return px * (1 - alfa) + suave_px * alfa


def _curar_emendas(px, pos_frac, uv, idx):
    """Harmoniza a cor dos dois lados de cada costura do atlas."""
    from collections import defaultdict
    h, wdt = px.shape[:2]
    u = np.clip((uv[:, 0] * (wdt - 1)).astype(int), 0, wdt - 1)
    v = np.clip((uv[:, 1] * (h - 1)).astype(int), 0, h - 1)
    cor = px[v, u]
    # grupos duplicados do rosto: cor mediana nos discos dos dois lados
    grupos = defaultdict(list)
    chave = np.round(pos_frac / 0.0008).astype(np.int64)
    for i, k in enumerate(map(tuple, chave)):
        grupos[k].append(i)
    raio = max(3, int(round(wdt / 150)))
    yy, xx = np.mgrid[-raio:raio + 1, -raio:raio + 1]
    disco = (np.clip(1 - np.hypot(xx, yy) / (raio + 0.5), 0, 1) ** 1.5 * 0.95)[..., None]

    def pintar(cx, cy, alvo, kernel):
        r_ = kernel.shape[0] // 2
        x0, x1 = max(0, cx - r_), min(wdt, cx + r_ + 1)
        y0, y1 = max(0, cy - r_), min(h, cy + r_ + 1)
        peso = kernel[y0 - cy + r_:y1 - cy + r_, x0 - cx + r_:x1 - cx + r_]
        px[y0:y1, x0:x1] = px[y0:y1, x0:x1] * (1 - peso) + alvo * peso

    curados = 0
    for inds in grupos.values():
        if len(inds) < 2:
            continue
        f = pos_frac[inds[0]]
        if not (0.66 < f[1] < 0.98 and f[2] > 0.015 and abs(f[0]) < 0.14):
            continue
        if np.max(np.linalg.norm(uv[inds] - uv[inds[0]], axis=1)) < 0.04:
            continue
        alvo = np.median(cor[inds], axis=0)
        if np.max(np.linalg.norm(cor[inds] - alvo, axis=1)) < 28:
            continue
        curados += 1
        for i in inds:
            pintar(u[i], v[i], alvo, disco)
    # arestas de costura no corpo todo
    arestas = defaultdict(list)
    pos_m = pos_frac * 1.70
    for t in idx.reshape(-1, 3):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            chave_e = tuple(sorted((tuple(np.round(pos_m[a] / 0.0012).astype(int)),
                                    tuple(np.round(pos_m[b] / 0.0012).astype(int)))))
            arestas[chave_e].append((a, b))
    raio_e = max(2, int(round(wdt / 300)))
    yy, xx = np.mgrid[-raio_e:raio_e + 1, -raio_e:raio_e + 1]
    disco_e = (np.clip(1 - np.hypot(xx, yy) / (raio_e + 0.5), 0, 1) ** 1.5 * 0.88)[..., None]
    pintadas = 0
    for lst in arestas.values():
        if len(lst) < 2:
            continue
        (a, b), (c, d) = lst[0], lst[1]
        if np.linalg.norm(pos_m[a] - pos_m[d]) + np.linalg.norm(pos_m[b] - pos_m[c]) < \
           np.linalg.norm(pos_m[a] - pos_m[c]) + np.linalg.norm(pos_m[b] - pos_m[d]):
            c, d = d, c
        if np.linalg.norm(uv[a] - uv[c]) + np.linalg.norm(uv[b] - uv[d]) < 0.06:
            continue
        meio = (pos_frac[a] + pos_frac[b]) / 2
        no_rosto = 0.66 < meio[1] < 0.98 and meio[2] > 0.015 and abs(meio[0]) < 0.14
        pintou = False
        for t in np.linspace(0, 1, 7):
            cores, pontos = [], []
            for p0, p1 in ((a, b), (c, d)):
                q = uv[p0] * (1 - t) + uv[p1] * t
                pontos.append(q)
                cores.append(px[min(h - 1, int(q[1] * (h - 1))), min(wdt - 1, int(q[0] * (wdt - 1)))].copy())
            if np.linalg.norm(cores[0] - cores[1]) < 26:
                continue
            if no_rosto:
                # no rosto o lado escuro costuma ser sombra da projeção:
                # puxa para o mais claro, sem apagar o sombreamento todo
                claro = cores[int(np.argmax([co.mean() for co in cores]))]
                escuro = cores[int(np.argmin([co.mean() for co in cores]))]
                alvo = 0.7 * claro + 0.3 * escuro
            else:
                alvo = 0.5 * (cores[0] + cores[1])
            pintou = True
            for q in pontos:
                pintar(int(q[0] * (wdt - 1)), int(q[1] * (h - 1)), alvo, disco_e)
        pintadas += pintou
    print(f"limpeza: {curados} grupos do rosto e {pintadas} arestas de costura harmonizados")
    return px


def _buracos_escuros(px, pos_texel, cob):
    """Ilhas escuras isoladas no corpo: triângulos que o bake pintou com a
    cor de outra carta (sobreposição no atlas) viram tracinhos pretos na
    túnica/colete/bolsa. Componentes conexos escuros pequenos cercados de
    cor clara são tratados como buraco e repintados pelo preenchimento.
    Cabelo, botas, bolsa e bordado formam componentes grandes ou têm
    entorno escuro/dourado e ficam; o rosto fica fora (olhos/sobrancelhas).
    """
    from PIL import ImageFilter
    lado = px.shape[0]
    lum = px @ np.array([0.299, 0.587, 0.114])
    y = pos_texel[:, :, 1]
    escuro = cob & (y < 0.68) & (lum < 78)
    if not escuro.any():
        return np.zeros_like(cob)
    # componentes conexos (union-find sobre pares de vizinhos escuros)
    ids = -np.ones(lado * lado, np.int64)
    ids[np.where(escuro.ravel())[0]] = np.arange(int(escuro.sum()))
    grade = ids.reshape(lado, lado)
    pares = []
    m = escuro[:, :-1] & escuro[:, 1:]
    pares.append(np.stack([grade[:, :-1][m], grade[:, 1:][m]], 1))
    m = escuro[:-1, :] & escuro[1:, :]
    pares.append(np.stack([grade[:-1, :][m], grade[1:, :][m]], 1))
    pares = np.vstack(pares)
    pai = np.arange(int(escuro.sum()))

    def raiz(a):
        while pai[a] != a:
            pai[a] = pai[pai[a]]
            a = pai[a]
        return a

    for a, b in pares:
        ra, rb = raiz(a), raiz(b)
        if ra != rb:
            pai[rb] = ra
    raizes = np.array([raiz(i) for i in range(len(pai))])
    tamanhos = np.bincount(raizes, minlength=len(pai))
    # entorno claro: luminância borrada em escala maior que o tracinho
    borrado = np.array(Image.fromarray(np.clip(lum, 0, 255).astype(np.uint8))
                       .filter(ImageFilter.GaussianBlur(max(4, lado // 170)))).astype(float)
    area_max = max(120, int(2600 * (lado / 2048) ** 2))
    buraco = np.zeros_like(cob)
    ys, xs = np.where(escuro)
    sel = (tamanhos[raizes] <= area_max) & (borrado[ys, xs] > 100)
    buraco[ys[sel], xs[sel]] = True
    print(f"limpeza: {int(buraco.sum())} texels em ilhas escuras isoladas repintados")
    return buraco


# ---------- repintura agressiva por região (12/12/2026, passe v2) ----------
# O passe acima reduziu os riscos, mas o proprietário ainda via manchas
# escuras no rosto/túnica/colete/botas na distância da Central. Medido:
# as manchas são texels escuros/malva dentro das cartas (bake da projeção
# escurece as crateras da malha) somados ao sombreamento das crateras.
# A classificação por cor sozinha excluía justamente o texel manchado
# (classificado como cabelo/colete), e a referência em pirâmide do atlas
# virava média malva. Passe agressivo, três frentes:
#   1. atlas: fonte estrita por região (cromaticidade+luminância), dono
#      do texel pela fração local de fonte na vizinhança do atlas,
#      candidato inclui o gap entre cartas, achatamento do sombreamento
#      pintado e repintura do desvio escuro/cromático;
#   2. grade (x,y): referência local por região a partir só dos texels-
#      fonte estritos (mediana dos mais claros do bin), candidato por
#      zona posicional com guardas de cor — pega a mancha cuja posição
#      é da manga/saia mas cuja cor foi classificada como outra região;
#   3. referência limpa projetada (frente, --referencia): onde a imagem-
#      conceito é clara e o texel é escuro, repinta a cor da referência;
#      detalhe legítimo (olho, bordado, faixa) coincide e fica.
# Fecha com preenchimento do gap por vizinho coberto mais próximo
# (Voronoi): a média em pirâmide misturava cartas vizinhas e escurecia
# a borda amostrada pela interpolação/mipmap.
_LUM = np.array([0.299, 0.587, 0.114])


def _dilatar_mascara(m, voltas):
    for _ in range(voltas):
        d = m.copy()
        d[1:, :] |= m[:-1, :]
        d[:-1, :] |= m[1:, :]
        d[:, 1:] |= m[:, :-1]
        d[:, :-1] |= m[:, 1:]
        m = d
    return m


def _fontes_regiao(px, pos_texel, cob, reg, feminino):
    """Texels-fonte estritos de cada região (cor limpa, sem mancha)."""
    x, y = pos_texel[:, :, 0], pos_texel[:, :, 1]
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    soma = np.maximum(r + g + b, 1)
    rn, gn, bn = r / soma, g / soma, b / soma
    lum = px @ _LUM
    fontes = {}
    if feminino:
        fontes["tunica"] = cob & (bn > 0.335) & (b >= r - 6) & (lum > 100)
    else:
        fontes["tunica"] = cob & (gn > 0.36) & (rn < 0.30) & (lum > 80)
    fontes["tunica"] &= (lum < 212) & (y < 0.72) & (y > 0.13)
    fontes["colete"] = (cob & (y > 0.42) & (y < 0.74) & (np.abs(x) < 0.17)
                        & (rn > 0.40) & (bn < 0.27) & (lum > 112) & (lum < 222))
    fontes["bolsa"] = (cob & (y > 0.25) & (y < 0.72) & (rn > 0.41) & (bn < 0.26)
                       & (lum > 92) & (lum < 195) & ~fontes["colete"])
    fontes["botas"] = cob & (y < 0.20) & (rn > 0.42) & (bn < 0.25) & (lum > 74) & (lum < 182)
    fontes["pele"] = cob & (reg == 1) & (lum > 108) & (rn > 0.40) & (bn < 0.27)
    fontes["cabelo"] = cob & (reg == 3) & (y > 0.50) & (lum > 40) & (lum < 108)
    fontes["ouro"] = cob & (reg == 7) & (lum > 95) & (rn > 0.39) & (bn < 0.25)
    return fontes


def _regioes_posicao(px, pos_texel, cob, reg, feminino):
    """Região por zona posicional (1 pele 2 túnica 3 cabelo 4 bolsa/alça/
    cinto 5 botas 6 colete 7 bordado)."""
    x, y, z = pos_texel[:, :, 0], pos_texel[:, :, 1], pos_texel[:, :, 2]
    lum = px @ _LUM
    regiao = np.zeros(x.shape, np.uint8)
    regiao[cob & (y > 0.13) & (y < 0.72)] = 2
    regiao[cob & (y < 0.175)] = 5
    regiao[cob & (y > 0.45) & (y < 0.715) & (np.abs(x) > 0.024)
           & (np.abs(x) < 0.152) & (z > -0.05)] = 6
    bolsa = (x < -0.045) & (x > -0.205) & (y > 0.285) & (y < 0.515) & (z > 0.0)
    alca = (z > 0.03) & (y > 0.40) & (y < 0.69) & (np.abs(x + (y - 0.55) * 0.55) < 0.042)
    cinto = ((y > 0.402) & (y < 0.478) & (np.hypot(x, z) > 0.045)
             if not feminino else np.zeros_like(cob))
    regiao[cob & (bolsa | alca | cinto)] = 4
    regiao[cob & (reg == 7) & (lum > 78)] = 7
    cabelo = (cob & (y > 0.60) & (((reg == 3) & (np.abs(x) < 0.135)) | (lum < 70))
              & ~((z > 0.02) & (y < 0.94) & (np.abs(x) < 0.125)))
    cabelo |= cob & (y > 0.40) & (y <= 0.60) & (np.abs(x) > 0.10) & (z < 0.0) & (lum < 115)
    regiao[cabelo] = 3
    pele = cob & (((y > 0.685) & (y < 0.95) & (np.abs(x) < 0.14) & (z > -0.01))
                  | ((y > 0.60) & (y <= 0.685) & (np.abs(x) < 0.065))
                  | ((np.abs(x) > 0.135) & (y > 0.28) & (y < 0.485))
                  | ((y > 0.10) & (y < 0.24) & (np.abs(x) < 0.115) & (reg == 1)))
    # franja/trança escura não é pele; mancha na bochecha (frente) continua
    pele &= ~((y > 0.70) & (lum < 102) & ~((z > 0.03) & (y < 0.93) & (np.abs(x) < 0.115)))
    regiao[pele] = 1
    regiao[~cob] = 0
    return regiao


def _referencia_atlas(px, fonte, nivel_min=128):
    """Referência de baixa frequência só dos texels-fonte (pirâmide
    mascarada, trabalhando em até 1024 e subindo com bilinear)."""
    lado = px.shape[0]
    fator = max(1, lado // 1024)
    n = lado // fator
    if fator > 1:
        p = px.reshape(n, fator, n, fator, 3)
        c = fonte.reshape(n, fator, n, fator)
        soma = (p * c[..., None]).sum(axis=(1, 3))
        conta = c.sum(axis=(1, 3))
        p = soma / np.maximum(conta, 1)[..., None]
        c = conta > 0
    else:
        p, c = px.copy(), fonte.copy()
    niveis = [(p.astype(np.float32), c)]
    while niveis[-1][0].shape[0] > nivel_min:
        p, c = niveis[-1]
        h, w = p.shape[:2]
        p4 = p.reshape(h // 2, 2, w // 2, 2, 3)
        c4 = c.reshape(h // 2, 2, w // 2, 2)
        soma = (p4 * c4[..., None]).sum(axis=(1, 3))
        conta = c4.sum(axis=(1, 3))
        niveis.append((soma / np.maximum(conta, 1)[..., None], conta > 0))
    p, c = niveis[-1]
    p = p.copy()
    cc = c.copy()
    while not cc.all():
        media, tem = _media_vizinhos(p, cc)
        novo = ~cc & tem
        p[novo] = media[novo]
        cc |= novo
    for _ in range(70):
        media, _ = _media_vizinhos(p, np.ones_like(cc))
        p = 0.55 * p + 0.45 * media
    niveis[-1] = (p, cc)
    for i in range(len(niveis) - 2, -1, -1):
        p, c = niveis[i]
        pai = niveis[i + 1][0]
        base_img = np.array(Image.fromarray(np.clip(pai, 0, 255).astype(np.uint8))
                            .resize((p.shape[1], p.shape[0]), Image.BILINEAR)).astype(np.float32)
        p = np.where(c[..., None], 0.30 * p + 0.70 * base_img, base_img)
        for _ in range(6):
            media, _ = _media_vizinhos(p, np.ones_like(c))
            p = 0.6 * p + 0.4 * media
        niveis[i] = (p, np.ones_like(c))
    ref = niveis[0][0]
    if ref.shape[0] != lado:
        ref = np.array(Image.fromarray(np.clip(ref, 0, 255).astype(np.uint8))
                       .resize((lado, lado), Image.BILINEAR)).astype(float)
    return ref.astype(float)


def _fracao_local(mascara, raio):
    """Fração de texels True numa janela quadrada (imagem integral)."""
    integral = np.zeros((mascara.shape[0] + 1, mascara.shape[1] + 1), np.float64)
    integral[1:, 1:] = np.cumsum(np.cumsum(mascara.astype(np.float64), 0), 1)
    h, w = mascara.shape
    y0 = np.clip(np.arange(h) - raio, 0, h)
    y1 = np.clip(np.arange(h) + raio + 1, 0, h)
    x0 = np.clip(np.arange(w) - raio, 0, w)
    x1 = np.clip(np.arange(w) + raio + 1, 0, w)
    soma = (integral[np.ix_(y1, x1)] - integral[np.ix_(y0, x1)]
            - integral[np.ix_(y1, x0)] + integral[np.ix_(y0, x0)])
    return soma / ((y1 - y0)[:, None] * (x1 - x0)[None, :])


def _ref_grade(px, pos_texel, fonte, celula=0.016):
    """Referência local em grade (x,y): mediana dos texels-fonte mais
    claros de cada bin, bins vazios preenchidos, amostragem bilinear."""
    x = np.nan_to_num(pos_texel[:, :, 0])
    y = np.nan_to_num(pos_texel[:, :, 1])
    nx, ny = int(0.52 / celula), int(1.0 / celula)
    bx = np.clip(((x + 0.26) / celula).astype(int), 0, nx - 1)
    by = np.clip((y / celula).astype(int), 0, ny - 1)
    ref = np.zeros((ny, nx, 3))
    conta = np.zeros((ny, nx))
    sel = np.where(fonte)
    chave = by[sel] * nx + bx[sel]
    ordem = np.argsort(chave)
    chave = chave[ordem]
    cores = px[sel][ordem]
    limites = np.searchsorted(chave, np.arange(ny * nx + 1))
    for k in range(ny * nx):
        c = cores[limites[k]:limites[k + 1]]
        if len(c) >= 6:
            lum_c = c @ _LUM
            ref[k // nx, k % nx] = np.median(c[lum_c >= np.percentile(lum_c, 55)], axis=0)
            conta[k // nx, k % nx] = len(c)
    valido = conta > 0
    for _ in range(80):
        if valido.all():
            break
        soma = np.zeros_like(ref)
        peso = np.zeros_like(conta)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            soma += np.roll(ref, (dy, dx), (0, 1)) * np.roll(valido, (dy, dx), (0, 1))[..., None]
            peso += np.roll(valido, (dy, dx), (0, 1))
        novo = ~valido & (peso > 0)
        ref[novo] = soma[novo] / peso[novo][:, None]
        valido |= novo
    for _ in range(16):
        media = sum(np.roll(ref, (dy, dx), (0, 1))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))) / 4
        ref = np.where((conta > 0)[..., None], 0.6 * ref + 0.4 * media, media)
    fx = np.clip((x + 0.26) / celula - 0.5, 0, nx - 1.001)
    fy = np.clip(y / celula - 0.5, 0, ny - 1.001)
    ix, iy = fx.astype(int), fy.astype(int)
    ax, ay = fx - ix, fy - iy
    return (ref[iy, ix] * (1 - ax)[..., None] * (1 - ay)[..., None]
            + ref[iy, ix + 1] * ax[..., None] * (1 - ay)[..., None]
            + ref[iy + 1, ix] * (1 - ax)[..., None] * ay[..., None]
            + ref[iy + 1, ix + 1] * ax[..., None] * ay[..., None])


def _alfa_desvio(px, ref, limiar):
    """Alfa de repintura: texel bem mais escuro que a referência, ou com
    cromaticidade muito diferente dela (mancha marrom na túnica lilás)."""
    escuro = (ref @ _LUM) - (px @ _LUM)
    croma = np.linalg.norm(px / np.maximum(px.sum(2, keepdims=True), 1)
                           - ref / np.maximum(ref.sum(2, keepdims=True), 1), axis=2) * 255
    alfa = np.clip((escuro - limiar) / 22, 0, 1) * (0.6 + 0.4 * np.clip((croma - 10) / 26, 0, 1))
    alfa = np.maximum(alfa, np.clip((escuro - 42) / 22, 0, 1) * 0.92)
    alfa = np.maximum(alfa, np.clip((croma - 36) / 24, 0, 1) * np.clip((escuro + 10) / 22, 0, 1))
    return alfa


def _repintura_agressiva(px, pos_frac, uv, idx, pos_texel, cob, referencia=None):
    """Passe v2 de limpeza (ver bloco acima)."""
    import mascaras
    from PIL import ImageFilter
    x, y, z = pos_texel[:, :, 0], pos_texel[:, :, 1], pos_texel[:, :, 2]
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    soma = np.maximum(r + g + b, 1)
    # corpo pela cor da túnica: lilás (feminino) x azul-petróleo (masculino)
    feminino = int((cob & (b / soma > 0.335) & (b >= r - 6) & (y < 0.72)).sum()) >= \
        int((cob & (g / soma > 0.36) & (r / soma < 0.30) & (y < 0.72)).sum())
    reg = mascaras.classificar("feminino" if feminino else "masculino",
                               np.nan_to_num(pos_texel), px, cob)
    lum0 = px @ _LUM
    sat0 = (px.max(2) - px.min(2)) / np.maximum(px.max(2), 1)
    olhos = ((np.abs(x) - OLHO[0]) / 0.058) ** 2 + ((y - OLHO[1]) / 0.052) ** 2 < 1
    sobrancelhas = (y > 0.885) & (y < 0.925) & (np.abs(x) > 0.012) & (np.abs(x) < 0.112)
    boca = (np.abs(x) < 0.052) & (y > 0.732) & (y < 0.795)
    branco_olho = (y > 0.80) & (y < 0.90) & (np.abs(x) > 0.015) & (np.abs(x) < 0.12) \
        & (lum0 > 165) & (sat0 < 0.30)
    protege = olhos | sobrancelhas | boca | branco_olho
    lado = px.shape[0]

    # 1. atlas: dono pela fração local de fonte, candidato inclui o gap
    zonas = {"tunica": (y > 0.13) & (y < 0.72), "colete": (y > 0.42) & (y < 0.74),
             "bolsa": (y > 0.25) & (y < 0.72), "botas": y < 0.20, "pele": y > 0.26,
             "cabelo": y > 0.50, "ouro": y < 0.72}
    ordem = [("tunica", 0.26, 10), ("colete", 0.26, 10), ("bolsa", 0.22, 11),
             ("botas", 0.24, 12), ("pele", 0.36, 7), ("ouro", 0.0, 34),
             ("cabelo", 0.0, 28)]
    for volta in range(2):
        fontes = _fontes_regiao(px, pos_texel, cob, reg, feminino)
        nomes = list(fontes)
        fracoes = np.stack([_fracao_local(fontes[k], max(10, lado // 48)) for k in nomes])
        dono = np.argmax(fracoes, axis=0)
        maior = np.max(fracoes, axis=0)
        for nome, achatar, limiar in ordem:
            if volta == 1 and nome in ("ouro", "cabelo"):
                continue
            ref = _referencia_atlas(px, fontes[nome])
            alfa = _alfa_desvio(px, ref, limiar)
            cand = ((cob & zonas[nome]) | ~cob) & (dono == nomes.index(nome)) & (maior > 0.24)
            if nome == "tunica":
                cand &= ~_dilatar_mascara(fontes["ouro"], lado // 256)
            if nome == "pele":
                cand &= ~protege & ~(reg == 8)
            if nome == "cabelo":
                cand &= ~(reg == 8)
            alfa = np.where(cand, alfa * 0.95, 0)
            alfa = np.maximum(alfa, np.where(fontes[nome],
                                             achatar if volta == 0 else achatar * 0.5, 0))
            print(f"limpeza v2 atlas {nome}{volta + 1}: {int((alfa > 0.5).sum())} texels repintados")
            a = alfa[..., None]
            px = px * (1 - a) + ref * a

    # 2. grade (x,y): candidato posicional com guardas de cor
    for volta in range(2):
        regiao = _regioes_posicao(px, pos_texel, cob, reg, feminino)
        fontes = _fontes_regiao(px, pos_texel, cob, reg, feminino)
        lum = px @ _LUM
        r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
        soma = np.maximum(r + g + b, 1)
        rn, bn = r / soma, b / soma
        lilas = (bn > 0.315) & (b > r - 18) if feminino else (g > r + 6) & (rn < 0.36)
        guardas = {
            "tunica": ((regiao == 2) | ((regiao == 6) & (np.abs(x) > 0.115)))
                      & (reg != 7) & ~_dilatar_mascara(fontes["ouro"], 8),
            "colete": (regiao == 6) & (np.abs(x) < 0.14) & (z > -0.02) & (reg != 7) & ~lilas,
            "pele": (regiao == 1) & ~protege & (reg != 8)
                    & ~((reg == 3) & (lum < 80) & (z < 0.03)) & ~lilas,
            "bolsa": (regiao == 4) & (reg != 7) & ~lilas
                     & (((x < -0.06) & (y < 0.52)) | (np.abs(x + (y - 0.55) * 0.55) < 0.045)),
            "botas": (regiao == 5) & ~lilas & ~((reg == 1) & (lum > 95)),
            "cabelo": (regiao == 3) & (reg != 8),
        }
        for nome, cand0 in guardas.items():
            ref = _ref_grade(px, pos_texel, fontes[nome])
            limiar = 7 if nome == "pele" else 42 if nome == "cabelo" else 8
            alfa = _alfa_desvio(px, ref, limiar)
            alfa = np.where(cob & cand0, alfa * 0.96, 0)
            # suaviza a borda do alfa no atlas (fronteira de zona não risca)
            alfa = np.array(Image.fromarray((np.clip(alfa, 0, 1) * 255).astype(np.uint8))
                            .filter(ImageFilter.GaussianBlur(4))).astype(float) / 255
            alfa = np.where(cob, alfa, 0)
            print(f"limpeza v2 grade {nome}{volta + 1}: {int((alfa > 0.5).sum())} texels repintados")
            a = alfa[..., None]
            px = px * (1 - a) + ref * a

    # 3. referência limpa projetada na frente
    if referencia:
        ref_img = np.array(Image.open(referencia).convert("RGB")).astype(float)
        masc_ref = ref_img.sum(2) < 720
        rys, rxs = np.where(masc_ref)
        rx0, rx1, ry0, ry1 = rxs.min(), rxs.max(), rys.min(), rys.max()
        mx0, mx1 = np.percentile(x[cob], 0.1), np.percentile(x[cob], 99.9)
        my0, my1 = np.percentile(y[cob], 0.1), np.percentile(y[cob], 99.9)
        fx = rx0 + (np.nan_to_num(x) - mx0) / (mx1 - mx0) * (rx1 - rx0)
        fy = ry1 - (np.nan_to_num(y) - my0) / (my1 - my0) * (ry1 - ry0)
        fx = np.clip(fx, 0, ref_img.shape[1] - 1.001)
        fy = np.clip(fy, 0, ref_img.shape[0] - 1.001)
        ix, iy = fx.astype(int), fy.astype(int)
        ax, ay = fx - ix, fy - iy
        ref_cor = (ref_img[iy, ix] * (1 - ax)[..., None] * (1 - ay)[..., None]
                   + ref_img[iy, ix + 1] * ax[..., None] * (1 - ay)[..., None]
                   + ref_img[iy + 1, ix] * (1 - ax)[..., None] * ay[..., None]
                   + ref_img[iy + 1, ix + 1] * ax[..., None] * ay[..., None])
        normal_texel, _ = _rasterizar_posicao(
            normais(pos_frac, idx).astype(np.float32), uv, idx, lado)
        nz = np.nan_to_num(normal_texel[:, :, 2])
        cand = cob & (z > -0.01) & (nz > -0.35) & (ref_cor.sum(2) < 690)
        alfa = np.where(cand, _alfa_desvio(px, ref_cor, 10) * 0.92, 0)
        alfa = np.array(Image.fromarray((np.clip(alfa, 0, 1) * 255).astype(np.uint8))
                        .filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
        alfa = np.where(cob, alfa, 0)
        print(f"limpeza v2 referência: {int((alfa > 0.5).sum())} texels repintados")
        a = alfa[..., None]
        px = px * (1 - a) + ref_cor * a

    # gap do atlas pelo vizinho coberto mais próximo (Voronoi)
    preenchido = cob.copy()
    for _ in range(600):
        if preenchido.all():
            break
        novo = np.zeros_like(preenchido)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            viz = np.roll(preenchido, (dy, dx), (0, 1))
            falta = viz & ~preenchido & ~novo
            if falta.any():
                px[falta] = np.roll(px, (dy, dx), (0, 1))[falta]
                novo |= falta
        preenchido |= novo
    return px


def limpar_textura(pos_frac, uv, idx, img, referencia=None):
    """Passe completo de limpeza da textura projetada (ver bloco acima)."""
    px = np.array(img).astype(float)
    lado = px.shape[0]
    pos_texel, cob = _rasterizar_posicao(pos_frac, uv, idx, lado)
    print(f"limpeza: cobertura do atlas {cob.mean():.1%} em {lado}px")
    # o anel externo de cada carta vem contaminado do bake (dilatação com
    # média incluindo o fundo preto): erode a cobertura e deixa o
    # preenchimento repintar a borda a partir do interior limpo
    cob_limpa = cob
    for _ in range(3 if lado >= 2048 else 2):
        e = cob_limpa.copy()
        e[1:, :] &= cob_limpa[:-1, :]
        e[:-1, :] &= cob_limpa[1:, :]
        e[:, 1:] &= cob_limpa[:, :-1]
        e[:, :-1] &= cob_limpa[:, 1:]
        cob_limpa = e
    cob_limpa &= ~_buracos_escuros(px, pos_texel, cob)
    px = _preencher_fundo(px, cob_limpa)
    px = _tirar_respingos(px, cob)
    px = _suavizar_pele(px, pos_texel, cob)
    px = _curar_emendas(px, pos_frac, uv, idx)
    px = _repintura_agressiva(px, pos_frac, uv, idx, pos_texel, cob, referencia)
    return Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))


def corrigir_slivers_rosto(pos_frac, uv, idx, img):
    """Triângulos finos do rosto/pescoço cujo UV amostra cor errada do atlas
    (risco azul-esverdeado na testa dele, triângulo escuro no pescoço dela,
    linha escura no queixo): a limpeza de textura não os alcança porque o
    atlas tem UV sobreposto. Duplica os vértices desses triângulos e aponta
    o UV para um texel de pele limpa — forma e resto da textura intactos."""
    if img is None:
        return pos_frac, uv, idx
    tri = idx.reshape(-1, 3)
    cen = pos_frac[tri].mean(1)
    x, y, z = cen[:, 0], cen[:, 1], cen[:, 2]
    arr = np.asarray(img.convert("RGB")).astype(float)
    h, w = arr.shape[:2]
    uvc = uv[tri].mean(1)
    px = np.clip((uvc[:, 0] % 1) * (w - 1), 0, w - 1).astype(int)
    py = np.clip((uvc[:, 1] % 1) * (h - 1), 0, h - 1).astype(int)
    cor = arr[py, px]
    # cor nos 3 vértices também: triângulo fino pode amostrar a cor errada
    # só numa ponta (risco na testa dele)
    uvv = uv[tri]
    pvx = np.clip((uvv[:, :, 0] % 1) * (w - 1), 0, w - 1).astype(int)
    pvy = np.clip((uvv[:, :, 1] % 1) * (h - 1), 0, h - 1).astype(int)
    corv = arr[pvy, pvx]
    lum = cor @ np.array([0.299, 0.587, 0.114])
    zona = (y > 0.63) & (y < 0.93) & (np.abs(x) < 0.115) & (z > 0.03)
    olhos = ((np.abs(x) - 0.062) / 0.046) ** 2 + ((y - 0.835) / 0.036) ** 2 < 1
    sobrancelha = (y > 0.858) & (y < 0.898) & (np.abs(x) > 0.018) & (np.abs(x) < 0.112)
    boca = (y > 0.732) & (y < 0.768) & (np.abs(x) < 0.048)
    cabelo = y > 0.90
    protege = olhos | sobrancelha | boca | cabelo
    azul = (cor[:, 1] > cor[:, 0] + 8) | (corv[:, :, 1] > corv[:, :, 0] + 14).any(1)
    # escuro só onde é resíduo: pescoço estreito (franja/colete escuros
    # da zona são legítimos e não podem virar pele)
    escuro = (lum < 72) & (y < 0.705) & (np.abs(x) < 0.07)
    queixo = (y > 0.70) & (y < 0.738) & (np.abs(x) > 0.028) & (np.abs(x) < 0.085) & (z > 0.08) & (lum < 108) & (cor[:, 0] > cor[:, 1])
    alvo = np.where(zona & ~protege & (escuro | queixo) | (zona & azul & ~olhos & ~boca & ~cabelo))[0]
    if not len(alvo):
        return pos_frac, uv, idx
    # texel de pele limpa: cor perto do tom do rosto, longe de emenda
    dist = np.abs(arr - np.array([233.0, 172.0, 132.0])).sum(2)
    sy, sx = np.unravel_index(np.argmin(dist), dist.shape)
    uv_pele = np.array([(sx + 0.5) / w, (sy + 0.5) / h])
    pos2 = [pos_frac]
    uv2 = [uv]
    tri2 = tri.copy()
    base = len(pos_frac)
    for k, t in enumerate(alvo):
        pos2.append(pos_frac[tri[t]])
        uv2.append(np.tile(uv_pele, (3, 1)))
        tri2[t] = base + 3 * k + np.arange(3)
    print(f"rosto tripo: {len(alvo)} triângulos finos com UV corrigido p/ pele")
    return np.vstack(pos2), np.vstack(uv2), tri2.ravel()


def limpar_rosto_tripo(pos_frac, uv, idx, img):
    """Resíduos do rosto do Tripo (15/12/2026): triângulo/linha escuros no
    pescoço e queixo dela, risco azul-esverdeado na testa dele, linhas de
    mandíbula e respingos nas bochechas. Limpeza pontual: só texel da pele
    da frente do rosto/pescoço que destoa muito da referência local da
    própria pele (escuro demais ou azul-esverdeado) é repintado por
    inpainting a partir da pele boa vizinha. Olhos, sobrancelhas, boca,
    cabelo, faixa e orelhas são protegidos; sardas/rubor ficam (o limiar é
    alto). Nada de suavizar o rosto inteiro."""
    from PIL import ImageFilter
    px = np.array(img).astype(float)
    lado = px.shape[0]
    pos_texel, cob = _rasterizar_posicao(pos_frac, uv, idx, lado)
    x = np.nan_to_num(pos_texel[:, :, 0]); y = np.nan_to_num(pos_texel[:, :, 1]); z = np.nan_to_num(pos_texel[:, :, 2])
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    lum = px @ np.array([0.299, 0.587, 0.114])
    zona = cob & (z > 0.028) & (y < 0.925) & (np.abs(x) < 0.118) & ((y > 0.665) | ((y > 0.632) & (np.abs(x) < 0.066)))
    olhos = ((np.abs(x) - 0.062) / 0.044) ** 2 + ((y - 0.832) / 0.031) ** 2 < 1
    sobrancelhas = (y > 0.862) & (y < 0.902) & (np.abs(x) > 0.014) & (np.abs(x) < 0.112)
    boca = (np.abs(x) < 0.058) & (y > 0.718) & (y < 0.795)
    cabelo = ((y > 0.872) & (lum < 100) & (r > g)) | ((np.abs(x) > 0.082) & (y > 0.83) & (lum < 95))
    orelhas = np.abs(x) > 0.098
    protege = olhos | sobrancelhas | boca | cabelo | orelhas
    # pele boa de referência (frente do rosto/pescoço, cor de pele)
    boa = zona & ~protege & (r > g + 8) & (g > b - 8) & (lum > 82)
    if boa.sum() < 200:
        print("rosto tripo: pele de referência insuficiente, nada feito")
        return img
    ref = _preencher_fundo(px, boa)
    ref_lum = ref @ np.array([0.299, 0.587, 0.114])
    escuro = zona & ~protege & (lum < ref_lum - 34) & (lum < 155)
    # risco azul-esverdeado pode cair na zona da sobrancelha: cor manda
    azul = zona & ~olhos & ~boca & ~cabelo & (((g > r + 6) & (g >= b - 12)) | (b > r + 12))
    cand = escuro | azul
    # dilata 1 texel p/ pegar a borda do resíduo, sem sair da zona
    dil = cand.copy()
    dil[1:, :] |= cand[:-1, :]; dil[:-1, :] |= cand[1:, :]
    dil[:, 1:] |= cand[:, :-1]; dil[:, :-1] |= cand[:, 1:]
    cand = dil & zona & ~olhos & ~boca & ~cabelo
    # referência final sem os candidatos (não herda o resíduo)
    ref = _preencher_fundo(px, boa & ~cand)
    alfa = np.where(cand, 0.94, 0.0)
    alfa = np.array(Image.fromarray((alfa * 255).astype(np.uint8))
                    .filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
    alfa = np.where(cand, np.maximum(alfa, 0.85), alfa * 0.35)
    px = px * (1 - alfa[..., None]) + ref * alfa[..., None]
    # mancha vermelha do nariz dele: suaviza só o excesso sobre a referência
    r, g = px[:, :, 0], px[:, :, 1]
    nariz = zona & ~protege & (np.abs(x) < 0.036) & (y > 0.775) & (y < 0.838)
    excesso = np.clip((r - g) - (ref[:, :, 0] - ref[:, :, 1]) - 26, 0, 70)
    px[:, :, 0] -= np.where(nariz, excesso * 0.55, 0)
    px[:, :, 1] += np.where(nariz, excesso * 0.18, 0)
    print(f"rosto tripo: {int(cand.sum())} texels de resíduo repintados "
          f"(escuros {int(escuro.sum())}, azul-esverdeados {int(azul.sum())}) em {lado}px")
    return Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))


def ajustar_textura_nativa(pos_frac, uv, idx, img):
    """Fidelidade p/ modelo de textura NATIVA (TRELLIS, aprovado 12/12/2026).

    Diferente da textura projetada, aqui não há riscos/emendas a limpar:
    o atlas já volta inteiro. O passe só aproxima da print-conceito sem
    lavar: levanta o sombreamento assado (gamma + saturação), aquece o
    cabelo/colete/botas quase pretos para o castanho da print, suaviza o
    rubor forte, reforça faixa vinho e bordado dourado e devolve vida aos
    olhos (íris castanha + brilho). Regiões por posição 3D rasterizada +
    cor, como nas máscaras; nada de repintura agressiva.
    """
    px = np.array(img).astype(float)
    lado = px.shape[0]
    pos_texel, cob = _rasterizar_posicao(pos_frac, uv, idx, lado)
    print(f"textura nativa: cobertura do atlas {cob.mean():.1%} em {lado}px")
    x = np.nan_to_num(pos_texel[:, :, 0]); y = np.nan_to_num(pos_texel[:, :, 1]); z = np.nan_to_num(pos_texel[:, :, 2])
    # 1) levanta o sombreamento assado + saturação leve (cores da print)
    px = 255.0 * np.power(np.clip(px / 255.0, 0, 1), 0.80) * 1.03
    lum = (0.299 * px[:, :, 0] + 0.587 * px[:, :, 1] + 0.114 * px[:, :, 2])[..., None]
    px = np.clip(lum + (px - lum) * 1.14, 0, 255)
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    soma = np.maximum(r + g + b, 1); rn, gn, bn = r / soma, g / soma, b / soma
    lum2 = 0.299 * r + 0.587 * g + 0.114 * b
    sat = (px.max(2) - px.min(2)) / np.maximum(px.max(2), 1)
    def misturar(mascara, alvo, forca):
        nonlocal px
        m = (mascara & cob)[..., None] * forca
        px = px * (1 - m) + np.array(alvo, float) * m
    # 2) cabelo quase preto -> castanho quente da print (preserva mechas)
    cab = (lum2 < 78) & (y > 0.52) & ~((z > 0.045) & (y > 0.70) & (y < 0.92) & (np.abs(x) < 0.105))
    escala = np.clip((lum2 + 26) / 78, 0.55, 1.25)
    alvo_cab = np.stack([86 * escala, 54 * escala, 38 * escala], 2)
    m = (cab & cob)[..., None] * 0.72
    px = px * (1 - m) + alvo_cab * m
    # 3) colete/bolsa/botas escuros -> couro quente mais claro
    couro = (lum2 < 92) & (y < 0.72) & (rn > 0.32) & (bn < 0.34)
    escala = np.clip((lum2 + 34) / 92, 0.6, 1.3)
    alvo_couro = np.stack([128 * escala, 88 * escala, 58 * escala], 2)
    m = (couro & cob)[..., None] * 0.62
    px = px * (1 - m) + alvo_couro * m
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    soma = np.maximum(r + g + b, 1); rn, gn, bn = r / soma, g / soma, b / soma
    lum2 = 0.299 * r + 0.587 * g + 0.114 * b
    sat = (px.max(2) - px.min(2)) / np.maximum(px.max(2), 1)
    # 4) rubor: tira o excesso de vermelho das bochechas (print é suave)
    bochecha = (z > 0.03) & (y > 0.74) & (y < 0.86) & (np.abs(x) > 0.025) & (np.abs(x) < 0.115) & cob
    excesso = np.clip(r - g - 26, 0, 90)
    px[:, :, 0] -= np.where(bochecha, excesso * 0.55, 0)
    px[:, :, 1] += np.where(bochecha, excesso * 0.16, 0)
    # 5) faixa vinho: reforça onde já é vinho e alarga o arco sobre o cabelo
    faixa = (y > 0.83) & (r > g * 1.55) & (r > b * 1.7) & (lum2 > 36)
    misturar(faixa, (122, 34, 44), 0.5)
    # alarga só colado no vinho existente (vizinhança no atlas), sem pintar cabelo/testa
    arco = faixa.copy()
    for _ in range(3):
        d = arco.copy()
        d[1:, :] |= arco[:-1, :]; d[:-1, :] |= arco[1:, :]
        d[:, 1:] |= arco[:, :-1]; d[:, :-1] |= arco[:, 1:]
        arco = d
    arco &= (y > 0.86) & (lum2 < 130) & (r > g * 1.25)
    misturar(arco & ~faixa, (128, 38, 48), 0.45)
    # 6) bordado dourado mais vivo (barra/gola/mangas)
    dour = ((rn > 0.36) & (gn > 0.26) & (bn < 0.28) & (lum2 > 58) & (y < 0.71)
            & (((y < 0.32) & (np.abs(x) < 0.11)) | (np.abs(x) > 0.10) | ((y > 0.54) & (np.abs(x) < 0.08))))
    misturar(dour, (196, 142, 66), 0.38)
    # sobrancelhas: castanho escuro (o TRELLIS deixou avermelhadas/preocupadas)
    sobr = (z > 0.04) & (y > 0.882) & (y < 0.928) & (np.abs(x) > 0.018) & (np.abs(x) < 0.108) & (lum2 < 135) & (r > g)
    misturar(sobr, (58, 36, 24), 0.5)
    # 7) olhos vivos: íris castanha no anel, pupila funda, brilho pontual
    for lado_x in (-1, 1):
        dx = (x - lado_x * OLHO[0]) / 0.021; dy = (y - OLHO[1]) / 0.019
        d2 = dx * dx + dy * dy
        frente = (z > 0.05) & cob
        # íris clara/cinzentas (Feminina A) também viram castanho quente
        misturar(frente & (d2 < 1.0) & (d2 > 0.10) & (lum2 < 175), (105, 58, 28), 0.65)
        misturar(frente & (d2 <= 0.10), (26, 16, 12), 0.6)
        bx = (x - (lado_x * OLHO[0] - 0.006)) / 0.0035; by = (y - (OLHO[1] + 0.006)) / 0.0035
        misturar(frente & (bx * bx + by * by < 1.0), (255, 250, 240), 0.7)
    # sombra tipo "barbinha" sob a boca/queixo (Masculino B) -> pele suave
    queixo = (z > 0.015) & (y > 0.69) & (y < 0.75) & (np.abs(x) < 0.055) & (lum2 < 132) & cob
    misturar(queixo, (192, 142, 106), 0.58)
    # fundo do atlas: preenche para o mipmap não puxar preto na emenda
    px = _preencher_fundo(np.clip(px, 0, 255), cob)
    return Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))


def escrever_glb(saida, pos, uv, nor, juntas, pesos_, idx, jpeg, altura, nome, deltas=None):
    binario = bytearray()
    views, acessores = [], []

    def add(dados, tipo, comp, normalized=False, alvo=None):
        while len(binario) % 4:
            binario.append(0)
        ini = len(binario)
        binario.extend(dados)
        views.append({"buffer": 0, "byteOffset": ini, "byteLength": len(dados), **({"target": alvo} if alvo else {})})
        arr = np.frombuffer(dados, dtype={5126: "f4", 5125: "u4", 5123: "u2", 5121: "u1", 5120: "i1"}[comp])
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[tipo]
        acc = {"bufferView": len(views) - 1, "componentType": comp, "count": len(arr) // n, "type": tipo}
        if normalized:
            acc["normalized"] = True
        acessores.append(acc)
        return len(acessores) - 1

    a_pos = add(pos.astype("<f4").tobytes(), "VEC3", 5126, alvo=34962)
    acessores[a_pos]["min"] = pos.min(0).tolist()
    acessores[a_pos]["max"] = pos.max(0).tolist()
    a_nor = add(np.round(np.clip(nor, -1, 1) * 127).astype("i1").tobytes(), "VEC3", 5120, normalized=True, alvo=34962)
    a_uv = add(np.round(np.clip(uv, 0, 1) * 65535).astype("<u2").tobytes(), "VEC2", 5123, normalized=True, alvo=34962)
    a_jun = add(juntas.astype("u1").tobytes(), "VEC4", 5121, alvo=34962)
    a_pes = add(np.round(pesos_ * 255).astype("u1").tobytes(), "VEC4", 5121, normalized=True, alvo=34962)
    a_idx = add(idx.astype("<u2").tobytes(), "SCALAR", 5123, alvo=34963)
    a_img_view = len(views)
    while len(binario) % 4:
        binario.append(0)
    ini = len(binario)
    binario.extend(jpeg)
    views.append({"buffer": 0, "byteOffset": ini, "byteLength": len(jpeg)})


    # morph targets esparsos de expressão (só vértices do rosto têm delta)
    alvos = []
    if deltas:
        for nome_morph in MORPHS:
            d = deltas[nome_morph]
            nz = np.where(np.linalg.norm(d, axis=1) > 1e-5)[0]
            a_idx_m = add(nz.astype("<u4").tobytes(), "SCALAR", 5125)
            a_val_m = add(d[nz].astype("<f4").tobytes(), "VEC3", 5126)
            acessores.append({
                "componentType": 5126, "count": len(pos), "type": "VEC3",
                "min": d.min(0).tolist(), "max": d.max(0).tolist(),
                "sparse": {"count": int(len(nz)),
                           "indices": {"bufferView": acessores[a_idx_m]["bufferView"], "componentType": 5125},
                           "values": {"bufferView": acessores[a_val_m]["bufferView"]}},
            })
            # os acessores auxiliares do sparse não entram como acessores próprios
            acessores.pop(a_val_m)
            acessores.pop(a_idx_m)
            alvos.append({"POSITION": len(acessores) - 1})

    # nós: 0 = malha, 1.. = ossos na ordem de OSSOS, último = marcador cranio
    indice_osso = {nome: 1 + i for i, nome in enumerate(NOMES)}
    nos = [{"name": nome, "mesh": 0, "skin": 0}]
    for nome_osso, pai, frac in OSSOS:
        p = POS[nome_osso] * altura
        local = p - (POS[pai] * altura if pai else 0)
        no = {"name": nome_osso, "translation": local.tolist()}
        filhos = [indice_osso[o[0]] for o in OSSOS if o[1] == nome_osso]
        if nome_osso == "cabeca":
            filhos.append(1 + len(OSSOS))  # cranio
        if filhos:
            no["children"] = filhos
        nos.append(no)
    # marcador do centro da cabeça (enquadramento de retrato/rosto do HUD)
    cranio = (np.array([0, 0.845, 0.0]) - POS["cabeca"]) * altura
    nos.append({"name": "cranio", "translation": cranio.tolist()})

    ibm = []
    for nome_osso in NOMES:
        p = POS[nome_osso] * altura
        m = np.eye(4)
        m[:3, 3] = -p
        ibm.append(m.T.ravel())  # column-major
    a_ibm = add(np.array(ibm, dtype="<f4").tobytes(), "MAT4", 5126)

    anims = []
    for nome_clipe, rotacoes, translacoes in animacoes(altura):
        samplers, channels = [], []
        for osso, chaves in rotacoes.items():
            tempos = np.array([c[0] for c in chaves], dtype="<f4")
            quats = np.array([quat_euler(*c[1]) for c in chaves], dtype="<f4")
            a_t = add(tempos.tobytes(), "SCALAR", 5126)
            acessores[a_t]["min"] = [float(tempos.min())]
            acessores[a_t]["max"] = [float(tempos.max())]
            a_q = add(quats.tobytes(), "VEC4", 5126)
            samplers.append({"input": a_t, "output": a_q, "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": indice_osso[osso], "path": "rotation"}})
        for osso, chaves in translacoes.items():
            base = (POS[osso] - (POS[dict((o[0], o[1]) for o in OSSOS)[osso]] if dict((o[0], o[1]) for o in OSSOS)[osso] else 0)) * altura
            tempos = np.array([c[0] for c in chaves], dtype="<f4")
            vals = np.array([[base[0], base[1] + c[1], base[2]] for c in chaves], dtype="<f4")
            a_t = add(tempos.tobytes(), "SCALAR", 5126)
            acessores[a_t]["min"] = [float(tempos.min())]
            acessores[a_t]["max"] = [float(tempos.max())]
            a_v = add(vals.tobytes(), "VEC3", 5126)
            samplers.append({"input": a_t, "output": a_v, "interpolation": "LINEAR"})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": indice_osso[osso], "path": "translation"}})
        anims.append({"name": nome_clipe, "samplers": samplers, "channels": channels})

    gltf = {
        "asset": {"version": "2.0", "generator": "bible-quest tools/personagem/gerado/riggar.py"},
        "scene": 0,
        "scenes": [{"nodes": [0, indice_osso["quadril"]], "extras": {"estilo": "gerado-print", "rig": "gerado-v1"}}],
        "nodes": nos,
        "meshes": [{"name": nome, "primitives": [{"attributes": {"POSITION": a_pos, "NORMAL": a_nor, "TEXCOORD_0": a_uv, "JOINTS_0": a_jun, "WEIGHTS_0": a_pes}, "indices": a_idx, "material": 0, **({"targets": alvos} if alvos else {})}], **({"weights": [0.0] * len(alvos), "extras": {"targetNames": MORPHS}} if alvos else {})}],
        "skins": [{"name": "esqueleto", "joints": [indice_osso[n] for n in NOMES], "inverseBindMatrices": a_ibm, "skeleton": indice_osso["quadril"]}],
        "materials": [{"name": "gerado", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "roughnessFactor": 0.85, "metallicFactor": 0.0}, "doubleSided": True}],
        "textures": [{"source": 0, "sampler": 0}],
        # clamp (33071), não repeat: UV mora em [0,1] e a borda oposta
        # do atlas não pode vazar no bilinear/mipmap
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": a_img_view, "mimeType": "image/jpeg", "name": "textura-gerada"}],
        "animations": anims,
        "accessors": acessores,
        "bufferViews": views,
        "buffers": [{"byteLength": len(binario)}],
    }
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    binario += b"\0" * ((4 - len(binario) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(saida, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(binario), 0x004E4942))
        f.write(binario)
    return total


def cortar_membrana(pos, idx, juntas, pesos_, altura):
    """Malha fundida: triângulos entre braço (peso alto) e túnica (peso
    baixo) esticam como fio/lâmina no aceno. Cortar esses triângulos abre
    uma fenda de roupa na lateral — invisível no repouso, sem fio no gesto."""
    bracos = [NOMES.index(n) for n in ("ombro-e", "cotovelo-e", "punho-e",
                                       "ombro-d", "cotovelo-d", "punho-d")]
    peso_braco = np.where(np.isin(juntas, bracos), pesos_, 0).sum(1)
    tri = idx.reshape(-1, 3)
    cen = pos[tri].mean(1) / altura
    faixa = peso_braco[tri].max(1) - peso_braco[tri].min(1)
    cortar = ((faixa > 0.55) & (np.abs(cen[:, 0]) > 0.105)
              & (cen[:, 1] > 0.27) & (cen[:, 1] < 0.62) & (np.abs(cen[:, 2]) < 0.10))
    if cortar.any():
        print(f"membrana braço↔túnica: {int(cortar.sum())} triângulos cortados")
    return tri[~cortar].ravel()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("entrada")
    ap.add_argument("saida")
    ap.add_argument("--leve", action="store_true", help="textura 512 + decimação ~metade")
    ap.add_argument("--altura", type=float, default=1.70)
    ap.add_argument("--nome", default="personagem-gerado")
    ap.add_argument("--celula", type=float, default=0.024, help="célula de decimação da leve (m)")
    ap.add_argument("--suavizar", type=int, default=8, help="voltas de Taubin anti-dobra (0 desliga)")
    ap.add_argument("--nativo", action="store_true",
                    help="modelo de textura nativa (TRELLIS): ajuste de fidelidade em vez da limpeza da projetada")
    ap.add_argument("--textura-intacta", action="store_true",
                    help="textura nativa já fiel (Tripo): pesos do modo nativo, sem ajuste de cor")
    ap.add_argument("--referencia", default=None,
                    help="imagem-conceito limpa (frente, fundo branco) p/ repintura v2")
    ap.add_argument("--sem-limpeza-rosto", action="store_true",
                    help="não repintar resíduos do rosto no modo Tripo "
                         "(a limpeza lavou o olho/sobrancelha do masculino 17/12/2026)")
    ap.add_argument("--sem-girar", action="store_true",
                    help="não girar 180°: a entrada já está de frente para +Z "
                         "(detecção pela ponta das botas errou)")
    ap.add_argument("--textura", type=int, default=None,
                    help="lado final da textura JPEG (padrão: 1024 alta, 512 leve); "
                         "no modo Tripo a limpeza do rosto roda já nesse tamanho")
    args = ap.parse_args()

    pos, uv, idx, img = ler_glb(args.entrada)
    print(f"entrada: {len(pos)} vértices, {len(idx)//3} triângulos, textura {img.size if img else None}")
    pos = normalizar(pos, args.altura, sem_girar=args.sem_girar)
    pos = suavizar_malha(pos, idx, args.suavizar)
    if args.textura_intacta:
        # textura do Tripo já vem fiel (o ajuste do TRELLIS manchava o
        # rosto); só a limpeza pontual dos resíduos do rosto/pescoço.
        # Com --textura, reduz antes da limpeza: ela roda na resolução
        # final (mesma que a versão publicada usava na fonte) e não
        # precisa rasterizar o atlas 4096 do Tripo.
        if args.textura and img.size[0] != args.textura:
            img = img.resize((args.textura, args.textura), Image.LANCZOS)
        if not args.sem_limpeza_rosto:
            img = limpar_rosto_tripo(pos / args.altura, uv, idx, img)
    elif args.nativo:
        img = ajustar_textura_nativa(pos / args.altura, uv, idx, img)
    else:
        img = limpar_textura(pos / args.altura, uv, idx, img, args.referencia)
    nor = normais(pos, idx)
    juntas, pesos_ = pesos(pos / args.altura, uv, img, idx, nativo=args.nativo or args.textura_intacta, tripo=args.textura_intacta)
    if args.leve:
        # célula em metros; 0,024 mira ~metade dos triângulos neste modelo
        pos, uv, nor, juntas, pesos_, idx = decimar(pos, uv, nor, juntas, pesos_, idx, args.celula)
        print(f"leve decimado: {len(pos)} vértices, {len(idx)//3} triângulos")
    lado = args.textura or (512 if args.leve else 1024)
    if img.size[0] != lado:
        img = img.resize((lado, lado), Image.LANCZOS)
    buf = io.BytesIO()
    # 4:4:4 (sem subamostragem de croma): o halo escuro das emendas
    # do atlas não sangra para dentro das cartas
    img.save(buf, "JPEG", quality=88 if args.leve else 92, optimize=True, subsampling=0)
    jpeg = buf.getvalue()
    deltas = {k: v * args.altura for k, v in morphs(pos / args.altura).items()}
    total = escrever_glb(args.saida, pos, uv, nor, juntas, pesos_, idx, jpeg, args.altura, args.nome, deltas)
    print(f"saída: {args.saida} ({total} bytes, textura JPEG {lado}px {len(jpeg)} bytes, "
          f"{len(idx)//3} triângulos, {len(NOMES)} ossos, clipes Idle/Aceno/Comemoracao/Caminhada/Reacao)")


if __name__ == "__main__":
    main()
