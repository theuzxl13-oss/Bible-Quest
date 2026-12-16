# Bible Quest — Roadmap

## Redesign visual 1.0 (alteração completa + personagem procedural na prévia e site público em modo `site`, aguardando conferência final)
- Em 12/12/2026, passe de limpeza visual/textura nos dois personagens gerados (riscos no rosto e detalhes apontados pelo proprietário): inpainting total do atlas, pele/emendas/respingos tratados, malha e normais suavizadas, anisotropia/clamp no runtime e GLBs/máscaras regenerados das fontes 2048 — capturas antes/depois em `conceitos-visuais/personagem-gerado-limpeza/`, aguardando conferência, sem aprovação final; resíduo fino de perto e lado/costas da projeção permanecem.
- Em 12/12/2026, acessórios/barba/outros cabelos/cor dos olhos entraram no modelo gerado (objetos separados no rig + sobreposições + íris pintada; bolsa fundida encolhe sem bolsa/odre), eliminando a aparição do modelo antigo nas opções normais do Personalizar — caso da personagem salva do proprietário (feminina com cajado) corrigido e auditoria completa das opções/lugares feita, aguardando conferência, sem aprovação final.
- Modelo gerado da print rigado e integrado de forma reversível em 11/12/2026 (feminino e masculino prontos: rig de 17 ossos + clipes, alta/leve; só o visual padrão exato usa o gerado, qualquer personalização cai no procedural, com aviso no guarda-roupa; masculino rigado e integrado em 11/12/2026 com o mesmo `tools/personagem/gerado/riggar.py`, sem ajuste de proporções; braço torto corrigido e aprovado pelo proprietário em 11/12/2026; expressões do guarda-roupa (Serena/Sorriso/Alegre/Curiosa), piscar, rosto (marcantes/sardas) e cura da emenda do rosto implementados no gerado em 11/12/2026; correções restantes sem custo em 11/12/2026 — personalização de cor/itens recoloríveis no próprio gerado por repintura de região (pele/cabelo/túnica/manto-colete/cinto/calçado/couro/bolsa; barba/outros cabelos/acessórios além da bolsa/cor dos olhos seguem no procedural), expressões ampliadas com boca pintada, manga/emenda com pesos e padding novos, textura nativa gratuita tentada de novo sem conta e barrada por tempo/cota — aguardando conferência), aguardando conferência do proprietário; sem aprovação final, sem publicação. Detalhes em `docs/planos/REDESIGN_VISUAL_1_0.md`.
- Rodada extra de correção nos personagens em 11/12/2026 (rosto oval de queixo arredondado, faixa de cordões arqueada, olhos maiores/mais baixos/afastados, pele menos alaranjada; acampamento/UI/site intactos), aguardando conferência do proprietário; sem aprovação final. Detalhes em `docs/planos/REDESIGN_VISUAL_1_0.md`.
- Novo passe visual só nos personagens em 11/12/2026 (rosto com decalques pintados em alta resolução, olhos ovais castanhos sem efeito boneca, pele quente modelada, cabelo com risca/mechas, faixa/colete/bolsa/bordado refinados; acampamento/UI/site intactos), aguardando conferência do proprietário; sem aprovação final. Detalhes em `docs/planos/REDESIGN_VISUAL_1_0.md`.
- Personagem refeito no acabamento da print (feminino e masculino, geometria própria refinada; acampamento GLB mantido) em 09/12/2026, aguardando conferência do proprietário; sem aprovação final.
- Passe de fidelidade com GLB reais (personagem modular transformado + props do acampamento) implementado localmente em 09/12/2026, aguardando conferência do proprietário; não é 100% igual à imagem-conceito nem aprovação final. Detalhes em `docs/planos/REDESIGN_VISUAL_1_0.md`.

- Em 09/12/2026, o proprietário pausou o envio aos testadores para redesenhar antes do teste fechado. A primeira fatia (base visual + Central) foi publicada na prévia, ele achou que parecia a mesma coisa e pediu a alteração toda igual à imagem-conceito da Central. A alteração completa — Central/acampamento procedural e sistema visual em todas as telas, sem assets binários novos — foi preparada para a prévia `/previa/`.
- Na fase seguinte, o personagem virou **100% procedural** (cabeça grande ~32% da altura, olhos grandes com brilho/cílios, bochechas, tranças duplas, túnica bordada dourada, colete curto, faixa vinho/dourada, botas chunky, bolsa transversal quando equipada), com personalização completa preservada e `Character2D` chibi consistente. **GLB não é mais carregado em runtime** (`montar()` sempre usa `buildCharacter`, `modeloEmUso = 'procedural'`); os arquivos legados seguem no repositório e copiados para `dist/models/personagem/` via `public/`, até decisão de remoção.
- Site público de apresentação jogável preparado no mesmo código (modo `site`, `npm run build:site`, saída `dist` para a Cloudflare Pages; projeto `bible-quest` em `https://bible-quest-8ja.pages.dev/` aguardando o primeiro deployment): raiz abre a apresentação e **Jogar agora** entra no fluxo atual; prévia, Android e build padrão mantêm a entrada do jogo sem o chunk do site. Contato `questbible01@gmail.com`, Android em breve sem link de loja. Validação: typecheck, 394 testes aprovados e 2 ignorados (34 arquivos), quatro builds verdes, `dist` do site com 17.543.550 bytes/112 arquivos e capturas mobile/desktop conferidas fora do repositório (`conceitos-visuais/site-apresentacao/`). Sem aprovação final do proprietário registrada.
- Validação verde: typecheck, 391 testes aprovados e 2 ignorados (33 arquivos) e `build:previa` com `dist` de 17.523.949 bytes (16,71 MiB, 111 arquivos, aviso conhecido de chunk >700 kB); capturas mobile/desktop conferidas fora do repositório (`conceitos-visuais/personagem-novo/`).
- Pendências honestas: acabamento procedural × imagem gerada de referência, custo da qualidade alta (~80–91 mil triângulos) em aparelho modesto e a conferência visual final do proprietário na prévia do aparelho — a aprovação da prévia anterior e o pedido "igual à imagem" não são aprovação final desta fase. Plano, limites e critérios em `docs/planos/REDESIGN_VISUAL_1_0.md`. Site oficial, novo AAB e testadores só após a aprovação dele.

## Fase 1 — Versão estática (concluída)

- **0.1:** primeira versão jogável, com 5 jornadas, perfil local, ranking e multiplayer de demonstração, e protótipo administrativo.
- **Plano oficial de evolução (v0.16.1):** 9 etapas no `BIBLE_QUEST_AUDITORIA_GERAL.pdf` (a versão em texto, com a numeração E0–E10, está em `docs/auditorias/AUDITORIA-GERAL-v0.16.md`).
  - **Etapa 2 (v0.17.3), tela piloto aprovada e publicada:** Central do Jogador como Acampamento de Aventura e navegação global, revisada nas versões 0.17.1 a 0.17.3 e publicada no `main` em 16/11/2026. Publicação oficial confirmada. Diagnóstico visual das demais telas feito em 16/11/2026 (`docs/relatorios/ETAPA_2_DIAGNOSTICO_VISUAL_TELAS.pdf`), com a sequência proposta: 0) correções pontuais de leitura; 1) base visual comum com tokens; 2) perguntas, resultado e mapas; 3) introduções; 4) Biblioteca, Perfil e Conquistas; 5) telas de apoio. Decisões oficiais registradas em `docs/planos/ETAPA_2_DECISOES_OFICIAIS.md`.
    - Personalidade de cada área: História = Trilha da Jornada; Quiz = Templo do Saber; Biblioteca = Sala de Estudos; Perfil = Tenda do Personagem; Conquistas = Sala dos Troféus.
    - Mapas continuam em 2D; a página do livro e a página antiga da fase ficam preservadas; a Central 0.17.3 não muda.
  - **Etapa 2, Fase 0 (v0.17.4), aprovada e publicada:** correções de legibilidade e navegação integradas ao `main` em 16/11/2026 e verificadas no site (`docs/relatorios/evidencias/etapa-2-fase0-0.17.4/VERIFICACAO_PUBLICACAO.md`).
  - **Etapa 2, Fase 1 (base visual comum):** auditoria e proposta técnica feitas em 16/11/2026 (`docs/relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.md`), com a ordem de migração proposta em 8 passos (1.1 a 1.8) e as entregas sugeridas de 0.17.5 a 0.17.8. Passos 1.1 a 1.3 implementados na versão 0.17.5 (tokens, ponte e componentes base, sem mudança na tela), aprovada e publicada em 20/11/2026 (`docs/relatorios/evidencias/etapa-2-fase1-0.17.5/VERIFICACAO_PUBLICACAO.md`).
    - Folha de amostras dos ambientes em `docs/relatorios/evidencias/etapa-2-fase1-amostras/`, aguardando aprovação dos tons.
    - Passos 1.4 (acessibilidade base) e 1.5 (`data-ambiente` só como identificação) implementados na versão 0.17.6, aprovada e publicada em 21/11/2026 (`docs/relatorios/evidencias/etapa-2-fase1-0.17.6/VERIFICACAO_PUBLICACAO.md`) (`docs/relatorios/ETAPA_2_FASE_1_PASSOS_1_4_E_1_5.md`). Na Central entraram só as duas correções autorizadas (foco do painel de missões e selo de aviso).
    - Avaliação técnica: passos 1.4 e 1.5 aprovados. Na finalização autorizada da Central, entraram o anel duplo no foco dos rótulos, do topo, das placas dos modos e do "Continuar", e a área de toque de 46 px nos rótulos (seção 14 do relatório). Nada da Central fica pendente.
    - Passo 1.6 (alto contraste unificado) implementado na versão 0.17.7, aprovada e publicada em 23/11/2026 (`docs/relatorios/ETAPA_2_FASE_1_PASSO_1_6.md` e `docs/relatorios/evidencias/etapa-2-fase1-0.17.7/VERIFICACAO_PUBLICACAO.md`).
    - Passo 1.7: diagnóstico e plano feitos em 23/11/2026 (`docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_DIAGNOSTICO.md`), com a ordem proposta Conquistas → Biblioteca → Perfil → Quiz → História, uma entrega por ambiente. Plano aprovado (452682b).
      - Entrega 1, Conquistas: versão 0.17.8, em 23/11/2026, só na branch de desenvolvimento e aguardando avaliação (`docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_CONQUISTAS.md`).
      - Entrega 2, Biblioteca: versão 0.17.9, em 23/11/2026, só na branch de desenvolvimento e aguardando avaliação (`docs/relatorios/ETAPA_2_FASE_1_PASSO_1_7_BIBLIOTECA.md`).
      - Próximas: Perfil, Quiz e História, uma de cada vez, com autorização.
    - Próximo depois do 1.7: o passo 1.8. Sugestão registrada: ligar o alto contraste pela preferência do sistema (`prefers-contrast`), como funcionalidade nova. Os tons dos ambientes continuam sem aplicação.
    - A Etapa 3 ainda não começou.
  - **Etapa 2 (v0.16.5), direção artística:** decisões G1–G8 e as seis decisões da Central aprovadas; plano técnico da Central do Jogador (tela piloto) em `docs/relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.pdf`, aguardando aprovação para implementar (versão 0.17.0).
  - **Etapa 1 (v0.16.2), auditoria técnica e backup:** tag de retorno `v0.16.1` e publicação só pelo `main` (`docs/planos/PUBLICACAO-E-BACKUP.md`). **Concluída:** duas publicações seguidas pelo `main` verificadas (execuções 45 e 46) e tag `v0.16.1` confirmada no GitHub.
- **Em andamento (v0.14):** redesign de aventura (plano e auditoria em `docs/auditorias/AUDITORIA-v0.14.md`).
  - Feito: mapa de Gênesis completo em regiões ilustradas, trilha do Quiz com seletor de dificuldade, janela de apresentação das fases (v0.14), perguntas e resultado no mesmo visual (v0.15), e cena da fase, cenário de Êxodo e Biblioteca, Conquistas e Perfil (v0.16).
  - Próximos: cenário próprio para os mundos seguintes quando tiverem fases, fichas da Biblioteca, guarda-roupa, estatísticas e configurações no mesmo padrão.
- **v0.10:** central do acampamento em 3D, com o personagem do jogador no centro, missões e acampamento evolutivo. Próximos: mais elementos do acampamento (por exemplo, por livro concluído) e decorações escolhidas pelo jogador.
- **Em andamento (v0.8):** estilo de filme de animação 3D, de graça. Feito: herói masculino estilizado com cores personalizáveis e interface em tons quentes. Próximos: modelos próprios dos outros 7 personagens (cota diária do Hugging Face) e o editor de personagens modular (plano em `docs/planos/EDITOR-3D-PLANO.md`). Veja `docs/planos/PROXIMOS-PASSOS-3D.md`.
- **0.7:** personagem reconstruído como modelo GLB (MakeHuman CC0 + Blender): esqueleto, roupas simuladas, animações, expressões e criador com 9 categorias.
- **0.6:** acabamento do personagem 3D (mechas, lábios, pálpebras, sobrancelhas fio a fio, sombras nas dobras), contexto histórico nas fichas, partículas de acerto e transições entre telas.
- **0.5:** personagem 3D (Three.js) com rotação 360°, zoom, animações, estrutura corporal, barba, tingimentos e qualidade gráfica ajustável.
- **0.4:** personagem por itens com guarda-roupa e tela de recompensa, entrada em 5 passos, Home em cena, Modo Quiz com mapa próprio (4 regiões, 24 desafios), estatísticas, Biblioteca com acontecimentos e temas.
- **0.3:** aventura, com personagem do jogador, mapa de fases com avatar e baús, Gênesis em 20 fases, Biblioteca Bíblica, linha do tempo, revisão inteligente e Modo Livre com 10 modalidades.
- **0.2:** dois modos de jogo.
  - **Modo História:** cânon de 66 livros; Gênesis com 20 experiências e Êxodo com 4.
  - **Modo Livre:** 7 modalidades, desafio diário e multiplayer de demonstração.
  - **Progressão:** única entre os modos, com limites contra acúmulo de XP.
  - **Painel administrativo:** editor local de conteúdo.

## Fase 2 — Conteúdo e qualidade

**Continuação do Modo História na ordem dos livros.** Cada livro novo entra em `src/data/story/<livro>.ts` e é liberado automaticamente depois do anterior. Próximos livros e temas sugeridos:

- **Livros históricos:** Josué, Juízes, Rute, 1 e 2 Samuel, Reis.
- **Livros poéticos:** Jó, Salmos, Provérbios, Eclesiastes.
- **Profetas.**
- **Novo Testamento:** Evangelhos, Atos, cartas e Apocalipse.

**Critério de qualidade:** cada livro só é publicado com revisão teológica e textual; o jogo não preenche livros com conteúdo superficial.

**Painel administrativo:** o JSON exportado pelo painel (perguntas e rascunhos de experiências) serve como formato de entrada para a revisão.

- ~~Revisão textual dos trechos de Gênesis e Êxodo contra a Almeida 1911~~: **concluída em 01/12/2026** (auditoria editorial, 22 correções e conferência dos 9 trechos pendentes nas páginas impressas da edição de Lisboa, 1911; ver `docs/relatorios/VALIDACAO_FINAL_ARC1911.md`). Cada novo livro passa pela mesma conferência antes de ser publicado.
- Revisão teológica dos textos do jogo (introduções, explicações e perguntas).
- Revisão das perguntas por especialistas (campo `reviewed_by`).
- Novas jornadas:
  - Jacó;
  - Josué e a conquista;
  - Juízes (Gideão, Sansão);
  - Rute;
  - Samuel, Saul e Davi;
  - Daniel;
  - Ester.
- Jornadas do Novo Testamento: nascimento de Jesus, parábolas, Atos e as viagens de Paulo.
- Mais perguntas por capítulo, com rotação para evitar memorização.
- Narração gravada profissionalmente e legendas sincronizadas.
- Mapas históricos ilustrados (rotas de Abraão e do Êxodo).
- Mais itens de vestuário de época e novas regiões do Modo Quiz conforme o banco de perguntas crescer.
- Animações extras do personagem (gestos por tipo de resposta).
- Personagem 3D: rostos com mais variações (formato de olhos, nariz e boca), simulação simples de tecido no manto, roupas com costuras e mais estilos de cabelo.
- **Cabelos 3D novos (decisão de 20/11/2026): ficam para a Etapa 4.** Na Etapa 2 não haverá geração nem prévias. Entram na Etapa 4: o longo ondulado (feminino), o cacheado (masculino) e os demais das imagens de referência. A sexta referência (cabelo médio com barba) ainda falta como arquivo.
- Personagem: encomendar a um artista um modelo estilizado seguindo o "contrato do modelo" (`tools/personagem/README.md`), sardas na pele 3D, mais cortes de cabelo e simulação de tecido em tempo real nas poses extremas.
- Avaliar modelos GLB de artistas contratados (com licença de redistribuição) se for necessário um acabamento de nível profissional acima do modelo procedural.
- PWA com funcionamento offline (service worker) e testes E2E com Playwright no CI.

## Fase 3 — Conta Google + save na nuvem (implementado localmente em 12/12/2026, aguardando configuração)

Decisão do proprietário (12/12/2026): lançar com personagens novos, login Google e Pentateuco, tudo gratuito — nesta ordem: personagens, login, Pentateuco, pacote/loja/teste fechado.

- **Feito no código (sem conta real, sem publicação, sem aprovação final):** login com Google via Supabase Auth (OAuth + PKCE, `fetch` puro, sem dependência nova), retorno web estático e deep link Android, sessão com refresh, sair mantendo o jogo local; save único em jsonb com RLS só do dono e função de apagar a própria conta (`docs/supabase/login-google.sql`); mesclagem local × nuvem sem regredir progresso; sincronização com debounce e nova tentativa offline; telas Entrar/Perfil, página pública de exclusão de conta, privacidade/loja/declarações atualizadas (suporte questbible01@gmail.com).
- **Falta o proprietário:** criar projeto Supabase gratuito e credencial no Google Cloud, rodar o SQL, ligar o provedor Google, cadastrar os endereços de retorno e preencher `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` nos builds — passo a passo em `docs/supabase/CONFIGURACAO_LOGIN_GOOGLE.md`. Depois, testar com conta real (entrar, sincronizar entre aparelhos, sair, apagar conta) e no Android físico.
- **Risco do plano gratuito:** projeto Supabase Free pausa após 1 semana sem uso (login/sincronização param até reativar no painel; convidado e jogo local seguem). Limites conferidos em 12/12/2026 no guia.
- **Fora desta fase (futuro):** ranking global, multiplayer real, validação de XP no servidor (Edge Functions), consentimento formal de responsável além dos avisos atuais. O esquema amplo antigo (`docs/supabase/schema.sql`) é só referência para isso.

## Fase 4 — Multiplayer real

- `SupabaseMultiplayerService` implementando `MultiplayerService`. A interface atual já tem salas, código, cronômetro por pergunta, placar, vencedor e ranking da partida.
- RPC `create_room` e `join_room(code)`: gera códigos no servidor e limita a 8 jogadores.
- Realtime: canal `room:<id>` com presença e broadcast do estado.
- Respostas sincronizadas e validadas por Edge Function (`room_answers`).
- **Segurança:**
  - Sem chat livre; apenas reações predefinidas.
  - Apelidos filtrados.
  - Denúncia e bloqueio.
  - Salas que expiram.
  - Menores apenas em salas privadas.
- Modos de jogo: duelo 1x1, sala de família, sala de classe (escola bíblica), com professor como anfitrião.

## Fase 5 — Painel administrativo real

- Aplicação separada (ou rota protegida) com login de equipe, papéis em `staff_roles` e RLS.
- Editor de perguntas, jornadas e capítulos, com fluxo de revisão e publicação.
- Fila de denúncias, ações de moderação e `moderation_log`.
- Estatísticas agregadas e anonimizadas: taxa de acerto por pergunta, para identificar perguntas confusas.

## Fase 6 — Aplicativo Android

- **Etapa 1 (23/11/2026, em avaliação):** Capacitor 8 (API 24 a 36), experiência nativa, recursos desativados só no aplicativo e APK de depuração pelo GitHub Actions, na branch `claude/bible-quest-android` (`docs/relatorios/ANDROID_ETAPA_1.md`).
- **Próximas etapas (com autorização):**
  - AAB assinado, com a chave de envio guardada pela Kzann Tech e a assinatura do app pela Google Play;
  - política de privacidade publicada;
  - página da loja (ícone de 512 px, imagem de destaque e capturas);
  - declarações da Play Console;
  - teste interno e depois teste fechado (12 testadores por 14 dias, se a conta for pessoal criada depois de 13/11/2023).

- Empacotar com **Capacitor**. O app já usa `base: './'` e `HashRouter`, compatíveis com WebView.
- Ícones, splash screen, notificações locais opcionais para lembrar o desafio diário (com consentimento) e modo offline.
- Publicação na Google Play: classificação etária, política de privacidade e formulário de segurança de dados.
- Avaliar uma versão iOS depois.

## Fase 7 — Monetização (ética e adequada a todas as idades)

- **Gratuito com todo o conteúdo essencial.** Sem anúncios para menores, sem loot boxes e sem pressão de compra.
- **Plano "Família/Igreja" por assinatura:**
  - salas ilimitadas;
  - relatórios de progresso para pais e professores;
  - trilhas temáticas extras;
  - personalização visual.
- **Licenças institucionais** para escolas e igrejas: painel do professor e turmas.
- **Doações e apoio voluntário.**
- Compras apenas por adultos, com confirmação do responsável quando aplicável. Nenhuma vantagem competitiva paga no ranking.
