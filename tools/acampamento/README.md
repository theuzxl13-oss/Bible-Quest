# Modelos 3D do acampamento

Elementos principais da Central como modelos GLB reais, gerados por script
(sem Blender e sem rede): tenda listrada, mesa da Biblioteca, quadro do
Desafio diário, baú de Recompensas, fogueira (pedras/troncos; as chamas
continuam efeito da cena), pinheiro e barril.

## Como reconstruir

Requisitos: Python 3.10+ com Pillow (e numpy só para a prévia/validação).

```bash
python3 tools/acampamento/construir.py   # gera public/models/acampamento/*.glb
python3 tools/acampamento/validar.py     # estrutura, nós, materiais, limites
python3 tools/acampamento/previa.py      # folha de prévia em /tmp (conferência visual)
```

## Arquivos

| Arquivo | Função |
| --- | --- |
| `construir.py` | Monta cada modelo com partes nomeadas (ex.: `Lona_esquerda`, `Placa_Biblioteca`, `Tampa`, `Tesouro`, `Copa_1`) e materiais separados (madeira, lona listrada, pergaminho, metal, pedra...). |
| `geometria.py` | Primitivas com bevel/lathe/extrusão/superfícies com caimento, normais suaves e escrita do GLB (glTF 2.0 binário, texturas embutidas, normais/cores quantizadas). |
| `texturas.py` | Texturas pintadas com Pillow, determinísticas: veios de madeira, lona listrada com costuras, pergaminho, placas entalhadas com texto, pedra, metal, folhagem com alfa, casca, página, tapete... Nada é copiado da imagem-conceito. |
| `validar.py` | Confere nós/materiais obrigatórios, caixa envolvente, triângulos, tamanho, normais e que nenhuma imagem é externa. |
| `previa.py` | Rasterizador simples para conferir forma/orientação sem navegador. |

## Contrato com a cena

`src/character3d/acampamento.ts` carrega os GLB só na qualidade **alta**,
sem bloquear: o elemento procedural aparece primeiro e é substituído quando
o modelo chega (shaders compilados em paralelo). Na qualidade **leve** fica
só o procedural, sem download; se um GLB falhar, o procedural permanece.
Céu, colinas, montanhas, grama e florestas distantes seguem procedurais.

Convenções dos modelos (as mesmas âncoras do procedural):

- metros, base em `y = 0`, frente para `+Z`;
- tenda 2,5 × 2,7 × 2,0 m (a tenda grande reusa o mesmo GLB escalado);
- mesa com o tampo a 0,74 m e a placa "Biblioteca" no canto esquerdo;
- quadro com o pergaminho centrado a ~1,44 m e o topo a ~2,3 m;
- baú com o nó **`Tampa`** na dobradiça traseira (a cena o abre quando há
  recompensa pronta) e o nó **`Tesouro`**, que a cena só mostra nesse caso;
- pinheiro com ~3,6 m, instanciado nas 18 posições da cena (uma
  `InstancedMesh` por parte do modelo).
