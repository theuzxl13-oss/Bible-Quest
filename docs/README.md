# Documentação

**Para entender o projeto inteiro (pessoas ou assistentes de IA):** [`CONTEXTO_DO_PROJETO.md`](CONTEXTO_DO_PROJETO.md), com o que é, como o código está organizado, as regras e o que falta fazer.

## Lançamento na Google Play (comece aqui)

| Arquivo | Para que serve |
| --- | --- |
| [`lancamento/COMO_LANCAR.md`](lancamento/COMO_LANCAR.md) | **Roteiro principal**, em linguagem simples: da conta de desenvolvedor até a loja |
| [`lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md`](lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md) | Chave de upload, segredos no GitHub e geração do AAB assinado |
| [`lancamento/PAGINA_DA_LOJA.md`](lancamento/PAGINA_DA_LOJA.md) | Textos da página da loja, prontos para copiar |
| [`lancamento/PLAY_CONSOLE_DECLARACOES.md`](lancamento/PLAY_CONSOLE_DECLARACOES.md) | Respostas dos formulários da Play Console |
| [`lancamento/POLITICA_DE_PRIVACIDADE.md`](lancamento/POLITICA_DE_PRIVACIDADE.md) | Política de privacidade em texto (publicada em `/privacidade/`) |
| [`lancamento/google-play/`](lancamento/google-play/) | Ícone, imagem de destaque e capturas da loja ([relatório](relatorios/RECURSOS_GOOGLE_PLAY.md)) |
| [`relatorios/AUDITORIA_FINAL_LANCAMENTO_1_0_0.md`](relatorios/AUDITORIA_FINAL_LANCAMENTO_1_0_0.md) | Auditoria final da versão 1.0.0 |
| [`relatorios/AUDITORIA_ASSINATURA_ANDROID_1_0_0.md`](relatorios/AUDITORIA_ASSINATURA_ANDROID_1_0_0.md) | Auditoria da assinatura do AAB |

## Histórico técnico

Planos, auditorias e relatórios das etapas anteriores. A pasta `relatorios/` guarda todos os relatórios (`.md` e `.pdf`); os principais estão abaixo.

| Pasta ou arquivo | Conteúdo |
| --- | --- |
| [`planos/PLANO-v0.4.md`](planos/PLANO-v0.4.md) | Plano da v0.4: personagem por itens, mapas e progressão |
| [`planos/PROXIMOS-PASSOS-3D.md`](planos/PROXIMOS-PASSOS-3D.md) | Caminho gratuito para o estilo de filme de animação 3D |
| [`planos/REDESIGN_VISUAL_1_0.md`](planos/REDESIGN_VISUAL_1_0.md) | Redesign visual 1.0 por partes: plano, alteração completa, personagem procedural, site público de apresentação (modo `site`/Cloudflare Pages) e critérios de aprovação |
| [`planos/ETAPA_2_DECISOES_OFICIAIS.md`](planos/ETAPA_2_DECISOES_OFICIAIS.md) | Etapa 2: decisões oficiais depois do diagnóstico (nomes da navegação, personalidade de cada área, páginas do livro e da fase, mapas em 2D, Central intocada) |
| [`planos/PUBLICACAO-E-BACKUP.md`](planos/PUBLICACAO-E-BACKUP.md) | Etapa 1: ponto de retorno (tag `v0.16.1`), estratégia de publicação pelo `main`, histórico da falha e limitações |
| [`planos/EDITOR-3D-PLANO.md`](planos/EDITOR-3D-PLANO.md) | Editor de personagens modular: análise, arquitetura e modelos necessários |
| [`auditorias/AUDITORIA-v0.5.md`](auditorias/AUDITORIA-v0.5.md) | Diagnóstico e decisão técnica do personagem 3D (v0.5) |
| [`auditorias/AUDITORIA-v0.14.md`](auditorias/AUDITORIA-v0.14.md) | Auditoria da central e dos mapas e redesign de aventura (mapa de Gênesis e trilha do Quiz) |
| [`auditorias/AUDITORIA-GERAL-v0.16.md`](auditorias/AUDITORIA-GERAL-v0.16.md) | Auditoria geral do projeto (v0.16): diagnóstico com evidências, arquitetura recomendada, roadmap E0–E10, critérios de aceitação e riscos |
| [`auditorias/AUDITORIA-v0.7.md`](auditorias/AUDITORIA-v0.7.md) | Diagnóstico do modelo GLB e escolha das ferramentas (v0.7) |
| [`relatorios/BIBLE_QUEST_AUDITORIA_GERAL.pdf`](relatorios/BIBLE_QUEST_AUDITORIA_GERAL.pdf) | Relatório Geral de Auditoria Técnica (v0.16.1), em PDF |
| [`relatorios/ETAPA_1_BACKUP_E_PUBLICACAO.pdf`](relatorios/ETAPA_1_BACKUP_E_PUBLICACAO.pdf) | Relatório da Etapa 1: ponto de retorno e publicação (v0.16.2), em PDF |
| [`relatorios/ETAPA_2_CENTRAL_AJUSTES_FINAIS.pdf`](relatorios/ETAPA_2_CENTRAL_AJUSTES_FINAIS.pdf) e [`.md`](relatorios/ETAPA_2_CENTRAL_AJUSTES_FINAIS.md) | Ajustes finais da Central (v0.17.3): Desafio diário na cena, tablet, rótulos do celular, quadro sem texto, capturas e testes |
| [`relatorios/AUDITORIA_PRONTIDAO_1_0.md`](relatorios/AUDITORIA_PRONTIDAO_1_0.md) e [`.pdf`](relatorios/AUDITORIA_PRONTIDAO_1_0.pdf) | Auditoria de prontidão para a 1.0 (Android): 23 áreas com evidência, situação, risco, prioridade, esforço e critério de aceitação; plano de entregas; evidência em `relatorios/evidencias/auditoria-1.0/` |
| [`relatorios/ANDROID_TESTE_APARELHOS_FISICOS.md`](relatorios/ANDROID_TESTE_APARELHOS_FISICOS.md) e [`.pdf`](relatorios/ANDROID_TESTE_APARELHOS_FISICOS.pdf) | Roteiro de teste do Android em aparelhos físicos: instalação do APK de diagnóstico, coleta com `adb logcat`, dez cenários (ANR, abertura, Central, cena 3D, toques, internet e modo avião, 2D) e tabela comparativa |
| [`relatorios/ANDROID_DIAGNOSTICO_CENTRAL_3D.md`](relatorios/ANDROID_DIAGNOSTICO_CENTRAL_3D.md) e [`.pdf`](relatorios/ANDROID_DIAGNOSTICO_CENTRAL_3D.pdf) | Diagnóstico da Central 3D no Android (build temporário): o valor que muda é `animacoesReduzidas`, alterado pela conexão do Playwright; ANR e bloqueios da thread principal ao abrir; recomendação. Registros em `relatorios/evidencias/android-diagnostico-central/` e `android-diagnostico-central-45314585471/` |
| [`relatorios/ANDROID_ETAPA_1_FECHAMENTO.md`](relatorios/ANDROID_ETAPA_1_FECHAMENTO.md) e [`.pdf`](relatorios/ANDROID_ETAPA_1_FECHAMENTO.pdf) | Fechamento da etapa 1 do Android: sem a permissão INTERNET, ícone reduzido (tela de abertura mantida), diagnóstico da Central 3D (remontagem da cena e ANR no emulador) e validação; comparação do ícone em `relatorios/evidencias/android-etapa-1-fechamento/` |
| [`relatorios/ANDROID_ETAPA_1_COMPLEMENTO.md`](relatorios/ANDROID_ETAPA_1_COMPLEMENTO.md) e [`.pdf`](relatorios/ANDROID_ETAPA_1_COMPLEMENTO.pdf) | Complemento da etapa 1 do Android: execuções do commit `e80b817`, avaliação visual no emulador, permissão INTERNET, depuração do WebView e ausência de segredos; evidências em `relatorios/evidencias/android-etapa-1/` |
| [`relatorios/ANDROID_ETAPA_1.md`](relatorios/ANDROID_ETAPA_1.md) e [`.pdf`](relatorios/ANDROID_ETAPA_1.pdf) | Aplicativo Android, etapa 1 (branch `claude/bible-quest-android`): Capacitor 8, experiência nativa, recursos desativados só no aplicativo, GitHub Actions, verificação do APK e do emulador, limitações e pendências para o AAB e a Google Play |
| [`relatorios/ETAPA_2_FASE_1_PASSO_1_7_BIBLIOTECA.md`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_BIBLIOTECA.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_BIBLIOTECA.pdf) | Versão 0.17.9 (passo 1.7, entrega 2): Biblioteca na paleta da Sala de Estudos, contraste, comparações e testes; evidências em `relatorios/evidencias/etapa-2-fase1-0.17.9-biblioteca/` |
| [`relatorios/ETAPA_2_FASE_1_PASSO_1_7_CONQUISTAS.md`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_CONQUISTAS.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_CONQUISTAS.pdf) | Versão 0.17.8 (passo 1.7, entrega 1): Conquistas na paleta da Sala dos Troféus, contraste, medalhas, comparações e testes; evidências em `relatorios/evidencias/etapa-2-fase1-0.17.8-conquistas/` |
| [`relatorios/ETAPA_2_FASE_1_PASSO_1_7_DIAGNOSTICO.md`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_DIAGNOSTICO.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_PASSO_1_7_DIAGNOSTICO.pdf) | Passo 1.7 (diagnóstico e plano): alcance da ponte por tela, classificação de `data-ambiente`, estilos compartilhados, alto contraste, Central, matriz por ambiente, ordem de migração, riscos e critérios; evidências em `relatorios/evidencias/etapa-2-fase1-passo-1.7-diagnostico/` |
| [`relatorios/evidencias/etapa-2-fase1-0.17.7/VERIFICACAO_PUBLICACAO.md`](relatorios/evidencias/etapa-2-fase1-0.17.7/VERIFICACAO_PUBLICACAO.md) | Publicação oficial da 0.17.7: integração ao `main`, testes, build, CI e verificação do site (versão, Central, modo normal, alto contraste e teclado) |
| [`relatorios/ETAPA_2_FASE_1_PASSO_1_6.md`](relatorios/ETAPA_2_FASE_1_PASSO_1_6.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_PASSO_1_6.pdf) | Versão 0.17.7 (passo 1.6): diagnóstico dos dois altos contrastes, solução unificada, medições de texto e foco, comparações e testes; evidências em `relatorios/evidencias/etapa-2-fase1-0.17.7/` |
| [`relatorios/ETAPA_2_FASE_1_PASSOS_1_4_E_1_5.md`](relatorios/ETAPA_2_FASE_1_PASSOS_1_4_E_1_5.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_PASSOS_1_4_E_1_5.pdf) | Versão 0.17.6 (passos 1.4 e 1.5): áreas de toque, foco, teclado, ambientes identificados, comparações visuais e finalização autorizada da Central (seção 14); evidências em `relatorios/evidencias/etapa-2-fase1-0.17.6/` |
| [`relatorios/evidencias/etapa-2-fase1-0.17.6/VERIFICACAO_PUBLICACAO.md`](relatorios/evidencias/etapa-2-fase1-0.17.6/VERIFICACAO_PUBLICACAO.md) | Publicação oficial da 0.17.6: integração ao `main`, testes, build, CI e verificação do site (versão, Central, teclado e 88 capturas) |
| [`relatorios/evidencias/etapa-2-fase1-0.17.5/VERIFICACAO_PUBLICACAO.md`](relatorios/evidencias/etapa-2-fase1-0.17.5/VERIFICACAO_PUBLICACAO.md) | Publicação oficial da 0.17.5: integração ao `main`, testes, build, CI e verificação do site (versão, Central, variáveis antigas e 88 capturas) |
| [`relatorios/evidencias/etapa-2-fase1-0.17.5/COMPARACAO.md`](relatorios/evidencias/etapa-2-fase1-0.17.5/COMPARACAO.md) | Versão 0.17.5 (passos 1.1 a 1.3): comparação pixel a pixel das 88 capturas, Central e variáveis antigas |
| [`relatorios/evidencias/etapa-2-fase1-amostras/FOLHA_AMOSTRAS.md`](relatorios/evidencias/etapa-2-fase1-amostras/FOLHA_AMOSTRAS.md) | Folha de amostras dos ambientes (documental, não aplicada): botões, painéis, cartões, abas e títulos, com contraste medido |
| [`relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.md`](relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.md) e [`.pdf`](relatorios/ETAPA_2_FASE_1_AUDITORIA_VISUAL.pdf) | Fase 1 da Etapa 2: auditoria da estrutura visual, inventário, proposta de tokens, componentes, riscos, ordem de migração, critérios e esforço; seção 15: implementação dos passos 1.1 a 1.3 (0.17.5) |
| [`relatorios/evidencias/etapa-2-fase0-0.17.4/VERIFICACAO_PUBLICACAO.md`](relatorios/evidencias/etapa-2-fase0-0.17.4/VERIFICACAO_PUBLICACAO.md) | Publicação oficial da 0.17.4: integração ao `main`, testes, build, CI e verificação do site, com capturas |
| [`relatorios/ETAPA_2_FASE_0_CORRECOES.pdf`](relatorios/ETAPA_2_FASE_0_CORRECOES.pdf) e [`.md`](relatorios/ETAPA_2_FASE_0_CORRECOES.md) | Versão 0.17.4 (Fase 0): correções de legibilidade e navegação, com antes e depois em `relatorios/evidencias/etapa-2-fase0-0.17.4/` |
| [`relatorios/ETAPA_2_DIAGNOSTICO_VISUAL_TELAS.pdf`](relatorios/ETAPA_2_DIAGNOSTICO_VISUAL_TELAS.pdf) e [`.md`](relatorios/ETAPA_2_DIAGNOSTICO_VISUAL_TELAS.md) | Diagnóstico visual das demais telas (Etapa 2, depois da Central 0.17.3): classificação, prioridades, critérios e sequência de implementação, com capturas em `relatorios/evidencias/etapa-2-diagnostico-visual/` |
| [`relatorios/evidencias/etapa-2-central-0.17.3/VERIFICACAO_PUBLICACAO.md`](relatorios/evidencias/etapa-2-central-0.17.3/VERIFICACAO_PUBLICACAO.md) | Publicação oficial da Central 0.17.3: integração ao `main`, testes, build, CI e verificação do site no ar, com capturas |
| [`relatorios/evidencias/etapa-2-central-0.17.3/GALERIA_EVIDENCIAS.md`](relatorios/evidencias/etapa-2-central-0.17.3/GALERIA_EVIDENCIAS.md) | Galeria com as capturas originais da Central 0.17.3 (celular, tablet, computador, notebook, jogador novo, painel aberto, 2D e as de antes, da 0.17.2) |
| [`relatorios/ETAPA_2_CENTRAL_REFINAMENTO_FINAL.pdf`](relatorios/ETAPA_2_CENTRAL_REFINAMENTO_FINAL.pdf) e [`.md`](relatorios/ETAPA_2_CENTRAL_REFINAMENTO_FINAL.md) | Refinamento final da Central (v0.17.2): composição do celular, rótulos, atalho "Diário", capturas comparadas com a 0.17.1, testes e verificação dos 13 elementos |
| [`relatorios/ETAPA_2_CENTRAL_REVISAO_VISUAL.pdf`](relatorios/ETAPA_2_CENTRAL_REVISAO_VISUAL.pdf) e [`.md`](relatorios/ETAPA_2_CENTRAL_REVISAO_VISUAL.md) | Revisão visual da Central (v0.17.1): poço e baú, rótulos, cenário, celular, capturas, testes, medições e problemas |
| [`relatorios/ETAPA_2_CENTRAL_IMPLEMENTACAO.pdf`](relatorios/ETAPA_2_CENTRAL_IMPLEMENTACAO.pdf) e [`.md`](relatorios/ETAPA_2_CENTRAL_IMPLEMENTACAO.md) | Central do Jogador (v0.17.0): o que foi implementado, arquivos, testes, medições, problemas, desvios e critérios de aceitação |
| [`relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.pdf`](relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.pdf) | Central do Jogador: plano técnico consolidado (decisões 1–6 aprovadas; aguardando aprovação para implementar), em PDF |
| [`relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.md`](relatorios/ETAPA_2_CENTRAL_PLANO_TECNICO_FINAL.md) | O mesmo plano da Central em texto (Markdown), para leitura em outras ferramentas |
| [`relatorios/ETAPA_2_DIRECAO_ARTISTICA_E_PLANO.pdf`](relatorios/ETAPA_2_DIRECAO_ARTISTICA_E_PLANO.pdf) | Etapa 2: decisões G1–G8 aprovadas e plano técnico da Central do Jogador (plano aguardando aprovação), em PDF |
| [`relatorios/ETAPA_2A_DIRECAO_ARTISTICA.pdf`](relatorios/ETAPA_2A_DIRECAO_ARTISTICA.pdf) | Etapa 2A: direção artística e identidade visual global (proposta aguardando aprovação), em PDF |
| [`supabase/CONFIGURACAO_LOGIN_GOOGLE.md`](supabase/CONFIGURACAO_LOGIN_GOOGLE.md) | Passo a passo gratuito para ligar o login com Google (Supabase + Google Cloud) |
| [`supabase/login-google.sql`](supabase/login-google.sql) | SQL em uso da conta: save do jogador, RLS só do dono e apagar a própria conta |
| [`supabase/schema.sql`](supabase/schema.sql) | Esquema amplo antigo (ranking/multiplayer), só referência futura — não rodar para o login |

Outros documentos:

- Scripts dos modelos 3D: [`../tools/personagem/README.md`](../tools/personagem/README.md)
- Licenças dos modelos 3D: [`../public/models/personagem/LICENCAS.md`](../public/models/personagem/LICENCAS.md)
- Histórico de versões: [`../CHANGELOG.md`](../CHANGELOG.md)
- Planos futuros: [`../ROADMAP.md`](../ROADMAP.md)
