#!/usr/bin/env python3
"""Corrige a deformação do rosto do masculino Tripo (15/12/2026).

Diagnóstico (medido): morphs já estavam em 0 e a distorção de arestas no
Idle é mínima (média <0,1% no rosto) — a deformação é da forma/textura
parada: sobrancelha direita partida em dois fragmentos com faixa clara,
metade da íris direita cinza/cunha e facetas no queixo. Pintar direto no
atlas não funciona: o atlas do Tripo é fragmentado e ~10% dos texels são
sobrepostos (texel do olho também é amostrado pela têmpora), então a
pintura vaza para o lugar errado.

Correção: o rosto frontal foi renderizado, corrigido em 2D (clone
espelhado do olho/sobrancelha esquerdos, que estavam bons, + nariz menos
rosado — referencias/rosto-masculino-corrigido.png, caixa x[-0,145,0,145]
y[1,13,1,60] m) e assado numa faixa nova à direita da textura. Só os
triângulos da frente do rosto são remapeados para essa faixa (vértices
duplicados, morphs copiados); o resto do modelo não muda. Junto: normais
do rosto suavizadas (tira a linha de faceta do queixo/testa) e pesos do
rosto/queixo travados no osso da cabeça (o queixo tinha só ~59% na
cabeça e cisalhava de leve no Idle). Feminina intacta.
"""
import io, json, os, struct, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from riggar import ler_glb, normais

ALTURA = 1.7
CAIXA_X = (-0.145, 0.145)   # metros, caixa do render corrigido
CAIXA_Y = (1.13, 1.60)
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   'referencias', 'rosto-masculino-corrigido.png')


def ler_tudo(caminho):
    dados = open(caminho, 'rb').read()
    ln = struct.unpack('<I', dados[12:16])[0]
    gltf = json.loads(dados[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack('<I', dados[off:off + 4])[0]
    buf = dados[off + 8:off + 8 + bln]

    def acessor(i):
        a = gltf['accessors'][i]
        if 'bufferView' not in a:  # morph esparso
            out = np.zeros((a['count'], 3), dtype=np.float64)
            sp = a['sparse']
            bv = gltf['bufferViews'][sp['indices']['bufferView']]
            idx = np.frombuffer(buf, dtype=np.uint32, count=sp['count'],
                                offset=bv.get('byteOffset', 0))
            bv2 = gltf['bufferViews'][sp['values']['bufferView']]
            val = np.frombuffer(buf, dtype=np.float32, count=sp['count'] * 3,
                                offset=bv2.get('byteOffset', 0)).reshape(-1, 3)
            out[idx] = val
            return out
        bv = gltf['bufferViews'][a['bufferView']]
        dt = {5126: 'f4', 5125: 'u4', 5123: 'u2', 5121: 'u1', 5120: 'i1'}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        arr = np.frombuffer(buf, dtype=dt, count=a['count'] * n,
                            offset=ini).reshape(-1, n).astype(np.float64)
        if a.get('normalized'):
            arr = arr / (127 if dt == 'i1' else 65535 if dt == 'u2' else 255)
        return arr

    return gltf, buf, acessor


def corrigir(entrada, saida):
    gltf, buf, acessor = ler_tudo(entrada)
    prim = gltf['meshes'][0]['primitives'][0]
    at = prim['attributes']
    pos = acessor(at['POSITION'])
    nor = acessor(at['NORMAL'])
    uv = acessor(at['TEXCOORD_0'])
    juntas = acessor(at['JOINTS_0']).astype(np.uint8)
    pesos = acessor(at['WEIGHTS_0'])
    idx = acessor(prim['indices']).ravel().astype(np.int64).reshape(-1, 3)
    deltas = [acessor(t['POSITION']) for t in prim.get('targets', [])]
    pf = pos / ALTURA

    # --- normais do rosto suavizadas ---
    suave = normais(pos, idx.ravel())
    masc_nor = (pf[:, 1] > 0.66) & (pf[:, 1] < 0.96) & (pf[:, 2] > -0.02) & (np.abs(pf[:, 0]) < 0.16)
    w = np.where(masc_nor, 0.75, 0.0)[:, None]
    nor = nor * (1 - w) + suave * w
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)

    # --- pesos: rosto/queixo 100% no osso da cabeça (índice 4) ---
    nomes = [gltf['nodes'][n]['name'] for n in gltf['skins'][0]['joints']]
    cab = nomes.index('cabeca')
    forca = np.clip((pf[:, 1] - 0.675) / 0.045, 0, 1)
    forca = np.where((np.abs(pf[:, 0]) < 0.16) & (pf[:, 2] > -0.02), forca, 0)
    peso_cab = np.where(juntas == cab, pesos, 0).sum(1)
    novo_cab = peso_cab + (1 - peso_cab) * forca
    resto = np.where(juntas == cab, 0, pesos)
    soma_resto = resto.sum(1, keepdims=True)
    resto = np.where(soma_resto > 1e-6, resto / np.maximum(soma_resto, 1e-6), 0)
    pesos = resto * (1 - novo_cab)[:, None]
    # garante a cabeça entre as 4 juntas de quem foi travado
    for i in np.where(forca > 0)[0]:
        if cab not in juntas[i]:
            juntas[i, np.argmin(pesos[i])] = cab
            pesos[i, np.argmin(pesos[i])] = 0
        pesos[i, list(juntas[i]).index(cab)] = novo_cab[i]
    pesos = pesos / np.maximum(pesos.sum(1, keepdims=True), 1e-9)

    # --- triângulos da frente do rosto -> faixa nova da textura ---
    cen = pf[idx].mean(1)
    n_tri = np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]])
    n_tri /= np.maximum(np.linalg.norm(n_tri, axis=1, keepdims=True), 1e-9)
    rosto_tri = ((cen[:, 1] > 0.67) & (cen[:, 1] < 0.885) & (np.abs(cen[:, 0]) < 0.13) & ~((np.abs(cen[:, 0]) > 0.112) & (cen[:, 1] > 0.83))
                 & (cen[:, 2] > 0.005) & (n_tri[:, 2] > 0.05))
    bv_img = gltf['images'][0]['bufferView']
    ini = gltf['bufferViews'][bv_img].get('byteOffset', 0)
    img = Image.open(io.BytesIO(buf[ini:ini + gltf['bufferViews'][bv_img]['byteLength']])).convert('RGB')
    W, H = img.size
    faixa_w = W // 2
    faixa_h = int(faixa_w * (CAIXA_Y[1] - CAIXA_Y[0]) / (CAIXA_X[1] - CAIXA_X[0]))
    nova_img = Image.new('RGB', (W + faixa_w, H), (0, 0, 0))
    nova_img.paste(img, (0, 0))
    ref = Image.open(REF).convert('RGB').resize((faixa_w, faixa_h), Image.LANCZOS)
    nova_img.paste(ref, (W, 0))
    # resto da faixa: estende as bordas do rosto (sem preto/confete na costura)
    if faixa_h < H:
        nova_img.paste(ref.crop((0, faixa_h - 1, faixa_w, faixa_h)).resize((faixa_w, H - faixa_h)), (W, faixa_h))
    # UVs antigos encolhem na largura nova; os do rosto vão para a faixa
    uv = uv.copy()
    uv[:, 0] *= W / (W + faixa_w)
    # duplica vértices dos triângulos do rosto
    mapa = {}
    novos = []
    idx = idx.copy()
    for ti in np.where(rosto_tri)[0]:
        for k in range(3):
            v = idx[ti, k]
            if v not in mapa:
                mapa[v] = len(pos) + len(novos)
                novos.append(v)
            idx[ti, k] = mapa[v]
    novos = np.array(novos, dtype=np.int64)
    pos = np.vstack([pos, pos[novos]])
    nor = np.vstack([nor, nor[novos]])
    juntas = np.vstack([juntas, juntas[novos]])
    pesos = np.vstack([pesos, pesos[novos]])
    deltas = [np.vstack([d, d[novos]]) for d in deltas]
    uv_novo = np.zeros((len(novos), 2))
    uv_novo[:, 0] = (W + (pos[len(pos) - len(novos):, 0] - CAIXA_X[0])
                     / (CAIXA_X[1] - CAIXA_X[0]) * faixa_w) / (W + faixa_w)
    uv_novo[:, 1] = ((CAIXA_Y[1] - pos[len(pos) - len(novos):, 1])
                     / (CAIXA_Y[1] - CAIXA_Y[0]) * faixa_h) / H
    uv = np.vstack([uv, uv_novo])
    print(f'{os.path.basename(entrada)}: {int(rosto_tri.sum())} triângulos do rosto '
          f'remapeados, {len(novos)} vértices duplicados, textura {W}x{H} -> {W + faixa_w}x{H}')

    # --- regrava o GLB trocando só os bufferViews afetados ---
    bio = io.BytesIO()
    nova_img.save(bio, 'JPEG', quality=92)
    trocas = {
        gltf['accessors'][at['POSITION']]['bufferView']: pos.astype('<f4').tobytes(),
        gltf['accessors'][at['NORMAL']]['bufferView']:
            np.round(np.clip(nor, -1, 1) * 127).astype('i1').tobytes(),
        gltf['accessors'][at['TEXCOORD_0']]['bufferView']:
            np.round(np.clip(uv, 0, 1) * 65535).astype('<u2').tobytes(),
        gltf['accessors'][at['JOINTS_0']]['bufferView']: juntas.astype('u1').tobytes(),
        gltf['accessors'][at['WEIGHTS_0']]['bufferView']:
            np.round(pesos * 255).astype('u1').tobytes(),
        gltf['accessors'][prim['indices']]['bufferView']: idx.ravel().astype('<u4').tobytes(),
        bv_img: bio.getvalue(),
    }
    gltf['accessors'][prim['indices']]['componentType'] = 5125
    for acc_i in at.values():
        gltf['accessors'][acc_i]['count'] = len(pos)
    gltf['accessors'][at['POSITION']]['min'] = pos.min(0).tolist()
    gltf['accessors'][at['POSITION']]['max'] = pos.max(0).tolist()
    gltf['accessors'][prim['indices']]['count'] = idx.size
    # morphs esparsos refeitos com os vértices duplicados
    for alvo, d in zip(prim.get('targets', []), deltas):
        acc = gltf['accessors'][alvo['POSITION']]
        nz = np.where(np.linalg.norm(d, axis=1) > 1e-5)[0]
        trocas[acc['sparse']['indices']['bufferView']] = nz.astype('<u4').tobytes()
        trocas[acc['sparse']['values']['bufferView']] = d[nz].astype('<f4').tobytes()
        acc['count'] = len(pos)
        acc['sparse']['count'] = int(len(nz))
        acc['min'] = d.min(0).tolist()
        acc['max'] = d.max(0).tolist()

    partes, cursor = [], 0
    for i, bv in enumerate(gltf['bufferViews']):
        ini = bv.get('byteOffset', 0)
        conteudo = trocas.get(i, buf[ini:ini + bv['byteLength']])
        pad = (-cursor) % 4
        if pad:
            partes.append(b'\0' * pad)
            cursor += pad
        bv['byteOffset'] = cursor
        bv['byteLength'] = len(conteudo)
        partes.append(conteudo)
        cursor += len(conteudo)
    novo_buf = b''.join(partes)
    gltf['buffers'][0]['byteLength'] = len(novo_buf)
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((-len(js)) % 4)
    novo_buf += b'\0' * ((-len(novo_buf)) % 4)
    total = 12 + 8 + len(js) + 8 + len(novo_buf)
    with open(saida, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack('<II', len(novo_buf), 0x004E4942))
        f.write(novo_buf)
    print(saida, total)


if __name__ == '__main__':
    corrigir(sys.argv[1], sys.argv[2])
