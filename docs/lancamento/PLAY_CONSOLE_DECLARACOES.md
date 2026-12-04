# Bible Quest 1.0 — Respostas para a Play Console

Preparado a partir do comportamento **verificado** do aplicativo 1.0.0:
- código;
- dependências (`package.json` e `android/app/build.gradle`);
- manifesto, que não declara nenhuma permissão do Android;
- pacote gerado, sem nenhum endereço de API.

O proprietário revisa e preenche na Play Console. Nada aqui foi enviado.

## 1. Segurança dos dados (Data safety)

| Pergunta | Resposta | Evidência |
|---|---|---|
| O app coleta ou compartilha algum dos tipos de dados exigidos? | **Não** | Sem permissão INTERNET (o sistema bloqueia qualquer conexão do app); sem SDK de análise, anúncios ou falhas (teste `android.test.tsx` confere as dependências); os dados ficam só no armazenamento local |
| Os dados são criptografados em trânsito? | Não se aplica (nada é transmitido) | — |
| O usuário pode pedir a exclusão dos dados? | Os dados ficam só no aparelho; o jogo tem **Perfil → Apagar perfil e progresso** e a desinstalação apaga tudo | `deleteAllData` e o teste "exclusão de dados (preparação da 1.0)" |

**Atenção — cópia de segurança do Android.** O manifesto mantém `android:allowBackup="true"`, então o progresso pode ir para a cópia de segurança da conta Google do usuário e voltar ao trocar de aparelho. Pela orientação da Google, dados enviados pelo serviço de backup do Android (Auto Backup) não contam como "coleta" do desenvolvedor. O proprietário deve confirmar isso no texto atual da página de ajuda da Segurança dos dados no momento do preenchimento: https://support.google.com/googleplay/android-developer/answer/10787469

## 2. Conteúdo do app (App content)

| Seção | Resposta sugerida |
|---|---|
| Política de privacidade | `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/` (fonte: `public/privacidade/index.html`; versão em texto: `POLITICA_DE_PRIVACIDADE.md`). Publicada hoje pelo fluxo `pages-previa.yml`; fica permanente quando chegar ao `main` (o `deploy.yml` já exige a página). Link visível na tela Sobre do app |
| Anúncios | **Não contém anúncios** |
| Acesso ao app | Todo o conteúdo está disponível sem login ou credenciais |
| Público-alvo | O jogo tem a faixa "até 12 anos" no cadastro, então o público inclui crianças. Sugestão: **6–8, 9–12, 13–15, 16–17 e 18+** (a idade mínima é decisão do proprietário). Com crianças no público, valem as **Políticas para Famílias**: sem anúncios ✔, sem coleta de identificadores ✔, política de privacidade obrigatória, conteúdo adequado. https://support.google.com/googleplay/android-developer/answer/9893335 |
| Classificação de conteúdo (questionário IARC) | Jogo educativo; sem violência gráfica, sexo, linguagem imprópria, drogas, jogos de azar, compras, interação entre usuários, compartilhamento de localização ou dados pessoais. As narrativas bíblicas citam acontecimentos como o dilúvio e a história de Caim e Abel sem imagens violentas. Responder com precisão; o resultado esperado é Livre / Everyone, mas quem decide é o questionário |
| App de notícias / saúde / finanças / governo | Não |
| Interação entre usuários, chat | Não |
| Compras no app | Não |
| Permissões e APIs sensíveis | Nenhuma |
| Recursos financeiros, VPN, acessibilidade (API) | Não |
| ID de publicidade | O app **não usa** o ID de publicidade (sem SDK de anúncios ou análise) |

## 3. Requisitos técnicos verificados (fontes oficiais consultadas em 29/11/2026)

| Requisito | Situação do app | Fonte |
|---|---|---|
| Nível da API alvo: apps novos e atualizações precisam visar **API 36 (Android 16)** a partir de 31/08/2026 | targetSdk **36** ✔ | https://support.google.com/googleplay/android-developer/answer/11926878 |
| Formato **AAB** para apps novos | Fluxo `android-lancamento.yml` gera o AAB (`bundleRelease`) ✔ | https://developer.android.com/guide/app-bundle |
| **Play App Signing** (obrigatório para AAB) | Configuração de assinatura com a chave de **upload** por segredos/variáveis ✔; a chave ainda **não existe** (pendente do proprietário) | https://support.google.com/googleplay/android-developer/answer/9842756 |
| 64 bits e **páginas de memória de 16 KB** | O app não tem código nativo próprio (sem `.so`; os fluxos verificam). AGP 8.13 ✔ | https://developer.android.com/guide/practices/page-sizes |
| Contas pessoais criadas depois de 13/11/2023: **teste fechado com ao menos 12 testadores por 14 dias seguidos** antes de pedir acesso à produção | Depende do tipo e da data da conta (pendente do proprietário) | https://support.google.com/googleplay/android-developer/answer/14151465 |
| **Verificação de desenvolvedor do Android** (em vigor no Brasil desde 30/09/2026; apps precisam ser registrados por desenvolvedor verificado) | Pendente: confirmar a verificação da conta e o registro do app na Play Console | https://developer.android.com/developer-verification |
| Política de prazos | Conferir antes do envio | https://support.google.com/googleplay/android-developer/answer/12851716 |

## 4. Informações que o proprietário precisa fornecer

1. **Conta de desenvolvedor:** tipo (pessoal ou organização), data de criação e verificação de identidade concluída.
2. ~~**E-mail de suporte** público~~: **rmejssjemr@gmail.com** (definido em 01/12/2026; está na loja e na política de privacidade).
3. **URL pública da política de privacidade.**
4. **Chave de upload:** criar e guardar (fora do repositório) e cadastrar os segredos `BQ_UPLOAD_KEYSTORE_BASE64`, `BQ_UPLOAD_KEYSTORE_PASSWORD`, `BQ_UPLOAD_KEY_ALIAS` e `BQ_UPLOAD_KEY_PASSWORD` no GitHub.
5. **Público-alvo** final (faixas de idade).
6. **Testadores** para o teste fechado: 12 ou mais, se a conta for pessoal recente.
7. **Materiais gráficos** (ver `PAGINA_DA_LOJA.md`).
