# Bible Quest 1.0 — Respostas para a Play Console

Atualizado em 17/12/2026 para o teste fechado de 2026: Matheus aprovou o **par Tripo** (feminino e masculino travados, Personalizar só o nome, rosto travado, corpo mexendo leve, giro só arrastando), login Google configurado (Supabase + Google Cloud, app OAuth ainda em status **Testando** — publicar ou cadastrar testadores antes do envio) e Pentateuco completo (49 fases). Licença do Tripo gratuito: páginas oficiais se contradizem (preços: público/não-comercial; Termos 13/11/2026: uso comercial dos Free Outputs permitido, modelo público/não-exclusivo); Matheus decidiu seguir sem confirmação escrita e sem enviar pergunta ao suporte, aceitando que outra pessoa possa usar o mesmo personagem. Novo AAB: **versionName 1.0.0, versionCode 4**, etiqueta `android-v1.0.0-4` (masculino novo sem cajado e correções dos testes gerais de 17/12/2026; o versionCode 3 ficou salvo na Play Console com o masculino anterior e deve ser substituído, o versionCode 1 já foi enviado como rascunho em 07/12/2026 e a etiqueta do versionCode 2 foi consumida numa tentativa que falhou na conferência antiga de permissões, que rejeitava INTERNET).

Preparado a partir do comportamento do aplicativo **com login Google opcional**:
- código (`src/services/cloud/`, telas Entrar/Perfil);
- dependências (`package.json`): nenhum SDK novo, só `fetch`;
- manifesto: única permissão `INTERNET` + deep link de retorno do login;
- sem as variáveis do Supabase no build, o login aparece indisponível e o jogo é só convidado — as respostas abaixo valem para o build **com** a conta configurada.

O proprietário revisa e preenche na Play Console. Nada aqui foi enviado.

## 1. Segurança dos dados (Data safety)

| Pergunta | Resposta | Evidência |
|---|---|---|
| O app coleta ou compartilha algum dos tipos de dados exigidos? | **Sim, coleta (só de quem entra com Google); não compartilha** | Conta opcional via Supabase Auth; convidado não envia nada. Google/Supabase atuam como provedores do serviço, não como compartilhamento para terceiros |
| Tipos coletados | **Informações pessoais:** e-mail, nome, ID de usuário e foto de perfil da conta Google. **Atividade no app / conteúdo do usuário:** apelido, personagem, progresso (XP, fases, conquistas, histórico) e preferências sincronizadas | `src/services/cloud/save.ts` (envelope do save), política seção 4 |
| Finalidade | Gerenciamento de conta e funcionalidade do app (sincronizar progresso entre aparelhos) | Política seção 4 |
| Coleta obrigatória ou opcional? | **Opcional**: dá para jogar tudo como convidado, sem conta | Telas Entrar/Perfil |
| Os dados são criptografados em trânsito? | **Sim** (HTTPS) | Chamadas ao Supabase |
| O usuário pode pedir a exclusão dos dados? | **Sim**: dentro do jogo em *Perfil → Conta Google → Apagar minha conta e meus dados* (imediato) e pela página web de exclusão | `delete_own_account` no SQL; `public/apagar-conta/index.html` |
| URL de exclusão de conta | `https://bible-quest-8ja.pages.dev/apagar-conta/` (conferir que abre antes de enviar) | `public/apagar-conta/index.html` |
| Criação de conta | **Sim, opcional**: login com Google (conta do Bible Quest criada no primeiro acesso). Convidado joga sem conta | Fluxo OAuth/PKCE |

**Atenção — cópia de segurança do Android.** O manifesto mantém `android:allowBackup="true"`, então os dados locais podem ir para a cópia de segurança da conta Google do usuário. Pela orientação da Google, dados enviados pelo serviço de backup do Android (Auto Backup) não contam como "coleta" do desenvolvedor. Confirmar no texto atual da ajuda da Segurança dos dados ao preencher: https://support.google.com/googleplay/android-developer/answer/10787469

## 2. Conteúdo do app (App content)

| Seção | Resposta sugerida |
|---|---|
| Política de privacidade | `https://bible-quest-8ja.pages.dev/privacidade/` (fonte: `public/privacidade/index.html`; texto: `POLITICA_DE_PRIVACIDADE.md`, já com conta Google e suporte questbible01@gmail.com). Link visível na tela Sobre |
| **Recursos gerados por IA** | **Declarar / rotular.** Os modelos 3D dos personagens (feminino e masculino, par Tripo aprovado em 16/12/2026) foram gerados com IA a partir de imagens-conceito também geradas, e as capturas da loja mostram esses personagens. Na declaração de recursos de IA da Play Console, marcar que o app contém recursos gerados por IA e rotular os itens aplicáveis (personagens/modelos 3D no app e capturas da loja que os exibem). Isso **substitui** a escolha anterior "Não rotular recursos" (07/12/2026), que era sobre ícone/destaque/capturas antigos. Texto pronto, se pedirem descrição: "Os personagens 3D do jogo foram criados com auxílio de inteligência artificial a partir de arte conceitual e depois ajustados pela equipe. Nenhum conteúdo é gerado por IA durante o uso do aplicativo." |
| Anúncios | **Não contém anúncios** |
| Acesso ao app | Todo o conteúdo está disponível **sem login** (convidado). A conta Google é opcional, só para sincronizar; não são necessárias credenciais de teste para revisar o jogo |
| Público-alvo | O jogo tem a faixa "até 12 anos" no cadastro, então o público inclui crianças. Sugestão: **6–8, 9–12, 13–15, 16–17 e 18+** (idade mínima é decisão do proprietário). Com crianças no público, valem as **Políticas para Famílias**: sem anúncios ✔, sem ID de publicidade ✔, política de privacidade obrigatória, e a conta Google deve ser a de um responsável (avisos no jogo e na política). https://support.google.com/googleplay/android-developer/answer/9893335 |
| Classificação de conteúdo (questionário IARC) | Jogo educativo; sem violência gráfica, sexo, linguagem imprópria, drogas, jogos de azar, compras, interação entre usuários ou compartilhamento de localização. Há conta opcional com login Google (sem interação entre usuários). Responder com precisão; resultado esperado Livre / Everyone, quem decide é o questionário |
| App de notícias / saúde / finanças / governo | Não |
| Interação entre usuários, chat | Não |
| Compras no app | Não |
| Permissões e APIs sensíveis | Apenas **INTERNET** (login Google + sincronização). Nenhuma permissão sensível |
| Recursos financeiros, VPN, acessibilidade (API) | Não |
| ID de publicidade | O app **não usa** o ID de publicidade (sem SDK de anúncios ou análise) |

## 3. Requisitos técnicos verificados (fontes oficiais consultadas em 29/11/2026)

| Requisito | Situação do app | Fonte |
|---|---|---|
| Nível da API alvo: apps novos e atualizações precisam visar **API 36 (Android 16)** a partir de 31/08/2026 | targetSdk **36** ✔ | https://support.google.com/googleplay/android-developer/answer/11926878 |
| Formato **AAB** para apps novos | Fluxo `android-lancamento.yml` gera o AAB (`bundleRelease`) ✔ | https://developer.android.com/guide/app-bundle |
| **Play App Signing** (obrigatório para AAB) | Configuração de assinatura com a chave de **upload** por segredos/variáveis ✔; chave de upload criada em 07/12/2026, backup no Drive privado do proprietário e 4 segredos `BQ_UPLOAD_*` cadastrados no ambiente `assinatura-android` ✔ | https://support.google.com/googleplay/android-developer/answer/9842756 |
| 64 bits e **páginas de memória de 16 KB** | O app não tem código nativo próprio (sem `.so`; os fluxos verificam). AGP 8.13 ✔ | https://developer.android.com/guide/practices/page-sizes |
| Contas pessoais criadas depois de 13/11/2023: **teste fechado com ao menos 12 testadores por 14 dias seguidos** antes de pedir acesso à produção | Conta pessoal recente, identidade verificada: teste fechado com 12 testadores por 14 dias é obrigatório antes da produção | https://support.google.com/googleplay/android-developer/answer/14151465 |
| **Verificação de desenvolvedor do Android** (em vigor no Brasil desde 30/09/2026; apps precisam ser registrados por desenvolvedor verificado) | Pendente: confirmar a verificação da conta e o registro do app na Play Console | https://developer.android.com/developer-verification |
| Política de prazos | Conferir antes do envio | https://support.google.com/googleplay/android-developer/answer/12851716 |

## 4. Informações que o proprietário precisa fornecer

1. **Conta de desenvolvedor:** pessoal, identidade verificada ✔ (confirmar registro/verificação do app na Play Console).
2. **E-mail de suporte** público: **questbible01@gmail.com** (coerente com o site; trocar na Play Console se lá ainda estiver o endereço antigo, e conferir política/loja).
3. **URL pública da política de privacidade:** `https://bible-quest-8ja.pages.dev/privacidade/` ✔
4. **Chave de upload:** criada, com backup privado e segredos cadastrados ✔ (nunca enviar senha/arquivo pelo chat).
5. **Público-alvo** final (faixas de idade).
6. **Testadores** para o teste fechado: 12 ou mais, se a conta for pessoal recente.
7. **Materiais gráficos** (ver `PAGINA_DA_LOJA.md`).

8. **Conta Google:** Supabase + Google Cloud configurados em 12/12/2026 ✔. Falta: Matheus confirmar login persistindo no domínio principal; publicar o app OAuth (hoje em **Testando**, só questbible01@gmail.com) ou cadastrar os testadores como usuários de teste; conferir `/privacidade/` e `/apagar-conta/` no ar antes de enviar.
