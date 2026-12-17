#!/usr/bin/env python3
"""
Cajado rígido do masculino Tripo (15/12/2026).

O cajado é fundido na malha de peça única e o skinning por regiões
dividia os vértices dele entre quadril/cabeça/braço (medido: quadril
28%, cotovelo-d 20%, cabeça 18%, ombro-d 14% em x<-0,28) — qualquer
gesto entortava/esticava o cajado, o "cajado bugado" que o Matheus viu.

Este passe (pós-processo sobre o GLB já rigado, alta e leve) transfere
os vértices do cajado — cor de madeira na textura + perto do eixo do
cajado medido no modelo — para 100% do osso "quadril", que no Idle só
sobe/desce milímetros: o cajado fica plantado e rígido, sem deformar.
A borda da máscara é suavizada pela vizinhança da malha para não rasgar
na mão que segura. Junto, o runtime (src/character3d/gerado.ts) não
toca mais aceno/comemoração/caminhada/reação — só o Idle leve — então
nem a manga nem o cajado são puxados por gesto.

Uso: python3 cajado_rigido.py ENTRADA.glb [SAIDA.glb]
Sem SAIDA, regrava no lugar. Idempotente.
"""

import io
import json
import struct
import sys

import numpy as np
from PIL import Image

# Eixo do cajado medido no masculino Tripo de 17/12/2026 (metros, altura
# 1,70): base perto do pé direito, topo à frente, levemente inclinado.
EIXO_A = np.array([-0.250, 0.0, 0.100])
EIXO_B = np.array([-0.360, 1.35, 0.200])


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
    idx, _, _ = acessor(prim["indices"])
    idx = idx.ravel().astype(np.int64)
    juntas, _, juntas_ini = acessor(prim["attributes"]["JOINTS_0"])
    pesos_raw, pesos_acc, pesos_ini = acessor(prim["attributes"]["WEIGHTS_0"])
    escala = 255.0 if pesos_acc.get("normalized") else 1.0
    pesos = pesos_raw.astype(float) / escala

    # cor por vértice (textura base)
    tex = gltf["materials"][prim["material"]]["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    src = gltf["textures"][tex]["source"]
    bv = gltf["bufferViews"][gltf["images"][src]["bufferView"]]
    ini = bv.get("byteOffset", 0)
    img = np.array(Image.open(io.BytesIO(buf[ini:ini + bv["byteLength"]])).convert("RGB")).astype(int)
    u = np.clip((uv[:, 0] * (img.shape[1] - 1)).astype(int), 0, img.shape[1] - 1)
    v = np.clip((uv[:, 1] * (img.shape[0] - 1)).astype(int), 0, img.shape[0] - 1)
    cor = img[v, u]
    # madeira marrom do cajado (bolsa/botas são couro mais escuro e ficam
    # longe do eixo; cabelo fica acima/longe)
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
    # suaviza pela vizinhança: transição gradual na mão/manga, sem rasgo
    tri = idx.reshape(-1, 3)
    arestas = np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    arestas = np.vstack([arestas, arestas[:, ::-1]])
    grau = np.bincount(arestas[:, 0], minlength=len(mascara)).astype(float)
    grau[grau == 0] = 1
    for _ in range(2):
        soma = np.bincount(arestas[:, 0], weights=mascara[arestas[:, 1]], minlength=len(mascara))
        mascara = 0.55 * mascara + 0.45 * (soma / grau)
    mascara = suave(mascara, 0.18, 0.62)

    nomes = [gltf["nodes"][j]["name"] for j in gltf["skins"][0]["joints"]]
    quadril = nomes.index("quadril")
    # pesos completos por osso, transfere a máscara para o quadril
    completo = np.zeros((len(pos), len(nomes)))
    linhas = np.arange(len(pos))
    for k in range(4):
        np.add.at(completo, (linhas, juntas[:, k].astype(int)), pesos[:, k])
    antes = completo[mascara > 0.5].sum(0)
    completo *= (1 - mascara)[:, None]
    completo[:, quadril] += mascara
    depois = completo[mascara > 0.5].sum(0)

    ordem = np.argsort(-completo, axis=1)[:, :4]
    w4 = np.take_along_axis(completo, ordem, axis=1)
    w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-9)

    dados[buf_ini + juntas_ini:buf_ini + juntas_ini + ordem.size] = ordem.astype(np.uint8).tobytes()
    if escala == 255.0:
        dados[buf_ini + pesos_ini:buf_ini + pesos_ini + w4.size] = np.round(w4 * 255).astype(np.uint8).tobytes()
    else:
        dados[buf_ini + pesos_ini:buf_ini + pesos_ini + w4.size * 4] = w4.astype(np.float32).tobytes()
    open(saida, "wb").write(dados)

    nucleo = int((mascara > 0.5).sum())
    print(f"{entrada}: {nucleo} vértices do cajado (>0,5), {int((mascara > 0.05).sum())} com alguma transferência")
    for rotulo, tot in (("antes", antes), ("depois", depois)):
        top = [(nomes[i], round(float(tot[i] / tot.sum()), 3)) for i in np.argsort(-tot)[:4] if tot[i] > 0]
        print(f"  pesos do cajado {rotulo}: {top}")


if __name__ == "__main__":
    main()
