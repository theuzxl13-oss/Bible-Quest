// Ícone da loja (512 × 512) a partir da fonte oficial tools/android/icone-frente.svg, com a MESMA
// composição do ícone do lançador (tools/android/gerar-recursos.cjs): fundo terra-900 #22160D e a
// área visível do ícone adaptativo (72 dp centrais de 108 dp). Quadrado, sem cantos: a Google Play
// aplica a máscara dela.
const { chromium } = require('playwright'); const fs = require('fs')
const [SVG, SAIDA] = process.argv.slice(2)
const url = 'data:image/svg+xml;base64,' + Buffer.from(fs.readFileSync(SVG, 'utf8')).toString('base64')
;(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 }); const l = 512
  await p.setViewportSize({ width: l, height: l })
  await p.setContent(`<!doctype html><html><body style="margin:0;background:transparent"><div style="width:${l}px;height:${l}px;background:#22160D;overflow:hidden;position:relative"><img src="${url}" style="position:absolute;width:${l * 1.5}px;height:${l * 1.5}px;left:${-l * 0.25}px;top:${-l * 0.25}px"></div></body></html>`)
  await p.waitForTimeout(150)
  await p.screenshot({ path: SAIDA, omitBackground: true, clip: { x: 0, y: 0, width: l, height: l } })
  await b.close() })()
