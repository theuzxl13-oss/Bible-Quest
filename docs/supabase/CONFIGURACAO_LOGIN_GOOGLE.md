# Login com Google — configuração gratuita (passo a passo)

Guia para o Matheus ligar o login com Google do Bible Quest usando só planos
gratuitos: **Supabase** (conta + banco do save) e **Google Cloud** (credencial
do "Entrar com Google"). O código já está pronto; falta só criar as contas e
colar os valores nos lugares certos.

> **Regras de segurança (leia antes)**
> - Nunca mande senha, segredo do cliente Google ou chave `service_role` no chat, nem coloque em arquivo do repositório.
> - No jogo entram só dois valores **públicos**: a URL do projeto Supabase e a chave **anon/publishable**.
> - O segredo do cliente Google vai **só** no painel do Supabase. A senha do banco vai **só** no seu gerenciador de senhas.
> - Faça um passo de cada vez e confira a tela antes do próximo clique. Os nomes dos menus podem mudar um pouco; se algo não estiver onde o guia diz, pare e peça ajuda com uma captura da tela (sem mostrar segredos).

Endereços que você vai usar várias vezes:

| Para quê | Endereço |
|---|---|
| Site (Cloudflare) | `https://bible-quest-8ja.pages.dev/` |
| Retorno do login no site | `https://bible-quest-8ja.pages.dev/auth/callback/` |
| Retorno do login no GitHub Pages | `https://theuzxl13-oss.github.io/Bible-Quest/auth/callback/` |
| Retorno do login na prévia | `https://theuzxl13-oss.github.io/Bible-Quest/previa/auth/callback/` |
| Retorno do login no Android | `com.kzanntech.biblequest://auth-callback` |
| Retorno local (testar no computador) | `http://localhost:5173/auth/callback/` |

---

## Parte 1 — Criar o projeto no Supabase (grátis)

1. Abra <https://supabase.com> e clique em **Start your project** / **Sign in**.
2. Entre com a conta Google do projeto (**questbible01@gmail.com**). Confira se é essa conta mesmo antes de continuar.
3. Clique em **New project**.
4. Em **Name**, escreva `bible-quest`.
5. Em **Database password**, clique em gerar uma senha forte e **guarde no seu gerenciador de senhas**. Não mande essa senha no chat.
6. Em **Region**, escolha a mais perto do Brasil que aparecer (se houver **South America (São Paulo)**, escolha ela). Confira no painel, porque as regiões oferecidas podem mudar.
7. Confirme que o plano é **Free** e clique em **Create new project**.
8. Espere o projeto terminar de ser criado (a tela mostra quando está pronto).

## Parte 2 — Criar a tabela do save (rodar o SQL)

1. No menu da esquerda do projeto, clique em **SQL Editor**.
2. Clique em **New query**.
3. Abra o arquivo `docs/supabase/login-google.sql` deste repositório, copie **todo** o conteúdo e cole no editor.
4. Clique em **Run**.
5. Deve aparecer uma mensagem de sucesso, sem erro vermelho.
6. Para conferir: menu **Table Editor** → deve existir a tabela **player_saves**. Ela começa vazia, e é assim mesmo.

Esse SQL cria a tabela do save, as regras de segurança (cada jogador só acessa o próprio save) e a função que apaga a própria conta. Pode rodar de novo sem quebrar, se precisar.

## Parte 3 — Copiar o endereço de retorno do Supabase

1. No menu da esquerda, clique em **Authentication**.
2. Clique em **Providers** (ou **Sign In / Providers**).
3. Clique em **Google** para abrir as opções dele. **Ainda não ligue** o botão; primeiro precisamos da credencial do Google (Parte 4).
4. Copie o **Callback URL** que aparece nessa tela. Ele tem este formato: `https://SEU-PROJETO.supabase.co/auth/v1/callback`. Guarde para colar no Google Cloud no passo seguinte.

## Parte 4 — Criar a credencial no Google Cloud (grátis)

1. Abra <https://console.cloud.google.com> e entre com a mesma conta **questbible01@gmail.com**.
2. No topo, clique no seletor de projeto e depois em **Novo projeto** / **New project**.
3. Nome do projeto: `Bible Quest`. Clique em **Criar** e espere, depois selecione esse projeto no seletor do topo.
4. No menu, procure **Google Auth Platform** (antes chamava "APIs e serviços → Tela de consentimento OAuth").
5. Em **Branding** (marca): nome do app `Bible Quest`, e-mail de suporte **questbible01@gmail.com** e, se pedir, o link da política de privacidade `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/`. Salve.
6. Em **Audience** (público): escolha **External** (externo). Enquanto o app estiver em **Testing**, só e-mails cadastrados como testadores conseguem entrar — cadastre o seu para testar. Para liberar para todo mundo, depois clique em **Publish app**; como só pedimos nome, e-mail e foto de perfil, não deve exigir verificação longa, mas confira o que a tela mostrar.
7. Em **Data Access** (acesso a dados / escopos): confira se estão estes três e adicione o que faltar: `openid`, `.../auth/userinfo.email` e `.../auth/userinfo.profile`. **Não** adicione nenhum outro escopo.
8. Em **Clients** (clientes), clique em **Create client** / **Criar cliente**.
9. Tipo de aplicativo: **Web application** (aplicativo da Web). Nome: `Bible Quest Web`.
10. Em **Authorized JavaScript origins** (origens JavaScript autorizadas), adicione um por vez:
    - `https://bible-quest-8ja.pages.dev`
    - `https://theuzxl13-oss.github.io`
    - `http://localhost:5173` (só para testar no computador; pode remover depois)
11. Em **Authorized redirect URIs** (URIs de redirecionamento autorizados), cole o **Callback URL do Supabase** copiado na Parte 3, exatamente como estava, sem barra no fim.
12. Clique em **Create** / **Criar**.
13. A tela mostra **Client ID** e **Client secret**. Deixe essa tela aberta: você vai colar os dois no Supabase agora. O segredo não vai para o chat nem para arquivo nenhum.

> Não é preciso criar cliente Android: no aplicativo, o login abre no navegador do sistema e volta pelo endereço `com.kzanntech.biblequest://auth-callback`, usando a mesma credencial Web através do Supabase.

## Parte 5 — Ligar o Google no Supabase

1. Volte à tela **Authentication → Providers → Google** do Supabase (Parte 3).
2. Ligue o botão **Enable Sign in with Google**.
3. Cole o **Client ID** no campo do cliente e o **Client secret** no campo do segredo.
4. Clique em **Save**.
5. Ainda em **Authentication**, clique em **URL Configuration**.
6. Em **Site URL**, coloque o endereço principal do site: `https://bible-quest-8ja.pages.dev/`
7. Em **Redirect URLs**, adicione um por vez (botão **Add URL**), exatamente assim:
    - `https://bible-quest-8ja.pages.dev/auth/callback/`
    - `https://theuzxl13-oss.github.io/Bible-Quest/auth/callback/`
    - `https://theuzxl13-oss.github.io/Bible-Quest/previa/auth/callback/`
    - `com.kzanntech.biblequest://auth-callback`
    - `http://localhost:5173/auth/callback/` (para testar no computador)
8. Clique em **Save**.

Se algum endereço de retorno faltar nessa lista, o Supabase ignora o retorno e manda a pessoa para a Site URL — é a causa mais comum de "entrei e voltei para a página inicial sem logar".

## Parte 6 — Pegar a URL e a chave pública do projeto

1. No Supabase, clique em **Project Settings** (engrenagem) → **API**.
2. Copie o **Project URL** (formato `https://SEU-PROJETO.supabase.co`).
3. Copie a chave **anon public** (em painéis novos pode chamar **publishable key**). É essa a chave pública do jogo.
4. **Não** copie a chave `service_role` para lugar nenhum do jogo. Ela ignora todas as regras de segurança.

## Parte 7 — Colocar os dois valores no jogo (variáveis de build)

Os nomes são sempre estes dois:

```
VITE_SUPABASE_URL=<Project URL da Parte 6>
VITE_SUPABASE_ANON_KEY=<chave anon/publishable da Parte 6>
```

Sem eles, o jogo funciona como convidado e o botão de Google aparece indisponível. Com eles, o login liga no próximo build. Coloque conforme onde o jogo é gerado:

- **Testar no computador:** copie `.env.example` para `.env.local` na raiz do projeto, preencha os dois valores e rode `npm run dev`. O `.env.local` está no `.gitignore` e nunca vai para o repositório.
- **Site na Cloudflare Pages:** projeto `bible-quest` → **Settings → Environment variables** → adicione as duas variáveis em **Production** (e em Preview, se usar) → faça um novo deploy para valer.
- **GitHub (prévia, site oficial e Android):** repositório → **Settings → Secrets and variables → Actions → aba Variables** → **New repository variable** para cada uma das duas. Os fluxos `deploy.yml`, `previa.yml`, `pages-previa.yml` e `android-lancamento.yml` já leem essas variáveis; vazias, o build sai como convidado.

## Parte 8 — Testar com uma conta real (antes de lançar)

Faça nesta ordem, primeiro na prévia ou no computador:

1. Abra o jogo, vá em **Entrar** e clique em **Entrar com Google**. Escolha sua conta e autorize.
2. Você deve voltar ao jogo já conectado: em **Perfil → Conta Google** aparecem seu nome, e-mail e "Progresso sincronizado".
3. Jogue uma fase, feche e abra o jogo: continua conectado e com o progresso.
4. Em outro navegador/aparelho, entre com a mesma conta: personagem e progresso devem vir da nuvem, sem apagar o que já existia naquele aparelho (o jogo mescla os dois).
5. Em **Perfil**, clique em **Sair da conta**: o jogo continua neste aparelho como convidado.
6. Entre de novo e teste **Apagar minha conta e meus dados** (digitando APAGAR) **só numa conta de teste**: a conta e o save somem, e entrar de novo cria uma conta nova e vazia.
7. No Supabase, em **Authentication → Users** e **Table Editor → player_saves**, confira que a linha aparece ao entrar e some ao apagar a conta.
8. Repita o teste no aplicativo Android (build novo): o Google deve abrir no navegador do sistema e voltar sozinho para o jogo.

Se algo falhar, anote a mensagem exata da tela e em qual passo parou — sem mandar senha nem segredo.

## Limites do plano gratuito e riscos (conferidos em 12/12/2026)

Fonte: página oficial de preços do Supabase (<https://supabase.com/pricing>), conferida nesta data. **Confira de novo no painel antes de lançar**, porque limites mudam.

- **US$ 0/mês**, até **2 projetos ativos** por organização.
- Banco de dados de **500 MB** por projeto e **50.000 usuários ativos por mês** no login — para um save pequeno por jogador, é muito espaço; o limite prático aqui é o próximo item.
- **Projeto pausado após 1 semana sem uso.** Este é o risco principal do plano gratuito: se ninguém entrar/sincronizar por uma semana, o projeto pausa e o login/sincronização param até você reativar no painel (botão de restaurar/resume). O jogo como convidado continua funcionando, e quem já está conectado continua jogando neste aparelho; a sincronização volta quando o projeto for reativado. Com jogadores entrando toda semana, ele não pausa.
- Sem backup automático no plano gratuito: se algo apagar dados no servidor, não há restauração pelo painel. O save também existe no aparelho de cada jogador conectado, e a próxima sincronização o envia de novo.
- A tela de consentimento do Google pode mostrar o endereço do Supabase (`SEU-PROJETO.supabase.co`) em vez do nome do jogo, a menos que a marca seja verificada no Google Cloud (grátis, pode levar dias). Isso é normal, mas confira se o nome "Bible Quest" aparece como você configurou no Branding.
- Se o jogo crescer muito (dezenas de milhares de jogadores ativos ou banco cheio), o passo seguinte seria o plano pago — decisão futura, nada é cobrado automaticamente no Free.

## O que continua faltando depois deste guia

1. Publicar a política de privacidade atualizada e a página `/apagar-conta/` junto com a versão que traz o login.
2. Atualizar as declarações da Play Console (Segurança dos dados, exclusão de conta, e-mail de suporte **questbible01@gmail.com**) conforme `docs/lancamento/PLAY_CONSOLE_DECLARACOES.md`.
3. Gerar o pacote novo do aplicativo com as variáveis preenchidas e testar o login num aparelho real antes do teste fechado.
