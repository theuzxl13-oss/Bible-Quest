import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/*
 * PRÉVIA EM /previa/ NO GITHUB PAGES DESTE REPOSITÓRIO (docs/relatorios/PREVIA_EM_SUBPASTA.md)
 * Regras que protegem o site oficial (raiz de https://theuzxl13-oss.github.io/Bible-Quest/):
 * o pacote publicado é sempre COMPLETO (oficial do main na raiz + prévia em /previa/), a raiz é
 * conferida byte a byte contra o site no ar, e nada é publicado sem a autorização do proprietário.
 */

const raiz = join(__dirname, '..', '..')
const ler = (p: string) => readFileSync(join(raiz, p), 'utf8')
const fluxo = ler('.github/workflows/pages-previa.yml')

describe('prévia em /previa/ (pages-previa.yml)', () => {
  it('roda só a partir da branch de desenvolvimento, nunca do main', () => {
    expect(fluxo).toMatch(/push:\s*\n\s*branches: \['claude\/bible-quest-android'\]/)
    expect(fluxo).not.toMatch(/branches: \[[^\]]*main/)
    expect(fluxo).not.toContain('workflow_dispatch')
    expect(fluxo).not.toContain('pull_request')
  })

  it('monta o pacote completo: site oficial do main na raiz e prévia só em /previa/', () => {
    expect(fluxo).toMatch(/ref: main\s*\n\s*path: oficial-src/)
    expect(fluxo).toContain('npm run build:previa')
    expect(fluxo).toContain('cp -a oficial-src/dist/. site/')
    expect(fluxo).toContain('cp -a previa-src/dist/. site/previa/')
    expect(fluxo).toContain('o site oficial já tem uma pasta previa/')
    // o site oficial é gerado exatamente como no deploy.yml
    expect(fluxo).toMatch(/working-directory: oficial-src\s*\n\s*run: \|\s*\n\s*npm ci\s*\n\s*npm run build\s*\n/)
    expect(fluxo).toContain('path: site')
  })

  it('confere a raiz contra o site oficial no ar antes e depois de publicar', () => {
    expect(fluxo.match(/conferir-oficial\.cjs site "\$SITE_OFICIAL" previa/g)?.length).toBe(3)
    expect(fluxo.match(/conferir-publicacao-oficial\.sh/g)?.length).toBe(2)
    expect(fluxo).toContain('SITE_OFICIAL: https://theuzxl13-oss.github.io/Bible-Quest/')
    expect(fluxo).toContain('o main mudou')
  })

  it('só publica com a autorização do proprietário (PREVIA_PAGES_ATIVA = sim)', () => {
    expect(fluxo).toMatch(/publicar:[\s\S]*?\n\s*if: vars\.PREVIA_PAGES_ATIVA == 'sim'/)
    expect(fluxo).toMatch(/if: vars\.PREVIA_PAGES_ATIVA == 'sim'\s*\n\s*uses: actions\/upload-pages-artifact/)
    expect(fluxo).not.toContain('secrets.')
  })

  it('não disputa publicação com o site oficial', () => {
    expect(fluxo).toContain('group: pages-previa')
    expect(fluxo).toContain('group: pages-previa-publicacao')
    expect(fluxo).toContain('cancel-in-progress: false')
    expect(fluxo).not.toContain('pages-producao')
  })

  it('as conferências do site oficial existem e falham ao achar diferença', () => {
    const js = ler('tools/pages/conferir-oficial.cjs')
    expect(js).toContain('não existe no site oficial')
    expect(js).toContain('diferente do site oficial')
    expect(js).toContain('process.exit(1)')
    const sh = ler('tools/pages/conferir-publicacao-oficial.sh')
    expect(sh).toContain('set -euo pipefail')
    expect(sh).toContain('deploy.yml/runs?branch=main')
    expect(sh).toMatch(/"\$conclusao" != "success"/)
  })

  it('o deploy.yml do site oficial continua igual: publica só o main, sem a prévia', () => {
    const d = ler('.github/workflows/deploy.yml')
    expect(d).toContain("if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'")
    expect(d).toContain('group: pages-producao')
    expect(d).not.toContain('previa')
  })
})
