#!/usr/bin/env python3
"""Texturas pintadas com Pillow para os modelos do acampamento.

Determinísticas (sementes fixas) e embutidas nos GLB. Nada é copiado da
imagem-conceito: são desenhos procedurais (veios, listras, pergaminho...).
"""
import io
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONTES = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf',
]


def fonte(tamanho):
    for caminho in FONTES:
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def _codificar(img, formato='JPEG', qualidade=84):
    buf = io.BytesIO()
    if formato == 'JPEG':
        img.convert('RGB').save(buf, 'JPEG', quality=qualidade, optimize=True)
        return buf.getvalue(), 'image/jpeg'
    img.save(buf, 'PNG', optimize=True)
    return buf.getvalue(), 'image/png'


def _manchas(img, rng, n, cores, rmin=8, rmax=42, alpha=36):
    camada = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    w, h = img.size
    for _ in range(n):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        rx, ry = rng.uniform(rmin, rmax), rng.uniform(rmin, rmax) * 0.6
        cor = rng.choice(cores)
        d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=cor + (alpha,))
    camada = camada.filter(ImageFilter.GaussianBlur(6))
    img.paste(Image.alpha_composite(img.convert('RGBA'), camada).convert('RGB'),
              (0, 0))


def _grao(img, rng, n=2600, alpha=26):
    camada = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    w, h = img.size
    for _ in range(n):
        v = rng.randint(0, 255)
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(0.5, 1.8)
        d.ellipse([x, y, x + r, y + r], fill=(v, v, v, alpha))
    img.paste(Image.alpha_composite(img.convert('RGBA'), camada).convert('RGB'),
              (0, 0))


def madeira(base=(150, 98, 52), escura=(104, 64, 32), clara=(186, 134, 80),
            semente=5, tamanho=256, tabuas=0):
    """Veios horizontais ondulados, nós e (opcional) juntas de tábuas."""
    rng = random.Random(semente)
    img = Image.new('RGB', (tamanho, tamanho), base)
    _manchas(img, rng, 26, [escura, clara], 18, 70, 30)
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(0, tamanho, 3):
        tom = 0.5 + 0.5 * math.sin(y * 0.32 + math.sin(y * 0.05) * 2.2)
        cor = tuple(int(escura[k] + (clara[k] - escura[k]) * tom) for k in range(3))
        pontos = [(x, y + math.sin(x * 0.045 + y * 0.35) * 2.4)
                  for x in range(0, tamanho + 16, 16)]
        d.line(pontos, fill=cor + (110,), width=2)
    for _ in range(4):  # nós
        kx, ky = rng.uniform(30, tamanho - 30), rng.uniform(30, tamanho - 30)
        for r in range(11, 1, -2):
            d.ellipse([kx - r * 1.8, ky - r, kx + r * 1.8, ky + r],
                      outline=escura + (90 + (11 - r) * 10,), width=2)
        d.ellipse([kx - 3, ky - 2, kx + 3, ky + 2], fill=escura + (200,))
    if tabuas:
        passo = tamanho / tabuas
        for i in range(tabuas + 1):
            y = i * passo
            d.line([(0, y), (tamanho, y)], fill=(52, 32, 16, 190), width=3)
            d.line([(0, y + 2), (tamanho, y + 2)], fill=clara + (90,), width=1)
    _grao(img, rng, 1500, 18)
    return img


def lona_listrada(tamanho=256):
    """Lona creme com listras bege, costuras e trama (tenda da referência)."""
    rng = random.Random(11)
    img = Image.new('RGB', (tamanho, tamanho), (238, 226, 198))
    d = ImageDraw.Draw(img, 'RGBA')
    listras = 6
    passo = tamanho / listras
    for i in range(listras):
        x = i * passo
        d.rectangle([x, 0, x + passo * 0.48, tamanho], fill=(178, 140, 96, 255))
        d.rectangle([x + passo * 0.48, 0, x + passo * 0.56, tamanho],
                    fill=(252, 246, 226, 160))
        # costura tracejada na junta
        for y in range(4, tamanho, 14):
            d.line([(x + passo - 2, y), (x + passo - 2, y + 7)],
                   fill=(110, 82, 50, 170), width=2)
    _manchas(img, rng, 20, [(196, 168, 124), (160, 128, 88)], 14, 54, 26)
    d = ImageDraw.Draw(img, 'RGBA')
    for y in range(0, tamanho, 3):  # trama
        d.line([(0, y), (tamanho, y)], fill=(120, 96, 64, 22), width=1)
    for x in range(0, tamanho, 3):
        d.line([(x, 0), (x, tamanho)], fill=(255, 252, 240, 20), width=1)
    # sombra suave na base da lona (poeira do chão)
    for y in range(tamanho - 34, tamanho):
        a = int((y - (tamanho - 34)) / 34 * 52)
        d.line([(0, y), (tamanho, y)], fill=(128, 98, 62, a), width=1)
    return img


def pergaminho(tamanho=256, semente=7):
    rng = random.Random(semente)
    img = Image.new('RGB', (tamanho, tamanho), (240, 226, 190))
    _manchas(img, rng, 30, [(222, 198, 150), (202, 172, 118), (250, 242, 216)],
             16, 64, 34)
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(240):  # fibras
        x, y = rng.uniform(0, tamanho), rng.uniform(0, tamanho)
        d.line([(x, y), (x + rng.uniform(-9, 9), y + rng.uniform(-2, 2))],
               fill=(190, 160, 110, 60), width=1)
    # bordas escurecidas (idade)
    for i in range(14):
        a = int(90 * (1 - i / 14))
        d.rectangle([i, i, tamanho - i, tamanho - i],
                    outline=(146, 108, 62, a), width=1)
    return img


def quadro_desafio():
    """Pergaminho do quadro: título, sol nascente e pauta para os bilhetes 3D."""
    w, h = 512, 384
    img = pergaminho(512, 13).resize((w, h))
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([16, 16, w - 16, h - 16], outline=(110, 76, 42, 200), width=4)
    d.rectangle([26, 26, w - 26, h - 26], outline=(110, 76, 42, 110), width=2)
    texto = 'Desafio diário'
    f = fonte(56)
    caixa = d.textbbox((0, 0), texto, font=f)
    x = (w - (caixa[2] - caixa[0])) / 2
    d.text((x, 40), texto, font=f, fill=(84, 52, 26, 255))
    # sol nascente
    cx, cy, r = w // 2, 176, 34
    d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=(217, 164, 65, 255))
    for i in range(1, 8):
        a = math.pi + i * math.pi / 8
        d.line([(cx + math.cos(a) * (r + 8), cy + math.sin(a) * (r + 8)),
                (cx + math.cos(a) * (r + 24), cy + math.sin(a) * (r + 24))],
               fill=(217, 164, 65, 255), width=6)
    d.line([(cx - 96, cy + 4), (cx + 96, cy + 4)], fill=(110, 76, 42, 170), width=4)
    # pauta discreta atrás dos bilhetes
    for y in range(232, h - 44, 26):
        d.line([(56, y), (w - 56, y)], fill=(150, 118, 78, 70), width=2)
    return img


def placa(texto, semente=3):
    """Placa de madeira com nome entalhado (Biblioteca / Recompensas)."""
    w, h = 512, 176
    img = madeira((172, 118, 64), (122, 78, 40), (206, 156, 96), semente, 512)
    img = img.resize((w, h))
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([10, 10, w - 10, h - 10], outline=(74, 46, 22, 220), width=5)
    tamanho = 74
    while tamanho > 30:
        f = fonte(tamanho)
        caixa = d.textbbox((0, 0), texto, font=f)
        if caixa[2] - caixa[0] < w - 70:
            break
        tamanho -= 6
    caixa = d.textbbox((0, 0), texto, font=f)
    x = (w - (caixa[2] - caixa[0])) / 2 - caixa[0]
    y = (h - (caixa[3] - caixa[1])) / 2 - caixa[1]
    d.text((x, y + 3), texto, font=f, fill=(255, 228, 172, 150))  # luz do entalhe
    d.text((x, y), texto, font=f, fill=(66, 38, 18, 255))
    for px, py in ((26, 26), (w - 26, 26), (26, h - 26), (w - 26, h - 26)):
        d.ellipse([px - 6, py - 6, px + 6, py + 6], fill=(90, 92, 98, 255),
                  outline=(52, 54, 60, 255), width=2)
    return img


def pedra(tamanho=256):
    rng = random.Random(17)
    img = Image.new('RGB', (tamanho, tamanho), (150, 144, 132))
    _manchas(img, rng, 44, [(122, 116, 104), (172, 164, 148), (104, 100, 92),
                            (186, 178, 160)], 12, 58, 44)
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(9):  # fissuras
        x, y = rng.uniform(0, tamanho), rng.uniform(0, tamanho)
        pontos = [(x, y)]
        for _ in range(5):
            x += rng.uniform(-34, 34)
            y += rng.uniform(-14, 30)
            pontos.append((x, y))
        d.line(pontos, fill=(84, 80, 72, 130), width=2)
    _grao(img, rng, 4200, 30)
    return img


def metal(tamanho=128):
    rng = random.Random(19)
    img = Image.new('RGB', (tamanho, tamanho), (146, 152, 160))
    d = ImageDraw.Draw(img, 'RGBA')
    for x in range(tamanho):  # escovado vertical
        v = rng.randint(-16, 16)
        d.line([(x, 0), (x, tamanho)], fill=(146 + v, 152 + v, 160 + v, 120))
    _manchas(img, rng, 10, [(110, 104, 96), (128, 96, 70)], 6, 26, 30)
    return img


def folhagem(tamanho=256):
    """Agulhas de pinheiro com alfa (recorte nas bordas das copas)."""
    rng = random.Random(23)
    img = Image.new('RGBA', (tamanho, tamanho), (26, 60, 34, 255))
    d = ImageDraw.Draw(img, 'RGBA')
    tons = [(18, 46, 26), (28, 72, 38), (42, 98, 48), (64, 124, 60),
            (92, 148, 76)]
    for _ in range(2400):
        x, y = rng.uniform(-8, tamanho), rng.uniform(-8, tamanho)
        a = math.pi / 2 + rng.uniform(-0.75, 0.75)  # agulhas caindo
        comp = rng.uniform(9, 24)
        cor = rng.choice(tons)
        d.line([(x, y), (x + math.cos(a) * comp, y + math.sin(a) * comp)],
               fill=cor + (235,), width=rng.choice((2, 2, 3)))
    # franja transparente na base (v da textura = borda da copa)
    alfa = img.split()[3]
    da = ImageDraw.Draw(alfa)
    for x in range(tamanho):
        corte = tamanho - 46 - int(26 * abs(math.sin(x * 0.11)))
        da.rectangle([x, corte, x, tamanho], fill=0)
    img.putalpha(alfa)
    # v=0 do UV é a borda externa da copa: a franja fica no topo da imagem
    return img.transpose(Image.FLIP_TOP_BOTTOM)


def casca(tamanho=128):
    rng = random.Random(29)
    img = Image.new('RGB', (tamanho, tamanho * 2), (96, 66, 42))
    d = ImageDraw.Draw(img, 'RGBA')
    for x in range(0, tamanho, 5):
        tom = rng.randint(-22, 26)
        pontos = [(x + math.sin(y * 0.05 + x) * 3, y)
                  for y in range(0, tamanho * 2 + 16, 16)]
        d.line(pontos, fill=(96 + tom, 66 + tom // 2, 42 + tom // 3, 200), width=4)
    _grao(img, rng, 1600, 24)
    return img


def tecido(tamanho=128):
    """Trama clara para tingir pela cor do material (capas, tapete, couro)."""
    img = Image.new('RGB', (tamanho, tamanho), (238, 238, 238))
    d = ImageDraw.Draw(img, 'RGBA')
    for i in range(0, tamanho, 3):
        d.line([(0, i), (tamanho, i)], fill=(196, 196, 196, 130), width=1)
        d.line([(i, 0), (i, tamanho)], fill=(255, 255, 255, 130), width=1)
    return img


def pagina(tamanho=256):
    rng = random.Random(31)
    img = pergaminho(tamanho, 37)
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([26, 30, 62, 66], outline=(150, 52, 40, 220), width=3)
    d.text((34, 34), 'A', font=fonte(30), fill=(150, 52, 40, 255))
    y = 38
    while y < tamanho - 34:
        x0 = 74 if y < 72 else 30
        x = x0
        while x < tamanho - 44:
            comp = rng.uniform(16, 40)
            d.line([(x, y), (min(x + comp, tamanho - 30), y)],
                   fill=(96, 72, 48, 190), width=3)
            x += comp + 9
        y += 17
    return img


def tapete(tamanho=256):
    img = Image.new('RGB', (tamanho, tamanho), (152, 70, 48))
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle([8, 8, tamanho - 8, tamanho - 8], outline=(222, 172, 92, 255), width=6)
    d.rectangle([24, 24, tamanho - 24, tamanho - 24], outline=(120, 44, 36, 255), width=4)
    for cx in range(48, tamanho - 30, 52):
        for cy in range(48, tamanho - 30, 52):
            d.polygon([(cx, cy - 16), (cx + 16, cy), (cx, cy + 16), (cx - 16, cy)],
                      outline=(232, 196, 120, 220), width=3)
    _grao(img, random.Random(41), 2000, 20)
    return img


def couro(tamanho=128):
    rng = random.Random(43)
    img = Image.new('RGB', (tamanho, tamanho), (206, 196, 188))
    _manchas(img, rng, 26, [(176, 164, 152), (226, 218, 208)], 10, 40, 40)
    _grao(img, rng, 2400, 26)
    return img


def corda(tamanho=64):
    img = Image.new('RGB', (tamanho, tamanho), (188, 158, 110))
    d = ImageDraw.Draw(img, 'RGBA')
    for i in range(-tamanho, tamanho * 2, 10):
        d.line([(i, tamanho), (i + tamanho, 0)], fill=(140, 110, 70, 200), width=4)
        d.line([(i + 4, tamanho), (i + 4 + tamanho, 0)],
               fill=(222, 196, 148, 160), width=2)
    return img


def cinzas(tamanho=128):
    rng = random.Random(47)
    img = Image.new('RGB', (tamanho, tamanho), (96, 88, 80))
    _manchas(img, rng, 30, [(62, 56, 50), (128, 120, 110), (44, 40, 38)], 8, 36, 50)
    d = ImageDraw.Draw(img, 'RGBA')
    for _ in range(46):  # brasas entre as cinzas
        x, y = rng.uniform(14, tamanho - 14), rng.uniform(14, tamanho - 14)
        r = rng.uniform(1.5, 4)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 122, 38, 230))
    return img


def interior_tenda(tamanho=128):
    img = Image.new('RGB', (tamanho, tamanho), (38, 26, 16))
    camada = Image.new('RGBA', (tamanho, tamanho), (0, 0, 0, 0))
    d = ImageDraw.Draw(camada)
    for r in range(58, 4, -4):
        a = int(150 * (1 - r / 62))
        d.ellipse([tamanho/2 - r, tamanho * 0.72 - r, tamanho/2 + r,
                   tamanho * 0.72 + r], fill=(255, 166, 84, a))
    camada = camada.filter(ImageFilter.GaussianBlur(8))
    return Image.alpha_composite(img.convert('RGBA'), camada).convert('RGB')


def espiral(tamanho=64):
    """Ponta do pergaminho enrolado."""
    img = Image.new('RGB', (tamanho, tamanho), (232, 212, 168))
    d = ImageDraw.Draw(img, 'RGBA')
    for r in range(29, 3, -5):
        d.ellipse([tamanho/2 - r, tamanho/2 - r, tamanho/2 + r, tamanho/2 + r],
                  outline=(168, 138, 92, 220), width=3)
    return img


def gerar():
    """{nome: (bytes, mime)} de todas as texturas usadas pelos modelos."""
    return {
        'madeira': _codificar(madeira()),
        'madeira-escura': _codificar(madeira((116, 74, 40), (78, 48, 26),
                                             (150, 104, 62), 53)),
        'madeira-clara': _codificar(madeira((188, 140, 86), (142, 98, 56),
                                            (220, 178, 122), 59)),
        # grão ao longo de V (postes, pernas, tábuas da tampa do baú)
        'madeira-vertical': _codificar(madeira().transpose(Image.ROTATE_90)),
        'madeira-escura-vertical': _codificar(
            madeira((116, 74, 40), (78, 48, 26), (150, 104, 62), 53)
            .transpose(Image.ROTATE_90)),
        # juntas verticais das aduelas do barril
        'madeira-tabuas': _codificar(
            madeira(tabuas=6).transpose(Image.ROTATE_90)),
        'lona-listrada': _codificar(lona_listrada()),
        'pergaminho': _codificar(pergaminho()),
        'quadro-desafio': _codificar(quadro_desafio(), qualidade=88),
        'placa-biblioteca': _codificar(placa('Biblioteca', 61), qualidade=88),
        'placa-recompensas': _codificar(placa('Recompensas', 67), qualidade=88),
        'pedra': _codificar(pedra()),
        'metal': _codificar(metal()),
        'folhagem': _codificar(folhagem(), 'PNG'),
        'casca': _codificar(casca()),
        'tecido': _codificar(tecido()),
        'pagina': _codificar(pagina(), qualidade=88),
        'tapete': _codificar(tapete()),
        'couro': _codificar(couro()),
        'corda': _codificar(corda()),
        'cinzas': _codificar(cinzas()),
        'interior-tenda': _codificar(interior_tenda()),
        'espiral-pergaminho': _codificar(espiral()),
    }
