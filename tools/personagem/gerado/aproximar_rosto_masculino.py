#!/usr/bin/env python3
"""Aproxima o rosto do masculino Tripo do estilo da feminina/print (15/12/2026).

Sem trocar o modelo: pinta na textura guiado pela posição 3D de cada texel
(íris âmbar viva como a dela, rubor rosado nas bochechas, sardas leves,
sobrancelha suavizada, nariz menos rosado) e alarga/empurra levemente as
bochechas na geometria. Rosto continua travado (morphs em 0 no runtime).
"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from riggar import ler_glb, _rasterizar_posicao

ALTURA = 1.7

def gauss(x, y, cx, cy, rx, ry):
    return np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))

def pintar(pos, uv, idx, img):
    pf = pos / ALTURA
    px = np.array(img).astype(float)
    lado = px.shape[0]
    pt, cob = _rasterizar_posicao(pf, uv, idx, lado)
    x, y, z = [np.nan_to_num(pt[:, :, i]) for i in range(3)]
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    lum = px @ np.array([0.299, 0.587, 0.114])
    frente = cob & (z > 0.03) & (y > 0.68) & (y < 0.92) & (np.abs(x) < 0.12)
    olhos = ((np.abs(x) - 0.062) / 0.046) ** 2 + ((y - 0.832) / 0.034) ** 2 < 1
    sobrancelhas = (y > 0.858) & (y < 0.902) & (np.abs(x) > 0.012) & (np.abs(x) < 0.112) & (lum < 110)
    boca = (np.abs(x) < 0.058) & (y > 0.715) & (y < 0.795)
    pele = frente & ~olhos & ~sobrancelhas & ~boca & (r > g + 10) & (g > b - 6) & (lum > 85) & (lum < 240)

    def misturar(mascara_alfa, alvo):
        nonlocal px
        a = np.clip(mascara_alfa, 0, 1)[..., None]
        px = px * (1 - a) + np.array(alvo, float) * a

    # 1) pele um tico menos clara/alaranjada, na direção do tom dela
    a = pele * 0.30
    alvo = np.stack([r * 0.955, g * 0.945, b * 0.93], 2)
    px = px * (1 - a[..., None]) + alvo * a[..., None]

    # 2) rubor rosado nas bochechas (como o dela), só sobre pele
    rubor = pele * 0.15 * np.maximum(gauss(x, y, 0.078, 0.788, 0.042, 0.028),
                                     gauss(x, y, -0.078, 0.788, 0.042, 0.028))
    misturar(rubor, (233, 118, 92))

    # 3) sardas leves na faixa nariz/bochechas (pontinhos determinísticos)
    rng = np.random.default_rng(7)
    pontos = np.zeros_like(lum)
    for _ in range(70):
        cx = rng.normal(0, 0.040); cy = rng.normal(0.800, 0.013)
        pontos = np.maximum(pontos, gauss(x, y, cx, cy, 0.0016, 0.0016))
    misturar(pele * np.clip(pontos, 0, 1) * 0.07, (150, 82, 52))

    # 4) nariz: tira o excesso rosado do centro
    nariz = pele & (np.abs(x) < 0.034) & (y > 0.772) & (y < 0.84)
    excesso = np.clip((px[:, :, 0] - px[:, :, 1]) - 78, 0, 60)
    px[:, :, 0] -= np.where(nariz, excesso * 0.45, 0)
    px[:, :, 1] += np.where(nariz, excesso * 0.22, 0)
    px[:, :, 2] += np.where(nariz, excesso * 0.18, 0)

    # 5) íris âmbar viva como a dela: clareia/aquece só o escuro quente do olho,
    #    preservando o desenho (pupila continua a parte mais escura)
    r, g, b = px[:, :, 0], px[:, :, 1], px[:, :, 2]
    lum = px @ np.array([0.299, 0.587, 0.114])
    olhos_menor = ((np.abs(x) - 0.062) / 0.040) ** 2 + ((y - 0.830) / 0.027) ** 2 < 1
    iris = cob & olhos_menor & (z > 0.03) & (y < 0.845) & (r > g + 15) & (lum > 18) & (lum < 125)
    t = np.clip((lum - 18) / 110, 0, 1)  # 0 pupila -> 1 borda da íris
    alvo_iris = np.stack([58 + 122 * t, 30 + 56 * t, 16 + 32 * t], 2)
    a = (iris * 0.85)[..., None]
    px = px * (1 - a) + alvo_iris * a
    # brilho: reforça os pontos já claros dentro do olho
    brilho = cob & olhos_menor & (z > 0.03) & (lum > 185)
    misturar(brilho * 0.55, (255, 252, 246))
    # sem linha de cílios pintada (manchava a pálpebra no teste)

    # sobrancelhas intactas (clarear manchava a testa no teste)

    return Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))

def bochechas(pos):
    """Alarga levemente bochechas/mandíbula e empurra a bochecha p/ frente."""
    pos = pos.copy(); pf = pos / ALTURA
    x, y, z = pf[:, 0], pf[:, 1], pf[:, 2]
    g = np.exp(-((y - 0.79) / 0.05) ** 2) * np.exp(-((np.abs(x) - 0.075) / 0.045) ** 2)
    frente = (z > 0.0) & (y > 0.70) & (y < 0.87)
    fator = np.where(frente, 1 + 0.035 * g, 1.0)
    pos[:, 0] *= fator
    pos[:, 2] += np.where(frente, 0.006 * g, 0.0)
    # rosto um tico mais curto/jovem: parte baixa da frente sobe 5% rumo aos olhos
    baixo = frente & (y < 0.815)
    pos[:, 1] += np.where(baixo, (0.815 - y) * 0.05 * ALTURA, 0.0)
    return pos

def regravar(entrada, saida):
    dados = open(entrada, 'rb').read()
    ln = struct.unpack('<I', dados[12:16])[0]
    gltf = json.loads(dados[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack('<I', dados[off:off + 4])[0]
    buf = dados[off + 8:off + 8 + bln]

    pos, uv, idx, img = ler_glb(entrada)
    if uv.max() > 2:
        uv = uv / 65535.0
    nova_img = pintar(pos, uv, idx, img)
    novo_pos = bochechas(pos)

    prim = gltf['meshes'][0]['primitives'][0]
    acc_pos = gltf['accessors'][prim['attributes']['POSITION']]
    bv_pos = acc_pos['bufferView']
    bv_img = gltf['images'][0]['bufferView']

    bio = io.BytesIO(); nova_img.save(bio, 'JPEG', quality=92)
    trocas = {bv_pos: novo_pos.astype('<f4').tobytes(), bv_img: bio.getvalue()}
    acc_pos['min'] = novo_pos.min(0).tolist(); acc_pos['max'] = novo_pos.max(0).tolist()

    partes = []; cursor = 0
    for i, bv in enumerate(gltf['bufferViews']):
        ini = bv.get('byteOffset', 0)
        conteudo = trocas.get(i, buf[ini:ini + bv['byteLength']])
        pad = (-cursor) % 4
        if pad:
            partes.append(b'\0' * pad); cursor += pad
        bv['byteOffset'] = cursor; bv['byteLength'] = len(conteudo)
        partes.append(conteudo); cursor += len(conteudo)
    novo_buf = b''.join(partes)
    gltf['buffers'][0]['byteLength'] = len(novo_buf)
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((-len(js)) % 4)
    novo_buf += b'\0' * ((-len(novo_buf)) % 4)
    total = 12 + 8 + len(js) + 8 + len(novo_buf)
    with open(saida, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(novo_buf), 0x004E4942)); f.write(novo_buf)
    print(saida, total)

if __name__ == '__main__':
    regravar(sys.argv[1], sys.argv[2])
