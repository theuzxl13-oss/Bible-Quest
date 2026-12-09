#!/usr/bin/env python3
"""Valida os GLB do acampamento: estrutura, nós, materiais, limites.

Uso: python3 tools/acampamento/validar.py [pasta-modelos]
Sai com código 1 se algum modelo falhar.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from previa import accessor, ler_glb, malhas_do_modelo  # noqa: E402

# arquivo: (nós obrigatórios, materiais obrigatórios, altura máx., triângulos máx.)
ESPERADO = {
    'tenda.glb': (['Tenda', 'Lona_esquerda', 'Frente_direita', 'Interior'],
                  ['LonaListrada', 'Corda', 'Tapete'], 2.6, 6000),
    'mesa-biblioteca.glb': (['MesaBiblioteca', 'Placa_Biblioteca',
                             'Livro_aberto', 'Pergaminhos', 'Barril_sob_mesa'],
                            ['Madeira', 'PlacaBiblioteca', 'Pergaminho',
                             'Pagina'], 1.35, 12000),
    'quadro-desafio.glb': (['QuadroDesafio', 'Pergaminho', 'Bilhetes'],
                           ['QuadroDesafio', 'MadeiraEscura', 'Bilhete'],
                           2.45, 9000),
    'bau-recompensas.glb': (['BauRecompensas', 'Tampa', 'Tesouro',
                             'Placa_Recompensas', 'Fechadura'],
                            ['Madeira', 'Metal', 'Couro', 'PlacaRecompensas'],
                            0.9, 14000),
    'fogueira.glb': (['Fogueira', 'Pedra_01', 'Tronco_1', 'Brasas'],
                     ['Pedra', 'Casca', 'Cinzas', 'Brasa'], 0.6, 7000),
    'pinheiro.glb': (['Pinheiro', 'Tronco', 'Copa_1', 'Copa_6'],
                     ['Folhagem', 'Casca'], 3.8, 6000),
    'barril.glb': (['Barril', 'Corpo', 'Aro_1'],
                   ['MadeiraTabuas', 'MetalEscuro'], 0.75, 5000),
}
TAMANHO_MAX = 420 * 1024


def validar(caminho):
    erros = []
    arquivo = os.path.basename(caminho)
    tamanho = os.path.getsize(caminho)
    if tamanho > TAMANHO_MAX:
        erros.append(f'{tamanho} bytes > limite {TAMANHO_MAX}')
    gltf, binario = ler_glb(caminho)
    if gltf['asset']['version'] != '2.0':
        erros.append('versão glTF diferente de 2.0')
    for img in gltf.get('images', []):
        if 'uri' in img:
            erros.append(f"imagem externa: {img.get('name')}")
        if img.get('mimeType') not in ('image/jpeg', 'image/png'):
            erros.append(f"mime inesperado: {img.get('mimeType')}")
    for view in gltf['bufferViews']:
        if view.get('byteOffset', 0) + view['byteLength'] > len(binario):
            erros.append('bufferView fora do buffer binário')
    nomes_nos = {n['name'] for n in gltf['nodes']}
    nomes_materiais = {m['name'] for m in gltf['materials']}
    malhas, _ = malhas_do_modelo(gltf, binario)
    triangulos = 0
    minimos = [1e9] * 3
    maximos = [-1e9] * 3
    for nome, pos, nor, uv, cor, idx, mat in malhas:
        triangulos += len(idx) // 3
        if len(idx) % 3:
            erros.append(f'{nome}: índices não múltiplos de 3')
        if idx.max() >= len(pos):
            erros.append(f'{nome}: índice fora dos vértices')
        normas = (nor ** 2).sum(axis=1) ** 0.5
        if (abs(normas - 1) > 0.08).any():
            erros.append(f'{nome}: normais não unitárias')
        for k in range(3):
            minimos[k] = min(minimos[k], pos[:, k].min())
            maximos[k] = max(maximos[k], pos[:, k].max())
    esperado = ESPERADO.get(arquivo)
    if esperado:
        nos, mats, altura_max, tris_max = esperado
        for nome in nos:
            if nome not in nomes_nos:
                erros.append(f'nó obrigatório em falta: {nome}')
        for nome in mats:
            if nome not in nomes_materiais:
                erros.append(f'material obrigatório em falta: {nome}')
        if maximos[1] > altura_max:
            erros.append(f'altura {maximos[1]:.2f} > {altura_max}')
        if triangulos > tris_max:
            erros.append(f'{triangulos} triângulos > {tris_max}')
    if minimos[1] < -0.05:
        erros.append(f'base abaixo do chão: y mínimo {minimos[1]:.3f}')
    caixa = '×'.join(f'{maximos[k] - minimos[k]:.2f}' for k in range(3))
    print(f"{arquivo}: {tamanho / 1024:.1f} KiB, {len(malhas)} partes, "
          f"{triangulos} triângulos, {len(nomes_materiais)} materiais, "
          f"{len(gltf.get('images', []))} texturas, caixa {caixa} m"
          + ('' if not erros else '  ERROS: ' + '; '.join(erros)))
    return not erros


def main():
    base = os.path.dirname(os.path.abspath(__file__))
    pasta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
        base, '..', '..', 'public', 'models', 'acampamento')
    ok = True
    for arquivo in sorted(ESPERADO):
        caminho = os.path.join(pasta, arquivo)
        if not os.path.exists(caminho):
            print(f'{arquivo}: EM FALTA')
            ok = False
            continue
        ok = validar(caminho) and ok
    print('todos os modelos válidos' if ok else 'há modelos inválidos')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
