/*
 * Capturas de tela da página do Bible Quest na Google Play, feitas no APK Android de verdade.
 *
 * Uso (GitHub Actions, fluxo capturas-google-play.yml): com o emulador ligado (perfil pixel_2,
 * 1080 × 1920) e o APK de depuração da versão 1.0.0 instalado:
 *   node tools/google-play/capturas-emulador.cjs <pasta-de-saída>
 *
 * Regras (pedido do proprietário, 01/12/2026):
 * - o perfil é criado PELA INTERFACE do jogo (apelido, faixa etária, personagem e "Finalizar
 *   personagem"), como faria um jogador; nada é injetado no armazenamento;
 * - nenhum progresso, recompensa ou funcionalidade é inventado: só o que o próprio jogo registra
 *   ao navegar (por exemplo, abrir a fase 1 libera fichas da Biblioteca);
 * - cada captura só é feita com o jogo em primeiro plano, sem aviso do sistema, sem tela de
 *   carregamento e com as imagens e a cena 3D prontas; se uma tela não ficar pronta, ela NÃO é
 *   salva e o motivo vai para capturas.json;
 * - a barra de status usa o modo de demonstração do Android (relógio fixo, sem notificações).
 * O APK de depuração é usado porque só ele permite que o Playwright conduza o WebView; o conteúdo
 * do jogo é o mesmo do build de lançamento (mesmo commit, mesmo `npm run build:android`).
 */
const { _android } = require('playwright')
const fs = require('fs')
const path = require('path')

const PACOTE = 'com.kzanntech.biblequest'
const SAIDA = path.resolve(process.argv[2] || 'capturas')
fs.mkdirSync(SAIDA, { recursive: true })
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const relatorio = { capturas: [], problemas: [] }

async function abrir(device) {
  await device.shell(`am start -W -n ${PACOTE}/.MainActivity`)
  await espera(6000)
  for (let i = 0; i < 40; i++) {
    const vistas = device.webViews().filter((w) => w.pkg() === PACOTE)
    const wv = vistas.length ? vistas[vistas.length - 1] : await device.webView({ pkg: PACOTE }).catch(() => null)
    const page = wv ? await wv.page().catch(() => null) : null
    if (page && !page.isClosed()) {
      const ok = await page.waitForLoadState('domcontentloaded').then(() => true).catch(() => false)
      if (ok) return page
    }
    await espera(1000)
  }
  throw new Error('o WebView do aplicativo não abriu')
}

/** Clica como o jogador; no WebView o Playwright às vezes fica esperando uma navegação que não
 * existe (rotas por #), então o clique não espera navegação e, se falhar, aciona o mesmo botão. */
async function clicar(device, locator) {
  await fecharAvisoDoSistema(device)
  await locator.waitFor({ state: 'visible', timeout: 60000 })
  const ok = await locator.click({ timeout: 20000, noWaitAfter: true }).then(() => true).catch(() => false)
  if (!ok) await locator.evaluate((el) => el.click())
  await espera(1500)
}

/** Fecha o aviso "não está respondendo" do sistema (emulador lento), escolhendo "Aguardar". */
async function fecharAvisoDoSistema(device) {
  const janelas = (await device.shell('dumpsys window windows')).toString()
  if (!/Application Not Responding|isn't responding|não está respondendo/i.test(janelas)) return false
  for (const texto of ['Wait', 'Aguardar']) {
    const ok = await device.tap({ text: texto }, { timeout: 3000 }).then(() => true).catch(() => false)
    if (ok) { await espera(3000); return true }
  }
  return true
}

/** O jogo está em primeiro plano, com foco, e sem nenhum diálogo do sistema por cima. */
async function jogoEmFoco(device) {
  const s = (await device.shell('dumpsys window')).toString()
  const foco = (s.split('\n').find((l) => /mCurrentFocus=/.test(l)) || '').trim()
  return { ok: foco.includes(PACOTE) && !/Not Responding|Application Error/i.test(foco), foco }
}

/** Espera a tela ficar pronta: rota certa, sem indicadores de carregamento e imagens decodificadas. */
async function esperarPronta(page, hash, extra) {
  return page
    .waitForFunction(
      ([h, sel]) => {
        if (location.hash !== h) return false
        if (document.querySelector('.is-loading, [aria-busy="true"], .carregando, .skeleton')) return false
        const imgs = [...document.querySelectorAll('img')].filter((i) => i.offsetParent !== null && i.getBoundingClientRect().top < innerHeight)
        if (imgs.some((i) => !i.complete || i.naturalWidth === 0)) return false
        return sel ? Boolean(document.querySelector(sel)) : true
      },
      [hash, extra || null],
      { timeout: 120000, polling: 1000 },
    )
    .then(() => true)
    .catch(() => false)
}

/** Barra de status limpa (modo de demonstração do Android: relógio fixo, bateria cheia, sem notificações).
 * Reaplicado antes de cada captura: logo depois da partida a interface do sistema ainda ignora os comandos. */
async function barraDeStatusLimpa(device) {
  for (const c of [
    'am broadcast --user 0 -a com.android.systemui.demo -e command enter',
    'am broadcast --user 0 -a com.android.systemui.demo -e command clock -e hhmm 0900',
    'am broadcast --user 0 -a com.android.systemui.demo -e command battery -e level 100 -e plugged false',
    'am broadcast --user 0 -a com.android.systemui.demo -e command network -e wifi show -e level 4',
    'am broadcast --user 0 -a com.android.systemui.demo -e command network -e mobile show -e level 4 -e datatype none',
    'am broadcast --user 0 -a com.android.systemui.demo -e command notifications -e visible false',
  ]) await device.shell(c).catch(() => null)
  await espera(1500)
}

async function capturar(device, page, nome, hash, descricao, opcoes = {}) {
  if (hash) {
    await page.evaluate((r) => { window.location.hash = r }, hash)
    await espera(2500)
  }
  const atual = await page.evaluate(() => location.hash)
  if (hash && atual !== hash) {
    relatorio.problemas.push({ nome, hash, descricao, motivo: `o jogo levou a ${atual}` })
    console.log(`NÃO CAPTURADA ${nome}: esperado ${hash}, o jogo levou a ${atual}`)
    return
  }
  const pronta = await esperarPronta(page, atual, opcoes.seletor)
  if (opcoes.cena3d) {
    // a cena 3D é desenhada por software no emulador: espera ela terminar de carregar
    await page.waitForFunction((sel) => { const c = document.querySelector(sel); return c && !c.classList.contains('is-loading') }, opcoes.cena3d, { timeout: 120000, polling: 1000 }).catch(() => null)
  }
  await page.evaluate(() => document.fonts.ready).catch(() => null)
  // os mapas abrem rolados até a fase atual (o próprio jogo posiciona); as outras telas, no topo
  if (!opcoes.manterRolagem) await page.evaluate(() => window.scrollTo(0, 0)).catch(() => null)
  // tira o "ponteiro" do último toque de cima dos botões (o realce de :hover não é uma escolha do jogador)
  await page.mouse.move(2, 2).catch(() => null)
  await page.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur() }).catch(() => null)
  await espera(opcoes.assentar || 4000)
  await barraDeStatusLimpa(device)
  await fecharAvisoDoSistema(device)
  const foco = await jogoEmFoco(device)
  if (!pronta || !foco.ok) {
    relatorio.problemas.push({ nome, hash: atual, descricao, pronta, foco: foco.foco })
    console.log(`NÃO CAPTURADA ${nome} (${atual}): pronta=${pronta} foco=${foco.foco}`)
    return
  }
  const arquivo = path.join(SAIDA, `${nome}.png`)
  await fs.promises.writeFile(arquivo, await device.screenshot())
  relatorio.capturas.push({ arquivo: path.basename(arquivo), hash: atual, descricao })
  console.log(`OK ${nome} (${atual}) — ${descricao}`)
}

;(async () => {
  const [device] = await _android.devices()
  if (!device) throw new Error('nenhum emulador conectado')
  const props = {}
  for (const k of ['ro.build.version.sdk', 'ro.product.model']) props[k] = (await device.shell(`getprop ${k}`)).toString().trim()
  relatorio.aparelho = { modelo: props['ro.product.model'], api: props['ro.build.version.sdk'], tela: (await device.shell('wm size')).toString().trim(), densidade: (await device.shell('wm density')).toString().trim() }
  const pacote = (await device.shell(`dumpsys package ${PACOTE}`)).toString()
  relatorio.app = { versionName: (pacote.match(/versionName=(\S+)/) || [])[1], versionCode: (pacote.match(/versionCode=(\d+)/) || [])[1] }
  console.log('Aparelho:', JSON.stringify(relatorio.aparelho), 'App:', JSON.stringify(relatorio.app))

  await device.shell('settings put global sysui_demo_allowed 1').catch(() => null)
  await device.shell('settings put global sysui_tuner_demo_on 1').catch(() => null)
  await barraDeStatusLimpa(device)

  let page = await abrir(device)
  await fecharAvisoDoSistema(device)

  // 1. cadastro e criação do personagem pela interface do jogo (como um jogador novo)
  await page.evaluate(() => { window.location.hash = '#/entrar' })
  await espera(3000)
  await page.getByLabel('Nome ou apelido').fill('Lia')
  await clicar(device, page.getByLabel('18 anos ou mais'))
  await clicar(device, page.getByRole('button', { name: /continuar/i }))
  await page.getByRole('heading', { name: /quem vai percorrer a jornada/i }).waitFor({ timeout: 90000 })
  await clicar(device, page.getByLabel(/^Feminino/))
  await clicar(device, page.getByRole('button', { name: /personalizar/i }))
  await page.getByRole('heading', { name: /personalize seu aventureiro/i }).waitFor({ timeout: 90000 })
  await clicar(device, page.getByRole('button', { name: /finalizar personagem/i }))
  await page.waitForFunction(() => location.hash === '#/painel', null, { timeout: 90000 })
  relatorio.perfil = await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('bible-quest:v1:profile') || 'null')
    return p && { apelido: p.nickname, faixa: p.ageRange, personagem: p.character && { nome: p.character.name, base: p.character.base, equipado: p.character.equipped } }
  })
  console.log('Perfil criado pela interface:', JSON.stringify(relatorio.perfil))

  // 2. capturas (com o perfil novo; o progresso é só o que o jogo registra ao navegar)
  await capturar(device, page, '01-central', null, 'Central do Jogador (acampamento) com a personagem criada', { cena3d: '.camp-scene', assentar: 6000 })
  await capturar(device, page, '02-historia-mapa', '#/historia', 'Modo História: mapa de Gênesis com a primeira fase liberada', { seletor: 'img.tr-arte', assentar: 6000, manterRolagem: true })
  await capturar(device, page, '03-fase', '#/historia/genesis/gn-criacao', 'Fase 1, A criação: introdução, trecho bíblico e pintura', { assentar: 4000 })
  await capturar(device, page, '04-quiz', '#/historia/genesis/gn-criacao/desafio', 'Desafio da fase 1: primeira pergunta', { assentar: 4000 })
  await capturar(device, page, '05-personagem', '#/guarda-roupa', 'Guarda-roupa: personalização da personagem', { assentar: 8000 })
  await capturar(device, page, '06-biblioteca', '#/biblioteca', 'Biblioteca bíblica: fichas liberadas pela fase 1', { assentar: 4000 })
  await capturar(device, page, '07-quiz-mapa', '#/quiz', 'Caminho dos Escribas: mapa do Modo Quiz', { assentar: 6000, manterRolagem: true })

  await device.shell('am broadcast --user 0 -a com.android.systemui.demo -e command exit').catch(() => null)
  fs.writeFileSync(path.join(SAIDA, 'capturas.json'), JSON.stringify(relatorio, null, 2))
  console.log(`${relatorio.capturas.length} capturas; ${relatorio.problemas.length} não capturadas`)
  await device.close()
  process.exit(relatorio.capturas.length >= 5 ? 0 : 1)
})().catch((e) => {
  console.error('ERRO:', e.message)
  fs.writeFileSync(path.join(SAIDA, 'capturas.json'), JSON.stringify({ ...relatorio, erro: e.message }, null, 2))
  process.exit(1)
})
