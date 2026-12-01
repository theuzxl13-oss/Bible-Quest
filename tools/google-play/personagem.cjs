// Página temporária (não versionada) usada por este script, na raiz do projeto, servida pelo Vite:
//   <script type="module"> import { snapshot } from "/src/character3d/runtime.ts"; import { BASES } from "/src/data/character/bases.ts"
//   window.render = (baseId, pose, w, h, az) => { const b = BASES.find((x) => x.id === baseId); return snapshot({ version: 2, id: "destaque", name: "Aventureira", base: b.id, ...structuredClone(b.preset) }, { quality: "alta", pose, framing: "corpo", width: w, height: h, azimuth: az }) }; window.pronto = true </script>
const { chromium } = require('playwright'); const fs = require('fs')
const [SAIDA, BASE, POSE, AZ] = process.argv.slice(2)
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ deviceScaleFactor: 2 })
  p.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 200)) })
  await p.goto('http://localhost:5179/_harness_destaque.html')
  await p.waitForFunction(() => window.pronto === true, null, { timeout: 60000 })
  const url = await p.evaluate(([base, pose, az]) => window.render(base, pose, 800, 1000, Number(az)), [BASE, POSE, AZ])
  fs.writeFileSync(SAIDA, Buffer.from(url.split(',')[1], 'base64'))
  console.log('ok', SAIDA)
  await b.close()
})()
