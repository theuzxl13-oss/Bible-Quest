# Como lançar o Bible Quest na Google Play — guia simples

Este é o **roteiro principal** do lançamento, para quem nunca publicou um app. Cada passo diz **quem faz**, **onde** e **o que conferir**. Os detalhes técnicos ficam nos documentos ligados em cada passo.

> **Nunca** envie senhas, o arquivo da chave (`.jks`) ou o texto em base64 em conversas, e-mails ou arquivos do repositório. Guarde tudo num gerenciador de senhas e numa cópia de segurança.

## Visão geral

| # | Etapa | Quem | Tempo |
|---|---|---|---|
| 0 | Conta de desenvolvedor na Google Play | Proprietário | ✅ concluída |
| 1 | Versão oficial na `main` | Proprietário aprova o PR | 1 dia |
| 2 | Chave de upload e segredos no GitHub | Proprietário | 30 minutos |
| 3 | Gerar o arquivo do app (AAB) assinado | GitHub Actions, iniciado pelo proprietário ou pelo Claude com confirmação | 15 minutos |
| 4 | Criar o app e preencher a Play Console | Proprietário, copiando os textos prontos | 1 a 2 horas |
| 5 | Teste fechado (12 testadores, 14 dias) | Proprietário e testadores | 14 dias |
| 6 | Pedir acesso à produção e enviar para análise | Proprietário | 1 a 7 dias de análise |

## 0. Conta de desenvolvedor

- Confira em **Play Console → Configurações → Detalhes do desenvolvedor** se a **verificação de identidade** está concluída.
- Anote o **tipo da conta** (pessoal ou organização) e a **data de criação**. Contas **pessoais criadas depois de 13/11/2023** precisam do teste fechado do passo 5.

## 1. Versão oficial na `main`

O app e o site devem sair de uma única versão: a branch `main`. O pedido de integração (PR) da arrumação junta tudo o que foi feito, já testado. O proprietário revisa e aprova. Quando o PR entra na `main`, o site oficial também passa a mostrar a versão 1.0.0.

## 2. Chave de upload e segredos

É a "assinatura" que prova à Google que o app é seu. Siga **[`ASSINATURA_ANDROID_PASSO_A_PASSO.md`](ASSINATURA_ANDROID_PASSO_A_PASSO.md)**, partes 1 e 2:

1. no seu computador, crie a chave com o comando `keytool` do guia e converta-a para base64;
2. no GitHub, em **Settings → Environments → `assinatura-android`**, cadastre os 4 segredos: `BQ_UPLOAD_KEYSTORE_BASE64`, `BQ_UPLOAD_KEYSTORE_PASSWORD`, `BQ_UPLOAD_KEY_ALIAS` e `BQ_UPLOAD_KEY_PASSWORD`.

**Se perder a chave ou a senha**, dá para pedir à Google uma chave nova, mas leva alguns dias. Por isso, guarde uma cópia de segurança.

## 3. Gerar o AAB assinado

Siga a parte 3 de [`ASSINATURA_ANDROID_PASSO_A_PASSO.md`](ASSINATURA_ANDROID_PASSO_A_PASSO.md): a etiqueta da 1.0.0 é **`android-v1.0.0-1`**. O GitHub compila, assina e confere o arquivo.

- O arquivo aparece em **Actions → "Aplicativo Android (AAB de lançamento)" → Artifacts**.
- **Baixe no mesmo dia:** ele fica guardado por só **1 dia**. Se perder o prazo, use **Re-run all jobs** para gerar de novo.

## 4. Play Console

Em **Play Console → Criar app**: nome **Bible Quest**, idioma português (Brasil), **Jogo**, **Gratuito**.

Depois preencha, copiando dos documentos prontos:

| Seção da Play Console | Onde está a resposta |
|---|---|
| Página principal da loja (nome, descrições, categoria, contato) | [`PAGINA_DA_LOJA.md`](PAGINA_DA_LOJA.md) |
| Ícone, imagem de destaque e capturas | Pasta [`google-play/`](google-play/): `icone/`, `destaque/` e `capturas/` (**não** envie a pasta `previa/`). Relatório: [`../relatorios/RECURSOS_GOOGLE_PLAY.md`](../relatorios/RECURSOS_GOOGLE_PLAY.md) |
| Política de privacidade | `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/` |
| Segurança dos dados, anúncios, acesso ao app, classificação de conteúdo, público-alvo | [`PLAY_CONSOLE_DECLARACOES.md`](PLAY_CONSOLE_DECLARACOES.md) |

**Decisão do proprietário — público-alvo.** O jogo tem a faixa "até 12 anos", então o público inclui crianças e valem as **Políticas para Famílias**. O Bible Quest já as cumpre: não tem anúncios, não coleta dados e não pede permissões. Declare as faixas de idade com honestidade.

**Assinatura pela Google Play (Play App Signing):** aceite a opção padrão quando a Play Console perguntar. A Google guarda a chave final; a sua é só a de upload.

## 5. Teste fechado

1. Em **Testar e lançar → Teste fechado**, crie uma faixa, envie o AAB e adicione os e-mails dos testadores (uma lista do Google Grupos facilita).
2. Envie aos testadores o link de participação. Cada um precisa **aceitar o convite** e **instalar pela Play Store**.
3. Mantenha **pelo menos 12 testadores inscritos por 14 dias seguidos**. Quem sair antes não conta.
4. Peça que joguem e contem o que acharam. Se aparecer um erro, uma versão 1.0.1 corrigida pode ser enviada durante o teste (com o versionCode 2 e a etiqueta `android-v1.0.1-2`).

## 6. Produção

1. Depois dos 14 dias, em **Painel → Solicitar acesso à produção**, responda às perguntas sobre o teste (como recrutou os testadores, o que eles acharam e o que foi melhorado).
2. Com o acesso liberado, em **Produção → Criar nova versão**, use o AAB já testado e envie para análise.
3. A análise costuma levar de alguns dias a uma semana. O jogo aparece na loja quando for aprovado.

## Fora da versão 1.0.0

A conta Google opcional foi implementada localmente em 12/12/2026 (ver [`../../ROADMAP.md`](../../ROADMAP.md) e o guia [`../supabase/CONFIGURACAO_LOGIN_GOOGLE.md`](../supabase/CONFIGURACAO_LOGIN_GOOGLE.md)); antes de lançar com ela, configurar Supabase/Google, testar com conta real, publicar política + página de exclusão atualizadas e preencher as declarações da Play. Anúncios e compras ficam para depois.
