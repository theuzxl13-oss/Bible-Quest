#!/usr/bin/env python3
"""
Máscaras de região para recolorização do modelo gerado (personalização).

Uso:
  python3 mascaras.py <gerado-corpo[-leve].glb> <saida-mascara.png> <feminino|masculino>

O modelo gerado é peça única; para pele/cabelo/túnica/colete/cinto/botas/
bolsa mudarem de cor sem cair no procedural, o runtime (character3d/
gerado.ts) repinta a textura usando esta máscara. Cada texel guarda:
  R = id da região × 28 (0 nada, 1 pele, 2 túnica, 3 cabelo, 4 faixa/cinto,
      5 botas, 6 colete/manto, 7 barra/bordado, 8 faixa da cabeça, 9 bolsa)
  G = 255 (peso; reservado)
  B = fase das listras da túnica (só região 2; senão 0)
  A = 255

Classificação por texel: posição 3D interpolada no UV (rasterização dos
triângulos) + cor da textura, com dilatação para o fundo do atlas (a
recolorização acompanha o padding anti-emenda do riggar.py). Imprime a
mediana e o percentil 65 de luminância de cada região — constantes que o
runtime usa como referência de sombreamento (MEDIANAS em gerado.ts);
regenerar a máscara pede conferir esses números.
Só numpy + Pillow, como o riggar.py.
"""

import struct
import json
import sys

import numpy as np
from PIL import Image


def ler_glb(caminho):
    dados = open(caminho, "rb").read()
    ln = struct.unpack("<I", dados[12:16])[0]
    gltf = json.loads(dados[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack("<I", dados[off:off + 4])[0]
    buf = dados[off + 8:off + 8 + bln]

    def acessor(i):
        a = gltf["accessors"][i]
        bv = gltf["bufferViews"][a["bufferView"]]
        dt = {5126: "f4", 5125: "u4", 5123: "u2", 5121: "u1"}[a["componentType"]]
        n = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        ini = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        v = np.frombuffer(buf, dtype=dt, count=a["count"] * n, offset=ini).reshape(-1, n).copy()
        if a.get("normalized"):
            v = v.astype(float) / np.iinfo(dt).max
        return v

    prim = gltf["meshes"][0]["primitives"][0]
    pos = acessor(prim["attributes"]["POSITION"]).astype(float)
    uv = acessor(prim["attributes"]["TEXCOORD_0"]).astype(float)
    idx = acessor(prim["indices"]).ravel().astype(np.int64)
    bv = gltf["bufferViews"][gltf["images"][0]["bufferView"]]
    ini = bv.get("byteOffset", 0)
    import io
    img = Image.open(io.BytesIO(buf[ini:ini + bv["byteLength"]])).convert("RGB")
    return pos, uv, idx, img


def rasterizar(pos, uv, idx, lado):
    """Posição 3D (frações da altura) por texel, via rasterização UV."""
    f = (pos / 1.7).astype(np.float32)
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
        dentro = (w0 >= -0.02) & (w1 >= -0.02) & (1 - w0 - w1 >= -0.02)
        if not dentro.any():
            continue
        val = w0[..., None] * f[t[0]] + w1[..., None] * f[t[1]] + (1 - w0 - w1)[..., None] * f[t[2]]
        sub = px[y0:y1 + 1, x0:x1 + 1]
        sub[dentro] = val[dentro]
    return px


def dilatar(px, cor, voltas=6):
    """Dilata posição/cor para o fundo do atlas. Com voltas=None preenche
    o atlas inteiro: a repintura de cor passa a valer também no padding,
    e o mipmap não puxa a cor original na borda da carta (risco na emenda
    quando a cor muda). As medianas continuam medidas só na dilatação
    curta, para não enviesar a referência de sombreamento."""
    cob = ~np.isnan(px[:, :, 0])
    limite = voltas if voltas is not None else 600
    for _ in range(limite):
        if cob.all():
            break
        novo = np.zeros_like(cob)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            viz = np.roll(cob, (dy, dx), (0, 1))
            falta = viz & ~cob & ~novo
            if falta.any():
                px[falta] = np.roll(px, (dy, dx), (0, 1))[falta]
                cor[falta] = np.roll(cor, (dy, dx), (0, 1))[falta]
                novo |= falta
        cob |= novo
    return cob


def classificar(corpo, px, cor, cob):
    x, y, z = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    r, g, b = cor[:, :, 0], cor[:, :, 1], cor[:, :, 2]
    soma = np.maximum(r + g + b, 1)
    rn, gn, bn = r / soma, g / soma, b / soma
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    mx = cor.max(2)
    sat = (mx - cor.min(2)) / np.maximum(mx, 1)
    reg = np.zeros(x.shape, dtype=np.uint8)
    # túnica: lilás (feminino) / azul-petróleo (masculino). Limiares largos:
    # a textura embelezada de 14/12/2026 é mais saturada/escura que a
    # limpa anterior e os limiares antigos deixavam manchas lilás sem
    # repintar quando a túnica mudava de cor (print do Matheus, 14/12)
    if corpo == "feminino":
        tun = (bn > 0.265) & (b >= g - 14) & (y < 0.705) & (lum > 20)
    else:
        tun = (gn > 0.315) & (rn < 0.36) & (y < 0.705) & (lum > 18)
    reg[tun] = 2
    # bordado/barra dourados (barra, mangas, gola)
    dour = ((rn > 0.375) & (gn > 0.275) & (bn < 0.265) & (lum > 52) & (y < 0.705)
            & (((y < 0.30) & (np.abs(x) < 0.10)) | (np.abs(x) > 0.115) | ((y > 0.56) & (np.abs(x) < 0.075))))
    reg[dour] = 7
    # colete (vira "manto" recolorido): torso quente, incl. sombra
    col = ((y > 0.455) & (y < 0.72) & (np.abs(x) > 0.022) & (np.abs(x) < 0.145)
           & (z > -0.035) & (rn > 0.31) & (bn < 0.34) & (lum > 36) & (sat < 0.70))
    reg[col & (reg != 2)] = 6  # colete não rouba texel da túnica (manga lilás)
    col2 = ((y > 0.455) & (y < 0.72) & (np.abs(x) > 0.022) & (np.abs(x) < 0.145)
            & (z > -0.01) & (rn > 0.34) & (bn < 0.33) & (lum > 24)
            & ~((np.abs(x) > 0.09) & (z < 0.03)))
    reg[col2 & (reg != 2)] = 6
    # bolsa + alça transversal
    bolsa = (x < -0.05) & (x > -0.20) & (y > 0.29) & (y < 0.51) & (z > 0.01) & (rn > 0.36) & (bn < 0.30) & (lum < 175)
    alca = ((z > 0.04) & (y > 0.40) & (y < 0.69) & (rn > 0.38) & (bn < 0.28)
            & (lum > 32) & (lum < 180) & (np.abs(x + (y - 0.55) * 0.55) < 0.038))
    reg[bolsa | alca] = 9
    # faixa/cinto da cintura
    cinto = ((y > 0.40) & (y < 0.48) & (np.hypot(x, z) > 0.05) & (rn > 0.33)
             & (bn < 0.32) & (lum < 200) & (reg != 9) & (reg != 2))
    reg[cinto] = 4
    # botas
    reg[(y < 0.175) & (rn > 0.33) & (lum < 210) & ~tun] = 5  # barra da saia não é bota
    # cabelo (topo, laterais, tranças); rosto de frente fica fora
    rosto = (z > 0.045) & (y > 0.70) & (y < 0.915) & (np.abs(x) < 0.105)
    cab = ((lum < 165) & (bn < 0.42) & (rn > 0.24)
           & ((y > 0.715) | ((y > 0.60) & ((np.abs(x) > 0.085) | (z < 0.02)))
              | ((y > 0.40) & (np.abs(x) > 0.07) & (z < 0.035))) & ~rosto)
    cab &= ~(tun & (y < 0.72))  # ombro/manga da túnica não é cabelo
    reg[cab] = 3
    # faixa da cabeça (vinho): só no topo — a sombra avermelhada da testa/
    # pálpebra passava no limiar antigo e virava mancha ao mudar a pele
    faixa = (y > 0.888) & (rn > 0.465) & (gn < 0.30) & (lum > 52) & (lum < 190) & (sat > 0.40)
    reg[faixa] = 8
    # pele: rosto/pescoço/mãos/antebraços/pernas
    zona = (((y > 0.695) & (np.abs(x) < 0.17)) | ((y > 0.64) & (y <= 0.695) & (np.abs(x) < 0.09))
            | ((np.abs(x) > 0.14) & (y > 0.29) & (y < 0.50))
            | ((y > 0.09) & (y < 0.21) & (np.abs(x) < 0.115)))
    pele = (rn > 0.39) & (gn > 0.24) & (gn < 0.42) & (bn < 0.32) & (lum > 44) & zona
    # manga/barra da túnica não é pele: onde a cor é a da túnica, ela manda
    pele &= ~(tun & (y < 0.64))
    pele &= ~((y > 0.695) & (y < 0.945) & (z > 0.03) & ((lum < 60) | (sat < 0.15)))
    reg[pele] = 1
    # buracos do rosto: dentro da oval do rosto, o que não é olho/boca/
    # faixa é pele — inclusive texel classificado cabelo (franja/mecha
    # sobre a testa virava mancha quando o tom de pele mudava)
    rosto_fill = (z > 0.03) & (y > 0.70) & (y < 0.93) & (np.abs(x) < 0.115) & (lum > 42) & (sat > 0.12)
    reg[rosto_fill & (reg == 0)] = 1
    oval = (z > 0.05) & (y > 0.72) & (y < 0.905) & (np.abs(x) < 0.10) & (lum > 58) & (rn > 0.36)
    reg[oval & (reg != 8)] = 1
    reg[cab & (y > 0.875)] = 3
    reg[faixa] = 8
    # preenchimento espacial da túnica: no tronco/saia/mangas, o que
    # sobrou sem região (sombra, respingo, dobra) é tecido da túnica —
    # sem isso a cor nova deixava manchas da cor original. Mãos/
    # antebraços (zona de pele lateral) e botas ficam fora.
    maos = (np.abs(x) > 0.14) & (y > 0.29) & (y < 0.50)
    tecido = ((y > 0.175) & (y < 0.705) & (lum > 16) & ~maos
              & ~((y > 0.64) & (np.abs(x) < 0.09)))
    reg[tecido & (reg == 0)] = 2
    reg[~cob] = 0
    return reg


def main():
    entrada, saida, corpo = sys.argv[1], sys.argv[2], sys.argv[3]
    pos, uv, idx, img = ler_glb(entrada)
    lado = img.size[0]
    px = rasterizar(pos, uv, idx, lado)
    cor = np.array(img).astype(float)
    cob_stats = dilatar(px, cor, 6 if lado >= 1024 else 3)
    cob = dilatar(px, cor, None)
    reg = classificar(corpo, px, cor, cob)
    # fase das listras: ângulo em torno do corpo (listras verticais no tecido)
    fase = (np.nan_to_num(np.sin(np.arctan2(px[:, :, 0], px[:, :, 2]) * 9)) * 0.5 + 0.5) * 255
    fase = fase.astype(np.uint8)
    mascara = np.zeros((lado, lado, 4), dtype=np.uint8)
    mascara[:, :, 0] = reg * 28
    mascara[:, :, 1] = 255
    mascara[:, :, 2] = np.where(reg == 2, fase, 0)
    mascara[:, :, 3] = 255
    Image.fromarray(mascara, "RGBA").save(saida, optimize=True)
    nomes = {1: "pele", 2: "tunica", 3: "cabelo", 4: "faixa", 5: "botas", 6: "colete", 7: "barra", 8: "faixaCabeca", 9: "bolsa"}
    print(f"{saida}: {lado}px")
    for rid, nome in nomes.items():
        m = (reg == rid) & cob_stats
        if not m.any():
            continue
        mediana = np.median(cor[m], axis=0).astype(int)
        lum = 0.299 * cor[m][:, 0] + 0.587 * cor[m][:, 1] + 0.114 * cor[m][:, 2]
        print(f"  {nome}: {int(m.sum())} texels, mediana #{mediana[0]:02x}{mediana[1]:02x}{mediana[2]:02x}, lum65 {np.percentile(lum, 65):.0f}")


if __name__ == "__main__":
    main()
