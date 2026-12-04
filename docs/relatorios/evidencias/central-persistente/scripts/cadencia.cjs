// Cadência de quadros com a Central já na tela, parada (10 s), para separar o custo de desenhar a cena
// (GPU simulada) de qualquer tranco de transição. Uso: node cadencia.cjs <url> <qualidade>
const { chromium } = require('playwright')
const [URL, QUAL] = process.argv.slice(2)
const GN = ['gn-criacao', 'gn-homem-mulher', 'gn-eden']
;(async () => {
  const nav = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })
  const perfil = { id: 'teste', nickname: 'Teste', avatar: 'lamp', ageRange: '18mais', createdAt: '2026-11-27T00:00:00.000Z', storage: 'local', character: { version: 2, id: 'p', name: 'Tobias', base: 'masculino', body: 'masculino', beard: 'nenhuma', skin: 1, face: 'suave', hairStyle: 'curto', hairColor: 1, equipped: { tunica: 'tunica-terra', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-couro', acessorios: [] } } }
  await ctx.addInitScript(([p, g, q]) => { if (!localStorage.getItem('bible-quest:v1:profile')) { localStorage.setItem('bible-quest:v1:profile', JSON.stringify(p)); localStorage.setItem('bible-quest:v1:settings', JSON.stringify({ graphics: q, onboardingDone: true, reduceMotion: false })); localStorage.setItem('bible-quest:v1:progress', JSON.stringify({ experiences: Object.fromEntries(g.map((i) => [i, { completed: true, bestStars: 3, bestScore: 80, attempts: 1 }])), chests: {}, worldsSeen: ['mundo-genesis', 'mundo-exodo'], mapCursor: null })) } }, [perfil, GN, QUAL])
  const pg = await ctx.newPage()
  await pg.goto(URL + '#/painel'); await pg.waitForFunction(() => Boolean(document.querySelector('.camp-scene.is-3d:not(.is-loading) canvas'))); await pg.waitForTimeout(5000)
  const r = await pg.evaluate(() => new Promise((ok) => { const q = []; let u = performance.now(); const t0 = u; const f = (t) => { q.push(t - u); u = t; if (t - t0 < 10000) requestAnimationFrame(f); else { q.sort((a, b) => a - b); ok({ quadros: q.length, mediana_ms: +q[Math.floor(q.length / 2)].toFixed(1), acima_50ms_por_2_5s: +((q.filter((x) => x > 50).length / 10) * 2.5).toFixed(1) }) } }; requestAnimationFrame(f) }))
  console.log(URL.replace(/^.*5500\//, ''), QUAL, JSON.stringify(r))
  await nav.close()
})()
