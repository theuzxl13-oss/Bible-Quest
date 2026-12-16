import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/*
 * POLÍTICA DE PRIVACIDADE DO APLICATIVO ANDROID (public/privacidade/index.html → /privacidade/)
 * A página precisa refletir o que o aplicativo faz de verdade. Se o aplicativo mudar (permissões,
 * dependências, envio de dados), estes testes falham e a política tem de ser revista junto.
 */

const raiz = join(__dirname, '..', '..')
const ler = (p: string) => readFileSync(join(raiz, p), 'utf8')
const pagina = ler('public/privacidade/index.html')
const EMAIL_SUPORTE = 'questbible01@gmail.com'
const texto = pagina.replace(/<style[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('página da Política de Privacidade', () => {
  it('é uma página web comum, em português, responsiva e com estrutura acessível', () => {
    expect(pagina).toMatch(/^<!doctype html>/i)
    expect(pagina).toContain('<html lang="pt-BR">')
    expect(pagina).toContain('<meta name="viewport" content="width=device-width, initial-scale=1" />')
    expect(pagina).toContain('<title>Política de Privacidade — Bible Quest (Android)</title>')
    expect(pagina.match(/<h1[ >]/g)?.length).toBe(1)
    expect(pagina).toContain('<main id="conteudo">')
    expect(pagina).toContain('href="#conteudo">Pular para o conteúdo</a>')
    expect(pagina).toContain('<th scope="col">')
  })

  it('não depende de nada externo: sem scripts, fontes ou estilos de outros sites', () => {
    expect(pagina).not.toMatch(/<script/i)
    expect(pagina).not.toMatch(/<link[^>]+stylesheet/i)
    expect(pagina).not.toMatch(/(src|href)="https?:\/\//)
    expect(pagina).not.toMatch(/@import|url\(/)
  })

  it('identifica o aplicativo, a versão, a vigência, o responsável e o único e-mail oficial de suporte', () => {
    expect(texto).toContain('Bible Quest para Android')
    expect(texto).toContain('1.0.0')
    expect(texto).toContain('12 de dezembro de 2026')
    expect(texto).toContain('Kzann Tech')
    // só o e-mail de suporte coerente com o site (questbible01@gmail.com); nenhum outro e nenhum endereço postal
    const emails = new Set(pagina.match(/[\w.+-]+@[\w-]+\.[\w.]+/g))
    expect([...emails]).toEqual([EMAIL_SUPORTE])
    expect(pagina).toContain(`<a href="mailto:${EMAIL_SUPORTE}">`)
    expect(texto).toContain('mesmo e-mail informado na página do Bible Quest na Google Play')
    expect(ler('docs/lancamento/POLITICA_DE_PRIVACIDADE.md')).toContain(EMAIL_SUPORTE)
    expect(ler('docs/lancamento/PAGINA_DA_LOJA.md')).toContain(`**E-mail de suporte:** ${EMAIL_SUPORTE}`)
  })

  it('conta Google opcional explicada e recursos futuros separados', () => {
    expect(texto).toContain('Entrar com Google é opcional')
    expect(texto).toContain('como convidado, sem conta e sem internet')
    for (const r of ['Supabase', 'e-mail', 'foto de perfil', 'enquanto sua conta existir', 'Apagar minha conta e meus dados']) {
      expect(texto).toContain(r)
    }
    expect(texto).toContain('Recursos futuros (não disponíveis na versão 1.0.0)')
    for (const r of ['multijogador', 'ranking online', 'loja de itens']) expect(texto).toContain(r)
    expect(texto).toContain('atualizaremos esta política antes')
    // página pública de exclusão de conta (exigência da Play) com o mesmo suporte
    const apagar = ler('public/apagar-conta/index.html')
    expect(apagar).toContain('Apagar minha conta do Bible Quest')
    expect(apagar).toContain(EMAIL_SUPORTE)
    expect(pagina).toContain('href="../apagar-conta/"')
  })

  it('explica como ver, corrigir, exportar e apagar os dados, com os nomes reais dos botões', () => {
    const perfil = ler('src/pages/Profile.tsx') + ler('src/components/ContaGoogle.tsx')
    for (const rotulo of ['Exportar meus dados', 'Apagar perfil e progresso', 'Apagar definitivamente', 'Sair da conta', 'Apagar minha conta e meus dados']) {
      expect(perfil).toContain(rotulo)
      expect(texto).toContain(rotulo)
    }
    expect(texto).toContain('área de transferência')
    expect(texto).toContain('inclusive preferências')
  })

  it('trata de crianças e da LGPD', () => {
    expect(texto).toContain('Crianças e adolescentes')
    expect(texto).toContain('art. 14')
    expect(texto).toContain('Lei nº 13.709/2018')
  })
})

describe('a política confere com o aplicativo Android', () => {
  it('"uma única permissão": o manifesto declara só INTERNET, para a conta opcional', () => {
    const manifesto = ler('android/app/src/main/AndroidManifest.xml')
    expect(manifesto.match(/<uses-permission[^>]*>/g)).toEqual([
      '<uses-permission android:name="android.permission.INTERNET" />',
    ])
    expect(texto).toContain('uma única permissão')
    expect(texto).toContain('acesso à internet')
  })

  it('"sem SDK de anúncios, análise ou rastreamento": dependências só de jogo, interface e Capacitor', () => {
    const deps = Object.keys(JSON.parse(ler('package.json')).dependencies).sort()
    expect(deps).toEqual([
      '@capacitor/android', '@capacitor/app', '@capacitor/browser', '@capacitor/core', '@capacitor/splash-screen',
      '@fontsource-variable/inter', '@fontsource/cinzel', '@fontsource/crimson-pro',
      'react', 'react-dom', 'react-router-dom', 'three',
    ])
  })

  it('o aplicativo usa os arquivos locais (sem server.url no Capacitor); a nuvem é só a conta opcional', () => {
    const cap = ler('capacitor.config.ts')
    expect(cap).toContain("webDir: 'dist'")
    expect(cap).not.toMatch(/server:\s*\{[^}]*url/)
  })

  it('os dados descritos são os que o aplicativo guarda (perfil, progresso e preferências)', () => {
    const repos = ler('src/services/storage/repositories.ts')
    for (const k of ['profile', 'progress', 'settings']) expect(repos).toContain(`${k}: \`\${STORAGE_PREFIX}${k}\``)
    for (const campo of ['Apelido', 'Faixa etária', 'Identificador do perfil', 'Personagem', 'Progresso', 'Preferências']) expect(texto).toContain(campo)
  })

  it('a cópia de segurança do Android, ativa no manifesto, está explicada', () => {
    expect(ler('android/app/src/main/AndroidManifest.xml')).toContain('android:allowBackup="true"')
    expect(texto).toContain('Cópia de segurança do Android')
  })
})

describe('link da política dentro do jogo e publicação oficial', () => {
  it('a tela Sobre aponta para o endereço publicado da política', () => {
    expect(ler('src/pages/About.tsx')).toContain("export const URL_POLITICA_PRIVACIDADE = 'https://theuzxl13-oss.github.io/Bible-Quest/privacidade/'")
  })

  it('a página fica em public/, então todo build do site (inclusive o do main) a publica em /privacidade/', () => {
    expect(ler('vite.config.ts')).not.toMatch(/publicDir:/)
    const deploy = ler('.github/workflows/deploy.yml')
    expect(deploy).toContain('test -f dist/privacidade/index.html')
    expect(deploy).toContain("grep -q 'Política de Privacidade do Bible Quest para Android' dist/privacidade/index.html")
  })
})

describe('publicação em /privacidade/ pelo fluxo pages-previa.yml', () => {
  const fluxo = ler('.github/workflows/pages-previa.yml')

  it('copia a página para /privacidade/ sem substituir uma versão que já exista no site oficial', () => {
    expect(fluxo).toContain('if [ -e oficial-src/dist/privacidade ]; then')
    expect(fluxo).toContain('cp -a previa-src/public/privacidade/. site/privacidade/')
  })

  it('as conferências do site oficial ignoram só /previa/ e /privacidade/', () => {
    expect(fluxo.match(/conferir-oficial\.cjs site "\$SITE_OFICIAL" previa,privacidade/g)?.length).toBe(3)
    expect(ler('tools/pages/conferir-oficial.cjs')).toContain("IGNORAR_ARG.split(',')")
  })

  it('confere, depois de publicar, que a página no ar é a do pacote', () => {
    expect(fluxo).toContain('cmp -s publicada.html site/privacidade/index.html')
  })
})
