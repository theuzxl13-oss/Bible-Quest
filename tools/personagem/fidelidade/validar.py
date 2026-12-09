#!/usr/bin/env python3
"""
Validação dos GLB do personagem (estrutura + prévia em CPU, sem navegador).

Confere peças/materiais/animações/morphs/esqueleto/triângulos e, com --previa,
renderiza a pose de repouso de frente e de lado com um rasterizador simples
(z-buffer, cor chapada por peça, textura da pele amostrada) para conferir
proporções e silhueta sem abrir o jogo. A prévia NÃO é o render do jogo:
serve para medir cabeça/corpo e enxergar peças fora do lugar.

Uso: python3 validar.py [--previa DIR] [arquivo.glb ...]
"""
import argparse
import io
import json
import os
import struct
import subprocess
import tempfile

import numpy as np
from PIL import Image

CORES = {
    'Corpo': (232, 183, 152), 'Tunica_cima': (168, 152, 205), 'Tunica_saia': (168, 152, 205),
    'Tunica_saia_curta': (168, 152, 205), 'Tunica_gola': (126, 80, 40),
    'Tunica_barra': (126, 80, 40), 'Tunica_barra_curta': (126, 80, 40),
    'Colete': (201, 177, 140), 'Faixa_cabeca': (126, 47, 53), 'Bolsa': (122, 74, 38),
    'Botas': (96, 60, 34), 'Sobrancelhas': (40, 26, 18), 'Sobrancelhas_marcantes': (40, 26, 18),
    'Sardas': (160, 90, 60),
}


def ler(caminho):
    d = open(caminho, 'rb').read()
    ln = struct.unpack('<I', d[12:16])[0]
    return json.loads(d[20:20 + ln]), d


def relatorio(caminho):
    j, d = ler(caminho)
    pecas = {}
    for m in j['meshes']:
        for p in m['primitives']:
            nome = j['materials'][p['material']]['name'].split('__')[-1]
            pecas[nome] = pecas.get(nome, 0) + j['accessors'][p['indices']]['count'] // 3
    morphs = sorted({t for m in j['meshes'] for t in m.get('extras', {}).get('targetNames', [])})
    print(f"{os.path.basename(caminho)}: {len(d)} bytes, {sum(pecas.values())} triângulos, "
          f"{len(j['nodes'])} nós, {len(j['meshes'])} malhas, {len(j['materials'])} materiais, "
          f"{len(j['images'])} imagens")
    print(f"  cena extras={j['scenes'][0].get('extras')} animações="
          f"{[a['name'] for a in j['animations']]} morphs={morphs} "
          f"juntas={len(j['skins'][0]['joints'])}")
    print(f"  peças ({len(pecas)}): " + ', '.join(f'{k}={v}' for k, v in sorted(pecas.items())))
    return j


def descomprimir(caminho, tmp):
    saida = os.path.join(tmp, 'dec.glb')
    subprocess.run(['npx', '-y', 'gltfpack@0.25.0', '-i', caminho, '-o', saida,
                    '-kn', '-km', '-ke', '-vp', '14', '-vt', '12'],
                   check=True, capture_output=True)
    return saida


DT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def accessor(j, binario, idx):
    a = j['accessors'][idx]
    bv = j['bufferViews'][a['bufferView']]
    dt = np.dtype(DT[a['componentType']])
    nc = NC[a['type']]
    stride = bv.get('byteStride', dt.itemsize * nc)
    ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    raw = np.frombuffer(binario, dtype=np.uint8, count=stride * a['count'], offset=ini)
    arr = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], stride), strides=(stride, 1))
    return arr[:, :dt.itemsize * nc].copy().view(dt).reshape(a['count'], nc)


def quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def previa(caminho, destino, visiveis):
    with tempfile.TemporaryDirectory() as tmp:
        j, d = ler(descomprimir(caminho, tmp))
    ln = struct.unpack('<I', d[12:16])[0]
    off = 20 + ln
    bln = struct.unpack('<I', d[off:off + 4])[0]
    binario = d[off + 8:off + 8 + bln]
    pai = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []):
            pai[c] = i
    mundo = {}

    def matriz(i):
        if i not in mundo:
            n = j['nodes'][i]
            m = np.eye(4)
            m[:3, :3] = quat_mat(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1]))
            m[:3, 3] = n.get('translation', [0, 0, 0])
            mundo[i] = matriz(pai[i]) @ m if i in pai else m
        return mundo[i]

    # textura da pele para o rosto aparecer na prévia
    pele = None
    for m in j['materials']:
        if m['name'].startswith('Pele__'):
            tex = m['pbrMetallicRoughness']['baseColorTexture']
            img = j['textures'][tex['index']]['extensions']['EXT_texture_webp']['source']
            bv = j['bufferViews'][j['images'][img]['bufferView']]
            dados = binario[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
            pele = (np.asarray(Image.open(io.BytesIO(dados)).convert('RGB')).astype(float),
                    tex.get('extensions', {}).get('KHR_texture_transform', {}))
    tris = []  # (posições mundo, cor, uvs ou None)
    for i, n in enumerate(j['nodes']):
        if 'mesh' not in n:
            continue
        m4 = matriz(i)
        for p in j['meshes'][n['mesh']]['primitives']:
            peca = j['materials'][p['material']]['name'].split('__')[-1]
            if peca not in visiveis:
                continue
            pos = accessor(j, binario, p['attributes']['POSITION']).astype(float)
            pos = pos @ m4[:3, :3].T + m4[:3, 3]
            idx = accessor(j, binario, p['indices']).reshape(-1, 3).astype(int)
            cor = CORES.get(peca, (52, 36, 26) if peca.startswith(('Cabelo', 'Barba')) else (150, 130, 110))
            uv = None
            if peca == 'Corpo' and pele is not None and 'TEXCOORD_0' in p['attributes']:
                uv = accessor(j, binario, p['attributes']['TEXCOORD_0']).astype(float) / 65535
                tr = pele[1]
                uv = uv * np.array(tr.get('scale', [1, 1])) + np.array(tr.get('offset', [0, 0]))
            tris.append((pos, idx, np.array(cor, float), uv))
    for vista, eixo_x, eixo_z in (('frente', 0, 2), ('lado', 2, 0)):
        W, H = 520, 720
        img = np.ones((H, W, 3)) * np.array([238, 232, 220])
        zbuf = np.full((H, W), -1e9)
        escala = H / 1.72
        for pos, idx, cor, uv in tris:
            tri = pos[idx]
            # sombreado simples pela normal
            nor = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
            nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
            luz = 0.72 + 0.38 * np.clip(nor[:, eixo_z] * (1 if vista == 'frente' else -1), 0, 1)
            px = W / 2 + tri[:, :, eixo_x] * escala * (1 if vista == 'frente' else -1)
            py = H - 30 - tri[:, :, 1] * escala
            pz = tri[:, :, eixo_z] * (1 if vista == 'frente' else -1)
            for t in range(len(tri)):
                x0, x1 = int(max(0, px[t].min())), int(min(W - 1, px[t].max()))
                y0, y1 = int(max(0, py[t].min())), int(min(H - 1, py[t].max()))
                if x1 < x0 or y1 < y0 or (x1 - x0) * (y1 - y0) > 90000:
                    continue
                gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
                den = (py[t, 1] - py[t, 2]) * (px[t, 0] - px[t, 2]) + \
                      (px[t, 2] - px[t, 1]) * (py[t, 0] - py[t, 2])
                if abs(den) < 1e-9:
                    continue
                l1 = ((py[t, 1] - py[t, 2]) * (gx - px[t, 2]) +
                      (px[t, 2] - px[t, 1]) * (gy - py[t, 2])) / den
                l2 = ((py[t, 2] - py[t, 0]) * (gx - px[t, 2]) +
                      (px[t, 0] - px[t, 2]) * (gy - py[t, 2])) / den
                l3 = 1 - l1 - l2
                dentro = (l1 >= 0) & (l2 >= 0) & (l3 >= 0)
                if not dentro.any():
                    continue
                z = l1 * pz[t, 0] + l2 * pz[t, 1] + l3 * pz[t, 2]
                sub = zbuf[y0:y1 + 1, x0:x1 + 1]
                ganha = dentro & (z > sub)
                if not ganha.any():
                    continue
                sub[ganha] = z[ganha]
                if uv is not None:
                    u = l1 * uv[idx[t, 0], 0] + l2 * uv[idx[t, 1], 0] + l3 * uv[idx[t, 2], 0]
                    v = l1 * uv[idx[t, 0], 1] + l2 * uv[idx[t, 1], 1] + l3 * uv[idx[t, 2], 1]
                    tex = pele[0]
                    iu = np.clip((u % 1) * tex.shape[1], 0, tex.shape[1] - 1).astype(int)
                    iv = np.clip((v % 1) * tex.shape[0], 0, tex.shape[0] - 1).astype(int)
                    cores = tex[iv, iu] * luz[t]
                else:
                    cores = np.broadcast_to(cor * luz[t], (y1 - y0 + 1, x1 - x0 + 1, 3))
                img[y0:y1 + 1, x0:x1 + 1][ganha] = cores[ganha]
        Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(
            os.path.join(destino, f"{os.path.basename(caminho)[:-4]}-{vista}.png"))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--previa', default=None, help='pasta para PNGs de frente/lado')
    ap.add_argument('--pecas', default='Corpo,Cabelo_tranca,Faixa_cabeca,Colete,Tunica_cima,'
                                       'Tunica_saia,Tunica_gola,Tunica_barra,Bolsa,Botas,'
                                       'Sobrancelhas')
    ap.add_argument('arquivos', nargs='+')
    args = ap.parse_args()
    for caminho in args.arquivos:
        relatorio(caminho)
        if args.previa:
            os.makedirs(args.previa, exist_ok=True)
            previa(caminho, args.previa, set(args.pecas.split(',')))
            print(f'  prévia em {args.previa}')


if __name__ == '__main__':
    main()
