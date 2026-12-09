#!/usr/bin/env python3
"""Prévia rasterizada dos GLB (conferência visual sem navegador).

Uso: python3 tools/acampamento/previa.py [pasta-modelos] [saida.png]
Renderiza cada modelo em vista 3/4 com as texturas embutidas, luz difusa
simples e recorte alfa — só para conferir forma, orientação e escala.
"""
import io
import json
import math
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw

TIPOS = {5120: 'b', 5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}
COMPONENTES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def ler_glb(caminho):
    dados = open(caminho, 'rb').read()
    magic, versao, total = struct.unpack_from('<III', dados, 0)
    assert magic == 0x46546C67 and versao == 2 and total == len(dados), caminho
    tam_json, tipo = struct.unpack_from('<II', dados, 12)
    gltf = json.loads(dados[20:20 + tam_json])
    resto = 20 + tam_json
    tam_bin, _ = struct.unpack_from('<II', dados, resto)
    binario = dados[resto + 8:resto + 8 + tam_bin]
    return gltf, binario


def accessor(gltf, binario, indice):
    acc = gltf['accessors'][indice]
    view = gltf['bufferViews'][acc['bufferView']]
    fmt = TIPOS[acc['componentType']]
    ncomp = COMPONENTES[acc['type']]
    inicio = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
    arr = np.frombuffer(binario, dtype=np.dtype('<' + fmt),
                        count=acc['count'] * ncomp, offset=inicio)
    arr = arr.reshape(acc['count'], ncomp).astype(np.float64)
    if acc.get('normalized'):
        arr = arr / (127.0 if fmt == 'b' else 255.0)
    return arr


def malhas_do_modelo(gltf, binario):
    """[(nome, pos, normais, uv, cor, indices, material)] com nós aplicados."""
    imagens = []
    for img in gltf.get('images', []):
        view = gltf['bufferViews'][img['bufferView']]
        ini = view.get('byteOffset', 0)
        bruto = binario[ini:ini + view['byteLength']]
        imagens.append(np.asarray(
            Image.open(io.BytesIO(bruto)).convert('RGBA')).astype(np.float64) / 255)
    saida = []

    def andar(no_idx, desloc):
        no = gltf['nodes'][no_idx]
        desloc = desloc + np.array(no.get('translation', [0, 0, 0]), float)
        if 'mesh' in no:
            for prim in gltf['meshes'][no['mesh']]['primitives']:
                at = prim['attributes']
                pos = accessor(gltf, binario, at['POSITION']) + desloc
                nor = accessor(gltf, binario, at['NORMAL'])
                uv = accessor(gltf, binario, at['TEXCOORD_0'])
                cor = accessor(gltf, binario, at['COLOR_0']) \
                    if 'COLOR_0' in at else np.ones((len(pos), 3))
                idx = accessor(gltf, binario, prim['indices']).astype(int).ravel()
                saida.append((no['name'], pos, nor, uv, cor, idx,
                              gltf['materials'][prim['material']]))
        for filho in no.get('children', []):
            andar(filho, desloc)

    for raiz in gltf['scenes'][gltf['scene']]['nodes']:
        andar(raiz, np.zeros(3))
    return saida, imagens


def renderizar(caminho, largura=520, altura=520, azimute=0.5, elevacao=0.32):
    gltf, binario = ler_glb(caminho)
    malhas, imagens = malhas_do_modelo(gltf, binario)
    todos = np.vstack([m[1] for m in malhas])
    centro = (todos.min(0) + todos.max(0)) / 2
    centro[1] = todos.min(0)[1] + (todos.max(0)[1] - todos.min(0)[1]) * 0.42
    # base da câmera: direita, cima, para a câmera
    frente = np.array([math.sin(azimute) * math.cos(elevacao),
                       math.sin(elevacao),
                       math.cos(azimute) * math.cos(elevacao)])
    direita = np.cross(np.array([0, 1, 0.0]), frente)
    direita /= np.linalg.norm(direita)
    cima = np.cross(frente, direita)
    projetados = []
    for nome, pos, nor, uv, cor, idx, mat in malhas:
        rel = pos - centro
        tela = np.stack([rel @ direita, rel @ cima, rel @ frente], axis=1)
        projetados.append((nome, tela, nor, uv, cor, idx, mat))
    todos_tela = np.vstack([p[1] for p in projetados])
    escala = min(largura, altura) * 0.44 / max(
        np.abs(todos_tela[:, 0]).max(), np.abs(todos_tela[:, 1]).max(), 0.01)
    img = np.ones((altura, largura, 3)) * np.array([0.62, 0.78, 0.9])
    # chão simples
    img[int(altura * 0.78):] = np.array([0.55, 0.66, 0.42])
    profundidade = np.full((altura, largura), -1e9)
    luz = np.array([-0.45, 0.8, 0.6])
    luz /= np.linalg.norm(luz)

    triangulos = []
    for nome, tela, nor, uv, cor, idx, mat in projetados:
        for i in range(0, len(idx), 3):
            triangulos.append((tela[idx[i:i+3]], nor[idx[i:i+3]],
                               uv[idx[i:i+3]], cor[idx[i:i+3]], mat))
    # do fundo para a frente
    triangulos.sort(key=lambda t: t[0][:, 2].mean())
    for tela, nor, uv, cor, mat in triangulos:
        px = largura / 2 + tela[:, 0] * escala
        py = altura / 2 - tela[:, 1] * escala
        x0, x1 = max(0, int(px.min())), min(largura - 1, int(px.max()) + 1)
        y0, y1 = max(0, int(py.min())), min(altura - 1, int(py.max()) + 1)
        if x1 < x0 or y1 < y0:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        den = (py[1] - py[2]) * (px[0] - px[2]) + (px[2] - px[1]) * (py[0] - py[2])
        if abs(den) < 1e-9:
            continue
        a = ((py[1] - py[2]) * (xs - px[2]) + (px[2] - px[1]) * (ys - py[2])) / den
        b = ((py[2] - py[0]) * (xs - px[2]) + (px[0] - px[2]) * (ys - py[2])) / den
        c = 1 - a - b
        dentro = (a >= 0) & (b >= 0) & (c >= 0)
        if not dentro.any():
            continue
        z = a * tela[0, 2] + b * tela[1, 2] + c * tela[2, 2]
        regiao = profundidade[y0:y1+1, x0:x1+1]
        mascara = dentro & (z >= regiao - 1e-6)
        if not mascara.any():
            continue
        u = a * uv[0, 0] + b * uv[1, 0] + c * uv[2, 0]
        v = a * uv[0, 1] + b * uv[1, 1] + c * uv[2, 1]
        pbr = mat.get('pbrMetallicRoughness', {})
        base = np.array(pbr.get('baseColorFactor', [1, 1, 1, 1])[:3])
        if 'baseColorTexture' in pbr:
            tex = imagens[gltf['textures'][pbr['baseColorTexture']['index']]['source']]
            th, tw = tex.shape[:2]
            tu = (np.mod(u, 1.0) * (tw - 1)).astype(int)
            tv = (np.mod(v, 1.0) * (th - 1)).astype(int)
            texel = tex[tv, tu]
            if mat.get('alphaMode') == 'MASK':
                mascara &= texel[:, :, 3] >= mat.get('alphaCutoff', 0.45)
                if not mascara.any():
                    continue
            cor_px = texel[:, :, :3] * base
        else:
            cor_px = np.ones_like(u)[..., None] * base
        cor_v = (a[..., None] * cor[0] + b[..., None] * cor[1] +
                 c[..., None] * cor[2])
        nor_px = (a[..., None] * nor[0] + b[..., None] * nor[1] +
                  c[..., None] * nor[2])
        nor_px /= np.maximum(np.linalg.norm(nor_px, axis=2, keepdims=True), 1e-9)
        difusa = np.clip(nor_px @ luz, 0, 1)
        if mat.get('doubleSided'):
            difusa = np.abs(nor_px @ luz)
        emissivo = np.array(mat.get('emissiveFactor', [0, 0, 0]))
        final = np.clip(cor_px * cor_v * (0.42 + 0.72 * difusa[..., None]) +
                        emissivo * 0.55, 0, 1)
        alvo = img[y0:y1+1, x0:x1+1]
        alvo[mascara] = final[mascara]
        regiao[mascara] = z[mascara]
    return Image.fromarray((img * 255).astype(np.uint8))


def main():
    base = os.path.dirname(os.path.abspath(__file__))
    pasta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        base, '..', '..', 'public', 'models', 'acampamento')
    saida = sys.argv[2] if len(sys.argv) > 2 else '/tmp/previa-acampamento.png'
    arquivos = sorted(f for f in os.listdir(pasta) if f.endswith('.glb'))
    celulas = []
    for arquivo in arquivos:
        imagem = renderizar(os.path.join(pasta, arquivo), 460, 460)
        d = ImageDraw.Draw(imagem)
        d.rectangle([0, 0, 230, 26], fill=(30, 30, 30))
        d.text((8, 6), arquivo, fill=(255, 255, 255))
        celulas.append(imagem)
        print('prévia', arquivo)
    colunas = 4
    linhas = math.ceil(len(celulas) / colunas)
    folha = Image.new('RGB', (colunas * 460, linhas * 460), (255, 255, 255))
    for i, celula in enumerate(celulas):
        folha.paste(celula, ((i % colunas) * 460, (i // colunas) * 460))
    folha.save(saida)
    print(saida)


if __name__ == '__main__':
    main()
