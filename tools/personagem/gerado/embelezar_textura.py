#!/usr/bin/env python3
"""Embeleza a textura do modelo original projetado da print (14/12/2026).

Diagnóstico: a textura-fonte 2048 projetada da print é nítida e fiel
(olhos castanhos brilhantes, sardas, sorriso, bordado dourado); quem
deixou o personagem lavado e manchado foi a limpeza agressiva anterior
(suavização de pele + cura de emendas + achatamento). Os únicos defeitos
da fonte são a franja escura de ~3 texels na borda de cada carta do
atlas (as "linhas de risco" nas emendas) e respingos escuros no corpo.

Este passe, sem tocar forma/rig/máscaras/personalização:
  1. parte da textura-fonte 2048 (GLB texturizado original);
  2. repinta só a faixa de borda das cartas (erosão de 3 texels) por
     dilatação camada a camada a partir do interior — mata a linha da
     emenda sem misturar cartas distantes; os olhos são poupados
     (a faixa neles lavava a íris);
  3. preenche o fundo do atlas (gutter) para nenhum preto vazar;
  4. inpainting pontual de respingos escuros no corpo (mediana local,
     só texel bem mais escuro que o entorno);
  5. reduz para 1024 (alta) / 512 (leve) com unsharp leve e regrava só
     a imagem dentro dos GLBs existentes (backup em reserva/).

Uso (da raiz do repositório):
  python3 tools/personagem/gerado/embelezar_textura.py \
    <feminino-gerado-texturizado-2048.glb> <masculino-gerado-texturizado-2048.glb>
Requisitos: numpy e Pillow.
"""
import io
import json
import shutil
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parents[3]
MODELOS = RAIZ / 'public/models/personagem'
RESERVA = Path(__file__).resolve().parent / 'reserva/pre-embelezamento-2026-12-14'


def ler_glb(caminho):
    d = Path(caminho).read_bytes()
    ln = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack('<I', d[off:off + 4])[0]
    return j, d[off + 8:off + 8 + bln]


def acessor(j, binario, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32,
          5121: np.uint8, 5120: np.int8, 5122: np.int16}[a['componentType']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    arr = np.frombuffer(binario, dtype=dt, count=a['count'] * n,
                        offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0))
    arr = arr.reshape(-1, n)
    if a.get('normalized'):
        mx = {np.int8: 127, np.uint8: 255, np.int16: 32767, np.uint16: 65535}[dt]
        return np.maximum(arr.astype(np.float64) / mx, -1.0)
    return arr.astype(np.float64) if dt == np.float32 else arr


def textura_do_glb(caminho):
    j, binario = ler_glb(caminho)
    im = j['images'][0]
    bv = j['bufferViews'][im['bufferView']]
    dados = binario[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    return Image.open(io.BytesIO(dados)).convert('RGB')


def rasterizar_posicao(pos_frac, uv, idx, lado):
    """Posição 3D (frações da altura) e cobertura por texel do atlas."""
    f = pos_frac.astype(np.float32)
    px = np.full((lado, lado, 3), np.nan, np.float32)
    uvp = uv * lado
    for t in idx:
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
    return px, ~np.isnan(px[:, :, 0])


def media_vizinhos(px, valido):
    soma = np.zeros_like(px)
    conta = np.zeros(valido.shape, np.float32)
    pp = np.pad(px, ((1, 1), (1, 1), (0, 0)), mode='edge')
    vv = np.pad(valido, 1, mode='edge')
    for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
        v = vv[dy:dy + valido.shape[0], dx:dx + valido.shape[1]]
        soma += pp[dy:dy + valido.shape[0], dx:dx + valido.shape[1]] * v[..., None]
        conta += v
    return soma / np.maximum(conta, 1)[..., None], conta > 0


def dilatar(px, valido, camadas):
    """Preenche camada a camada a partir dos texels válidos (gutter)."""
    px = px.copy()
    valido = valido.copy()
    for _ in range(camadas):
        if valido.all():
            break
        media, tem = media_vizinhos(px, valido)
        novo = ~valido & tem
        px[novo] = media[novo]
        valido |= novo
    return px, valido


def preencher_fundo(px, cob):
    """Inpainting do fundo distante em pirâmide (só onde o gutter não chega)."""
    niveis = [(px, cob)]
    while niveis[-1][0].shape[0] > 256 and niveis[-1][0].shape[0] % 2 == 0:
        p, c = niveis[-1]
        h, w = p.shape[:2]
        p4 = p.reshape(h // 2, 2, w // 2, 2, 3)
        c4 = c.reshape(h // 2, 2, w // 2, 2)
        soma = (p4 * c4[..., None]).sum(axis=(1, 3))
        conta = c4.sum(axis=(1, 3))
        niveis.append((soma / np.maximum(conta, 1)[..., None], conta > 0))
    p, c = niveis[-1]
    p, c = dilatar(p, c, 512)
    niveis[-1] = (p, c)
    for i in range(len(niveis) - 2, -1, -1):
        p, c = niveis[i]
        pai = niveis[i + 1][0]
        base = np.repeat(np.repeat(pai, 2, axis=0), 2, axis=1)[:p.shape[0], :p.shape[1]]
        p = p.copy()
        p[~c] = base[~c]
        for _ in range(10):
            media, _ = media_vizinhos(p, np.ones_like(c))
            p[~c] = 0.5 * p[~c] + 0.5 * media[~c]
        niveis[i] = (p, np.ones_like(c))
    return niveis[0][0]


def erodir(cob, voltas):
    c = cob.copy()
    for _ in range(voltas):
        e = c.copy()
        e[1:, :] &= c[:-1, :]
        e[:-1, :] &= c[1:, :]
        e[:, 1:] &= c[:, :-1]
        e[:, :-1] &= c[:, 1:]
        c = e
    return c


def tirar_respingos(px, cob):
    interior = erodir(cob, 1)
    total = 0
    for tamanho, lum_max, med_min, diff_min in ((3, 48, 90, 55), (5, 58, 100, 65)):
        img = Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))
        med = np.array(img.filter(ImageFilter.MedianFilter(tamanho))).astype(float)
        lum = px @ np.array([0.299, 0.587, 0.114])
        med_lum = med @ np.array([0.299, 0.587, 0.114])
        alvo = interior & (lum < lum_max) & (med_lum > med_min) & (med_lum - lum > diff_min)
        px[alvo] = med[alvo]
        total += int(alvo.sum())
    print(f'  respingos removidos: {total}')
    return px


def embelezar(nome, fonte_glb):
    glb_alta = MODELOS / f'gerado-{nome}.glb'
    j, binario = ler_glb(glb_alta)
    prim = j['meshes'][0]['primitives'][0]
    pos = acessor(j, binario, prim['attributes']['POSITION'])
    uv = acessor(j, binario, prim['attributes']['TEXCOORD_0'])
    idx = acessor(j, binario, prim['indices']).reshape(-1, 3).astype(np.int64)
    fonte = textura_do_glb(fonte_glb)
    assert fonte.size == (2048, 2048), fonte.size
    px = np.asarray(fonte).astype(np.float64)
    pos_frac = pos / pos[:, 1].max()
    pos_texel, cob = rasterizar_posicao(pos_frac, uv, idx, 2048)
    lum = px @ np.array([0.299, 0.587, 0.114])
    cob_valida = cob & (lum > 12)
    x, y = pos_texel[:, :, 0], pos_texel[:, :, 1]
    olhos = ((np.abs(x) - 0.052) / 0.046) ** 2 + ((y - 0.845) / 0.042) ** 2 < 1
    interior = erodir(cob_valida, 3)
    interior |= cob_valida & olhos
    px, valido = dilatar(px, interior, 40)
    px = preencher_fundo(px, valido)
    px = tirar_respingos(px, cob)
    corpo = cob & (y <= 0.695)
    for _ in range(6):
        img = Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))
        med = np.array(img.filter(ImageFilter.MedianFilter(9))).astype(float)
        lum = px @ np.array([0.299, 0.587, 0.114])
        med_lum = med @ np.array([0.299, 0.587, 0.114])
        alvo = corpo & (med_lum - lum > 30) & (lum < 0.72 * med_lum) & (med_lum > 70)
        if not alvo.any():
            break
        px[alvo] = med[alvo]
    img2048 = Image.fromarray(np.clip(px, 0, 255).astype(np.uint8))
    for lado, sufixo, qualidade in ((1024, '', 92), (512, '-leve', 88)):
        im = img2048.resize((lado, lado), Image.LANCZOS)
        im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=55, threshold=2))
        buf = io.BytesIO()
        im.save(buf, 'JPEG', quality=qualidade, optimize=True, subsampling=0)
        alvo = MODELOS / f'gerado-{nome}{sufixo}.glb'
        trocar_textura(alvo, buf.getvalue())
        print(f'  {alvo.name}: textura JPEG {lado}px, {len(buf.getvalue())} bytes')


def trocar_textura(caminho, jpeg):
    """Regrava o GLB trocando só os bytes da imagem (forma/rig intactos)."""
    j, binario = ler_glb(caminho)
    imagem_view = j['images'][0]['bufferView']
    partes = []
    for i, bv in enumerate(j['bufferViews']):
        if i == imagem_view:
            partes.append(jpeg)
        else:
            ini = bv.get('byteOffset', 0)
            partes.append(binario[ini:ini + bv['byteLength']])
    novo_binario = bytearray()
    for bv, dados in zip(j['bufferViews'], partes):
        while len(novo_binario) % 4:
            novo_binario.append(0)
        bv['byteOffset'] = len(novo_binario)
        bv['byteLength'] = len(dados)
        novo_binario.extend(dados)
    while len(novo_binario) % 4:
        novo_binario.append(0)
    j['buffers'][0]['byteLength'] = len(novo_binario)
    json_bytes = json.dumps(j, separators=(',', ':')).encode()
    while len(json_bytes) % 4:
        json_bytes += b' '
    total = 12 + 8 + len(json_bytes) + 8 + len(novo_binario)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(json_bytes), 0x4E4F534A))
        f.write(json_bytes)
        f.write(struct.pack('<II', len(novo_binario), 0x004E4942))
        f.write(novo_binario)
    print(f'  {caminho.name}: {total} bytes')


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    RESERVA.mkdir(parents=True, exist_ok=True)
    for nome in ('feminino', 'masculino'):
        for sufixo in ('', '-leve'):
            origem = MODELOS / f'gerado-{nome}{sufixo}.glb'
            destino = RESERVA / origem.name
            if not destino.exists():
                shutil.copy2(origem, destino)
                print(f'backup: {destino}')
    for nome, fonte in zip(('feminino', 'masculino'), sys.argv[1:]):
        print(nome)
        embelezar(nome, fonte)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
