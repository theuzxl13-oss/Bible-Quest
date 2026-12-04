// Validação funcional da Central persistente (critérios 2, 8, 9, 10 e destruição controlada).
// Uso: node validar-central.cjs <url> <saida.json> [pular-segundo-plano]
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const [URL, SAIDA, PULAR] = process.argv.slice(2)
const GN = ['gn-criacao', 'gn-homem-mulher', 'gn-eden', 'gn-queda', 'gn-caim-abel', 'gn-corrupcao', 'gn-noe']
const perfil = { id: 'teste', nickname: 'Teste', avatar: 'lamp', ageRange: '18mais', createdAt: '2026-11-27T00:00:00.000Z', storage: 'local',
  character: { version: 2, id: 'p', name: 'Tobias', base: 'masculino', body: 'masculino', beard: 'nenhuma', skin: 1, face: 'suave', hairStyle: 'curto', hairColor: 1,
    equipped: { tunica: 'tunica-terra', manto: null, calcado: 'sandalias-simples', cinto: 'cinto-couro', acessorios: [] } } }

function contarRenderers(snapJson) {
  const snap = JSON.parse(snapJson); const m = snap.snapshot.meta; const NF = m.node_fields.length
  const nTipo = m.node_fields.indexOf('type'), nNome = m.node_fields.indexOf('name'); const tipos = m.node_types[nTipo]
  const c = {}
  for (let i = 0; i < snap.nodes.length; i += NF) { if (tipos[snap.nodes[i + nTipo]] !== 'object') continue; const n = snap.strings[snap.nodes[i + nNome]]
    if (['WebGLRenderer', 'WebGL2RenderingContext', 'HTMLCanvasElement', 'Scene', 'SkinnedMesh', 'AnimationMixer'].includes(n)) c[n] = (c[n] ?? 0) + 1 }
  return c
}

;(async () => {
  const nav = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true })
  await ctx.addInitScript({ path: path.join(__dirname, 'instrumentar.js') })
  await ctx.addInitScript(([p, g]) => {
    if (!localStorage.getItem('bible-quest:v1:profile')) {
      localStorage.setItem('bible-quest:v1:profile', JSON.stringify(p)); localStorage.setItem('bible-quest:v1:settings', JSON.stringify({ graphics: 'alta', onboardingDone: true, reduceMotion: false }))
      localStorage.setItem('bible-quest:v1:progress', JSON.stringify({ experiences: Object.fromEntries(g.map((i) => [i, { completed: true, bestStars: 3, bestScore: 80, attempts: 1 }])), chests: { 'bau-mundo-genesis-5': 'x' }, worldsSeen: ['mundo-genesis', 'mundo-exodo'], mapCursor: null }))
    }
    window.__lt = []
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true })
    // permite simular o aplicativo indo para o segundo plano
    window.__vis = 'visible'
    Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get() { return window.__vis } })
    Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get() { return window.__vis === 'hidden' } })
  }, [perfil, GN])
  const pg = await ctx.newPage(); pg.setDefaultTimeout(180000); const cdp = await ctx.newCDPSession(pg)
  const erros = []; pg.on('pageerror', (e) => erros.push(e.message))
  const PRONTA = () => Boolean(document.querySelector('.camp-scene.is-3d:not(.is-loading) canvas.camp-canvas'))
  const CONFIG = () => document.querySelectorAll('input[name=graphics]').length === 4
  const ir = async (hash, cond) => { await pg.evaluate((h) => { window.__lt.length = 0; location.hash = h }, hash); await pg.waitForFunction(cond) }
  const longas = () => pg.evaluate(() => window.__lt.map((x) => x[1]))
  const gc = async () => { for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await pg.waitForTimeout(400) } }
  const heap = async () => { await gc(); const partes = []; const f = (e) => partes.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', f); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', f); return contarRenderers(partes.join('')) }
  const res = { erros }

  await pg.goto(URL + '#/configuracoes'); await pg.waitForFunction(CONFIG); await pg.waitForTimeout(1500)

  // 1) cena pausada não desenha (critério 8)
  await ir('#/painel', PRONTA); await pg.waitForTimeout(3000)
  const naCena = await pg.evaluate(() => window.__glDesenhos())
  const central = naCena.filter((c) => c.desenhos > 0).sort((a, b) => b.id - a.id)[0]
  await ir('#/configuracoes', CONFIG); await pg.waitForTimeout(1000)
  const d0 = (await pg.evaluate(() => window.__glDesenhos())).find((c) => c.id === central.id)
  await pg.waitForTimeout(5000)
  const d1 = (await pg.evaluate(() => window.__glDesenhos())).find((c) => c.id === central.id)
  res.pausada = { contexto_central: central.id, desenhos_na_cena_3s: central.desenhos, desenhos_em_5s_pausada: d1.desenhos - d0.desenhos, perdido: d1.perdido }
  console.log('pausada', JSON.stringify(res.pausada))

  // 2) os cinco alvos: rótulos (botões) e toque no cenário, depois de 10 idas e voltas
  for (let i = 0; i < 9; i++) { await ir('#/painel', PRONTA); await pg.waitForTimeout(500); await ir('#/configuracoes', CONFIG) }
  res.alvos = []
  for (const id of ['tenda', 'mesa', 'quadro', 'bau', 'personagem']) {
    await ir('#/painel', PRONTA); await pg.waitForTimeout(1500)
    let porRotulo = null; let visivel = null
    if (id !== 'personagem') {
      visivel = await pg.evaluate((id) => document.querySelector(`.camp-label-${id}`).dataset.visivel, id)
      const q = await pg.evaluate((id) => { const r = document.querySelector(`.camp-label-${id}`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }, id)
      await pg.touchscreen.tap(q.x, q.y)
      await pg.waitForTimeout(800)
      porRotulo = await pg.evaluate(() => location.hash)
      await ir('#/painel', PRONTA); await pg.waitForTimeout(1500)
    }
    // toque no próprio objeto: abaixo da âncora do rótulo; o personagem, pela posição medida pela cena
    const ponto = await pg.evaluate((id) => {
      if (id === 'personagem') {
        const h = document.querySelector('.camp-canvas-host'); const r = h.getBoundingClientRect()
        const [topo, base, esq, dir] = h.dataset.personagem.split(',').map(Number)
        return { x: r.left + ((esq + dir) / 2) * r.width, y: r.top + (topo + (base - topo) * 0.45) * r.height }
      }
      const q = document.querySelector(`.camp-label-${id}`).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.bottom + 40 }
    }, id)
    await pg.touchscreen.tap(ponto.x, ponto.y)
    await pg.waitForTimeout(800)
    const porToque = await pg.evaluate(() => location.hash)
    res.alvos.push({ id, rotulo_visivel: visivel, destino_pelo_rotulo: porRotulo, destino_pelo_toque_no_cenario: porToque })
    await ir('#/configuracoes', CONFIG)
  }
  console.log('alvos', JSON.stringify(res.alvos))
  res.heap_apos_visitas = await heap()
  res.gl_apos_visitas = await pg.evaluate(() => window.__glResumo())
  console.log('heap após visitas', JSON.stringify(res.heap_apos_visitas), 'contextos', res.gl_apos_visitas.contextos_criados, 'js', res.gl_apos_visitas.contextos_ainda_na_memoria_js)

  // 3) recriação por troca de qualidade (critério 9)
  await pg.evaluate(() => { window.__lt.length = 0; [...document.querySelectorAll('input[name=graphics]')].find((i) => i.parentElement.textContent.trim() === 'Leve').click() })
  await pg.waitForTimeout(1500)
  const naTroca = await longas()
  const t0 = Date.now(); await ir('#/painel', PRONTA); const recriar = Date.now() - t0
  const naRecriacao = await longas()
  await pg.waitForTimeout(2000)
  await ir('#/configuracoes', CONFIG); await pg.waitForTimeout(1500)
  res.recriacao = { tarefas_longas_ao_trocar_qualidade: naTroca, ms_ate_cena_leve: recriar, tarefas_longas_na_recriacao: naRecriacao, heap: await heap(), gl: await pg.evaluate(() => window.__glResumo()) }
  console.log('recriação', JSON.stringify({ ...res.recriacao, gl: { criados: res.recriacao.gl.contextos_criados, js: res.recriacao.gl.contextos_ainda_na_memoria_js, ativos: res.recriacao.gl.contextos_ativos } }))
  await pg.evaluate(() => [...document.querySelectorAll('input[name=graphics]')].find((i) => i.parentElement.textContent.trim() === 'Alta').click())
  await pg.waitForTimeout(1000)

  // 4) Guarda-roupa: 10 entradas e saídas
  const GUARDA = () => Boolean(document.querySelector('canvas.char3d-canvas')) && !document.querySelector('.char3d.is-live.is-loading')
  res.guarda_roupa = []
  for (let i = 1; i <= 10; i++) {
    const a = Date.now(); await ir('#/guarda-roupa', GUARDA); const entrada = Date.now() - a; await pg.waitForTimeout(1500)
    const b = Date.now(); await ir('#/configuracoes', CONFIG); const saida = Date.now() - b; await pg.waitForTimeout(2500)
    res.guarda_roupa.push({ visita: i, entrada_ms: entrada, saida_ms: saida, longas_na_saida: await longas() })
  }
  res.heap_apos_guarda_roupa = await heap()
  res.gl_apos_guarda_roupa = await pg.evaluate(() => window.__glResumo())
  console.log('guarda-roupa', JSON.stringify(res.guarda_roupa.map((v) => [v.entrada_ms, v.saida_ms, v.longas_na_saida])), 'heap', JSON.stringify(res.heap_apos_guarda_roupa), 'ctx criados', res.gl_apos_guarda_roupa.contextos_criados, 'js', res.gl_apos_guarda_roupa.contextos_ainda_na_memoria_js, 'ativos', res.gl_apos_guarda_roupa.contextos_ativos)

  // 5) segundo plano por mais de 5 minutos (espera real)
  if (!PULAR) {
    await ir('#/painel', PRONTA); await pg.waitForTimeout(1500)
    await ir('#/configuracoes', CONFIG); await pg.waitForTimeout(1000)
    const antes = await pg.evaluate(() => window.__glDesenhos())
    const idCentral = antes.filter((c) => !c.perdido && c.desenhos > 0).sort((a, b) => b.id - a.id)[0].id
    await pg.evaluate(() => { window.__vis = 'hidden'; document.dispatchEvent(new Event('visibilitychange')) })
    await pg.waitForTimeout(4 * 60 * 1000)
    const aos4 = (await pg.evaluate(() => window.__glDesenhos())).find((c) => c.id === idCentral)
    await pg.waitForTimeout(65 * 1000 + 5000)
    const aos5 = (await pg.evaluate(() => window.__glDesenhos())).find((c) => c.id === idCentral)
    await pg.evaluate(() => { window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')) })
    const antesDeVoltar = (await pg.evaluate(() => window.__glResumo())).contextos_criados
    const t = Date.now(); await ir('#/painel', PRONTA); const volta = Date.now() - t
    const depois = (await pg.evaluate(() => window.__glResumo())).contextos_criados
    res.segundo_plano = { central_perdida_aos_4min: aos4.perdido, central_perdida_aos_5min10s: aos5.perdido, contexto_novo_na_volta: depois > antesDeVoltar, ms_ate_cena_recriada: volta }
    console.log('segundo plano', JSON.stringify(res.segundo_plano))
  }
  fs.writeFileSync(SAIDA, JSON.stringify(res, null, 1))
  console.log('erros de página', erros.length ? erros.slice(0, 5) : 'nenhum')
  await nav.close()
})()
