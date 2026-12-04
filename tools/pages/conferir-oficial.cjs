#!/usr/bin/env node
// Confere, byte a byte, que a parte OFICIAL de um pacote do GitHub Pages é idêntica ao site
// oficial publicado agora. Usado pelo fluxo .github/workflows/pages-previa.yml antes e depois
// de publicar a prévia em /previa/: se qualquer arquivo do site oficial for diferente do que
// está no ar (ou faltar), o fluxo NÃO publica.
//
// Uso: node conferir-oficial.cjs <pasta-do-pacote> <url-do-site-oficial> [pastas-ignoradas]
//   ex.: node conferir-oficial.cjs site https://theuzxl13-oss.github.io/Bible-Quest/ previa,privacidade
//   (pastas da raiz, separadas por vírgula, que não são do site oficial: a prévia e a política de privacidade)
// Saída: código 0 se tudo for idêntico; 1 se houver diferença, falta ou erro de rede.
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const [PASTA, URL_BASE, IGNORAR_ARG = 'previa'] = process.argv.slice(2)
const IGNORAR = IGNORAR_ARG.split(',').map((s) => s.trim()).filter(Boolean)
if (!PASTA || !URL_BASE) {
  console.error('uso: node conferir-oficial.cjs <pasta> <url-base> [pastas-ignoradas]')
  process.exit(2)
}
const base = URL_BASE.endsWith('/') ? URL_BASE : URL_BASE + '/'

function listar(dir, rel = '') {
  const out = []
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name
    if (!rel && IGNORAR.includes(e.name)) continue
    if (e.isDirectory()) out.push(...listar(dir, r))
    else out.push(r)
  }
  return out
}

const hash = (buf) => crypto.createHash('sha256').update(buf).digest('hex')

async function baixar(url, tentativas = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } })
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return Buffer.from(await r.arrayBuffer())
    } catch (e) {
      if (i >= tentativas) throw e
      await new Promise((res) => setTimeout(res, 1500 * i))
    }
  }
}

;(async () => {
  const arquivos = listar(PASTA).filter((f) => f !== '.nojekyll')
  if (!arquivos.includes('index.html')) {
    console.error('::error::o pacote não tem index.html na raiz')
    process.exit(1)
  }
  let iguais = 0
  const problemas = []
  const fila = [...arquivos]
  async function trabalhador() {
    while (fila.length) {
      const f = fila.shift()
      const local = fs.readFileSync(path.join(PASTA, f))
      try {
        const remoto = await baixar(base + f.split('/').map(encodeURIComponent).join('/'))
        if (!remoto) problemas.push(`${f}: não existe no site oficial`)
        else if (hash(remoto) !== hash(local)) problemas.push(`${f}: diferente do site oficial`)
        else iguais++
      } catch (e) {
        problemas.push(`${f}: erro ao baixar (${e.message})`)
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, trabalhador))
  console.log(`Site oficial: ${iguais} de ${arquivos.length} arquivos idênticos ao publicado em ${base}`)
  if (problemas.length) {
    for (const p of problemas.slice(0, 30)) console.log(`::error::${p}`)
    console.log(`::error::${problemas.length} arquivo(s) da parte oficial não conferem; nada deve ser publicado`)
    process.exit(1)
  }
})()
