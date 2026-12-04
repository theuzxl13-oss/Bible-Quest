# Bible Quest — Central 3D persistente

**Implementação da proposta da auditoria `CENA3D_MENU_AUDITORIA.md` (commit `3c7a17d`): variante V4 + correção dos recursos compartilhados** · branch `claude/bible-quest-android` · commits `d6894ab` e `152c3fc` · 29/11/2026

> **Limitação, antes de tudo.**
> - Continua sem aparelho Android e sem emulador nesta sessão. **Nada foi validado em Android**; o critério 12 fica para a fase de consolidação.
> - As medições são do Chromium 140 com a GPU **simulada por software (SwiftShader)**, com o mesmo roteiro, as mesmas ferramentas e a mesma tela de celular da auditoria.
> - Com a GPU simulada, os tempos de desenho e de criação ou destruição de contexto ficam muito acima de um celular. As **contagens** (contextos, renderizadores, nós, ouvintes, desenhos) e as **comparações** valem.

## 1. Resumo

| Objetivo | Antes (auditoria) | Agora (medido) |
|---|---|---|
| Crescimento de memória por visita (fora da Central, visitas 5 → 24) | +4,1 MB/visita (alta), +3,8 (leve), sem limite | **+0,28** (alta) e **+0,39** (leve) MB/visita pelas pontas; **0,12** e **0,48** pela regressão; estável |
| Contextos WebGL da Central em 24 visitas | 24 (1 por visita) | **1** |
| Renderizadores antigos presos | 23 após 10 visitas e 34 após o Guarda-roupa | **0**: só a Central e as fotos |
| Shaders compilados a cada volta | 56 por visita (760–840 ms de espera) | **0** |
| Entrada na Central (2ª visita em diante) | ~1,0 s (alta), ~0,6 s (leve) | **15–25 ms** (alta), **12–16 ms** (leve) |
| Bloqueio depois de sair da Central | **9–10 s** (alta), 2,5 s (leve) | **nenhum** |
| Bloqueio ao sair do Guarda-roupa | 1,8–4,1 s por visita | 7–81 ms (um caso de 321 ms) |
| Visual | — | **idêntico pixel a pixel** com movimento reduzido (alta, leve e 2D, na 1ª e na 6ª visita); cinco alvos funcionando |

Critérios da auditoria (§ 6):
- **10 aprovados**;
- **1 não comprovável neste ambiente**: o 7, quadros acima de 50 ms. É o custo normal de cada quadro com a GPU simulada, igual com a cena parada e igual ao de antes;
- **1 pendente de aparelho**: o 12.

## 2. Arquitetura implementada

```text
App
 └─ VigiaCentral (sem interface): destrói a cena ao sair da conta ou ao mudar qualidade/movimento reduzido
Dashboard (#/painel)
 └─ CenaAcampamento.tsx
     ├─ chave = qualidade | movimento reduzido | elementos | baú        (cicloCentral.chaveDaCentral)
     ├─ centralGuardada(chave)?  ── sim → cena.retomar(contêiner, rótulos, callbacks)   ← volta: ~15–30 ms
     │                           └─ não → createCamp(...) → guardarCentral(chave, cena)  ← só na 1ª vez
     └─ ao sair: cena.pausar()                                           ← nada é destruído

cicloCentral.ts (sem Three.js)
 ├─ uma cena por sessão; chave diferente ⇒ destrói a antiga
 ├─ destruição: chave · qualidade · 5 min em segundo plano · contexto perdido pelo sistema · saída da conta
 └─ perda forçada do contexto (bloqueante) SÓ com o aplicativo fora da tela

acampamento.ts / createCamp → CentralHandle
 ├─ pausar():  para o laço, o intervalo de medidas, os observadores e o evento de visibilidade;
 │             tira o canvas da página; solta o contêiner, os rótulos, os callbacks e as medidas da tela
 ├─ retomar(): reanexa o canvas ao novo contêiner, com novos rótulos e callbacks; redimensiona só se o
 │             tamanho mudou; o personagem acena (chegada); retoma o laço; avisa "pronta" se já houver personagem
 └─ dispose({ perderContexto }): libera personagem, cenário e renderizador; forceContextLoss só se pedido

heroi.ts / buildHero: cada personagem com GEOMETRIAS e TEXTURAS PRÓPRIAS sobre os mesmos dados do GLB em cache
runtime.ts / Guarda-roupa: descarta tudo o que é dele, sem forceContextLoss
stage.ts: conferência síncrona de shaders só no desenvolvimento; liberarCena()
```

## 3. Ciclo de pausa, retomada e destruição

**Pausar** (ao sair da Central, por qualquer rota):

- `setAnimationLoop(null)`: o laço para. **Medido: 0 desenhos em 5 s com a cena pausada**, contra 4.678 em 3 s com ela na tela.
- Saem: o intervalo de medidas (1 s), o `ResizeObserver`, o `IntersectionObserver` e o ouvinte de `visibilitychange`.
- O canvas sai da página.
- A cena solta o contêiner, o mapa de rótulos, os callbacks `onSelect` e `onReady`, as áreas da interface e o toque em andamento.
  - As opções da 1ª criação também são esvaziadas, porque seguravam os rótulos da 1ª tela.
  - Medido: fora da Central, os nós e ouvintes do DOM ficam em 368 e 214 da 1ª à 24ª visita. Os 12 nós e 9 ouvintes a mais em relação ao início são o próprio canvas da cena e os eventos dele.

**Retomar** (ao voltar):

- O canvas vai para o novo contêiner; os novos rótulos e callbacks entram; os observadores e o intervalo voltam.
- Redimensiona **só se** largura, altura ou densidade mudaram. Recriar o buffer de desenho a cada volta custava 55 ms e cerca de 0,7 MB por visita na alta.
- **Chegada:** o personagem acena por 3,2 s, como quando a cena era montada a cada visita. O próximo gesto respeita o baú pronto (5 s) ou o normal (14 s).
- O 1º quadro é desenhado na hora. Se o personagem já está na cena, a tela é avisada e não aparece "Montando o acampamento…". Se a volta é com a cena já pronta, o estado inicial da tela já começa em "pronta".
- A aparência é atualizada por `setAppearance`:
  - só cores: troca ao vivo;
  - outro modelo: monta o novo e só então troca.

**Destruir** (`cicloCentral.destruirCentral`):

| Quando | Como foi detectado | Perda forçada do contexto | Medido |
|---|---|---|---|
| A chave mudou (elemento novo, baú, qualidade, movimento reduzido) | Na volta à Central, pela chave. Qualidade e movimento reduzido também na hora, pelo `VigiaCentral`, ao mudar nas Configurações | Não (página na tela) | Destruição em **6 ms** (perfil de CPU); **0** renderizadores antigos depois |
| Mais de 5 minutos em segundo plano | `visibilitychange` + temporizador de 5 min. Na volta, confere o tempo fora, caso o Android tenha congelado o temporizador; se a Central estiver na tela, não destrói, para não piscar | **Sim** (ninguém está vendo o bloqueio) | Espera real: viva aos 4 min; perdida aos 5 min 10 s; recriada na volta em 1,08 s |
| Contexto derrubado pelo sistema (por exemplo, falta de memória) | Evento `webglcontextlost` no canvas da Central | Não (já perdido) | Teste automatizado |
| Saída da conta | `VigiaCentral`: o perfil some | Não (página na tela) | Teste automatizado |
| **Pressão de memória** | **Não há sinal confiável** no WebView nem no Capacitor 8: não existe `onTrimMemory` para a página, e o plugin App não o repassa. Fica coberto indiretamente: se o sistema derrubar o contexto, a cena é destruída e recriada na volta | — | Limitação documentada |

## 4. Recursos compartilhados tratados

**A causa do vazamento** (auditoria § 3.1): o personagem reaproveitava as geometrias e texturas do GLB em cache. Cada renderizador pendurava nelas um ouvinte, e o renderizador antigo ficava preso para sempre.

**A correção não descarta o GLB compartilhado, como na V3.** Cada personagem montado passa a ter **as suas próprias capas**:

| Recurso | Como | Memória do processador |
|---|---|---|
| Geometria | `geometriaPropria()`: um `BufferGeometry` novo que aponta para os **mesmos** atributos, índices e alvos de expressão do GLB | sem duplicar vértices |
| Texturas do GLB e da pele | clone que aponta para a **mesma** imagem (`Source`) | sem duplicar imagens |
| Esqueleto | já era próprio (clone); agora é liberado no `dispose()`, junto com a textura dos ossos | — |
| Animação | `mixer.uncacheRoot()` no `dispose()` | — |

Assim:
- descartar um personagem tira **só os ouvintes dele**;
- a Central pausada e as fotos não precisam reenviar nada;
- nada é corrompido;
- o mesmo vale para os personagens das fotos e do Guarda-roupa.

Também foram tratados:

- **Guarda-roupa** (`createViewer`): libera o personagem, o palco (`liberarCena`) e o ambiente, **sem `forceContextLoss()`**. Medido: depois de 10 visitas, **nenhum** renderizador do Guarda-roupa ficou preso, contra 34 antes. A saída caiu de 1,8–4,1 s de bloqueio para 7–81 ms.
- **Palco** (`createScene`): a sombra de contato vinha do cache de texturas compartilhado; agora é um clone próprio.
- **Fotos** (`snapshot`): ao trocar a qualidade, o renderizador das fotos solta os personagens e o palco antigos antes de ser trocado.
- **Medido no heap:**
  - depois de 10 visitas, com 4 passagens pelo Guarda-roupa no meio, havia **2 `WebGLRenderer`** (Central e fotos);
  - depois de trocar a qualidade, havia **2** (a nova Central e as novas fotos);
  - na versão antiga, nos mesmos pontos, havia **23** e **24**.

## 5. Compilação e trabalho repetido

- **`renderer.debug.checkShaderErrors = import.meta.env.DEV`:** desligado em produção, ligado no desenvolvimento para diagnóstico. O perfil da volta à Central não tem mais nenhuma espera de `getProgramInfoLog`; antes eram 760–840 ms.
- **`compileAsync` com `KHR_parallel_shader_compile`**, quando o aparelho permite:
  - o cenário é compilado antes do 1º quadro;
  - o personagem é compilado contra a cena (`compileAsync(personagem, câmera, cena)`) antes de entrar nela.
  - Sem a extensão, o caminho é o de antes.
- **Texturas desenhadas em canvas** (grão, veios, listras das tendas, manchas, chão, quadro, estandarte): todas são determinísticas, então cada desenho é feito **uma vez por sessão**. Recriar a cena só cria novas `CanvasTexture` sobre os mesmos canvas.
- **Na volta à Central:**
  - nada é reconstruído, recompilado nem reenviado;
  - o buffer de desenho só é recriado se o tamanho mudou;
  - perfil da volta: `retomar` levou 62 ms antes do ajuste do tamanho, dos quais 55 ms eram `setSize`.

## 6. Resultados dos 12 critérios (auditoria § 9)

| # | Critério | Limite | Medido | Situação |
|---|---|---|---|---|
| 1 | Contextos WebGL da Central em 24 visitas | 1 (+ o das fotos) | **1**: 3 contextos no total = sondagem de WebGL do início + fotos + Central, iguais da 1ª à 24ª visita (alta, leve, mapa) | ✔ |
| 2 | `WebGLRenderer` vivos fora da Central | ≤ 2; 1 se a cena for destruída | **2** (Central pausada + fotos) após 10 visitas; **1** após destruir a Central e passar 10 vezes pelo Guarda-roupa | ✔ |
| 3 | Inclinação da memória fora da cena (visitas 5 → 24) | ≤ 0,5 MB/visita | **Alta:** 468,1 → 473,5 MB = **+0,28** (regressão 0,12). **Leve:** 344,7 → 352,2 MB = **+0,39** (regressão 0,48). Antes: +4,1 e +3,8 | ✔ |
| 4 | Nós e ouvintes do DOM fora da cena após 24 visitas | iguais à 1ª (±5) | **368 nós / 214 ouvintes** na 1ª e na 24ª (alta); 366 / 214 (leve) | ✔ |
| 5 | Entrada na Central da 2ª visita em diante | ≤ 100 ms | **15–25 ms** (alta), **12–16 ms** (leve), **25–32 ms** (vindo do mapa) | ✔ |
| 6 | Bloqueio depois de sair da Central | nenhuma tarefa longa acima de 100 ms | **nenhuma** tarefa longa na saída, em 24 + 24 + 10 visitas; perfil da saída: 0 ms de bloqueio, contra 10.058 ms antes | ✔ |
| 7 | Quadros acima de 50 ms na volta à Central | ≤ 2 | 7–8 (alta) e 9–11 (leve) na janela de 2,5 s; antes 6–9. **Não comprovável aqui:** com a cena já na tela e parada, sem transição, a GPU simulada dá ~7 (alta, 333 ms por quadro) e ~16 (leve) quadros acima de 50 ms a cada 2,5 s, igual na versão antiga. O pior quadro da entrada caiu de 567–1.333 ms para 217–633 ms | — ambiente |
| 8 | Cena pausada fora da Central | 0 quadros | **0 desenhos em 5 s** (contador por contexto WebGL) | ✔ |
| 9 | Recriação (troca de qualidade, novo elemento) | 0 renderizadores antigos; nenhum bloqueio acima de 100 ms na troca de tela | **0 antigos** (heap: 2 renderizadores = os novos). Destruição: **6 ms**. A tarefa longa vista ao clicar em "Leve" (111–141 ms) vem de **regerar as fotos do personagem na nova qualidade** (`toDataURL` sozinho levou 7,9 s com a GPU simulada), que já existia e está fora da Central. A versão antiga deu 157 ms no mesmo ponto | ✔ para a Central; fotos registradas em § 8 |
| 10 | Visual e alvos | iguais aos de hoje; aceno e gestos; 5 alvos | Movimento reduzido: **diferença máxima 0** (alta, leve e 2D; 1ª e 6ª visita). Movimento normal: mesma cena, com o aceno de chegada também na 6ª visita (imagem abaixo). Rótulos: tenda → Guarda-roupa, mesa → Biblioteca, quadro → Desafio diário, baú → Conquistas; toque no personagem → Guarda-roupa. Os mesmos destinos da versão antiga | ✔ |
| 11 | Testes e build | passando | `typecheck` ✔, **302/302** testes ✔ (14 novos), `build` ✔, `build:android` ✔ | ✔ |
| 12 | Aparelho real | bloqueio < 100 ms; memória estável; 0 ANR | **Não medido**: sem aparelho nesta sessão | pendente |

![Central: antiga (1ª visita), nova (1ª visita), nova (6ª visita, retomada) e leve (6ª visita, movimento reduzido)](imagens/central-persistente/01-central-antes-e-depois.jpg)

![Movimento reduzido: antiga × nova (6ª visita), alta, leve e 2D, idênticas pixel a pixel](imagens/central-persistente/02-identicas-movimento-reduzido.jpg)

## 7. Comparação com a auditoria

**Memória total fora da Central** (MB; GPU simulada):

| Visitas | Alta antes | Alta agora | Leve antes | Leve agora | Mapa antes | Mapa agora |
|---|---|---|---|---|---|---|
| 0 | 251 | 251 | 220 | 220 | 306 | 307 |
| 1 | 312 | 433 | 260 | 321 | 354 | 497 |
| 5 | 332 | 468 | 290 | 345 | 369 | 515 |
| 10 | 368 | 475 | 330 | 352 | 404 | 522 |
| 15 | 389 | 463 | 345 | 355 | — | — |
| 20 | 394 | 471 | 336 | 359 | — | — |
| 24 | **407** | **474** | **348** | **352** | — | — |

**Leitura:**
- A versão nova **começa mais alta**, porque a Central fica guardada fora da tela: +120 MB na alta e +60 MB na leve depois da 1ª visita, com a GPU simulada. Mas fica **estável**.
- A antiga sobe cerca de 4 MB por visita sem limite. Na leve, as duas se encontram por volta da 24ª visita; na alta, a antiga alcançaria a nova por volta da 40ª.
- É a troca prevista na proposta: um custo fixo no lugar de um custo que cresce.
- O custo fixo é liberado depois de 5 minutos em segundo plano.
- Num celular, a parte do "processo da GPU" (a maior diferença aqui) fica na memória gráfica do aplicativo e precisa ser medida no aparelho.

**Dentro da Central:** a memória ficou estável (alta: 427 → 472 → 475 → 466 MB nas visitas 1, 5, 10 e 24); antes, 423 → 448 → 485 → 522 MB.

**Tempos** (medianas):

| | Antes | Agora |
|---|---|---|
| 1ª entrada (alta / leve) | 1,5 s / 0,8 s | 1,2 s / 0,8 s |
| Entradas seguintes (alta / leve / vindo do mapa) | 1,0 s / 0,6 s / 1,35 s | **15–25 / 12–16 / 25–32 ms** |
| Bloqueio depois de sair (alta / leve / para o mapa) | 9–10 s / 2,5 s / 8–8,6 s | **0 / 0 / 0** |
| Saída do Guarda-roupa | 1,8–4,1 s de bloqueio | 7–81 ms (um caso de 321 ms) |
| Pior quadro na entrada (alta / leve) | 1.333 / 567 ms | 633 / 217 ms |

## 8. Limitações e riscos restantes

1. **Sem Android.** O critério 12 e o comportamento real da memória gráfica, do congelamento em segundo plano e do `webglcontextlost` dependem do aparelho, na fase de consolidação.
2. **Custo fixo da Central guardada.** Ela fica na memória enquanto o jogo está aberto, e é liberada após 5 minutos fora da tela. Se o aparelho de entrada mostrar pouca folga, o tempo pode cair, por exemplo para 1–2 minutos, sem outra mudança.
3. **Pressão de memória** não tem sinal disponível para a página. Ela só é coberta indiretamente, pela perda do contexto.
4. **Guarda-roupa.**
   - Sem a perda forçada, o contexto dele é liberado quando o coletor de lixo passa.
   - Em 2 de 10 entradas, a entrada seguinte levou 1,4–3,9 s com a GPU simulada; as outras, cerca de 0,5 s.
   - Esse custo depende da GPU. Antes, todo esse custo vinha como bloqueio na saída, a cada visita.
   - **Recomendação:** medir no aparelho; se aparecer, tornar o visualizador do Guarda-roupa persistente também.
5. **Fotos do personagem ao trocar a qualidade.** A regeneração (`toDataURL`) é pesada com a GPU simulada. Já existia e está fora desta etapa.
6. **Personagem procedural** (usado só se o GLB não carregar): ainda usa as texturas do cache compartilhado de `textures.ts`. Num renderizador descartado, isso pode prendê-lo. É um caminho de reserva, raro.
7. **Critério 7** só pode ser medido com GPU real.
8. **Tempo da animação.** Com movimento normal, a cena retomada continua do ponto em que parou: o leve balanço da câmera e a fogueira não recomeçam do zero, e o aceno de chegada é repetido. Com movimento reduzido, nada muda.

## 9. Testes executados

| Teste | Resultado |
|---|---|
| `npm run typecheck` | ✔ |
| `npm test` | ✔ **302/302**, 27 arquivos (antes 288) |
| `npm run build` / `npm run build:android` | ✔ / ✔ |
| **Novos testes** (`src/test/central-persistente.test.tsx`, 14) | chave; reaproveitar sem recriar; chave diferente destrói sem perda forçada; cena sem personagem não conta como pronta; troca de qualidade e movimento reduzido; contexto perdido; 5 min em segundo plano (com perda forçada); volta antes de 5 min; processo congelado; saída da conta (`VigiaCentral`); geometria própria (mesmos dados, descarte independente); textura própria; `liberarCena` |
| 24 visitas alta / 24 leve / 10 vindo do mapa (Chromium) | `resultados/novo2-*.json` |
| Validação funcional, com espera real de 5 min em segundo plano | `resultados/validar-novo-completo.json`; mesma validação na versão antiga: `validar-antigo-rapido.json` |
| Perfis de CPU: entrada, saída, troca de qualidade | `resultados/perfil-*.json` |
| Comparação visual pixel a pixel e cadência com a cena parada | `scripts/visual.cjs`, `scripts/cadencia.cjs`, imagens em `imagens/central-persistente/` |

## 10. Arquivos e commits

| Arquivo | Mudança |
|---|---|
| `src/character3d/acampamento.ts` | `pausar`/`retomar`/`dispose({ perderContexto })`; referências da tela trocáveis e soltas; `compileAsync`; canvas das texturas uma vez por sessão; redimensiona só quando muda |
| `src/components/camp/cicloCentral.ts` | **novo**: registro da cena, chave e destruição controlada (segundo plano, contexto perdido, chave, qualidade, conta) |
| `src/components/camp/VigiaCentral.tsx` | **novo**: saída da conta e troca de qualidade/movimento reduzido |
| `src/components/camp/CenaAcampamento.tsx` | usa a cena guardada; pausa ao sair; estado "pronta" imediato na volta |
| `src/App.tsx` | monta o `VigiaCentral` (1 linha) |
| `src/character3d/heroi.ts` | geometrias e texturas próprias por personagem; `dispose` completo |
| `src/character3d/runtime.ts` | Guarda-roupa sem `forceContextLoss`, liberando tudo o que é dele; fotos soltam personagens e palco ao trocar a qualidade |
| `src/character3d/stage.ts` | conferência de shaders só no desenvolvimento; sombra de contato própria; `liberarCena()` |
| `src/test/central-persistente.test.tsx` | **novo**, 14 testes |

**Commits:**
- `d6894ab`: implementação.
- `152c3fc`: não realocar o buffer de desenho sem mudança de tamanho.
- Este relatório, num commit só de documentação.

**Não alterados:** mapas, pinturas, pontos, baús, progressão, dados salvos, motor História/Quiz, modelos e aparência dos personagens, identidade visual, site oficial e configuração da prévia. Não houve merge, APK nem publicação.
