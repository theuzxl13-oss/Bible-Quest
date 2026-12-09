#!/usr/bin/env python3
"""Constrói os GLB dos elementos principais do acampamento.

Uso:  python3 tools/acampamento/construir.py [pasta-de-saida]
Requer: Python 3.10+ e Pillow (texturas). Sem Blender nem rede.

Os modelos seguem as dimensões/âncoras que a cena já usa
(src/character3d/acampamento.ts): frente para +Z, base em y=0, metros.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from geometria import (Malha, Modelo, No, caixa, cilindro, compor, disco,
                       esfera, escrever_glb, extrudir, juntar, lathe,
                       pedra_malha, rot_x, rot_y, rot_z, escala, superficie,
                       toro, translacao, tubo_entre)
import texturas

# ---------- materiais (nome -> especificação; textura embutida) ----------

def _mat(textura=None, cor=(1, 1, 1), rugosidade=0.86, metalico=0.0,
         dupla=False, emissivo=None, alpha=None):
    m = {'cor': [*cor, 1.0], 'rugosidade': rugosidade, 'metalico': metalico}
    if textura:
        m['textura'] = textura
    if dupla:
        m['dupla_face'] = True
    if emissivo:
        m['emissivo'] = list(emissivo)
    if alpha:
        m['alpha'] = alpha
    return m


MATERIAIS = {
    'Madeira': _mat('madeira'),
    'MadeiraEscura': _mat('madeira-escura'),
    'MadeiraClara': _mat('madeira-clara'),
    'MadeiraVertical': _mat('madeira-vertical'),
    'MadeiraEscuraVertical': _mat('madeira-escura-vertical'),
    'MadeiraTabuas': _mat('madeira-tabuas'),
    'LonaListrada': _mat('lona-listrada', rugosidade=0.95, dupla=True),
    'Pergaminho': _mat('pergaminho', rugosidade=0.95, dupla=True),
    'Bilhete': _mat('pergaminho', cor=(1.04, 1.02, 0.98), rugosidade=0.95,
                    dupla=True),
    'QuadroDesafio': _mat('quadro-desafio', rugosidade=0.95, dupla=True),
    'PlacaBiblioteca': _mat('placa-biblioteca', rugosidade=0.9),
    'PlacaRecompensas': _mat('placa-recompensas', rugosidade=0.9),
    'Pedra': _mat('pedra', cor=(0.94, 0.92, 0.88), rugosidade=0.97),
    'Metal': _mat('metal', rugosidade=0.42, metalico=0.72),
    'MetalEscuro': _mat('metal', cor=(0.52, 0.54, 0.58), rugosidade=0.5,
                        metalico=0.7),
    'Ouro': _mat('metal', cor=(1.0, 0.76, 0.32), rugosidade=0.32, metalico=0.85),
    'Folhagem': _mat('folhagem', cor=(0.74, 0.84, 0.74), rugosidade=0.95, dupla=True, alpha='MASK'),
    'Casca': _mat('casca', rugosidade=0.98),
    'TecidoVermelho': _mat('tecido', cor=(0.62, 0.2, 0.16), rugosidade=0.92),
    'TecidoAzul': _mat('tecido', cor=(0.2, 0.32, 0.52), rugosidade=0.92),
    'TecidoVerde': _mat('tecido', cor=(0.34, 0.48, 0.28), rugosidade=0.92),
    'TecidoCreme': _mat('tecido', cor=(0.94, 0.88, 0.74), rugosidade=0.95),
    'Pagina': _mat('pagina', rugosidade=0.95, dupla=True),
    'Tapete': _mat('tapete', rugosidade=0.97),
    'Couro': _mat('couro', cor=(0.52, 0.34, 0.2), rugosidade=0.8),
    'CouroEscuro': _mat('couro', cor=(0.36, 0.22, 0.13), rugosidade=0.82),
    'Corda': _mat('corda', rugosidade=0.97),
    'Cinzas': _mat('cinzas', rugosidade=1.0),
    'InteriorTenda': _mat('interior-tenda', rugosidade=1.0,
                          emissivo=(0.32, 0.16, 0.05)),
    'EspiralPergaminho': _mat('espiral-pergaminho', rugosidade=0.95),
    'TopoTronco': _mat('espiral-pergaminho', cor=(0.86, 0.7, 0.5),
                       rugosidade=0.95),
    'Carvao': _mat('madeira-escura', cor=(0.3, 0.26, 0.24), rugosidade=1.0),
    'Brasa': _mat(None, cor=(0.45, 0.14, 0.03), rugosidade=1.0,
                  emissivo=(1.0, 0.36, 0.06)),
    'ChamaLamparina': _mat(None, cor=(1.0, 0.72, 0.24), rugosidade=0.6,
                           emissivo=(1.0, 0.62, 0.16)),
    'Gema': _mat(None, cor=(0.72, 0.22, 0.4), rugosidade=0.22, metalico=0.1),
    'Alfinete': _mat(None, cor=(0.66, 0.16, 0.12), rugosidade=0.35),
    'Tinta': _mat(None, cor=(0.36, 0.27, 0.18), rugosidade=0.9),
    'Pena': _mat('tecido', cor=(0.97, 0.95, 0.9), rugosidade=0.95, dupla=True),
}

TEXTURAS = None  # preenchido em main()


def montar(nome, raiz):
    """Recorta materiais/texturas para só os usados pelo modelo."""
    usados = {m.material for m in _malhas(raiz)}
    mats = {n: MATERIAIS[n] for n in MATERIAIS if n in usados}
    imgs = {s['textura']: TEXTURAS[s['textura']]
            for s in mats.values() if s.get('textura')}
    return Modelo(nome, raiz, mats, imgs)


def _malhas(no):
    yield from no.malhas
    for f in no.filhos:
        yield from _malhas(f)


# ---------- atalhos de posicionamento ----------

def mover(m, x=0.0, y=0.0, z=0.0, rx=0.0, ry=0.0, rz=0.0, s=1.0):
    if isinstance(s, (int, float)):
        s = (s, s, s)
    return m.transformar(compor(translacao(x, y, z), rot_y(ry), rot_x(rx),
                                rot_z(rz), escala(*s)))


def caixa_em(nome, mat, w, h, d, x, y, z, raio=0.02, uv=1.1, eixo='xy',
             rx=0.0, ry=0.0, rz=0.0):
    return mover(caixa(nome, mat, w, h, d, raio, uv, eixo), x, y, z, rx, ry, rz)


def cilindro_em(nome, mat, r0, r1, h, x, y, z, seg=14, uv=(2.0, 1.0),
                rx=0.0, ry=0.0, rz=0.0):
    return mover(cilindro(nome, mat, r0, r1, h, seg, uv), x, y, z, rx, ry, rz)


def esfera_em(nome, mat, r, x, y, z, s=(1, 1, 1), seg=12, aneis=9):
    return mover(esfera(nome, mat, r, seg, aneis), x, y, z, s=s)


def placa_entalhada(nome, mat, w, h, espessura=0.04):
    """Placa de madeira com entalhes nas laterais (como a da referência)."""
    a, b = w / 2, h / 2
    entalhe = min(0.05, h * 0.28)
    pontos = [(-a, -b), (a, -b), (a - entalhe, 0), (a, b), (-a, b),
              (-a + entalhe, 0)]
    return extrudir(nome, mat, pontos, espessura, bevel=0.012,
                    uv_esc=(1.0 / w, 1.0 / h))


# ---------- tenda listrada ----------

def tenda():
    w, d, h = 1.25, 1.35, 2.0  # mesma caixa da tenda procedural
    partes = []

    def agua(lado):
        # superfície com caimento (sag) entre a cumeeira e a beira
        def ponto(u, v):
            z = (-d - 0.07) + u * (2 * d + 0.14) if lado < 0 else \
                (d + 0.07) - u * (2 * d + 0.14)
            queda = math.sin(v * math.pi) * 0.075 + \
                math.sin(u * math.pi) * math.sin(v * math.pi) * 0.035
            x = lado * w * (1 - v) - lado * math.sin(v * math.pi) * 0.02
            y = 0.03 + v * (h - 0.03) - queda
            return (x, y, z)
        nome = 'Lona_esquerda' if lado < 0 else 'Lona_direita'
        return superficie(nome, 'LonaListrada', 12, 9, ponto, (1.15, 1.25))

    partes += [agua(-1), agua(1)]

    def frente(lado):
        # painel frontal com a abertura; a aba inferior abre para fora
        def ponto(u, v):
            y = v * h
            meia = w * (1 - v) + 0.001
            abertura = 0.52 * max(0.0, 1 - y / 1.56)
            x_interno = abertura + (1 - v) ** 2 * 0.36
            x = lado * (meia + (x_interno - meia) * u)
            z = d + (u ** 2) * (1 - v) ** 2 * 0.4 + math.sin(u * math.pi) * 0.025
            return (x, y, z)
        nome = 'Frente_esquerda' if lado < 0 else 'Frente_direita'
        return superficie(nome, 'LonaListrada', 8, 10, ponto, (0.6, 1.25))

    partes += [frente(-1), frente(1)]

    def fundo(u, v):
        y = v * h
        meia = w * (1 - v) + 0.001
        return (meia - 2 * meia * u, y, -d - math.sin(u * math.pi) * 0.03)
    partes.append(superficie('Fundo', 'LonaListrada', 8, 8, fundo, (1.6, 1.5)))

    # interior escuro e quente, recuado da abertura
    def interior(u, v):
        y = v * 1.62
        meia = 0.58 * (1 - v * 0.92)
        return (-meia + 2 * meia * u, y, d - 0.62)
    partes.append(superficie('Interior', 'InteriorTenda', 4, 6, interior))
    # caixote e coberta enrolada visíveis na entrada
    partes.append(caixa_em('Caixote', 'MadeiraTabuas', 0.42, 0.3, 0.34,
                           -0.34, 0.15, d - 0.34, raio=0.02, ry=0.18))
    partes.append(cilindro_em('Coberta_enrolada', 'TecidoVermelho', 0.09, 0.09,
                              0.44, -0.34, 0.39, d - 0.34, seg=12,
                              uv=(2, 1), rz=math.pi / 2, ry=0.18))
    # bordas enroladas das abas + laços de couro
    for lado, rotulo in ((-1, 'esquerda'), (1, 'direita')):
        partes.append(tubo_entre(f'Borda_aba_{rotulo}', 'LonaListrada',
                                 (lado * 0.88, 0.04, d + 0.4),
                                 (lado * 0.03, 1.58, d + 0.03),
                                 0.042, 0.03, segmentos=10, uv_rep=(1, 4)))
        partes.append(mover(toro(f'Laco_{rotulo}', 'Couro', 0.055, 0.018,
                                 seg=12, seg_tubo=6),
                            lado * 0.8, 0.52, d + 0.3, rx=0.4, ry=lado * 0.5))
        partes.append(esfera_em(f'No_{rotulo}', 'CouroEscuro', 0.035,
                                lado * 0.8, 0.44, d + 0.33))
    # mastros, cumeeira e ponteiras
    for z, rotulo in ((d + 0.07, 'frente'), (-d - 0.07, 'fundo')):
        partes.append(cilindro_em(f'Mastro_{rotulo}', 'MadeiraEscuraVertical',
                                  0.045, 0.038, h + 0.42, 0, (h + 0.42) / 2, z,
                                  seg=10, uv=(2, 3)))
        partes.append(esfera_em(f'Ponteira_{rotulo}', 'MadeiraEscura', 0.062,
                                0, h + 0.45, z, s=(1, 0.85, 1)))
    partes.append(tubo_entre('Cumeeira', 'MadeiraEscuraVertical',
                             (0, h + 0.05, -d - 0.24), (0, h + 0.05, d + 0.24),
                             0.038, segmentos=10, uv_rep=(2, 4)))
    # cordas de beira na frente, tirantes e estacas
    for lado in (-1, 1):
        partes.append(tubo_entre(f'Corda_beira_{lado}', 'Corda',
                                 (lado * w, 0.05, d + 0.09), (0, h, d + 0.09),
                                 0.02, segmentos=6, uv_rep=(1, 6)))
        for sz in (-1, 1):
            topo = (lado * w * 0.94, 0.82, sz * d * 0.92)
            chao = (lado * (w + 0.42), 0.04, sz * (d + 0.34))
            partes.append(tubo_entre(f'Tirante_{lado}_{sz}', 'Corda', topo,
                                     chao, 0.012, segmentos=5, uv_rep=(1, 5)))
            partes.append(cilindro_em(f'Estaca_{lado}_{sz}',
                                      'MadeiraEscuraVertical', 0.018, 0.03,
                                      0.3, chao[0], 0.1, chao[2], seg=7,
                                      rz=lado * 0.35))
    # tapete da entrada
    partes.append(caixa_em('Tapete_entrada', 'Tapete', 1.15, 0.025, 0.78,
                           0, 0.014, d + 0.48, raio=0.01, uv=0.87, eixo='xz'))
    return montar('tenda', No('Tenda', partes))


# ---------- barril (reusado sob a mesa e no grupo de barris) ----------

def partes_barril(prefixo=''):
    perfil = [(0.001, 0.0), (0.2, 0.0), (0.245, 0.05), (0.272, 0.2),
              (0.282, 0.31), (0.272, 0.42), (0.245, 0.57), (0.2, 0.62),
              (0.001, 0.62)]
    partes = [lathe(prefixo + 'Corpo', 'MadeiraTabuas', perfil, 22,
                    uv_rep=(3, 1))]
    for i, (y, r) in enumerate(((0.1, 0.262), (0.31, 0.288), (0.52, 0.262))):
        arco = [(r, y - 0.028), (r + 0.008, y), (r, y + 0.028)]
        partes.append(lathe(f'{prefixo}Aro_{i + 1}', 'MetalEscuro', arco, 22,
                            uv_rep=(6, 1)))
    rebites = []
    for y, r in ((0.1, 0.27), (0.31, 0.296), (0.52, 0.27)):
        for i in range(8):
            a = i * math.tau / 8 + y
            rebites.append(esfera_em('rebite', 'Metal', 0.013,
                                     r * math.sin(a), y, r * math.cos(a),
                                     seg=7, aneis=5))
    partes.append(juntar(rebites, prefixo + 'Rebites', 'Metal'))
    partes.append(mover(disco(prefixo + 'Tampa', 'MadeiraTabuas', 0.205, 22),
                        0, 0.618, 0))
    partes.append(cilindro_em(prefixo + 'Batoque', 'MadeiraEscura', 0.035,
                              0.04, 0.05, 0.1, 0.63, 0.08, seg=10))
    return partes


def barril():
    return montar('barril', No('Barril', partes_barril()))


# ---------- mesa da Biblioteca ----------

def livro(nome, mat_capa, w, h, d):
    partes = [caixa_em(nome + '_capa', mat_capa, w, h, d, 0, 0, 0,
                       raio=0.012, uv=1.6, eixo='xz'),
              caixa_em(nome + '_paginas', 'TecidoCreme', w * 0.96, h * 0.72,
                       d * 0.94, w * 0.03, 0, 0, raio=0.008, uv=1.6,
                       eixo='xz')]
    for i, fx in enumerate((-0.32, 0.32)):
        partes.append(caixa_em(f'{nome}_friso_{i}', 'Ouro', 0.018, h * 1.02,
                               d * 1.01, fx * w, 0, 0, raio=0.004, uv=2))
    return partes


def mesa():
    partes = []
    # tampo de três tábuas com juntas
    for i in range(3):
        partes.append(caixa_em(f'Tampo_tabua_{i + 1}',
                               'Madeira' if i % 2 == 0 else 'MadeiraClara',
                               1.24, 0.07, 0.225, 0, 0.74 + (i % 2) * 0.004,
                               -0.24 + i * 0.24, raio=0.028, uv=0.85,
                               eixo='xz', rz=0.004 * (i - 1)))
    # saias sob o tampo
    partes.append(caixa_em('Saia_frente', 'MadeiraEscura', 1.06, 0.11, 0.045,
                           0, 0.655, 0.29, raio=0.015))
    partes.append(caixa_em('Saia_fundo', 'MadeiraEscura', 1.06, 0.11, 0.045,
                           0, 0.655, -0.29, raio=0.015))
    for lado in (-1, 1):
        partes.append(caixa_em(f'Saia_lateral_{lado}', 'MadeiraEscura', 0.045,
                               0.11, 0.54, lado * 0.53, 0.655, 0, raio=0.015,
                               eixo='zy'))
    # pernas com capitel e pé, levemente abertas
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 0.54, sz * 0.28
            partes.append(caixa_em(f'Perna_{sx}_{sz}', 'MadeiraEscuraVertical',
                                   0.09, 0.7, 0.09, x, 0.37, z, raio=0.025,
                                   uv=1.4, rz=-sx * 0.025, rx=sz * 0.025))
            partes.append(caixa_em(f'Pe_{sx}_{sz}', 'MadeiraEscura', 0.13,
                                   0.06, 0.13, x + sx * 0.012, 0.03,
                                   z + sz * 0.012, raio=0.02))
            partes.append(caixa_em(f'Capitel_{sx}_{sz}', 'MadeiraEscura',
                                   0.12, 0.07, 0.12, x, 0.685, z, raio=0.02))
    # travessas baixas
    partes.append(caixa_em('Travessa_frente', 'MadeiraEscura', 1.0, 0.055,
                           0.04, 0, 0.17, 0.28, raio=0.015))
    partes.append(caixa_em('Travessa_fundo', 'MadeiraEscura', 1.0, 0.055,
                           0.04, 0, 0.17, -0.28, raio=0.015))
    for lado in (-1, 1):
        partes.append(caixa_em(f'Travessa_lateral_{lado}', 'MadeiraEscura',
                               0.04, 0.055, 0.52, lado * 0.54, 0.17, 0,
                               raio=0.015, eixo='zy'))
    # placa "Biblioteca" no poste do canto (âncora do rótulo mantida)
    partes.append(cilindro_em('Poste_placa', 'MadeiraEscuraVertical', 0.028,
                              0.034, 0.46, -0.58, 0.99, -0.24, seg=9,
                              uv=(2, 2)))
    partes.append(esfera_em('Ponteira_placa', 'MadeiraEscura', 0.04,
                            -0.58, 1.24, -0.29))
    placa = placa_entalhada('Placa_Biblioteca', 'PlacaBiblioteca', 0.62, 0.22)
    partes.append(mover(placa, -0.3, 1.15, -0.24, rz=-0.03))
    # barril guardado sob a mesa
    sob = No('Barril_sob_mesa', [])
    for p in partes_barril('Sob_'):
        sob.malhas.append(mover(p, 0.1, 0, -0.02, s=0.82))
    # livro aberto
    aberto = No('Livro_aberto', [])
    aberto.malhas.append(caixa_em('Capa_aberta', 'TecidoVermelho', 0.54, 0.028,
                                  0.38, 0, 0, 0, raio=0.012, uv=1.6, eixo='xz'))
    for lado in (-1, 1):
        def pagina(u, v, lado=lado):
            x = lado * (0.015 + u * 0.235)
            y = 0.028 + math.sin(u * math.pi * 0.72) * 0.032
            z = 0.165 - v * 0.33
            return (x, y, z) if lado > 0 else (-x * -1, y, z)
        # u vai da lombada à borda; para a esquerda inverte-se o sentido
        if lado < 0:
            base = pagina
            pagina = lambda u, v, b=base: b(1 - u, v)  # noqa: E731
        aberto.malhas.append(superficie(
            f'Pagina_{"direita" if lado > 0 else "esquerda"}', 'Pagina',
            8, 6, pagina, (1, 1)))
    for p in aberto.malhas:
        mover(p, -0.1, 0.79, 0.1, ry=0.14)
    # pilha de livros fechados
    pilha = No('Pilha_livros', [])
    for i, mat in enumerate(('TecidoAzul', 'TecidoVermelho', 'TecidoVerde')):
        for p in livro(f'Livro_{i + 1}', mat, 0.31 - i * 0.02, 0.058,
                       0.23 - i * 0.012):
            pilha.malhas.append(mover(p, 0.42, 0.808 + i * 0.06, -0.15,
                                      ry=i * 0.26 - 0.14))
    # pergaminhos enrolados com fita
    rolos = No('Pergaminhos', [])
    for i in range(2):
        grupo = [cilindro_em(f'Rolo_{i + 1}', 'Pergaminho', 0.043, 0.043, 0.42,
                             0, 0, 0, seg=14, uv=(2, 1), rz=math.pi / 2)]
        for lado in (-1, 1):
            grupo.append(cilindro_em(f'Rolo_{i + 1}_ponta_{lado}',
                                     'EspiralPergaminho', 0.044, 0.044, 0.012,
                                     lado * 0.212, 0, 0, seg=14,
                                     rz=math.pi / 2))
        grupo.append(mover(toro(f'Rolo_{i + 1}_fita', 'TecidoVermelho', 0.046,
                                0.013, seg=14, seg_tubo=6),
                           0.05, 0, 0, ry=math.pi / 2))
        for p in grupo:
            rolos.malhas.append(mover(p, -0.4, 0.822, 0.14 + i * 0.12,
                                      ry=0.22 * i - 0.08))
    # folha solta com as pontas levantadas + tinteiro e pena
    def folha(u, v):
        x = -0.16 + u * 0.32
        z = 0.11 - v * 0.22
        y = 0.782 + (abs(u - 0.5) * 2) ** 3 * 0.03
        return (x + 0.18, y, z + 0.16)
    partes.append(superficie('Folha_solta', 'Pagina', 10, 6, folha))
    perfil_tinteiro = [(0.001, 0), (0.045, 0), (0.055, 0.03), (0.04, 0.065),
                       (0.028, 0.075), (0.034, 0.09)]
    partes.append(mover(lathe('Tinteiro', 'MetalEscuro', perfil_tinteiro, 14),
                        0.36, 0.775, 0.24))
    partes.append(tubo_entre('Cabo_pena', 'Pena', (0.36, 0.85, 0.24),
                             (0.47, 0.98, 0.17), 0.006, 0.003, segmentos=6))

    def pluma(u, v):
        # lâmina da pena ao longo do cabo
        base = (0.4 + u * 0.09, 0.9 + u * 0.1, 0.215 - u * 0.055)
        largura = math.sin(u * math.pi) * 0.045 * (v - 0.5)
        return (base[0] + largura * 0.4, base[1] + abs(v - 0.5) * 0.012,
                base[2] + largura)
    partes.append(superficie('Pluma', 'Pena', 8, 4, pluma))
    # lamparina de latão acesa
    perfil_lamp = [(0.001, 0), (0.075, 0), (0.09, 0.025), (0.06, 0.055),
                   (0.035, 0.07), (0.045, 0.09)]
    partes.append(mover(lathe('Lamparina', 'Ouro', perfil_lamp, 16),
                        0.52, 0.775, 0.2))
    partes.append(esfera_em('Chama_lamparina', 'ChamaLamparina', 0.03,
                            0.52, 0.915, 0.2, s=(0.75, 1.6, 0.75)))
    partes.append(mover(toro('Alca_lamparina', 'Ouro', 0.05, 0.01, seg=14,
                             seg_tubo=6, arco=math.pi),
                        0.585, 0.83, 0.2, rz=-math.pi / 2))
    raiz = No('MesaBiblioteca', partes, [sob, aberto, pilha, rolos])
    return montar('mesa-biblioteca', raiz)


# ---------- quadro do Desafio diário ----------

def quadro():
    partes = []
    for lado in (-1, 1):
        x = lado * 0.78
        partes.append(caixa_em(f'Poste_{lado}', 'MadeiraEscuraVertical', 0.12,
                               2.14, 0.12, x, 1.07, 0, raio=0.03, uv=1.6))
        partes.append(caixa_em(f'Capitel_poste_{lado}', 'MadeiraEscura', 0.19,
                               0.09, 0.19, x, 2.18, 0, raio=0.03))
        partes.append(esfera_em(f'Ponteira_poste_{lado}', 'MadeiraEscura',
                                0.055, x, 2.27, 0, s=(1, 0.8, 1)))
        partes.append(caixa_em(f'Pe_poste_{lado}', 'MadeiraEscura', 0.22, 0.13,
                               0.22, x, 0.065, 0, raio=0.03))
        # escora traseira e pedra ao pé do poste
        partes.append(tubo_entre(f'Escora_{lado}', 'MadeiraEscuraVertical',
                                 (x, 1.15, -0.05), (x, 0.03, -0.62), 0.035,
                                 0.045, segmentos=8, uv_rep=(2, 3)))
        partes.append(mover(pedra_malha(f'Pedra_pe_{lado}', 'Pedra', 0.17,
                                        3 + lado), x + lado * 0.08, 0.1, 0.14,
                            ry=lado))
    # travessas do topo e da base, com friso
    partes.append(caixa_em('Travessa_topo', 'MadeiraEscura', 1.84, 0.14, 0.16,
                           0, 2.07, 0.01, raio=0.04, uv=0.7))
    partes.append(caixa_em('Friso_topo', 'Madeira', 1.7, 0.045, 0.19,
                           0, 1.975, 0.01, raio=0.018, uv=0.7))
    partes.append(caixa_em('Travessa_base', 'MadeiraEscura', 1.74, 0.12, 0.14,
                           0, 0.8, 0.01, raio=0.035, uv=0.7))
    for lado in (-1, 1):
        partes.append(esfera_em(f'Remate_topo_{lado}', 'MadeiraEscura', 0.05,
                                lado * 0.9, 2.07, 0.01))
    # painel de tábuas horizontais
    for i in range(4):
        partes.append(caixa_em(f'Painel_tabua_{i + 1}',
                               'MadeiraClara' if i % 2 else 'Madeira',
                               1.52, 0.27, 0.07, 0, 1.02 + i * 0.285, 0,
                               raio=0.025, uv=0.75))
    # pergaminho ondulado preso ao painel, com varões nas pontas
    def pergaminho(u, v):
        x = -0.67 + u * 1.34
        y = 0.97 + v * 0.96
        z = 0.055 + math.sin(u * math.pi) * 0.018 + \
            (abs(u - 0.5) * 2) ** 3 * 0.03 + math.sin(v * 9 + u * 4) * 0.004
        return (x, y, z)
    partes.append(superficie('Pergaminho', 'QuadroDesafio', 14, 10, pergaminho))
    for y, rotulo in ((1.95, 'topo'), (0.95, 'base')):
        partes.append(cilindro_em(f'Varao_{rotulo}', 'MadeiraEscuraVertical',
                                  0.026, 0.026, 1.46, 0, y, 0.07, seg=10,
                                  uv=(2, 3), rz=math.pi / 2))
        for lado in (-1, 1):
            partes.append(esfera_em(f'Botao_varao_{rotulo}_{lado}',
                                    'MadeiraEscura', 0.042, lado * 0.75, y,
                                    0.07))
    # três bilhetes curvados com alfinete e linhas de escrita
    bilhetes = No('Bilhetes', [])
    for i, (x, y, rz) in enumerate(((-0.42, 1.16, -0.05), (0.0, 1.19, 0.035),
                                    (0.42, 1.15, -0.025))):
        def bilhete(u, v):
            bx = -0.135 + u * 0.27
            by = -0.17 + v * 0.34
            bz = (abs(u - 0.5) * 2) ** 2 * 0.02 + (1 - v) ** 3 * 0.035
            return (bx, by, bz)
        b = superficie(f'Bilhete_{i + 1}', 'Bilhete', 8, 8, bilhete, (0.5, 0.5))
        bilhetes.malhas.append(mover(b, x, y, 0.085, rz=rz))
        bilhetes.malhas.append(esfera_em(f'Alfinete_{i + 1}', 'Alfinete',
                                         0.024, x, y + 0.155, 0.115))
        for j in range(3):
            linha = caixa_em(f'Bilhete_{i + 1}_linha_{j + 1}', 'Tinta',
                             0.19 - (j % 2) * 0.055, 0.01, 0.003,
                             x - (j % 2) * 0.02, y + 0.07 - j * 0.085, 0.096,
                             raio=0.002, uv=1, rz=rz)
            bilhetes.malhas.append(linha)
    return montar('quadro-desafio', No('QuadroDesafio', partes, [bilhetes]))


# ---------- baú de Recompensas ----------

def bau():
    corpo = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            corpo.append(caixa_em(f'Pe_{sx}_{sz}', 'MadeiraEscura', 0.11, 0.1,
                                  0.11, sx * 0.32, 0.05, sz * 0.18, raio=0.025))
    corpo.append(caixa_em('Rodape', 'MadeiraEscura', 0.82, 0.07, 0.54, 0, 0.115,
                          0, raio=0.025, uv=0.9))
    # miolo escuro (não se vê pelas juntas) e tábuas das quatro faces
    corpo.append(caixa_em('Miolo', 'Carvao', 0.72, 0.4, 0.44, 0, 0.31, 0,
                          raio=0.03))
    for i in range(3):
        y = 0.205 + i * 0.135
        mat = 'Madeira' if i % 2 == 0 else 'MadeiraClara'
        corpo.append(caixa_em(f'Tabua_frente_{i + 1}', mat, 0.78, 0.128, 0.045,
                              0, y, 0.228, raio=0.018, uv=0.95))
        corpo.append(caixa_em(f'Tabua_fundo_{i + 1}', mat, 0.78, 0.128, 0.045,
                              0, y, -0.228, raio=0.018, uv=0.95))
        for lado in (-1, 1):
            corpo.append(caixa_em(f'Tabua_lateral_{lado}_{i + 1}', mat, 0.045,
                                  0.128, 0.44, lado * 0.368, y, 0, raio=0.018,
                                  uv=0.95, eixo='zy'))
    # aro superior
    corpo.append(caixa_em('Aro_frente', 'MadeiraEscura', 0.82, 0.055, 0.06,
                          0, 0.5, 0.235, raio=0.018, uv=0.9))
    corpo.append(caixa_em('Aro_fundo', 'MadeiraEscura', 0.82, 0.055, 0.06,
                          0, 0.5, -0.235, raio=0.018, uv=0.9))
    for lado in (-1, 1):
        corpo.append(caixa_em(f'Aro_lateral_{lado}', 'MadeiraEscura', 0.06,
                              0.055, 0.52, lado * 0.38, 0.5, 0, raio=0.018,
                              eixo='zy'))
    # cantoneiras de metal com rebites
    rebites = []
    for sx in (-1, 1):
        for sz in (-1, 1):
            corpo.append(caixa_em(f'Cantoneira_frente_{sx}_{sz}', 'Metal',
                                  0.09, 0.42, 0.02, sx * 0.345, 0.31, sz * 0.255,
                                  raio=0.008, uv=2))
            corpo.append(caixa_em(f'Cantoneira_lado_{sx}_{sz}', 'Metal', 0.02,
                                  0.42, 0.09, sx * 0.395, 0.31, sz * 0.205,
                                  raio=0.008, uv=2, eixo='zy'))
            for y in (0.16, 0.31, 0.46):
                rebites.append(esfera_em('rebite', 'MetalEscuro', 0.015,
                                         sx * 0.345, y, sz * 0.268,
                                         s=(1, 1, 0.6), seg=8, aneis=6))
    # cintas verticais que continuam pela tampa
    for x in (-0.27, 0.27):
        corpo.append(caixa_em(f'Cinta_frente_{x}', 'Metal', 0.078, 0.44, 0.022,
                              x, 0.31, 0.256, raio=0.008, uv=2))
        corpo.append(caixa_em(f'Cinta_fundo_{x}', 'Metal', 0.078, 0.44, 0.022,
                              x, 0.31, -0.256, raio=0.008, uv=2))
        for y in (0.17, 0.31, 0.45):
            rebites.append(esfera_em('rebite', 'MetalEscuro', 0.016, x, y,
                                     0.27, s=(1, 1, 0.6), seg=8, aneis=6))
    corpo.append(juntar(rebites, 'Rebites_corpo', 'MetalEscuro'))
    # alças laterais
    for lado in (-1, 1):
        corpo.append(caixa_em(f'Suporte_alca_{lado}', 'MetalEscuro', 0.025,
                              0.1, 0.18, lado * 0.4, 0.36, 0, raio=0.008,
                              eixo='zy'))
        corpo.append(mover(toro(f'Alca_{lado}', 'Metal', 0.08, 0.016, seg=16,
                                seg_tubo=7, arco=math.pi),
                           lado * 0.42, 0.34, 0, ry=math.pi / 2,
                           rz=math.pi))
    # fechadura: escudo, argola e buraco da chave
    escudo = [(-0.075, 0.07), (0.075, 0.07), (0.075, -0.03), (0, -0.11),
              (-0.075, -0.03)]
    corpo.append(mover(extrudir('Fechadura', 'MetalEscuro', escudo, 0.035,
                                bevel=0.01, uv_esc=3), 0, 0.43, 0.262))
    corpo.append(mover(toro('Argola_fechadura', 'Metal', 0.042, 0.011, seg=16,
                            seg_tubo=7), 0, 0.345, 0.29, rx=0.25))
    corpo.append(cilindro_em('Buraco_chave', 'Carvao', 0.021, 0.021, 0.012,
                             0, 0.455, 0.283, seg=12, rx=math.pi / 2))
    corpo.append(caixa_em('Fenda_chave', 'Carvao', 0.017, 0.04, 0.012,
                          0, 0.425, 0.283, raio=0.004))
    # placa "Recompensas" pendurada por cordas
    placa = placa_entalhada('Placa_Recompensas', 'PlacaRecompensas', 0.54, 0.18)
    corpo.append(mover(placa, 0, 0.205, 0.3, rx=0.07, rz=-0.02))
    for lado in (-1, 1):
        corpo.append(tubo_entre(f'Corda_placa_{lado}', 'Corda',
                                (lado * 0.045, 0.36, 0.285),
                                (lado * 0.19, 0.285, 0.305), 0.009,
                                segmentos=6, uv_rep=(1, 3)))
        corpo.append(mover(toro(f'Olhal_placa_{lado}', 'Metal', 0.02, 0.006,
                                seg=10, seg_tubo=5),
                           lado * 0.19, 0.29, 0.305))

    # tampa curva em nó próprio, com dobradiça atrás (a cena abre este nó)
    tampa = []
    raio_tampa = 0.262
    for i in range(5):
        phi0 = i * math.pi / 5 + 0.012
        phi1 = (i + 1) * math.pi / 5 - 0.012
        r = raio_tampa + (0.003 if i % 2 else 0.0)
        faixa = lathe(f'Tampa_tabua_{i + 1}',
                      'MadeiraVertical' if i % 2 == 0 else 'MadeiraClara',
                      [(r, -0.39), (r, 0.39)], 5, phi0=phi0, phi1=phi1,
                      uv_rep=(0.35, 1.0))
        # eixo Y do lathe -> eixo X; semicírculo para cima, centro em z=+0,25
        tampa.append(mover(faixa, 0, 0, 0.25, rz=math.pi / 2))
    # laterais semicirculares da tampa
    for lado in (-1, 1):
        pontos = [(0.262 * math.cos(a), 0.262 * math.sin(a))
                  for a in [i * math.pi / 10 for i in range(11)]]
        lateral = extrudir(f'Tampa_lateral_{lado}', 'MadeiraEscura', pontos,
                           0.04, bevel=0.01, uv_esc=1.4)
        tampa.append(mover(lateral, lado * 0.37, 0, 0.25, ry=math.pi / 2))
    # cintas sobre a tampa (metal nas laterais, couro no centro)
    for x, mat, larg in ((-0.27, 'Metal', 0.078), (0.27, 'Metal', 0.078),
                         (0.0, 'Couro', 0.1)):
        cinta = lathe(f'Tampa_cinta_{x}', mat,
                      [(raio_tampa + 0.012, -larg / 2),
                       (raio_tampa + 0.012, larg / 2)], 16,
                      phi0=-0.06, phi1=math.pi + 0.06, uv_rep=(2.5, 0.3))
        tampa.append(mover(cinta, x, 0, 0.25, rz=math.pi / 2))
    rebites_tampa = []
    for x in (-0.27, 0.27):
        for i in range(5):
            a = 0.25 + i * (math.pi - 0.5) / 4
            rebites_tampa.append(esfera_em(
                'rebite', 'MetalEscuro', 0.015, x,
                (raio_tampa + 0.02) * math.sin(a),
                0.25 + (raio_tampa + 0.02) * math.cos(a), seg=8, aneis=6))
    tampa.append(juntar(rebites_tampa, 'Rebites_tampa', 'MetalEscuro'))
    # lingueta da fechadura e lábio frontal da tampa
    tampa.append(caixa_em('Lingueta_fechadura', 'MetalEscuro', 0.09, 0.13,
                          0.025, 0, 0.045, 0.515, raio=0.01, uv=2))
    tampa.append(caixa_em('Labio_tampa', 'MadeiraEscura', 0.8, 0.05, 0.05,
                          0, 0.012, 0.5, raio=0.015, uv=0.9))
    no_tampa = No('Tampa', tampa, translacao_v=(0, 0.515, -0.25))

    # tesouro (visível só quando há recompensa pronta; a cena alterna)
    tesouro = []
    for i in range(14):
        a = i * 2.4
        tesouro.append(cilindro_em(f'Moeda_{i + 1}', 'Ouro', 0.045, 0.045,
                                   0.012, math.cos(a) * 0.24,
                                   0.53 + (i % 3) * 0.016, math.sin(a) * 0.13,
                                   seg=12, rx=math.sin(i) * 0.35,
                                   rz=math.cos(i) * 0.35))
    perfil_gema = [(0.001, -0.06), (0.05, -0.01), (0.035, 0.035), (0.001, 0.06)]
    tesouro.append(mover(lathe('Gema', 'Gema', perfil_gema, 8),
                         0.14, 0.58, 0.06, rz=0.3))
    perfil_taca = [(0.001, 0), (0.05, 0), (0.02, 0.03), (0.018, 0.08),
                   (0.055, 0.12), (0.06, 0.17)]
    tesouro.append(mover(lathe('Taca', 'Ouro', perfil_taca, 14),
                         -0.18, 0.52, -0.04, rz=0.12))
    for i in range(6):
        tesouro.append(esfera_em(f'Perola_{i + 1}', 'TecidoCreme', 0.024,
                                 -0.05 + i * 0.045, 0.545,
                                 0.14 - abs(i - 2.5) * 0.02, seg=10, aneis=8))
    no_tesouro = No('Tesouro', tesouro)

    raiz = No('BauRecompensas', corpo, [no_tampa, no_tesouro])
    return montar('bau-recompensas', raiz)


# ---------- fogueira (pedras e troncos; chamas são efeito da cena) ----------

def fogueira():
    partes = []

    def relevo(x, z):
        return 0.012 + 0.02 * max(0.0, 1 - math.hypot(x, z) / 0.5) + \
            0.006 * math.sin(x * 22) * math.cos(z * 19)
    partes.append(mover(disco('Cinzas', 'Cinzas', 0.52, 26, relevo=relevo),
                        0, 0.004, 0))
    partes.append(mover(disco('Leito_carvao', 'Carvao', 0.3, 20,
                              relevo=lambda x, z: 0.03 + 0.01 * math.sin(x * 30)),
                        0, 0.01, 0))
    # anel de pedras de tamanhos variados
    for i in range(12):
        a = i * math.tau / 12 + math.sin(i * 3.7) * 0.08
        r = 0.135 + (math.sin(i * 5.3) * 0.5 + 0.5) * 0.055
        pedra = pedra_malha(f'Pedra_{i + 1:02d}', 'Pedra', r, i * 1.7)
        partes.append(mover(pedra, math.cos(a) * 0.56, r * 0.64,
                            math.sin(a) * 0.56, ry=i * 1.3,
                            rz=math.sin(i * 2.1) * 0.18))
    # troncos cruzados em tenda, com pontas de corte claras
    for i in range(6):
        a = i * math.tau / 6 + 0.4
        base = (math.cos(a) * 0.4, 0.07, math.sin(a) * 0.4)
        topo = (math.cos(a + 0.5) * 0.08, 0.27, math.sin(a + 0.5) * 0.08)
        mat = 'Carvao' if i % 2 else 'Casca'
        partes.append(tubo_entre(f'Tronco_{i + 1}', mat, base, topo,
                                 0.062, 0.045, segmentos=9, uv_rep=(2, 2)))
        fora = (math.cos(a) * 0.44, 0.065, math.sin(a) * 0.44)
        partes.append(tubo_entre(f'Tronco_{i + 1}_corte', 'TopoTronco',
                                 base, fora, 0.06, 0.06, segmentos=9))
    # gravetos e brasas entre os troncos
    for i in range(5):
        a = i * 1.9
        partes.append(tubo_entre(f'Graveto_{i + 1}', 'Carvao',
                                 (math.cos(a) * 0.3, 0.05, math.sin(a) * 0.3),
                                 (math.cos(a + 2.2) * 0.28, 0.1,
                                  math.sin(a + 2.2) * 0.28),
                                 0.018, 0.012, segmentos=6))
    brasas = []
    for i in range(12):
        a = i * 2.4
        brasas.append(esfera_em('brasa', 'Brasa', 0.035 + (i % 3) * 0.01,
                                math.cos(a) * 0.17, 0.055, math.sin(a) * 0.17,
                                s=(1, 0.62, 1), seg=8, aneis=6))
    partes.append(juntar(brasas, 'Brasas', 'Brasa'))
    # pilha de lenha ao lado
    for i, (dx, dy, dz, ry) in enumerate(((0, 0.07, 0, 0.75), (0.02, 0.07, 0.15, 0.5),
                                          (0.01, 0.19, 0.07, 0.62))):
        cx, cz = -0.7 + dx, -0.58 + dz
        partes.append(cilindro_em(f'Lenha_{i + 1}', 'Casca', 0.065, 0.06, 0.62,
                                  cx, dy, cz, seg=10,
                                  uv=(2, 2), rz=math.pi / 2, ry=ry))
        partes.append(cilindro_em(f'Lenha_{i + 1}_corte', 'TopoTronco', 0.06,
                                  0.06, 0.015, cx + math.cos(ry) * 0.315, dy,
                                  cz - math.sin(ry) * 0.315, seg=10,
                                  rz=math.pi / 2, ry=ry))
    return montar('fogueira', No('Fogueira', partes))


# ---------- pinheiro ----------

def pinheiro():
    partes = []
    perfil_tronco = [(0.001, 0.0), (0.24, 0.0), (0.16, 0.12), (0.11, 0.5),
                     (0.085, 1.4), (0.06, 2.4), (0.035, 3.2), (0.012, 3.55)]
    partes.append(lathe('Tronco', 'Casca', perfil_tronco, 12, uv_rep=(3, 3)))
    # raízes aparentes
    raizes = []
    for i in range(5):
        a = i * math.tau / 5 + 0.4
        raizes.append(tubo_entre('raiz', 'Casca', (0, 0.16, 0),
                                 (math.cos(a) * 0.27, 0.01, math.sin(a) * 0.27),
                                 0.055, 0.025, segmentos=7, uv_rep=(2, 1)))
    partes.append(juntar(raizes, 'Raizes', 'Casca'))
    # galhos sob as copas
    galhos = []
    copas = [(0.95, 0.55, 0.78), (0.84, 1.12, 0.72), (0.7, 1.68, 0.66),
             (0.55, 2.2, 0.6), (0.4, 2.68, 0.54), (0.25, 3.1, 0.5)]
    for nivel, (raio, y, altura) in enumerate(copas):
        for i in range(5):
            a = i * math.tau / 5 + nivel * 0.7
            galhos.append(tubo_entre(
                'galho', 'Casca', (0, y + altura * 0.32, 0),
                (math.cos(a) * raio * 0.82, y + 0.04, math.sin(a) * raio * 0.82),
                0.03, 0.014, segmentos=6))
    partes.append(juntar(galhos, 'Galhos', 'Casca'))
    # copas em camadas caídas, com borda recortada e pontas mais claras
    for nivel, (raio, y, altura) in enumerate(copas):
        perfil = [(raio, y), (raio * 0.98, y + altura * 0.05),
                  (raio * 0.84, y + altura * 0.3),
                  (raio * 0.6, y + altura * 0.6),
                  (raio * 0.32, y + altura * 0.86), (0.03, y + altura)]

        def ondulacao(a, r, yy, nivel=nivel, raio=raio):
            borda = r / raio
            rr = r * (1 + 0.09 * math.sin(a * 9 + nivel * 2.1) * borda)
            return rr, yy + math.sin(a * 9 + nivel) * 0.055 * borda

        def cor(a, r, yy, nivel=nivel, raio=raio):
            luz = 0.66 + nivel * 0.045 + (r / raio) * 0.13
            return (luz * 0.92, luz, luz * 0.88)

        partes.append(lathe(f'Copa_{nivel + 1}', 'Folhagem', perfil, 30,
                            uv_rep=(7, 1), ondulacao=ondulacao, cor_fn=cor))
    # pinhas penduradas
    pinhas = []
    perfil_pinha = [(0.001, 0), (0.035, 0.02), (0.045, 0.07), (0.03, 0.12),
                    (0.001, 0.14)]
    for i in range(7):
        a = i * 2.3
        nivel = i % 3
        raio, y, _ = copas[nivel]
        pinha = lathe('pinha', 'MadeiraEscura', perfil_pinha, 9, uv_rep=(3, 2))
        pinhas.append(mover(pinha, math.cos(a) * raio * 0.8, y - 0.12,
                            math.sin(a) * raio * 0.8, rx=math.pi))
    partes.append(juntar(pinhas, 'Pinhas', 'MadeiraEscura'))
    return montar('pinheiro', No('Pinheiro', partes))


MODELOS = {
    'tenda.glb': tenda,
    'mesa-biblioteca.glb': mesa,
    'quadro-desafio.glb': quadro,
    'bau-recompensas.glb': bau,
    'fogueira.glb': fogueira,
    'pinheiro.glb': pinheiro,
    'barril.glb': barril,
}


def main():
    global TEXTURAS
    TEXTURAS = texturas.gerar()
    padrao = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                          '..', '..', 'public', 'models', 'acampamento')
    saida = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else padrao)
    os.makedirs(saida, exist_ok=True)
    for arquivo, construir in MODELOS.items():
        modelo = construir()
        caminho = os.path.join(saida, arquivo)
        tamanho = escrever_glb(modelo, caminho)
        tris = sum(m.triangulos for m in modelo.todas_malhas())
        print(f'{arquivo}: {tamanho / 1024:.1f} KiB, '
              f'{len(modelo.todas_malhas())} partes, {tris} triângulos, '
              f'{len(modelo.materiais)} materiais, '
              f'{len(modelo.imagens)} texturas')


if __name__ == '__main__':
    main()
