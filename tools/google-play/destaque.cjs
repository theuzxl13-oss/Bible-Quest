const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path')
const [S, R, SAIDA] = process.argv.slice(2)
const d = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64')
const fundo = d(path.join(S, 'fundo.png'), 'image/png')
const pers = d(path.join(S, 'fem-recorte.png'), 'image/png')
const icone = d(path.join(R, 'docs/lancamento/google-play/icone/bible-quest-icone-512.png'), 'image/png')
const cinzel = d(path.join(R, 'node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2'), 'font/woff2')
const crimson = d(path.join(R, 'node_modules/@fontsource/crimson-pro/files/crimson-pro-latin-400-italic.woff2'), 'font/woff2')
const html = `<!doctype html><html><head><style>
@font-face{font-family:Cinzel;src:url(${cinzel}) format('woff2');font-weight:700}
@font-face{font-family:Crimson;src:url(${crimson}) format('woff2');font-style:italic}
*{margin:0;box-sizing:border-box} body{width:1024px;height:500px;overflow:hidden;background:#22160D}
.cena{position:relative;width:1024px;height:500px;overflow:hidden}
.fundo{position:absolute;inset:0;width:1024px;height:500px;object-fit:cover;filter:saturate(1.05)}
.luz{position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 72% 42%, rgba(255,226,150,.28), transparent 70%)}
.veu{position:absolute;inset:0;background:linear-gradient(90deg, rgba(34,22,13,.92) 0%, rgba(34,22,13,.78) 30%, rgba(34,22,13,.35) 52%, rgba(34,22,13,0) 66%)}
.base{position:absolute;inset:auto 0 0 0;height:90px;background:linear-gradient(0deg, rgba(34,22,13,.45), transparent)}
.pers{position:absolute;height:438px;right:150px;bottom:18px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.25))}
.titulo{position:absolute;left:64px;top:118px;width:470px}
.selo{width:92px;height:92px;border-radius:22px;box-shadow:0 6px 18px rgba(0,0,0,.45);display:block;margin-bottom:18px}
h1{font-family:Cinzel;font-weight:700;font-size:72px;line-height:1;color:#f7e6b8;letter-spacing:1px;text-shadow:0 2px 0 #7a4a12,0 4px 14px rgba(0,0,0,.6)}
p{font-family:Crimson;font-style:italic;font-size:30px;color:#f3ead9;margin-top:14px;text-shadow:0 2px 8px rgba(0,0,0,.7)}
.fio{width:250px;height:2px;margin-top:16px;background:linear-gradient(90deg,#d9b25a,rgba(217,178,90,0))}
</style></head><body><div class="cena">
<img class="fundo" src="${fundo}"><div class="luz"></div><div class="veu"></div><div class="base"></div>
<img class="pers" src="${pers}">
<div class="titulo"><img class="selo" src="${icone}"><h1>Bible Quest</h1><p>Uma jornada pelas Escrituras</p><div class="fio"></div></div>
</div></body></html>`
;(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 })
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
  const fontes = await p.evaluate(() => [...document.fonts].map((f) => `${f.family}:${f.status}`))
  console.log(fontes.join(' '))
  await p.screenshot({ path: SAIDA, clip: { x: 0, y: 0, width: 1024, height: 500 } })
  await b.close() })()
