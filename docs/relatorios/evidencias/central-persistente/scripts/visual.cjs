// Comparação visual da Central: versão antiga × nova (1ª visita e depois de 5 retomadas).
// Movimento reduzido: a cena fica parada (sem balanço da câmera nem gestos) e pode ser comparada pixel a pixel.
// Também gera capturas com movimento normal, para comparação a olho.
// Uso: node visual.cjs <url-antiga> <url-nova> <pasta>
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const [ANTIGA, NOVA, PASTA] = process.argv.slice(2)
fs.mkdirSync(PASTA, { recursive: true })
const GN = ['gn-criacao', 'gn-homem-mulher', 'gn-eden', 'gn-queda', 'gn-caim-abel', 'gn-corrupcao', 'gn-noe']
const perfil = { id: 'teste', nickname: 'Teste', avatar: 'lamp', ageRange: '18mais', createdAt: '2026-11-27T00:00:00.000Z', storage: 'local',
  character: { version: 2, id: 'p', name: 'Tobias', base: 'masculino', body: 'masculino', beard: 'nenhuma', skin: 1, face: 'suave', hairStyle: 'curto', hairColor: 1,
    equipped: { tunica: 'tunica-terra', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-couro', acessorios: [] } } }
;(async () => {
  const nav = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const capturas = []
  for (const [q, reduzido] of [['alta', true], ['leve', true], ['2d', true], ['alta', false]]) {
    for (const [versao, url] of [['antiga', ANTIGA], ['nova', NOVA]]) {
      const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
      await ctx.addInitScript(([p, g, q, r]) => { if (!localStorage.getItem('bible-quest:v1:profile')) {
        localStorage.setItem('bible-quest:v1:profile', JSON.stringify(p)); localStorage.setItem('bible-quest:v1:settings', JSON.stringify({ graphics: q, onboardingDone: true, reduceMotion: r }))
        localStorage.setItem('bible-quest:v1:progress', JSON.stringify({ experiences: Object.fromEntries(g.map((i) => [i, { completed: true, bestStars: 3, bestScore: 80, attempts: 1 }])), chests: { 'bau-mundo-genesis-5': 'x' }, worldsSeen: ['mundo-genesis', 'mundo-exodo'], mapCursor: null })) } }, [perfil, GN, q, reduzido])
      const pg = await ctx.newPage(); pg.setDefaultTimeout(120000)
      const PRONTA = q === '2d' ? () => Boolean(document.querySelector('.camp-scene.is-2d')) : () => Boolean(document.querySelector('.camp-scene.is-3d:not(.is-loading) canvas.camp-canvas'))
      await pg.goto(url + '#/configuracoes'); await pg.waitForTimeout(1500)
      const visitas = versao === 'nova' ? [1, 6] : [1]
      let v = 0
      for (const alvo of visitas) {
        while (v < alvo) {
          v++
          await pg.evaluate(() => { location.hash = '#/painel' }); await pg.waitForFunction(PRONTA); await pg.waitForTimeout(v === alvo ? 4500 : 800)
          if (v < alvo) { await pg.evaluate(() => { location.hash = '#/configuracoes' }); await pg.waitForTimeout(800) }
        }
        const nome = `${q}${reduzido ? '-reduzido' : '-movimento'}-${versao}-visita${alvo}.png`
        await pg.screenshot({ path: path.join(PASTA, nome) })
        capturas.push(nome)
        await pg.evaluate(() => { location.hash = '#/configuracoes' }); await pg.waitForTimeout(800)
      }
      await ctx.close()
    }
  }
  console.log(capturas.join('\n'))
  await nav.close()
})()
