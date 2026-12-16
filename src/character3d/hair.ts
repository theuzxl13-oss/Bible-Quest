import * as THREE from 'three'
import type { BeardStyle, HairStyle } from '../types'
import { HEAD_H, headShape } from './anatomy'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { backSeamSphere, deform, gauss, memoGeo, noise3, ribbon, rng, smoothstep, table, taperedTube } from './math'

/*
 * CABELO E BARBA
 * A base é uma "casca" gerada a partir da forma da cabeça: dentro da linha
 * do cabelo ela ganha espessura (com sulcos que sugerem mechas); fora dela
 * fica escondida dentro da cabeça. Cada estilo acrescenta volume próprio:
 * cortina de fios, trança, coque ou cachos.
 */

// linha do cabelo mais baixa na testa: a referência tem testa curta,
// com a faixa sobre o cabelo logo acima das sobrancelhas
const HAIRLINE_SHORT: [number, number][] = [[0, 0.43], [0.45, 0.49], [0.95, 0.3], [1.2, 0.04], [1.33, -0.1], [1.45, 0.2], [1.8, 0.2], [2.15, -0.25], [2.6, -0.5], [Math.PI, -0.58]]
const HAIRLINE_LONG: [number, number][] = [[0, 0.4], [0.42, 0.5], [0.95, 0.28], [1.2, -0.14], [1.5, -0.55], [Math.PI, -0.62]]
const HAIRLINE_BACK: [number, number][] = [[0, 0.58], [0.5, 0.54], [0.95, 0.3], [1.2, 0.02], [1.33, -0.08], [1.45, 0.2], [1.8, 0.2], [2.15, -0.25], [2.6, -0.5], [Math.PI, -0.58]]
// tranças: laterais cheias descendo junto às bochechas até a mandíbula (sem "capacete")
const HAIRLINE_TRANCA: [number, number][] = [[0, 0.4], [0.42, 0.5], [0.95, 0.26], [1.2, -0.18], [1.42, -0.34], [1.65, -0.18], [2.0, -0.3], [2.6, -0.52], [Math.PI, -0.58]]

interface StyleSpec {
  line: [number, number][]
  thick: number
  ridges: number
  lumpy?: boolean
}

const SPECS: Record<HairStyle, StyleSpec> = {
  raspado: { line: HAIRLINE_SHORT, thick: 0.022, ridges: 0 },
  curto: { line: HAIRLINE_SHORT, thick: 0.165, ridges: 0.006 },
  ondulado: { line: HAIRLINE_LONG, thick: 0.205, ridges: 0.02 },
  longo: { line: HAIRLINE_LONG, thick: 0.2, ridges: 0.016 },
  tranca: { line: HAIRLINE_TRANCA, thick: 0.165, ridges: 0.005 },
  coque: { line: HAIRLINE_BACK, thick: 0.17, ridges: 0.014 },
  cacheado: { line: HAIRLINE_SHORT, thick: 0.34, ridges: 0, lumpy: true },
}

/** Espessura da casca (em unidades de HEAD_H) e máscara da linha do cabelo numa direção da cabeça. */
function shellAt(u: THREE.Vector3, style: HairStyle, thickMul: number) {
  const spec = SPECS[style]
  const a = Math.abs(Math.atan2(u.x, u.z))
  // linha do cabelo levemente irregular, como na natureza
  const lineY = table(spec.line, a) + 0.022 * (noise3(u.x * 9 + 1, u.y * 9, u.z * 9) - 0.5)
  const m = smoothstep(lineY - 0.03, lineY + 0.16, u.y)
  const lon = Math.atan2(u.x, u.z)
  let t = spec.thick + 0.035 * smoothstep(0.2, 1, u.y) * (style === 'raspado' ? 0 : 1)
  if (style === 'curto' || style === 'raspado') t *= 0.55 + 0.45 * smoothstep(-0.1, 0.75, u.y)
  if (spec.ridges) t *= 1 + spec.ridges * Math.sin(lon * 22 + u.y * 5) * smoothstep(-0.6, 0.6, u.y + 0.3)
  if (spec.lumpy) t *= 0.78 + 0.45 * noise3(u.x * 6 + 3, u.y * 6, u.z * 6)
  if (style === 'ondulado' || style === 'longo') t += 0.04 * gauss(u.x, u.y, 0.2, 0.66, 0.35, 0.12) * smoothstep(0, 0.6, u.z)
  // risca central da referência: sulco fino no topo, com o cabelo varrido
  // para os lados em duas massas lisas e volumosas (nada espetado)
  if (style === 'tranca' || style === 'longo' || style === 'ondulado' || style === 'coque') {
    const topo = smoothstep(0.25, 0.75, u.y) * smoothstep(-0.75, 0.1, u.z)
    t -= 0.055 * gauss(u.x, u.y, 0, 0.85, 0.055, 0.5) * topo
    t += 0.042 * (gauss(u.x, u.y, 0.42, 0.72, 0.3, 0.34) + gauss(u.x, u.y, -0.42, 0.72, 0.3, 0.34)) * topo
    // laterais que descem lisas junto ao rosto, emoldurando as bochechas
    t += 0.022 * gauss(Math.abs(u.x), u.y, 0.92, -0.02, 0.18, 0.5)
  }
  return { m, t: Math.max(0.012, t) * thickMul }
}

export function buildHair(style: HairStyle, female: boolean, mat: THREE.Material, opts: { covered: boolean; lockMat?: THREE.Material; mantle?: boolean; leve?: boolean; marcante?: boolean; tieMat?: THREE.Material }) {
  const leve = Boolean(opts.leve)
  const marcante = Boolean(opts.marcante)
  const g = new THREE.Group()
  g.name = 'cabelo'
  const thickMul = opts.covered ? 0.5 : 1
  const geo = memoGeo(`cabelo|${style}|${female}|${opts.covered}|${leve}|${marcante}`, () => {
    const geo = backSeamSphere(1, leve ? 44 : 72, leve ? 32 : 52)
    const u = new THREE.Vector3()
    const base = new THREE.Vector3()
    return deform(geo, (p) => {
      u.copy(p).normalize()
      headShape(u, female, base, marcante)
      const { m, t } = shellAt(u, style, thickMul)
      if (m < 0.01) {
        p.copy(base).multiplyScalar(0.95)
        return
      }
      // perto da linha do cabelo a casca mergulha sob a pele: borda limpa, sem cintilação
      const dip = 0.95 + 0.05 * smoothstep(0, 0.35, m)
      p.copy(base).multiplyScalar(dip).add(base.clone().normalize().multiplyScalar(t * m * HEAD_H))
    })
  })
  g.add(new THREE.Mesh(geo, mat))
  if (!opts.covered && style !== 'raspado' && style !== 'cacheado') {
    g.add(new THREE.Mesh(memoGeo(`mechas|${style}|${female}|${leve}|${marcante}`, () => capLocks(style, female, leve, marcante)), opts.lockMat ?? mat))
  }
  if (!opts.covered && (style === 'longo' || style === 'ondulado')) {
    // com manto, o cabelo longo fica por dentro dele (só aparece até os ombros)
    const len = opts.mantle ? 0.42 : 1
    g.add(hairCurtain(style, mat, len, leve))
    g.add(new THREE.Mesh(memoGeo(`mechas-cortina|${style}|${len}|${leve}`, () => curtainLocks(style, len, leve)), opts.lockMat ?? mat))
  }
  if (!opts.covered && style !== 'raspado' && style !== 'cacheado') {
    g.add(new THREE.Mesh(memoGeo(`mechas-frente|${style}|${female}|${leve}|${marcante}`, () => sweptLocks(style, female, leve, marcante)), opts.lockMat ?? mat))
  }
  if (!opts.covered && style === 'tranca') g.add(braids(mat, opts.tieMat, leve))
  if (style === 'coque') g.add(bun(female, mat, opts.covered, marcante))
  if (style === 'cacheado' && !opts.covered) g.add(curls(female, mat, leve, marcante))
  return g
}

/**
 * Mechas lisas sobre a casca: fitas largas que deitam na superfície, saindo
 * da risca central (ou do redemoinho, no curto) em direção à linha do
 * cabelo. Substituem os tubos antigos, que espetavam na silhueta.
 */
function capLocks(style: HairStyle, female: boolean, leve = false, marcante = false) {
  const r = rng(style.length * 97 + (female ? 7 : 3))
  const geos: THREE.BufferGeometry[] = []
  const back = style === 'coque'
  const long = style === 'longo' || style === 'ondulado' || style === 'tranca'
  const n = Math.round((long ? 46 : back ? 42 : 40) * (leve ? 0.55 : 1))
  const crown = new THREE.Vector3(0, 0.86, -0.5).normalize()
  const knot = new THREE.Vector3(0, 0.32, -0.95).normalize()
  const dir = new THREE.Vector3()
  let made = 0
  let guard = 0
  while (made < n && guard++ < n * 40) {
    const e = new THREE.Vector3(r() * 2 - 1, r() * 1.6 - 0.6, r() * 2 - 1)
    if (e.lengthSq() < 0.05) continue
    e.normalize()
    const sh = shellAt(e, style, 1)
    if (sh.m < 0.3 || sh.m > 0.98) continue
    let start: THREE.Vector3
    if (back) start = e.clone()
    else if (long) start = new THREE.Vector3(Math.sign(e.x || 1) * 0.06, 0.98, 0.1).normalize()
    else start = crown.clone().add(new THREE.Vector3((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12)).normalize()
    const end = back ? knot.clone() : e
    const pts: THREE.Vector3[] = []
    const steps = 9
    for (let i = 0; i <= steps; i++) {
      const k = i / steps
      dir.copy(start).lerp(end, k).normalize()
      const base = headShape(dir, female, undefined, marcante)
      const here = shellAt(dir, style, 1)
      // deitada sobre a casca: só um fio acima da superfície, sem arco
      const off = Math.max(0.1 * HEAD_H, here.t * here.m * HEAD_H) + 0.0016
      pts.push(base.clone().add(base.clone().normalize().multiplyScalar(off)))
    }
    const w = (long || back ? 0.0135 : 0.0105) * (0.8 + r() * 0.45)
    geos.push(ribbon(pts, w, w * 0.55, (pt) => pt.clone().normalize(), leve ? 7 : 10))
    made++
  }
  return mergeGeometries(geos)!
}


/**
 * Mechas frontais varridas a partir da risca central, como na referência:
 * duas massas lisas que descem pela testa em diagonal, emolduram o rosto e
 * cobrem o topo das orelhas — sem franja reta nem casca lisa de capacete.
 */
function sweptLocks(style: HairStyle, female: boolean, leve = false, marcante = false) {
  const geos: THREE.BufferGeometry[] = []
  const curto = style === 'curto'
  const ponto = (dir: THREE.Vector3, extra = 0) => {
    const base = headShape(dir.clone().normalize(), female, undefined, marcante)
    const { m, t } = shellAt(dir.clone().normalize(), style, 1)
    const off = Math.max(0.07 * HEAD_H, t * Math.max(m, 0.55) * HEAD_H) + 0.001 + extra
    return base.clone().add(base.clone().normalize().multiplyScalar(off))
  }
  const mecha = (dirs: THREE.Vector3[], w0: number, w1: number) => {
    const pts = dirs.map((d) => ponto(d))
    geos.push(ribbon(pts, w0, w1, (pt) => pt.clone().normalize(), leve ? 8 : 12))
  }
  for (const s of [-1, 1]) {
    // massa frontal: da risca, varrendo a testa em diagonal até a lateral
    const nFrente = curto ? 3 : 4
    for (let i = 0; i < nFrente; i++) {
      const f = i / Math.max(1, nFrente - 1)
      mecha([
        new THREE.Vector3(s * (0.03 + f * 0.1), 0.94 - f * 0.1, 0.34),
        new THREE.Vector3(s * (0.3 + f * 0.14), 0.8 - f * 0.08, 0.55),
        new THREE.Vector3(s * (0.62 + f * 0.12), 0.55 - f * 0.14, 0.58),
        new THREE.Vector3(s * (0.88 + f * 0.05), 0.3 - f * 0.22, 0.4),
      ], 0.021, 0.009)
    }
    // franja varrida abaixo da faixa: ponta fina apontando para a lateral
    if (!curto) {
      mecha([
        new THREE.Vector3(s * 0.02, 0.57, 0.78),
        new THREE.Vector3(s * 0.34, 0.51, 0.76),
        new THREE.Vector3(s * 0.66, 0.36, 0.64),
        new THREE.Vector3(s * 0.86, 0.14, 0.44),
      ], 0.026, 0.007)
    }
    // lateral que desce emoldurando a bochecha e cobre o topo da orelha
    const nLat = curto ? 2 : 3
    for (let i = 0; i < nLat; i++) {
      const f = i / Math.max(1, nLat - 1)
      mecha([
        new THREE.Vector3(s * (0.8 + f * 0.08), 0.42 - f * 0.1, 0.42 - f * 0.18),
        new THREE.Vector3(s * (0.96 + f * 0.03), 0.1 - f * 0.08, 0.3 - f * 0.16),
        new THREE.Vector3(s * (0.98 + f * 0.02), -0.22 - f * 0.1, 0.22 - f * 0.14),
        new THREE.Vector3(s * (0.94 + f * 0.02), curto ? -0.34 : -0.5 - f * 0.08, 0.16 - f * 0.12),
      ], 0.02, 0.006)
    }
  }
  return mergeGeometries(geos)!
}

function curtainPoint(style: HairStyle, s: number, t: number, out = new THREE.Vector3()) {
  const end = style === 'longo' ? -0.52 : -0.42
  const yEnd = end - 0.05 * (1 - s * s)
  const y = t * yEnd
  const k = smoothstep(-0.12, -0.24, y)
  const rx = THREE.MathUtils.lerp(0.175, 0.245, k)
  const rz = THREE.MathUtils.lerp(0.17, 0.2, k)
  const span = THREE.MathUtils.lerp(1.72, 1.12, smoothstep(-0.08, -0.2, y))
  const phi = Math.PI + s * span
  let r = 1 + 0.035 * Math.sin(s * 24) * t
  if (style === 'ondulado') r += 0.06 * Math.sin(y * 48 + s * 2) * smoothstep(0, -0.15, y)
  return out.set(Math.sin(phi) * rx * r, y, Math.cos(phi) * rz * r - 0.005)
}

/** Cortina de cabelo que cai sobre as costas, sem atravessar ombros e costas. */
function hairCurtain(style: HairStyle, mat: THREE.Material, len: number, leve = false) {
  const geo = memoGeo(`cortina|${style}|${len}|${leve}`, () => {
    const S = leve ? 26 : 40, T = leve ? 16 : 26
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []
    const p = new THREE.Vector3()
    for (let j = 0; j <= T; j++) {
      for (let i = 0; i <= S; i++) {
        curtainPoint(style, (i / S) * 2 - 1, (j / T) * len, p)
        pos.push(p.x, p.y, p.z)
        uv.push((i / S) * 3, 1 - j / T)
      }
    }
    for (let j = 0; j < T; j++) {
      for (let i = 0; i < S; i++) {
        const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1
        idx.push(a, c, b, b, c, d)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  })
  const m = new THREE.Mesh(geo, mat)
  m.name = 'cabelo-longo'
  return m
}

/** Mechas soltas por fora da cortina, com pontas desfiadas. */
function curtainLocks(style: HairStyle, len: number, leve = false) {
  const r = rng(77)
  const geos: THREE.BufferGeometry[] = []
  const p = new THREE.Vector3()
  for (let k = 0; k < (leve ? 30 : 55); k++) {
    const s = r() * 2 - 1.0
    const t0 = r() * 0.15
    const t1 = (0.75 + r() * 0.3) * len
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 10; i++) {
      const t = t0 + ((t1 - t0) * i) / 10
      curtainPoint(style, s + Math.sin(t * 6 + k) * 0.02, t, p)
      const out = new THREE.Vector3(p.x, 0, p.z + 0.005).normalize().multiplyScalar(0.004 + 0.003 * Math.sin(t * 9 + k))
      pts.push(p.clone().add(out))
    }
    const w = 0.0085 * (0.7 + r() * 0.6)
    geos.push(ribbon(pts, w, w * 0.4, (pt) => new THREE.Vector3(pt.x, 0, pt.z + 0.005).normalize(), leve ? 7 : 9))
  }
  return mergeGeometries(geos)!
}

/**
 * Duas tranças sobre os ombros, como na referência: três mechas entrelaçadas
 * em hélice ao redor de um eixo que desce junto ao rosto até o peito,
 * afinando até a amarração — sem as contas grandes da versão anterior.
 */
function braids(mat: THREE.Material, tieMat?: THREE.Material, leve = false) {
  const g = new THREE.Group()
  for (const side of [-1, 1]) {
    // eixo da trança: nasce atrás da orelha e cai na frente do ombro
    const axis = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.172, 0.015, -0.01),
      new THREE.Vector3(side * 0.182, -0.08, 0.05),
      new THREE.Vector3(side * 0.174, -0.165, 0.1),
      new THREE.Vector3(side * 0.162, -0.25, 0.132),
      new THREE.Vector3(side * 0.178, -0.365, 0.145),
    ])
    // núcleo para não abrir vãos entre as mechas
    const corePts = axis.getPoints(leve ? 10 : 16)
    g.add(new THREE.Mesh(taperedTube(corePts, 0.038, 0.024, leve ? 12 : 20, leve ? 7 : 10), mat))
    const turns = 2.7
    for (let strand = 0; strand < 3; strand++) {
      const pts: THREE.Vector3[] = []
      const steps = leve ? 42 : 72
      for (let i = 0; i <= steps; i++) {
        const k = i / steps
        const c = axis.getPointAt(k)
        const a = k * turns * Math.PI * 2 + (strand * Math.PI * 2) / 3 + side * 0.4
        const rr = 0.028 * (1 - 0.32 * k)
        pts.push(new THREE.Vector3(
          c.x + Math.cos(a) * rr,
          c.y + Math.sin(a) * rr * 0.34,
          c.z + Math.sin(a) * rr * 0.92,
        ))
      }
      g.add(new THREE.Mesh(taperedTube(pts, 0.026, 0.017, leve ? 42 : 72, leve ? 6 : 8), mat))
    }
    const end = axis.getPointAt(1)
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0215, 0.0075, 6, leve ? 12 : 18), tieMat ?? mat)
    tie.rotation.x = Math.PI / 2 - 0.16
    tie.position.copy(end).add(new THREE.Vector3(0, -0.008, 0.002))
    // pontinha solta abaixo da amarração, afinando
    const tuftPts = [
      end.clone().add(new THREE.Vector3(0, -0.012, 0.002)),
      end.clone().add(new THREE.Vector3(side * 0.004, -0.038, 0.006)),
      end.clone().add(new THREE.Vector3(side * 0.007, -0.062, 0.008)),
    ]
    const tuft = new THREE.Mesh(taperedTube(tuftPts, 0.016, 0.004, 8, leve ? 6 : 8), mat)
    g.add(tie, tuft)
  }
  g.name = 'trancas'
  return g
}

/**
 * Faixa de cordões trançados vinho na testa (elemento estrutural do novo
 * visual). Fica sobre o cabelo, sem esconder o estilo escolhido; quem
 * chama a omite quando há lenço, louros ou capuz equipados.
 */
export function buildHeadband(style: HairStyle, mat: THREE.Material, leve = false, female = true) {
  // Cordões trançados vinho sobre o cabelo, como na referência: a faixa
  // acompanha a curva da cabeça — mais baixa na testa e arqueada subindo
  // pelas laterais — em vez da barra horizontal reta da versão anterior.
  // Cada ponto nasce da forma da cabeça + espessura do cabelo naquele
  // lugar (shellAt), então abraça o crânio sem flutuar nas laterais.
  const S = leve ? 44 : 72
  const ponto = (a: number, dPhi: number, extra: number) => {
    // elevação do centro da faixa: testa baixa, laterais altas, nuca média
    const phi = 0.51 - 0.08 * Math.cos(a) + 0.08 * Math.sin(a) ** 2 + dPhi
    const u = new THREE.Vector3(Math.sin(a) * Math.cos(phi), Math.sin(phi), Math.cos(a) * Math.cos(phi))
    const base = headShape(u, female)
    const { m, t } = shellAt(u, style, 1)
    const minOff = style === 'raspado' ? 0.006 : 0.02
    // nas laterais os cordões assentam um pouco no cabelo (sem aba de chapéu)
    const off = Math.max(minOff, t * m * HEAD_H * (1 - 0.3 * Math.sin(a) ** 2)) + extra
    return base.add(base.clone().normalize().multiplyScalar(off))
  }
  const g = new THREE.Group()
  g.name = 'faixa-testa'
  // fundo fino sob os cordões (fecha os vãos entre eles)
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const rings: [number, number][] = [[-0.095, 0.003], [0.095, 0.003], [0.095, -0.008], [-0.095, -0.008]]
  for (let j = 0; j < rings.length; j++) {
    const [dPhi, extra] = rings[j]
    for (let i = 0; i <= S; i++) {
      const a = (i / S) * Math.PI * 2
      const p = ponto(a, dPhi, extra)
      pos.push(p.x, p.y, p.z)
      uv.push(i / S, [0, 1, 1, 0][j])
    }
  }
  for (let j = 0; j < rings.length; j++) {
    const j2 = (j + 1) % rings.length
    for (let i = 0; i < S; i++) {
      const a = j * (S + 1) + i
      const b = a + 1
      const c = j2 * (S + 1) + i
      const d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  g.add(new THREE.Mesh(geo, mat))
  // três cordões com o padrão trançado repetido ao longo do comprimento
  const cordMat = (mat as THREE.MeshStandardMaterial).clone()
  if (cordMat.map) {
    cordMat.map = cordMat.map.clone()
    cordMat.map.wrapS = cordMat.map.wrapT = THREE.RepeatWrapping
    cordMat.map.repeat.set(16, 1)
    cordMat.map.needsUpdate = true
  }
  cordMat.color.set('#e8dcdc')
  for (const dPhi of [-0.058, 0, 0.058]) {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= S; i++) pts.push(ponto((i / S) * Math.PI * 2, dPhi, 0.005))
    const cord = new THREE.Mesh(taperedTube(pts, 0.0068, 0.0068, S, leve ? 6 : 8), cordMat)
    cord.name = 'cordao-faixa'
    g.add(cord)
  }
  return g
}

function bun(female: boolean, mat: THREE.Material, covered: boolean, marcante = false) {
  const g = new THREE.Group()
  const p = headShape(new THREE.Vector3(0, 0.42, -0.9).normalize(), female, undefined, marcante)
  const b = new THREE.Mesh(new THREE.SphereGeometry(covered ? 0.052 : 0.06, 28, 20), mat)
  b.position.copy(p).add(new THREE.Vector3(0, 0.016, -0.04))
  b.scale.set(1, 0.9, 0.85)
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 24), mat)
  wrap.position.copy(b.position).add(new THREE.Vector3(0, -0.006, 0.012))
  wrap.rotation.x = 0.4
  g.add(b, wrap)
  g.name = 'coque'
  return g
}

function curls(female: boolean, mat: THREE.Material, leve = false, marcante = false) {
  const r = rng(21)
  const n = leve ? 240 : 420
  // cachos como pequenas espirais (anéis torcidos), não esferas
  const geo = new THREE.TorusGeometry(0.0088, 0.0044, 5, leve ? 9 : 13)
  geo.scale(1, 1, 1.4)
  const inst = new THREE.InstancedMesh(geo, mat, n)
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const u = new THREE.Vector3()
  let k = 0
  while (k < n) {
    u.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
    if (u.lengthSq() > 1 || u.lengthSq() < 0.01) continue
    u.normalize()
    const a = Math.abs(Math.atan2(u.x, u.z))
    if (u.y < table(HAIRLINE_SHORT, a) + 0.12) continue
    const base = headShape(u, female, undefined, marcante)
    const t = 0.34 * (0.78 + 0.45 * noise3(u.x * 6 + 3, u.y * 6, u.z * 6)) + 0.035 * smoothstep(0.2, 1, u.y)
    const p = base.clone().add(base.clone().normalize().multiplyScalar(t * HEAD_H * (0.9 + r() * 0.12)))
    q.setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3))
    const s = 0.75 + r() * 0.6
    m4.compose(p, q, new THREE.Vector3(s, s, s))
    inst.setMatrixAt(k++, m4)
  }
  inst.name = 'cachos'
  return inst
}

export function buildBeard(style: BeardStyle, female: boolean, mat: THREE.Material, leve = false, marcante = false) {
  if (style === 'nenhuma') return null
  const full = style === 'cheia'
  const geo = memoGeo(`barba|${style}|${female}|${leve}|${marcante}`, () => {
  const geo = backSeamSphere(1, leve ? 44 : 72, leve ? 32 : 52)
  const u = new THREE.Vector3()
  const base = new THREE.Vector3()
  return deform(geo, (p) => {
    u.copy(p).normalize()
    headShape(u, female, base, marcante)
    const a = Math.abs(Math.atan2(u.x, u.z))
    // borda superior suave e irregular (sem linha reta no rosto)
    const yTop = (a > 1.05 ? (full ? 0.02 : -0.08) : full ? -0.2 - 0.06 * Math.cos(a * 2.2) : -0.26) + 0.05 * (noise3(u.x * 11, u.y * 11, u.z * 11) - 0.5)
    let m = smoothstep(yTop + 0.08, yTop - 0.14, u.y) * smoothstep(1.55, 1.3, a) * smoothstep(-0.3, 0.05, u.z)
    const lips = gauss(u.x, u.y, 0, -0.43, full ? 0.15 : 0.19, full ? 0.035 : 0.07)
    m *= 1 - Math.min(1, lips * 1.6)
    let t = full ? 0.09 : 0.022
    if (full) {
      const stache = gauss(u.x, u.y, 0, -0.33, 0.2, 0.05)
      m = Math.max(m, stache * 0.95 * (1 - Math.min(1, lips * 2)))
      t += 0.06 * smoothstep(-0.55, -0.95, u.y)
      t *= 0.85 + 0.3 * noise3(u.x * 9, u.y * 9, u.z * 9)
    }
    if (m < 0.02) {
      p.copy(base).multiplyScalar(0.965)
      return
    }
    p.copy(base).add(base.clone().normalize().multiplyScalar(t * m * HEAD_H))
    if (full) p.y -= 0.018 * m * smoothstep(-0.6, -1, u.y)
  })
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'barba'
  if (!full) return mesh
  const g = new THREE.Group()
  g.add(mesh, new THREE.Mesh(memoGeo(`barba-mechas|${female}|${leve}|${marcante}`, () => beardLocks(female, leve, marcante)), mat))
  return g
}

/** Mechas da barba cheia: descem acompanhando o rosto e terminam no queixo. */
function beardLocks(female: boolean, leve = false, marcante = false) {
  const r = rng(55)
  const geos: THREE.BufferGeometry[] = []
  const u = new THREE.Vector3()
  let k = 0
  let guard = 0
  while (k < (leve ? 45 : 85) && guard++ < 6000) {
    u.set(r() * 1.7 - 0.85, -0.25 - r() * 0.7, 1).normalize()
    if (Math.abs(u.x) < 0.16 && u.y > -0.5 && u.y < -0.36) continue
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 6; i++) {
      const d = u.clone().add(new THREE.Vector3(-u.x * 0.06 * i, -0.06 * i, 0)).normalize()
      const base = headShape(d, female, undefined, marcante)
      const t = (0.10 + 0.035 * smoothstep(-0.55, -0.95, d.y)) * HEAD_H
      const pt = base.clone().add(base.clone().normalize().multiplyScalar(t))
      pt.y -= 0.004 * i * smoothstep(-0.6, -1, d.y)
      pts.push(pt)
    }
    geos.push(ribbon(pts, 0.006, 0.0025, (pt) => pt.clone().normalize(), leve ? 6 : 8))
    k++
  }
  return mergeGeometries(geos)!
}
