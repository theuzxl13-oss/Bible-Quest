import * as THREE from 'three'
import { hexShade, rng } from './math'

/*
 * TEXTURAS PROCEDURAIS (desenhadas em canvas, sem arquivos externos)
 * Ficam em cache e são compartilhadas entre personagens; por isso nunca são
 * descartadas junto com um personagem.
 */

const cache = new Map<string, THREE.Texture>()

function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, color = true, repeat?: [number, number]) {
  const k = `${key}|${repeat?.join('x') ?? ''}`
  const hit = cache.get(k)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  cache.set(k, t)
  return t
}

/** Converte coordenadas da esfera unitária (frente em +Z) para pixels da textura. */
function sph(xu: number, yu: number, w: number, h: number): [number, number] {
  const z = Math.sqrt(Math.max(0.0001, 1 - xu * xu - yu * yu))
  return [(0.5 + Math.atan2(xu, z) / (2 * Math.PI)) * w, (Math.acos(Math.max(-1, Math.min(1, yu))) / Math.PI) * h]
}

function blob(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, alpha: number) {
  const grd = g.createRadialGradient(x, y, 0, x, y, 1)
  grd.addColorStop(0, color)
  grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.save()
  g.globalAlpha = alpha
  g.translate(x, y)
  g.scale(rx, ry)
  g.translate(-x, -y)
  g.fillStyle = grd
  g.beginPath()
  g.arc(x, y, 1, 0, Math.PI * 2)
  g.fill()
  g.restore()
}

export function skinTexture(skin: string, opts: { freckles: boolean; female: boolean; beard: boolean; hair: string }) {
  return make(`skin3|${skin}|${opts.freckles}|${opts.female}|${opts.beard}|${opts.hair}`, 2048, 1024, (g, w, h) => {
    g.fillStyle = skin
    g.fillRect(0, 0, w, h)
    const r = rng(7)
    // grão de pele finíssimo (sem manchar)
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r() > 0.5 ? hexShade(skin, 0.015) : hexShade(skin, -0.02)
      g.globalAlpha = 0.08
      g.beginPath()
      g.arc(r() * w, r() * h, 2 + r() * 7, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
    const P = (x: number, y: number) => sph(x, y, w, h)
    const lum = new THREE.Color(skin).getHSL({ h: 0, s: 0, l: 0 }).l
    const rubor = Math.min(1, 0.35 + lum)
    // modelagem pintada da luz: testa e maçãs claras, laterais e queixo em
    // sombra quente — é o que tira o rosto do "esfera pálida" da versão anterior
    const [fx, fy] = P(0, 0.46)
    blob(g, fx, fy, 210, 120, '#ffffff', 0.10)
    const [bx, by] = P(0, 0.02)
    blob(g, bx, by, 120, 210, '#ffffff', 0.05)
    for (const s of [-1, 1]) {
      // têmpora e lateral do rosto em sombra suave
      const [tx, ty] = P(0.78 * s, 0.18)
      blob(g, tx, ty, 120, 230, hexShade(skin, -0.08), 0.13)
      // órbita: sombra macia acima e abaixo do olho (profundidade sem olheira)
      const [ox, oy] = P(0.385 * s, 0.06)
      blob(g, ox, oy, 105, 34, hexShade(skin, -0.07), 0.11)
      const [ux, uy] = P(0.385 * s, -0.21)
      blob(g, ux, uy, 88, 26, hexShade(skin, -0.05), 0.09)
      // bochecha rosada difusa e discreta, como na referência (sem disco
      // e sem o laranja da versão anterior)
      const [cx, cy] = P(0.5 * s, -0.32)
      blob(g, cx, cy, 185, 105, '#e58a72', (opts.female ? 0.38 : 0.23) * rubor)
      blob(g, cx, cy - 8, 100, 55, '#eda08a', (opts.female ? 0.21 : 0.12) * rubor)
      blob(g, cx - 18 * s, cy - 26, 52, 30, '#f6b49c', opts.female ? 0.13 : 0.07)
      // maçã do rosto com luz
      const [mx, my] = P(0.46 * s, -0.2)
      blob(g, mx, my, 80, 44, '#ffffff', 0.07)
      // sombra ao lado do nariz e sulco nasolabial levíssimo
      const [nx, ny] = P(0.15 * s, -0.2)
      blob(g, nx, ny, 20, 62, hexShade(skin, -0.10), 0.16)
      const [lx, ly] = P(0.24 * s, -0.38)
      blob(g, lx, ly, 26, 52, hexShade(skin, -0.07), 0.10)
      // mandíbula em sombra quente
      const [jx, jy] = P(0.44 * s, -0.55)
      blob(g, jx, jy, 110, 52, hexShade(skin, -0.07), 0.11)
    }
    // nariz: dorso e ponta com luz, base em sombra
    const [nbx, nby] = P(0, -0.1)
    blob(g, nbx, nby, 22, 78, '#ffffff', 0.10)
    const [ntx, nty] = P(0, -0.21)
    blob(g, ntx, nty, 34, 24, '#ffffff', 0.12)
    const [nsx, nsy] = P(0, -0.285)
    blob(g, nsx, nsy, 44, 16, hexShade(skin, -0.12), 0.20)
    for (const s of [-1, 1]) {
      const [nx, ny] = P(0.062 * s, -0.262)
      blob(g, nx, ny, 11, 6.5, hexShade(skin, -0.36), 0.8)
    }
    // queixo com luz e sombra embaixo (separa do pescoço)
    const [chx, chy] = P(0, -0.6)
    blob(g, chx, chy, 66, 36, '#ffffff', 0.07)
    const [shx, shy] = P(0, -0.82)
    blob(g, shx, shy, 150, 60, hexShade(skin, -0.13), 0.22)
    // lábios: só um véu de cor sob o decalque da boca
    const lip = new THREE.Color(skin).lerp(new THREE.Color(opts.female ? '#b45a5a' : '#9a5a4a'), opts.female ? 0.5 : 0.35)
    const lipHex = `#${lip.getHexString()}`
    const [lpx, lpy] = P(0, -0.42)
    blob(g, lpx, lpy, 62, 20, lipHex, 0.35)
    if (opts.beard) {
      for (let i = 0; i < 5200; i++) {
        const x = (r() - 0.5) * 1.5
        const y = -0.2 - r() * 0.75
        if (Math.abs(x) < 0.17 && y > -0.5 && y < -0.33) continue
        const [px, py] = P(Math.max(-0.95, Math.min(0.95, x)), y)
        g.fillStyle = opts.hair
        g.globalAlpha = 0.20
        g.fillRect(px, py, 2.2, 3.4)
      }
      g.globalAlpha = 1
    }
    if (opts.freckles || opts.female) {
      // sardas sutis sobre o nariz e as maçãs, como na referência
      for (let i = 0; i < (opts.freckles ? 210 : 90); i++) {
        const centro = r() < 0.5
        const x = centro ? (r() - 0.5) * 0.36 : (r() < 0.5 ? -1 : 1) * (0.16 + r() * 0.44)
        const y = -0.19 - r() * 0.15 - Math.abs(x) * 0.07
        const [px, py] = P(x, y)
        g.fillStyle = '#96603c'
        g.globalAlpha = (opts.freckles ? 0.10 : 0.06) + r() * 0.14
        g.beginPath()
        g.arc(px, py, 1.2 + r() * 1.6, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1
    }
  })
}

/**
 * Olho pintado em alta resolução (decalque amendoado sobre o rosto): branco
 * quente visível nos cantos, íris oval castanha com degradê mel, pupila
 * menor que a íris, dois brilhos e linha de cílios grossa e curvada — o
 * oposto do olho-esfera de boneca da versão anterior. Atlas de 3 linhas
 * (aberto / meio fechado / fechado) para piscar trocando o offset da textura.
 * O canto externo fica à direita; o lado esquerdo espelha a textura.
 */
export function eyeTexture(iris: string, skin: string, female: boolean) {
  return make(`eye6|${iris}|${skin}|${female}`, 512, 1152, (g, w) => {
    const r = rng(3)
    for (let row = 0; row < 3; row++) {
      const oy = row * 384
      const cx = w / 2, cy = oy + 196
      const hw = 218, hh = female ? 188 : 178
      // caminho amendoado: canto interno mais baixo, externo levemente erguido
      const almond = (top: number, bot: number) => {
        g.beginPath()
        g.moveTo(cx - hw, cy + 16)
        g.bezierCurveTo(cx - hw * 0.55, cy - top, cx + hw * 0.45, cy - top * 1.04, cx + hw, cy - 14)
        g.bezierCurveTo(cx + hw * 0.5, cy + bot, cx - hw * 0.5, cy + bot * 1.02, cx - hw, cy + 16)
        g.closePath()
      }
      g.save()
      almond(hh, hh * 0.82)
      g.clip()
      // branco do olho quente, com sombra nos cantos e sob a pálpebra
      const sc = g.createRadialGradient(cx, cy - 20, 30, cx, cy, hw)
      sc.addColorStop(0, '#fffdf8')
      sc.addColorStop(0.62, '#fdf3e6')
      sc.addColorStop(0.88, '#f0dcc8')
      sc.addColorStop(1, '#dfc2a8')
      g.fillStyle = sc
      g.fillRect(cx - hw, cy - hh - 10, hw * 2, hh * 2 + 30)
      blob(g, cx - hw + 26, cy + 14, 44, 34, '#e8a58e', 0.5)
      blob(g, cx + hw - 20, cy - 6, 36, 40, '#d9b294', 0.4)
      // íris grande oval: degradê mel no centro, anel limbal escuro
      const ir = female ? 142 : 135
      const iy = cy - 14
      const grd = g.createRadialGradient(cx, iy, 8, cx, iy, ir)
      grd.addColorStop(0, hexShade(iris, 0.17))
      grd.addColorStop(0.34, hexShade(iris, 0.10))
      grd.addColorStop(0.62, iris)
      grd.addColorStop(0.86, hexShade(iris, -0.14))
      grd.addColorStop(0.97, hexShade(iris, -0.30))
      grd.addColorStop(1, '#1c1008')
      g.fillStyle = grd
      g.beginPath()
      g.ellipse(cx, iy, ir * 0.94, ir * 1.06, 0, 0, Math.PI * 2)
      g.fill()
      // fibras da íris
      for (let i = 0; i < 130; i++) {
        const a = r() * Math.PI * 2
        const r0 = ir * (0.42 + r() * 0.16), r1 = ir * (0.8 + r() * 0.17)
        g.strokeStyle = r() > 0.45 ? hexShade(iris, 0.24) : hexShade(iris, -0.2)
        g.globalAlpha = 0.05 + r() * 0.09
        g.lineWidth = 1.4 + r() * 2.2
        g.beginPath()
        g.moveTo(cx + Math.cos(a) * r0 * 0.94, iy + Math.sin(a) * r0 * 1.06)
        g.lineTo(cx + Math.cos(a) * r1 * 0.94, iy + Math.sin(a) * r1 * 1.06)
        g.stroke()
      }
      g.globalAlpha = 1
      // colarete dourado ao redor da pupila
      g.strokeStyle = hexShade(iris, 0.34)
      g.globalAlpha = 0.15
      g.lineWidth = 4
      g.beginPath()
      g.ellipse(cx, iy, ir * 0.5, ir * 0.56, 0, 0, Math.PI * 2)
      g.stroke()
      g.globalAlpha = 1
      // pupila (bem menor que a íris: nada de olho de boneca)
      const pup = g.createRadialGradient(cx, iy, 2, cx, iy, ir * 0.32)
      pup.addColorStop(0, '#0a0605')
      pup.addColorStop(0.82, '#120a07')
      pup.addColorStop(1, 'rgba(18,10,7,0)')
      g.fillStyle = pup
      g.beginPath()
      g.ellipse(cx, iy, ir * 0.32, ir * 0.36, 0, 0, Math.PI * 2)
      g.fill()
      // sombra da pálpebra sobre o topo da íris
      const lidSh = g.createLinearGradient(0, cy - hh, 0, cy - hh * 0.18)
      lidSh.addColorStop(0, 'rgba(46,24,14,0.42)')
      lidSh.addColorStop(1, 'rgba(46,24,14,0)')
      g.fillStyle = lidSh
      g.fillRect(cx - hw, cy - hh - 10, hw * 2, hh)
      // brilhos: principal grande e macio + reflexo menor embaixo
      const shine = (x: number, y: number, rad: number, alpha: number) => {
        const sg = g.createRadialGradient(x, y, 0, x, y, rad)
        sg.addColorStop(0, `rgba(255,255,255,${alpha})`)
        sg.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.85})`)
        sg.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = sg
        g.beginPath()
        g.arc(x, y, rad, 0, Math.PI * 2)
        g.fill()
      }
      shine(cx - ir * 0.34, iy - ir * 0.42, ir * 0.30, 0.98)
      shine(cx + ir * 0.36, iy + ir * 0.44, ir * 0.17, 0.75)
      shine(cx + ir * 0.52, iy - ir * 0.2, ir * 0.09, 0.5)
      // linha d'água inferior rosada
      g.strokeStyle = 'rgba(216,140,116,0.55)'
      g.lineWidth = 6
      g.beginPath()
      g.moveTo(cx - hw * 0.82, cy + hh * 0.52)
      g.quadraticCurveTo(cx, cy + hh * 0.86, cx + hw * 0.86, cy + hh * 0.4)
      g.stroke()
      g.restore()
      // pálpebra descendo (linhas meio fechado / fechado do atlas)
      if (row > 0) {
        const fecha = row === 1 ? 0.58 : 1.02
        g.save()
        almond(hh + 26, hh * 0.82 + 20)
        g.clip()
        const edgeY = cy - hh + (hh * 2) * fecha * 0.62
        const lg = g.createLinearGradient(0, cy - hh - 30, 0, edgeY + 30)
        lg.addColorStop(0, hexShade(skin, 0.02))
        lg.addColorStop(1, hexShade(skin, -0.05))
        g.fillStyle = lg
        g.beginPath()
        g.moveTo(cx - hw - 10, cy - hh - 40)
        g.lineTo(cx + hw + 10, cy - hh - 40)
        g.lineTo(cx + hw + 10, edgeY - 26)
        g.quadraticCurveTo(cx, edgeY + 44, cx - hw - 10, edgeY - 8)
        g.closePath()
        g.fill()
        blob(g, cx, edgeY - 40, hw * 0.8, 60, '#e0785c', female ? 0.16 : 0.08)
        // linha de cílios na borda da pálpebra fechada
        g.strokeStyle = 'rgba(38,22,14,0.92)'
        g.lineCap = 'round'
        g.lineWidth = row === 2 ? 13 : 16
        g.beginPath()
        g.moveTo(cx - hw * 0.94, edgeY - 4)
        g.quadraticCurveTo(cx, edgeY + 40, cx + hw * 0.96, edgeY - 22)
        g.stroke()
        g.restore()
      }
      if (row === 0) {
        // linha de cílios superiores: grossa no meio/externo, afina nos cantos
        const lashPts: [number, number][] = []
        const cubic = (p0: number, p1: number, p2: number, p3: number, k: number) =>
          (1 - k) ** 3 * p0 + 3 * (1 - k) ** 2 * k * p1 + 3 * (1 - k) * k * k * p2 + k ** 3 * p3
        for (let i = 0; i <= 24; i++) {
          const k = i / 24
          lashPts.push([
            cubic(cx - hw, cx - hw * 0.55, cx + hw * 0.45, cx + hw, k),
            cubic(cy + 16, cy - hh, cy - hh * 1.04, cy - 14, k) - 3,
          ])
        }
        g.strokeStyle = '#241207'
        g.lineCap = 'round'
        for (let i = 0; i < lashPts.length - 1; i++) {
          const k = i / (lashPts.length - 1)
          g.lineWidth = (female ? 8 : 6) + Math.sin(Math.PI * Math.min(1, k * 1.12)) * (female ? 20 : 14)
          g.beginPath()
          g.moveTo(lashPts[i][0], lashPts[i][1])
          g.lineTo(lashPts[i + 1][0], lashPts[i + 1][1])
          g.stroke()
        }
        // cílios individuais curvados, maiores no canto externo
        g.strokeStyle = 'rgba(30,17,9,0.95)'
        const nL = female ? 6 : 0
        for (let i = 0; i < nL; i++) {
          const k = 0.55 + (i / Math.max(1, nL)) * 0.45
          const x = cx - hw + k * hw * 2
          const y = cy + 16 - Math.sin(Math.PI * Math.pow(k, 0.9)) * (hh + 4) - k * 26
          const len = 9 + k * 13
          g.lineWidth = 6.4 - k * 2.2
          g.beginPath()
          g.moveTo(x, y - 4)
          g.quadraticCurveTo(x + 8 + k * 16, y - len * 0.72, x + 16 + k * 30, y - len)
          g.stroke()
        }
        // vinco da pálpebra, suave
        g.strokeStyle = 'rgba(120,72,48,0.34)'
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(cx - hw * 0.72, cy - hh * 0.78)
        g.quadraticCurveTo(cx + hw * 0.1, cy - hh * 1.24, cx + hw * 0.88, cy - hh * 0.62)
        g.stroke()
        // linha inferior fina
        g.strokeStyle = 'rgba(74,44,28,0.5)'
        g.lineWidth = 4.5
        g.beginPath()
        g.moveTo(cx - hw * 0.9, cy + hh * 0.34)
        g.quadraticCurveTo(cx, cy + hh * 0.9, cx + hw * 0.94, cy + hh * 0.2)
        g.stroke()
      }
    }
  })
}

/** Sobrancelha pintada: fios curtos seguindo o arco, grossa dentro e afinando na cauda. */
export function browTexture(hair: string, female: boolean) {
  return make(`brow|${hair}|${female}`, 512, 176, (g, w, h) => {
    const r = rng(19)
    const cor = hexShade(hair, 0.005)
    // sombra macia sob o arco
    g.save()
    g.translate(w / 2, h * 0.62)
    g.scale(1, 0.32)
    const sg = g.createRadialGradient(0, 0, 10, 0, 0, w * 0.48)
    sg.addColorStop(0, 'rgba(90,52,32,0.20)')
    sg.addColorStop(1, 'rgba(90,52,32,0)')
    g.fillStyle = sg
    g.beginPath()
    g.arc(0, 0, w * 0.48, 0, Math.PI * 2)
    g.fill()
    g.restore()
    // arco: começa baixo e grosso no canto interno (esquerda), sobe e afina
    const arco = (k: number) => {
      const x = 26 + k * (w - 52)
      const y = h * 0.66 - Math.sin(Math.PI * Math.pow(k, 0.85)) * h * 0.30 - k * h * 0.03
      return [x, y] as const
    }
    const espessura = (k: number) => (female ? 56 : 62) * (1 - k * 0.72) * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.12)))
    for (let i = 0; i < 1500; i++) {
      const k = Math.pow(r(), 0.85)
      const [x, y] = arco(k)
      const t = espessura(k)
      const off = (r() - 0.5) * t
      const ang = -0.5 + k * 0.55 + (r() - 0.5) * 0.35
      const len = 15 + r() * 22
      g.strokeStyle = r() > 0.72 ? hexShade(cor, 0.13) : cor
      g.globalAlpha = 0.36 + r() * 0.46
      g.lineWidth = 2.2 + r() * 2.6
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(x, y + off)
      g.lineTo(x + Math.cos(ang) * len, y + off + Math.sin(ang) * len)
      g.stroke()
    }
    g.globalAlpha = 1
  })
}

/** Boca pintada (decalque): sorriso pequeno e rosado; variante aberta com dentes e língua. */
export function mouthTexture(variant: 'neutral' | 'smile' | 'open', lip: string, female: boolean) {
  return make(`mouth|${variant}|${lip}|${female}`, 448, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2
    if (variant === 'open') {
      const mw = female ? 142 : 126, mh = 84
      const cav = g.createRadialGradient(cx, cy + 8, 8, cx, cy, mw)
      cav.addColorStop(0, '#7a2e28')
      cav.addColorStop(0.6, '#5c1f1c')
      cav.addColorStop(1, '#3c130f')
      g.fillStyle = cav
      g.beginPath()
      g.moveTo(cx - mw, cy - 18)
      g.quadraticCurveTo(cx, cy - mh, cx + mw, cy - 18)
      g.quadraticCurveTo(cx + mw * 0.55, cy + mh, cx, cy + mh)
      g.quadraticCurveTo(cx - mw * 0.55, cy + mh, cx - mw, cy - 18)
      g.closePath()
      g.fill()
      // dentes superiores
      g.fillStyle = '#fff8ea'
      g.beginPath()
      g.moveTo(cx - mw * 0.72, cy - mh * 0.52)
      g.quadraticCurveTo(cx, cy - mh * 0.86, cx + mw * 0.72, cy - mh * 0.52)
      g.quadraticCurveTo(cx + mw * 0.6, cy - mh * 0.12, cx, cy - mh * 0.16)
      g.quadraticCurveTo(cx - mw * 0.6, cy - mh * 0.12, cx - mw * 0.72, cy - mh * 0.52)
      g.closePath()
      g.fill()
      // língua
      blob(g, cx, cy + mh * 0.62, mw * 0.52, mh * 0.4, '#c65f5a', 0.95)
      blob(g, cx - mw * 0.16, cy + mh * 0.5, mw * 0.24, mh * 0.18, '#e08a7c', 0.8)
      // lábios ao redor
      g.strokeStyle = lip
      g.lineCap = 'round'
      g.lineWidth = 13
      g.beginPath()
      g.moveTo(cx - mw, cy - 18)
      g.quadraticCurveTo(cx, cy - mh - 6, cx + mw, cy - 18)
      g.stroke()
      g.lineWidth = 16
      g.globalAlpha = 0.85
      g.beginPath()
      g.moveTo(cx - mw * 0.8, cy + mh * 0.62)
      g.quadraticCurveTo(cx, cy + mh + 14, cx + mw * 0.8, cy + mh * 0.62)
      g.stroke()
      g.globalAlpha = 1
      return
    }
    const smile = variant === 'smile'
    const mw = (female ? 154 : 138) * (smile ? 1.16 : 1)
    const lift = smile ? 30 : 17
    // lábio inferior cheio e rosado, com luz
    blob(g, cx, cy + 20, mw * 0.58, 27, hexShade(lip, 0.04), 0.95)
    blob(g, cx, cy + 26, mw * 0.36, 14, hexShade(lip, 0.17), 0.65)
    // lábio superior mais fino e escuro
    blob(g, cx - mw * 0.28, cy - 1, mw * 0.32, 14, lip, 0.9)
    blob(g, cx + mw * 0.28, cy - 1, mw * 0.32, 14, lip, 0.9)
    // linha do sorriso: curva suave subindo nos cantos, afinando nas pontas
    g.strokeStyle = hexShade(lip, -0.30)
    g.lineCap = 'round'
    const pts: [number, number][] = []
    for (let i = 0; i <= 28; i++) {
      const k = i / 28 * 2 - 1
      pts.push([cx + k * mw, cy + 8 - lift * k * k - (smile ? 6 : 2) * (1 - k * k) * -1])
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const k = Math.abs(i / (pts.length - 1) * 2 - 1)
      g.lineWidth = 11.5 * (1 - k * 0.6)
      g.globalAlpha = 0.92 - k * 0.25
      g.beginPath()
      g.moveTo(pts[i][0], pts[i][1])
      g.lineTo(pts[i + 1][0], pts[i + 1][1])
      g.stroke()
    }
    g.globalAlpha = 1
    // covinhas nos cantos
    for (const s of [-1, 1]) blob(g, cx + s * (mw + 12), cy - lift + 4, 15, 11, hexShade(lip, -0.18), 0.4)
  })
}

/** Tecido com fibras, listras e barra opcional. A barra fica na base (bainha) e, se `edges`, nas laterais. */
export function fabricTexture(color: string, opts: { stripes?: string; trim?: string; edges?: boolean; seed?: number } = {}) {
  return make(`fab|${color}|${opts.stripes}|${opts.trim}|${opts.edges}`, 512, 512, (g, w, h) => {
    g.fillStyle = color
    g.fillRect(0, 0, w, h)
    const r = rng(opts.seed ?? 11)
    for (let i = 0; i < 5000; i++) {
      const x = r() * w, y = r() * h
      g.strokeStyle = r() > 0.5 ? hexShade(color, 0.05) : hexShade(color, -0.06)
      g.globalAlpha = 0.12
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + (r() - 0.5) * 3, y + 4 + r() * 10)
      g.stroke()
    }
    g.globalAlpha = 1
    if (opts.stripes) {
      g.fillStyle = opts.stripes
      for (let x = 18; x < w; x += 64) {
        g.fillRect(x, 0, 10, h)
        g.fillRect(x + 16, 0, 3, h)
      }
    }
    // dobras verticais muito suaves do caimento
    for (let x = 0; x < w; x += 4) {
      const f = Math.sin((x / w) * Math.PI * 18 + 0.7) + 0.5 * Math.sin((x / w) * Math.PI * 34 + 2.1)
      g.fillStyle = f > 0 ? '#ffffff' : '#000000'
      g.globalAlpha = Math.abs(f) * 0.045
      g.fillRect(x, 0, 4, h)
    }
    g.globalAlpha = 1
    if (opts.trim) {
      // barra bordada delicada: fio dourado sobre o tecido, losangos e
      // folhinhas pequenos entre duas linhas finas, como na referência
      const ouro = hexShade(opts.trim, 0.04)
      const ouroClaro = hexShade(opts.trim, 0.12)
      g.fillStyle = hexShade(color, -0.05)
      g.fillRect(0, h - 40, w, 32)
      g.fillStyle = ouro
      g.fillRect(0, h - 42, w, 2.6)
      g.fillRect(0, h - 11, w, 3)
      g.globalAlpha = 0.75
      g.fillRect(0, h - 37, w, 1.4)
      g.globalAlpha = 1
      for (let x = 12; x < w; x += 24) {
        g.strokeStyle = ouroClaro
        g.lineWidth = 1.7
        g.beginPath()
        g.moveTo(x, h - 34)
        g.lineTo(x + 6, h - 25)
        g.lineTo(x, h - 16)
        g.lineTo(x - 6, h - 25)
        g.closePath()
        g.stroke()
        g.fillStyle = ouroClaro
        g.beginPath()
        g.arc(x, h - 25, 1.9, 0, Math.PI * 2)
        g.fill()
        g.beginPath()
        g.arc(x + 12, h - 25, 1.4, 0, Math.PI * 2)
        g.fill()
        // folhinha entre os losangos
        g.save()
        g.translate(x + 12, h - 19)
        g.rotate(0.6)
        g.beginPath()
        g.ellipse(0, 0, 2.6, 1.3, 0, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
      if (opts.edges) {
        g.fillStyle = opts.trim
        g.fillRect(0, 0, 14, h)
        g.fillRect(w - 14, 0, 14, h)
      }
    }
  })
}

/** Trama do tecido (relevo), repetida sobre a peça. */
export function weaveBump() {
  return make('weave', 128, 128, (g, w, h) => {
    g.fillStyle = '#808080'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const on = ((x + y) / 4) % 2 === 0
        g.fillStyle = on ? '#9a9a9a' : '#6a6a6a'
        g.fillRect(x, y, 4, 2)
        g.fillStyle = on ? '#707070' : '#a0a0a0'
        g.fillRect(x, y + 2, 4, 2)
      }
    }
  }, false, [10, 10])
}

/** Fios de cabelo: listras verticais com reflexos. */
export function hairTexture(color: string) {
  return make(`hair3|${color}`, 512, 512, (g, w, h) => {
    g.fillStyle = hexShade(color, -0.008)
    g.fillRect(0, 0, w, h)
    const r = rng(5)
    for (let i = 0; i < 1200; i++) {
      const x = r() * w
      const luz = r()
      g.strokeStyle = luz > 0.88 ? hexShade(color, 0.17 + r() * 0.06) : luz > 0.45 ? hexShade(color, 0.06 + r() * 0.04) : hexShade(color, -0.05)
      g.globalAlpha = luz > 0.88 ? 0.34 : 0.22
      g.lineWidth = 0.9 + r() * 1.9
      g.beginPath()
      g.moveTo(x, 0)
      g.bezierCurveTo(x + (r() - 0.5) * 20, h * 0.33, x + (r() - 0.5) * 20, h * 0.66, x + (r() - 0.5) * 10, h)
      g.stroke()
    }
    g.globalAlpha = 1
    // faixa de brilho larga e suave, como cabelo liso bem cuidado
    const sheen = g.createLinearGradient(0, 0, w, 0)
    sheen.addColorStop(0, 'rgba(255,255,255,0)')
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.07)')
    sheen.addColorStop(0.5, 'rgba(255,236,214,0.10)')
    sheen.addColorStop(0.68, 'rgba(255,255,255,0.07)')
    sheen.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = sheen
    g.fillRect(0, 0, w, h)
  })
}

export function hairBump() {
  return make('hairbump', 256, 256, (g, w, h) => {
    g.fillStyle = '#808080'
    g.fillRect(0, 0, w, h)
    const r = rng(9)
    for (let i = 0; i < 260; i++) {
      const x = r() * w
      g.strokeStyle = r() > 0.5 ? '#949494' : '#6c6c6c'
      g.lineWidth = 1.6 + r() * 2.4
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + (r() - 0.5) * 6, h)
      g.stroke()
    }
  }, false, [2, 1])
}

export function leatherTexture(color: string) {
  return make(`leather|${color}`, 256, 256, (g, w, h) => {
    g.fillStyle = color
    g.fillRect(0, 0, w, h)
    const r = rng(13)
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r() > 0.5 ? hexShade(color, 0.06) : hexShade(color, -0.08)
      g.globalAlpha = 0.16
      g.beginPath()
      g.arc(r() * w, r() * h, 1 + r() * 5, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
  })
}

export function woodTexture() {
  return make('wood', 64, 512, (g, w, h) => {
    g.fillStyle = '#7a5530'
    g.fillRect(0, 0, w, h)
    const r = rng(17)
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = r() > 0.5 ? '#5c3d20' : '#8f6a40'
      g.globalAlpha = 0.6
      g.lineWidth = 1 + r() * 2
      const x = r() * w
      g.beginPath()
      g.moveTo(x, 0)
      g.bezierCurveTo(x + 4, h / 3, x - 4, (2 * h) / 3, x + 2, h)
      g.stroke()
    }
    g.globalAlpha = 1
  })
}

export function wickerTexture() {
  return make('wicker', 256, 128, (g, w, h) => {
    g.fillStyle = '#b48a4f'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 16) {
        const off = (y / 8) % 2 ? 8 : 0
        g.fillStyle = '#d0a866'
        g.fillRect(x + off, y + 1, 12, 6)
        g.fillStyle = '#7d5a2c'
        g.fillRect(x + off + 12, y, 3, 8)
      }
    }
  })
}

/** Sombra de contato (disco com degradê) sob os pés. */
export function contactShadow() {
  return make('contact', 128, 128, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    grd.addColorStop(0, 'rgba(43,24,12,0.6)')
    grd.addColorStop(0.5, 'rgba(43,24,12,0.3)')
    grd.addColorStop(0.78, 'rgba(43,24,12,0.1)')
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, w, h)
  })
}

/**
 * Faixa tecida da testa (personagem modular): fundo vinho com fio dourado em
 * zigue-zague de tear, como a faixa trançada do conceito. Repete ao redor da cabeça.
 */
export function faixaTecidaTexture(fundo = '#6e2430', fio = '#e8c877') {
  return make(`faixa3|${fundo}|${fio}`, 512, 128, (g, w, h) => {
    g.fillStyle = hexShade(fundo, -0.06)
    g.fillRect(0, 0, w, h)
    // três cordões trançados horizontais, como a faixa da referência:
    // segmentos diagonais alternando luz e sombra do vinho
    const bandas = 3
    const bh = h / bandas
    for (let b = 0; b < bandas; b++) {
      const y0 = b * bh
      const grad = g.createLinearGradient(0, y0, 0, y0 + bh)
      grad.addColorStop(0, hexShade(fundo, -0.10))
      grad.addColorStop(0.42, hexShade(fundo, 0.07))
      grad.addColorStop(1, hexShade(fundo, -0.13))
      g.fillStyle = grad
      g.fillRect(0, y0, w, bh)
      const seg = 27
      for (let x = -seg; x < w + seg; x += seg) {
        const dir = ((x / seg + b) % 2 + 2) % 2 === 0 ? 1 : -1
        g.save()
        g.beginPath()
        g.rect(x, y0 + 2, seg, bh - 4)
        g.clip()
        g.strokeStyle = hexShade(fundo, 0.07)
        g.globalAlpha = 0.5
        g.lineWidth = 7
        for (let d = -2; d < 4; d++) {
          g.beginPath()
          g.moveTo(x + d * 14, dir > 0 ? y0 + bh : y0)
          g.lineTo(x + d * 14 + seg * 0.7, dir > 0 ? y0 : y0 + bh)
          g.stroke()
        }
        g.strokeStyle = hexShade(fundo, -0.08)
        g.globalAlpha = 0.42
        g.lineWidth = 3.4
        for (let d = -2; d < 4; d++) {
          g.beginPath()
          g.moveTo(x + d * 14 + 7, dir > 0 ? y0 + bh : y0)
          g.lineTo(x + d * 14 + 7 + seg * 0.7, dir > 0 ? y0 : y0 + bh)
          g.stroke()
        }
        g.restore()
      }
      g.globalAlpha = 1
      g.fillStyle = 'rgba(30,8,12,0.55)'
      g.fillRect(0, y0 + bh - 2.4, w, 2.4)
    }
    // fio dourado discreto nas bordas e pontinhos entre os cordões
    g.fillStyle = fio
    g.globalAlpha = 0.55
    g.fillRect(0, 3, w, 2.4)
    g.fillRect(0, h - 5.4, w, 2.4)
    g.globalAlpha = 0.35
    for (let x = 21; x < w; x += 42) {
      g.beginPath()
      g.arc(x, h / 2, 2.6, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
  }, true, [5, 1])
}
