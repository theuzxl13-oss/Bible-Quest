#!/usr/bin/env python3
"""
Remove o cajado fundido do masculino Tripo novo (17/12/2026).

Decisão de Matheus: tirar o cajado de vez (ele ficava no ar, sozinho,
longe da mão). O cajado é uma peça separada fundida na malha única;
este passe degenera (índices repetidos = triângulo invisível) todos os
triângulos do cajado — mesma máscara de madeira/eixo de cajado_rigido.py
— sem tocar nos vértices da mão/roupa: não abre buraco nem deforma.

Uso: python3 remover_cajado.py ENTRADA.glb [SAIDA.glb]
Sem SAIDA, regrava no lugar. Idempotente.
"""

import io
import json
import struct
import sys

import numpy as np
from PIL import Image

# Eixo do cajado medido no masculino Tripo de 17/12/2026 (metros).
EIXO_A = np.array([-0.250, 0.0, 0.100])
EIXO_B = np.array([-0.360, 1.35, 0.200])
LIMIAR = 0.08  # triângulo com algum vértice acima disto é do cajado


def suave(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def main():
    entrada = sys.argv[1]
    saida = sys.argv[2] if len(sys.argv) > 2 else entrada
    dados = bytearray(open(entrada, "rb").read())
    ln = struct.unpack("<I", dados[12:16])[0]
    gltf = json.loads(bytes(dados[20:20 + ln]))
    off = 20 + ln
    bln = struct.unpack("<I", dados[off:off + 4])[0]
    buf_ini = off + 8
    buf = bytes(dados[buf_ini:buf_ini + bln])

    def acessor(i):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        dt = {5126: "f4", 5125: "u4", 5123: "u2", 5121: "u1", 5120: "i1"}[a["componentType"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        ini = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        arr = np.frombuffer(buf, dtype=dt, count=a["count"] * n, offset=ini).reshape(-1, n).copy()
        return arr, a, ini

    prim = gltf["meshes"][0]["primitives"][0]
    pos, _, _ = acessor(prim["attributes"]["POSITION"])
    pos = pos.astype(float)
    uv, uv_acc, _ = acessor(prim["attributes"]["TEXCOORD_0"])
    uv = uv.astype(float) / (65535 if uv_acc.get("normalized") else 1)
    idx, idx_acc, idx_ini = acessor(prim["indices"])
    idx = idx.ravel().astype(np.int64)

    tex = gltf["materials"][prim["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    src = gltf["textures"][tex]["source"]
    bv = gltf["bufferViews"][gltf["images"][src]["bufferView"]]
    ini = bv.get("byteOffset", 0)
    img = np.array(Image.open(io.BytesIO(buf[ini:ini + bv["byteLength"]])).convert("RGB")).astype(int)
    u = np.clip((uv[:, 0] * (img.shape[1] - 1)).astype(int), 0, img.shape[1] - 1)
    v = np.clip((uv[:, 1] * (img.shape[0] - 1)).astype(int), 0, img.shape[0] - 1)
    cor = img[v, u]
    madeira = (
        suave(cor[:, 0], 48, 70) * (1 - suave(cor[:, 0], 175, 200))
        * suave(cor[:, 0] - cor[:, 1], 10, 22)
        * suave(cor[:, 1] - cor[:, 2], 0, 10)
        * (1 - suave(cor[:, 2], 105, 130))
    )

    ab = EIXO_B - EIXO_A
    t = np.clip(((pos - EIXO_A) @ ab) / (ab @ ab), 0, 1)
    dist = np.linalg.norm(pos - (EIXO_A + t[:, None] * ab), axis=1)
    mascara = (
        madeira
        * (1 - suave(dist, 0.030, 0.055))
        * suave(-pos[:, 0], 0.225, 0.255)
        * (1 - suave(pos[:, 1], 1.40, 1.46))
    )
    tri = idx.reshape(-1, 3)
    arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    arestas = np.vstack([arestas, arestas[:, ::-1]])
    grau = np.bincount(arestas[:, 0], minlength=len(mascara)).astype(float)
    grau[grau == 0] = 1
    for _ in range(2):
        soma = np.bincount(arestas[:, 0], weights=mascara[arestas[:, 1]], minlength=len(mascara))
        mascara = 0.55 * mascara + 0.45 * (soma / grau)
    mascara = suave(mascara, 0.18, 0.62)

    # + tubo geométrico em volta do eixo: pega as lascas escuras da borda
    # que a cor não marca (mão/manga/bolsa ficam a >0,08 do eixo)
    centro = pos[tri].mean(axis=1)
    tc = np.clip(((centro - EIXO_A) @ ab) / (ab @ ab), 0, 1)
    dist_c = np.linalg.norm(centro - (EIXO_A + tc[:, None] * ab), axis=1)
    do_cajado = (mascara[tri].max(axis=1) > LIMIAR) | (
        (dist_c < 0.07) & (centro[:, 0] < -0.22) & (centro[:, 1] < 1.40)
    )
    novo = tri.copy()
    novo[do_cajado] = 0  # degenerado: invisível, sem buraco na malha do corpo
    dt = {5125: np.uint32, 5123: np.uint16}[idx_acc["componentType"]]
    dados[buf_ini + idx_ini:buf_ini + idx_ini + novo.size * np.dtype(dt).itemsize] = novo.astype(dt).tobytes()
    open(saida, "wb").write(dados)
    print(f"{entrada}: {int(do_cajado.sum())} triângulos do cajado removidos de {len(tri)}")


if __name__ == "__main__":
    main()
