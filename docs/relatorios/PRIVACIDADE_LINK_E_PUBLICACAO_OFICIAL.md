# Bible Quest 1.0.0 — Link da Política de Privacidade e publicação oficial

**Data:** 01/12/2026
**Branch:** `claude/bible-quest-android`
**Commits:** `4cd51d5` (link, e-mail e publicação oficial preparada), `c4b2311` (checagem do emulador) e `3e8a684` (evidências preservadas)
**Endereço da política:** https://theuzxl13-oss.github.io/Bible-Quest/privacidade/
**Situação:** concluído na branch. **Aguarda a sua decisão sobre o merge no `main`** (seção 4). Não gerei AAB de lançamento, não criei etiqueta e não publiquei nada na Google Play.

## 1. Link na tela Sobre

- Na seção **"Privacidade e segurança"** da tela Sobre (`src/pages/About.tsx`), há agora o link visível **"Política de Privacidade completa"**, seguido da indicação "(abre no navegador do aparelho)" no Android ou "(abre em outra aba)" no site.
- O endereço fica numa constante (`URL_POLITICA_PRIVACIDADE`), conferida pelos testes.
- No Android, o link abre no **navegador do sistema**, pelo mesmo mecanismo já usado para os links externos (`src/android/nativo.ts`, com `@capacitor/browser`). O app continua sem a permissão INTERNET.
- Essa é a única mudança no jogo. Nenhuma outra tela ou funcionalidade foi alterada.

## 2. E-mail de suporte

Incluí o e-mail informado pelo proprietário, **rmejssjemr@gmail.com**, em:
- **política publicada** (`public/privacidade/index.html`): seção 12 (Contato), com link `mailto:`, e rodapé;
- **versão em texto** (`docs/lancamento/POLITICA_DE_PRIVACIDADE.md`);
- **página da loja** (`docs/lancamento/PAGINA_DA_LOJA.md`): campo "E-mail de suporte";
- **declarações da Play Console** (`docs/lancamento/PLAY_CONSOLE_DECLARACOES.md`): pendência do e-mail marcada como resolvida.

As demais informações da política não mudaram.

## 3. Publicação oficial (permanência da página)

**Como fica permanente:** a página está em `public/privacidade/index.html`. O Vite copia tudo de `public/` para o build, então **todo build do site, inclusive o do `main`, publica `/privacidade/`**. Quando o arquivo estiver no `main`, cada nova publicação oficial (`deploy.yml`) mantém a página.

**Proteção nova no `deploy.yml`** (etapa "Conferir os arquivos gerados"): o build do site só passa se `dist/privacidade/index.html` existir e for a política. Assim, uma publicação oficial que perderia a página **falha antes de publicar**. Só a verificação mudou; o modo de publicação continua o mesmo.

**Enquanto a página não chega ao `main`:** ela continua no ar pelo fluxo da prévia (`pages-previa.yml`). Se houver uma publicação oficial antes do merge, a página some até o próximo push na branch.

### Simulação de uma publicação oficial com a página

Montei localmente um `main` (`8432066`) com **só** a página e a verificação nova do `deploy.yml`, e rodei o build do site.

| Verificação | Resultado |
|---|---|
| Build do site (`npm run build`) | ✅ |
| Etapa "Conferir os arquivos gerados" do `deploy.yml` | ✅ passou |
| A mesma etapa **sem** a página | ✅ falhou (exit 1), como esperado |
| `dist/privacidade/index.html` igual ao arquivo da branch | ✅ idêntico |
| Arquivos do site oficial | 107 = **106 idênticos, byte a byte, ao site no ar** + a página nova |

## 4. Merge no `main`: duas opções (aguarda a sua decisão)

| Opção | O que vai para o `main` | Efeito no site oficial |
|---|---|---|
| **A. Só a página (recomendada agora)** | Uma branch nova a partir do `main` com 2 arquivos: `public/privacidade/index.html` e a verificação no `deploy.yml`. Exatamente o que foi simulado na seção 3 | O site oficial continua igual (0.17.7) e ganha `/privacidade/`, permanente |
| B. A branch inteira | Tudo o que está em `claude/bible-quest-android` (versão 1.0.0) | O site oficial passa a ser a versão 1.0.0 do jogo, além de `/privacidade/` |

Com a opção A, a política fica permanente sem mudar o jogo publicado no site. A branch inteira pode ser levada ao `main` depois, quando você decidir lançar a 1.0.0 no site; como o conteúdo é o mesmo, não haverá conflito nesses dois arquivos.

**Para seguir com a opção A, preciso da sua autorização para:**
1. criar a branch, por exemplo `claude/privacidade-oficial`;
2. fazer o merge no `main`, ou abrir um pull request para você aprovar.

## 5. Testes

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | ✅ |
| `npm test` | ✅ 33 arquivos, 393 testes |
| `npm run build` e `npm run build:android` | ✅ (o build do app também leva a página, sem efeito no jogo) |
| `android.test.tsx` (Android simulado) | ✅ o link aparece na tela Sobre, dentro da seção "Privacidade e segurança", com o endereço publicado; ao tocar, o app chama o navegador do sistema (`Browser.open`) com `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/` |
| `privacidade.test.ts` | ✅ o único e-mail da página é o oficial, com `mailto:`; o mesmo e-mail está na versão em texto e na página da loja; a tela Sobre aponta para o endereço publicado; o `deploy.yml` exige a página |
| Verificação no emulador Android 16 (`tools/android/verificar-no-emulador.cjs`, no `android.yml`) | Novas checagens: o link está visível na tela Sobre com o endereço certo; ao tocar, abre no navegador do sistema; o navegador recebe o endereço da política; ao voltar, o jogo continua na tela Sobre. Resultado na seção 6 |

## 6. Execução no GitHub Actions (commit `4cd51d5`)

| Fluxo | Execução | Resultado |
|---|---|---|
| Prévia em `/previa/` (publica `/privacidade/` com o e-mail) | [46672092037](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46672092037) | ✅ Site oficial conferido e intacto. A página no ar é idêntica ao arquivo da branch, com o e-mail |
| Verificação do site (`deploy.yml`, sem publicar, fora do `main`) | [46672092273](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46672092273) | ✅ Inclui a exigência nova de `dist/privacidade/index.html` |
| Android: APK de depuração + emulador Android 16 | [46672092483](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46672092483) | ✅ **22 de 22 verificações**, entre elas: "a tela Sobre mostra o link da Política de Privacidade — https://theuzxl13-oss.github.io/Bible-Quest/privacidade/"; "o link abre no navegador do sistema"; "o navegador recebeu o endereço da Política de Privacidade — `dat=https://theuzxl13-oss.github.io/...`"; "depois da Política de Privacidade, o jogo continua na tela Sobre"; "nenhuma requisição para a internet" |
| Android: verificações complementares (APK de depuração + build de lançamento de teste) | [46672092098](https://github.com/theuzxl13-oss/Bible-Quest/actions/runs/46672092098) | ✅ Todas passaram. Evidências gravadas pelo fluxo em `docs/relatorios/evidencias/android-etapa-1/` (commit `89bc5d6`), com as capturas `aplicativo/08-sobre-politica.jpg` e `09-politica-no-navegador.jpg` |

**Incidente resolvido durante a etapa:**
1. Na primeira execução (`4cd51d5`), a checagem nova "o navegador recebeu o endereço" falhou. No emulador, o Chrome abre na tela de primeiro uso, que não mostra o endereço na lista de atividades. O app funcionou: o link aparecia, abria o navegador e o jogo voltava para a tela Sobre.
2. A checagem passou a ler o registro de abertura de atividades do Android (`ActivityTaskManager`, linha `START … dat=…`), e foi isso que passou na nova execução.
3. Na execução com falha, o fluxo de verificações complementares gravou as evidências mesmo assim. As falhas ficam em marcadores `FALHA-*`, e a etapa "Resultado" só falha depois da gravação.
4. Restaurei as evidências aprovadas (`3e8a684`), sem force-push, e o `android-verificacoes.yml` deixou de gravar evidências quando existe qualquer marcador `FALHA-*`.

**Sobre o AAB:** como em todo push, o `android.yml` compila internamente um AAB **sem assinatura**, só para conferir a compilação. Esse AAB não é guardado nem pode ser distribuído. Nenhum AAB de lançamento foi gerado e nenhuma etiqueta foi criada.

## 7. Próximos passos

1. **Decidir o merge** (seção 4).
2. Colar `https://theuzxl13-oss.github.io/Bible-Quest/privacidade/` no campo "URL da Política de Privacidade" da Play Console.
3. Usar `rmejssjemr@gmail.com` em "Selecionar uma categoria do app e fornecer detalhes de contato".
4. O AAB de lançamento só deve ser gerado **depois** desta mudança (o link precisa estar no app), seguindo `docs/lancamento/ASSINATURA_ANDROID_PASSO_A_PASSO.md`.
