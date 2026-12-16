import * as THREE from 'three'
import type { BeltItem, FootwearItem, MantleItem } from '../data/character/items'
import { deform, gauss, lerp, memoGeo, rng, smoothstep, table, taperedTube } from './math'

/*
 * VESTIMENTAS (novo visual procedural)
 * Corpo pequeno e túnica longa com caimento em A, como na referência: barra
 * larga com bordado dourado, bordado central, colete curto aberto sobre a
 * túnica e mangas largas de três quartos. Coordenadas internas do rig, com
 * os pés em y = 0 e o topo da túnica em y ≈ 0,97 (a raiz é escalada no rig).
 */

export const TUNIC_X = 1.1
export const TUNIC_Z = 0.78

const PROFILE_M: [number, number][] = [[0.17, 0.232], [0.26, 0.218], [0.4, 0.196], [0.55, 0.174], [0.66, 0.154], [0.72, 0.148], [0.8, 0.154], [0.87, 0.152], [0.91, 0.136], [0.945, 0.11], [0.97, 0.078], [0.985, 0.062]]
const PROFILE_F: [number, number][] = [[0.17, 0.24], [0.26, 0.226], [0.4, 0.202], [0.55, 0.18], [0.66, 0.156], [0.72, 0.146], [0.8, 0.15], [0.87, 0.147], [0.91, 0.131], [0.94, 0.104], [0.965, 0.074], [0.98, 0.06]]

/** Raio da túnica (antes da escala elíptica) na altura y. */
export function tunicRadius(y: number, female: boolean) {
  return table(female ? PROFILE_F : PROFILE_M, y)
}

export function buildTunic(female: boolean, short: boolean, mat: THREE.Material, leve = false) {
  const m = new THREE.Mesh(memoGeo(`tunica|${female}|${short}|${leve}`, () => tunicGeometry(female, short, leve)), mat)
  m.name = 'tunica'
  return m
}

function tunicGeometry(female: boolean, short: boolean, leve = false) {
  const prof = (female ? PROFILE_F : PROFILE_M).filter(([y]) => !short || y >= 0.36)
  if (short) prof.unshift([0.34, tunicRadius(0.4, female) + 0.012])
  const hem = prof[0][0]
  const steps = leve ? 34 : 54
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const y = lerp(hem, female ? 0.98 : 0.985, i / steps)
    pts.push(new THREE.Vector2(tunicRadius(y, female), y))
  }
  const geo = new THREE.LatheGeometry(pts, leve ? 44 : 72, Math.PI)
  deform(geo, (p) => {
    const phi = Math.atan2(p.x, p.z)
    const r0 = Math.hypot(p.x, p.z)
    let r = r0
    const below = smoothstep(0.68, hem, p.y)
    r += 0.0085 * below * Math.sin(phi * 9 + 0.7) + 0.0035 * below * Math.sin(phi * 17 + 2.1) + 0.0025 * below * Math.sin(phi * 5 - 1.2)
    r += 0.003 * gauss(p.y, 0, 0.7, 0, 0.03, 1) * Math.sin(phi * 18)
    // barra levemente irregular
    const yy = p.y + (p.y < hem + 0.01 ? 0.012 * Math.sin(phi * 5) : 0)
    let z = Math.cos(phi) * r * TUNIC_Z
    if (female && z > 0) z += 0.016 * gauss(p.y, Math.abs(Math.sin(phi)), 0.82, 0.38, 0.05, 0.3)
    p.set(Math.sin(phi) * r * TUNIC_X, yy, z)
  })
  // sombra nas reentrâncias das dobras e sob o cinto (oclusão ambiente simples)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const col: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const phi = Math.atan2(x / TUNIC_X, z / TUNIC_Z)
    const below = smoothstep(0.68, hem, y)
    const fold = 0.0085 * below * Math.sin(phi * 9 + 0.7) + 0.0035 * below * Math.sin(phi * 17 + 2.1)
    let c = 1 - 0.26 * Math.max(0, Math.min(1, -fold / 0.013))
    c -= 0.16 * gauss(y, 0, 0.66, 0, 0.025, 1)
    c -= 0.1 * smoothstep(hem + 0.06, hem, y)
    col.push(c, c, c)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return geo
}

/** Gola enrolada no decote da túnica, com abertura em V bordada na frente. */
export function buildCollar(female: boolean, mat: THREE.Material, trimMat?: THREE.Material) {
  const g = new THREE.Group()
  const top = female ? 0.98 : 0.985
  const r = tunicRadius(top, female)
  const geo = new THREE.TorusGeometry(1, 0.13, 8, 40)
  geo.rotateX(Math.PI / 2)
  geo.scale(r * TUNIC_X, 0.05, r * TUNIC_Z)
  geo.translate(0, top - 0.004, 0)
  const m = new THREE.Mesh(geo, mat)
  m.name = 'gola'
  g.add(m)
  if (trimMat) {
    // fio dourado ao redor da gola e descendo em V pelo peito
    const ringPts: THREE.Vector3[] = []
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2
      ringPts.push(new THREE.Vector3(Math.sin(a) * (r * TUNIC_X + 0.004), top - 0.012, Math.cos(a) * (r * TUNIC_Z + 0.004)))
    }
    const ring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts, true), 48, 0.0022, 5, true), trimMat)
    g.add(ring)
    for (const side of [-1, 1]) {
      const pts = [tunicPoint(side * 0.55, 0.962, female, 0.004), tunicPoint(side * 0.34, 0.9, female, 0.004), tunicPoint(side * 0.15, 0.845, female, 0.004), tunicPoint(0, 0.815, female, 0.004)]
      g.add(new THREE.Mesh(taperedTube(pts, 0.0024, 0.0018, 14, 5), trimMat))
    }
  }
  return g
}

/** Garante atributo de cor (branco) para materiais com cores por vértice. */
function ensureColor(o: THREE.Object3D) {
  o.traverse((c) => {
    const g = (c as THREE.Mesh).geometry as THREE.BufferGeometry | undefined
    if (g && !g.getAttribute('color')) {
      const n = g.attributes.position.count
      g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3))
    }
  })
}

/** Manga larga de três quartos (referência): boca ampla com bordado dourado no punho. */
export function buildSleeves(mat: THREE.Material, trimMat?: THREE.Material, leve = false) {
  const seg = leve ? 20 : 32
  const upperPts = [[0.088, -0.2], [0.078, -0.13], [0.066, -0.05], [0.057, 0.0], [0.028, 0.035]].map(([r, y]) => new THREE.Vector2(r, y))
  const upper = new THREE.LatheGeometry(upperPts, seg, Math.PI)
  deform(upper, (p) => {
    const phi = Math.atan2(p.x, p.z)
    const k = 1 + 0.07 * Math.sin(phi * 6 + p.y * 22) * smoothstep(0, -0.2, p.y)
    p.x *= k
    p.z *= k
  })
  const lowerPts = [[0.078, -0.1], [0.071, -0.06], [0.063, -0.01], [0.058, 0.045]].map(([r, y]) => new THREE.Vector2(r, y))
  const lower = new THREE.LatheGeometry(lowerPts, seg, Math.PI)
  deform(lower, (p) => {
    const phi = Math.atan2(p.x, p.z)
    const k = 1 + 0.06 * Math.sin(phi * 7) * smoothstep(0, -0.1, p.y)
    p.x *= k
    p.z *= k
  })
  // punho bordado: banda larga de tecido com fio dourado nas bordas
  const cuffBand = trimMat ? new THREE.LatheGeometry([[0.085, -0.102], [0.083, -0.082], [0.079, -0.062]].map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI) : null
  const cuff = trimMat ? new THREE.TorusGeometry(0.084, 0.0032, 6, seg) : null
  if (cuff) {
    cuff.rotateX(Math.PI / 2)
    cuff.translate(0, -0.1, 0)
  }
  return {
    upper: () => new THREE.Mesh(upper, mat),
    lower: () => {
      const g = new THREE.Group()
      g.add(new THREE.Mesh(lower, mat))
      if (cuffBand && trimMat) g.add(new THREE.Mesh(cuffBand, mat))
      if (cuff && trimMat) g.add(new THREE.Mesh(cuff, trimMat))
      return g
    },
  }
}

/** Ponto da superfície frontal da túnica (phi = 0 é a frente, +Z). */
function tunicPoint(phi: number, y: number, female: boolean, off = 0.006) {
  const r = tunicRadius(y, female)
  return new THREE.Vector3(Math.sin(phi) * (r * TUNIC_X + off), y, Math.cos(phi) * (r * TUNIC_Z + off))
}

/**
 * Bordado dourado central da túnica (elemento estrutural do novo visual):
 * ramo vertical com folhas na saia e motivo em V no peito, como na referência.
 */
export function buildEmbroidery(female: boolean, mat: THREE.Material, leve = false) {
  const g = new THREE.Group()
  g.name = 'bordado'
  // videira central delicada: caule fino ondulado, folhas pequenas em pares
  // e baguinhas, crescendo da barra até a cintura, como na referência
  const stem: THREE.Vector3[] = []
  for (let i = 0; i <= 14; i++) {
    const y = lerp(0.2, 0.62, i / 14)
    stem.push(tunicPoint(Math.sin(i * 1.15) * 0.035, y, female, 0.005))
  }
  g.add(new THREE.Mesh(taperedTube(stem, 0.0034, 0.002, leve ? 18 : 30, 5), mat))
  const leafGeo = new THREE.SphereGeometry(1, leve ? 8 : 12, leve ? 6 : 8)
  leafGeo.scale(0.0085, 0.02, 0.0032)
  const rows = leve ? 6 : 8
  for (let i = 0; i < rows; i++) {
    const y = 0.235 + i * 0.05
    const k = 1 - i / (rows + 2.5)
    for (const side of [-1, 1]) {
      // ramo curto saindo do caule até a folha
      const branch = [tunicPoint(0, y - 0.012, female, 0.005), tunicPoint(side * 0.1 * k, y + 0.004, female, 0.005), tunicPoint(side * 0.17 * k, y + 0.02, female, 0.004)]
      g.add(new THREE.Mesh(taperedTube(branch, 0.0016, 0.001, 8, 4), mat))
      const leaf = new THREE.Mesh(leafGeo, mat)
      leaf.position.copy(tunicPoint(side * 0.19 * k, y + 0.028, female, 0.004))
      leaf.rotation.set(-0.12, side * 0.28, side * -0.8)
      leaf.scale.setScalar(0.72 + 0.46 * k)
      g.add(leaf)
      const leaf2 = new THREE.Mesh(leafGeo, mat)
      leaf2.position.copy(tunicPoint(side * 0.11 * k, y + 0.038, female, 0.004))
      leaf2.rotation.set(-0.12, side * 0.2, side * -0.45)
      leaf2.scale.setScalar(0.6 + 0.4 * k)
      g.add(leaf2)
    }
    const dot = new THREE.Mesh(leafGeo, mat)
    dot.position.copy(tunicPoint(0, y + 0.026, female, 0.004))
    dot.scale.setScalar(0.34)
    g.add(dot)
  }
  // motivo em V no peito, descendo da gola (fio duplo fino com folhinhas)
  for (const side of [-1, 1]) {
    const pts = [tunicPoint(side * 0.4, 0.95, female, 0.005), tunicPoint(side * 0.28, 0.885, female, 0.005), tunicPoint(side * 0.13, 0.825, female, 0.005), tunicPoint(0, 0.79, female, 0.005)]
    g.add(new THREE.Mesh(taperedTube(pts, 0.0022, 0.0016, leve ? 10 : 18, 5), mat))
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(leafGeo, mat)
      leaf.position.copy(tunicPoint(side * (0.33 - i * 0.1), 0.922 - i * 0.05, female, 0.004))
      leaf.rotation.set(-0.1, side * 0.3, side * -0.65)
      leaf.scale.setScalar(0.42)
      g.add(leaf)
    }
  }
  return g
}

/**
 * Colete curto aberto sobre a túnica (elemento estrutural do novo visual):
 * painéis frontais retos com acabamento dourado, costas e ombros, terminando
 * na cintura. Some quando há manto equipado (o manto é a peça externa).
 */
export function buildVest(female: boolean, mat: THREE.Material, trimMat: THREE.Material, leve = false) {
  const g = new THREE.Group()
  g.name = 'colete'
  const S = leve ? 36 : 56
  const T = leve ? 10 : 16
  const abertura = 0.36 // meia-abertura frontal (rad): painéis largos sobre o peito
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= T; j++) {
    const t = j / T
    for (let i = 0; i <= S; i++) {
      const phi = abertura + (i / S) * (Math.PI * 2 - abertura * 2)
      const frente = Math.min(1, Math.abs(Math.sin(phi)) + 0.25)
      const topo = lerp(0.915, 0.958, frente)
      const y = lerp(topo, 0.675, t)
      const p = tunicPoint(phi, Math.min(y, 0.95), female, 0.023 + 0.012 * t)
      p.y = y
      pos.push(p.x, p.y, p.z)
      uv.push(i / S, 1 - t)
    }
  }
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < S; i++) {
      const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  }
  const geo = memoGeo(`colete|${female}|${leve}`, () => {
    const g2 = new THREE.BufferGeometry()
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g2.setIndex(idx)
    g2.computeVertexNormals()
    return g2
  })
  const corpo = new THREE.Mesh(geo, mat)
  g.add(corpo)
  // acabamento dourado nas bordas frontais e na barra do colete
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 8; i++) {
      const y = lerp(0.9, 0.68, i / 8)
      pts.push(tunicPoint(side * abertura, Math.min(y, 0.95), female, 0.027))
    }
    pts.forEach((p, i) => (p.y = lerp(0.905, 0.68, i / 8)))
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), leve ? 10 : 16, 0.0052, 5), trimMat))
    // segunda linha de pesponto dourado, paralela à borda
    const pts2: THREE.Vector3[] = []
    for (let i = 0; i <= 8; i++) {
      const y = lerp(0.9, 0.685, i / 8)
      const p = tunicPoint(side * (abertura + 0.09), Math.min(y, 0.95), female, 0.027)
      p.y = y
      pts2.push(p)
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), leve ? 10 : 16, 0.0024, 4), trimMat))
  }
  const barra: THREE.Vector3[] = []
  for (let i = 0; i <= 24; i++) {
    const phi = abertura + (i / 24) * (Math.PI * 2 - abertura * 2)
    const p = tunicPoint(phi, 0.68, female, 0.036)
    p.y = 0.675
    barra.push(p)
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(barra), leve ? 28 : 44, 0.0052, 5), trimMat))
  return g
}

export function buildMantle(item: MantleItem, female: boolean, outer: THREE.Material, inner: THREE.Material, leve = false) {
  const g = new THREE.Group()
  g.name = 'manto'
  const hem = item.style === 'xale' ? 0.6 : item.style === 'longo' ? 0.13 : item.style === 'capuz' ? 0.28 : 0.24
  const top = female ? 0.955 : 0.965
  const S = leve ? 38 : 56, T = leve ? 26 : 42
  const pos: number[] = []
  const uv: number[] = []
  const col: number[] = []
  const idx: number[] = []
  const r = rng(31)
  const phase = r() * 6
  for (let j = 0; j <= T; j++) {
    const t = j / T
    const y = lerp(top, hem, t)
    const k = smoothstep(top, 0.88, y)
    const down = smoothstep(0.88, hem, y)
    const rx = lerp(0.085, female ? 0.205 : 0.215, k) + 0.055 * down
    const rz = lerp(0.075, 0.165, k) + 0.045 * down
    const span = item.style === 'xale' ? lerp(2.45, 2.1, smoothstep(0.9, hem, y)) : lerp(2.05, 1.86, smoothstep(0.93, 0.72, y))
    for (let i = 0; i <= S; i++) {
      const s = (i / S) * 2 - 1
      const phi = Math.PI + s * span
      let rr = 1 + (0.06 * Math.sin(phi * 8 + phase) + 0.025 * Math.sin(phi * 15 + phase * 2)) * smoothstep(0.85, hem, y)
      rr += 0.03 * smoothstep(0.85, 1, Math.abs(s)) * down
      const yy = y - (j === T ? 0.01 * Math.sin(phi * 6) : 0)
      pos.push(Math.sin(phi) * rx * rr, yy, Math.cos(phi) * rz * rr - 0.01)
      uv.push(i / S, 1 - t)
      const fold = (0.06 * Math.sin(phi * 8 + phase) + 0.025 * Math.sin(phi * 15 + phase * 2)) * smoothstep(0.85, hem, y)
      const c = 1 - 0.38 * Math.max(0, Math.min(1, -fold / 0.06))
      col.push(c, c, c)
    }
  }
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < S; i++) {
      const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  }
  const geo = memoGeo(`manto|${item.style}|${female}|${leve}`, () => {
    const g2 = new THREE.BufferGeometry()
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g2.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g2.setIndex(idx)
    g2.computeVertexNormals()
    return g2
  })
  const out = new THREE.Mesh(geo, outer)
  const inn = new THREE.Mesh(geo, inner)
  g.add(out, inn)

  if (item.style === 'capuz') {
    // capuz abaixado, formando uma gola nas costas
    const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.038, 12, 36, 3.7), outer)
    deform(cowl.geometry, (p) => {
      const a = Math.atan2(p.y, p.x)
      p.multiplyScalar(1 + 0.08 * Math.sin(a * 9))
    })
    cowl.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 1.85 - Math.PI)
    cowl.scale.set(1.15, 1, 0.95)
    cowl.position.set(0, 0.93, -0.025)
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 20, 1, true), outer)
    tip.scale.set(1, 1, 0.35)
    tip.rotation.x = Math.PI
    tip.position.set(0, 0.82, -0.16)
    g.add(cowl, tip)
  }
  if (item.style === 'xale') {
    // franja na barra
    const geoF = new THREE.CylinderGeometry(0.0015, 0.0015, 0.035, 4)
    const n = 60
    const fr = new THREE.InstancedMesh(geoF, outer, n)
    const m4 = new THREE.Matrix4()
    const rx = 0.215 + 0.055, rz = 0.165 + 0.045
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1)) * 2 - 1
      const phi = Math.PI + s * 2.1
      m4.makeTranslation(Math.sin(phi) * rx * 1.02, hem - 0.018, Math.cos(phi) * rz * 1.02 - 0.01)
      fr.setMatrixAt(i, m4)
    }
    g.add(fr)
  }
  ensureColor(g)
  return g
}

/** Cinto na cintura da túnica. */
export function buildBelt(item: BeltItem, female: boolean, mat: THREE.Material, metal: THREE.Material, leve = false) {
  const g = new THREE.Group()
  g.name = 'cinto'
  const y = 0.685
  const r = tunicRadius(y, female)
  const rx = r * TUNIC_X + 0.006
  const rz = r * TUNIC_Z + 0.006
  if (item.style === 'corda') {
    for (const off of [0, Math.PI]) {
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2
        const tw = a * 14 + off
        pts.push(new THREE.Vector3(Math.sin(a) * (rx + 0.003 * Math.cos(tw)), y + 0.004 * Math.sin(tw), Math.cos(a) * (rz + 0.003 * Math.cos(tw))))
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), leve ? 120 : 200, 0.005, 6, true), mat))
    }
    for (const dx of [0.03, 0.05]) {
      const end = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.11, 3, 8), mat)
      end.position.set(dx, y - 0.065, rz + 0.008)
      end.rotation.z = (dx - 0.04) * 3
      g.add(end)
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.035, 10), mat)
      tassel.position.set(dx + (dx - 0.04) * 0.5, y - 0.135, rz + 0.01)
      g.add(tassel)
    }
    return g
  }
  const h = item.style === 'faixa' ? 0.05 : 0.03
  const band = new THREE.CylinderGeometry(1, 1, h, leve ? 36 : 56, 4, true)
  deform(band, (p) => {
    const a = Math.atan2(p.x, p.z)
    const wr = item.style === 'faixa' ? 1 + 0.03 * Math.sin(p.y * 160 + a * 2) : 1
    p.set(p.x * rx * wr, p.y + y, p.z * rz * wr)
  })
  g.add(new THREE.Mesh(band, mat))
  if (item.style === 'faixa') {
    for (const [dx, len, rot] of [[0.055, 0.17, 0.12], [0.078, 0.145, 0.22]] as const) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.006, 2, 8, 1), mat)
      deform(tail.geometry, (p) => { p.z += 0.006 * Math.sin(p.y * 40) })
      tail.position.set(dx, y - len / 2 - 0.02, rz + 0.012)
      tail.rotation.z = rot
      g.add(tail)
    }
  } else {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), mat)
    knot.position.set(0.045, y, rz + 0.008)
    g.add(knot)
    for (const [dx, rot] of [[0.04, 0.15], [0.055, -0.1]] as const) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.1, 0.004), mat)
      tail.position.set(dx, y - 0.055, rz + 0.01)
      tail.rotation.z = rot
      g.add(tail)
    }
    if (item.buckle) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.008), metal)
      b.position.set(0, y, rz + 0.008)
      g.add(b)
    }
  }
  return g
}

/** Calçado sobre o pé (espaço do tornozelo). */
export function buildFootwear(item: FootwearItem, mat: THREE.Material, female: boolean, leve = false, metal?: THREE.Material) {
  const k = (female ? 0.96 : 1.04) * 1.04
  const g = new THREE.Group()
  const shape = new THREE.Shape()
  const outline: [number, number][] = [[0, -0.06], [0.034, -0.05], [0.04, 0.02], [0.05, 0.12], [0.046, 0.175], [0.02, 0.2], [-0.012, 0.198], [-0.038, 0.17], [-0.042, 0.11], [-0.034, 0.02], [-0.032, -0.05]]
  outline.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x * k, z * k) : shape.lineTo(x * k, z * k)))
  shape.closePath()
  const sole = new THREE.ExtrudeGeometry(shape, { depth: 0.021, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: leve ? 4 : 6 })
  sole.rotateX(Math.PI / 2)
  sole.translate(0, -0.066, 0)
  g.add(new THREE.Mesh(sole, mat))
  const strap = (pts: THREE.Vector3[], r = 0.0038, closed = false) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), 40, r, 6, closed), mat))
  const arc = (z: number, w: number, top: number) => strap([new THREE.Vector3(-w, -0.066, z), new THREE.Vector3(-w * 0.8, top - 0.012, z), new THREE.Vector3(0, top, z), new THREE.Vector3(w * 0.8, top - 0.012, z), new THREE.Vector3(w, -0.066, z)].map((v) => v.multiplyScalar(1)))
  if (item.style === 'botas') {
    const shaft = new THREE.LatheGeometry([[0.046, -0.07], [0.048, -0.02], [0.044, 0.05], [0.048, 0.12], [0.054, 0.165], [0.057, 0.19]].map(([r, y]) => new THREE.Vector2(r * k, y)), leve ? 18 : 28, Math.PI)
    deform(shaft, (p) => {
      const b = 1 + 0.05 * Math.sin(p.y * 160)
      p.x *= b
      p.z = p.z * b * 0.95 + 0.004
    })
    g.add(new THREE.Mesh(shaft, mat))
    const vamp = new THREE.SphereGeometry(1, leve ? 18 : 28, leve ? 12 : 16)
    deform(vamp, (p) => {
      // bico longo e arredondado, achatado embaixo, subindo para o tornozelo
      const toe = smoothstep(0.1, 1, p.z)
      p.set(p.x * 0.05 * k * (1 - 0.3 * toe), Math.max(p.y * 0.042, -0.026) - 0.04 + 0.014 * smoothstep(0, -1, p.z), p.z * 0.148 * k + 0.075)
    })
    g.add(new THREE.Mesh(vamp, mat))
    // costura transversal do bico (separa biqueira e peito do pé, como na referência)
    const seamPts: THREE.Vector3[] = []
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10 - 0.5) * 2.2
      seamPts.push(new THREE.Vector3(Math.sin(a) * 0.046 * k, -0.018 + Math.cos(a) * 0.026, 0.128 * k + Math.abs(Math.sin(a)) * 0.012))
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts), leve ? 12 : 20, 0.0032, 5), mat))
    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.058 * k, 0.018, 0.046 * k), mat)
    heel.position.set(0, -0.075, -0.028 * k)
    g.add(heel)
    // cano dobrado, tira e fivela, como as botas da referência
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.057 * k, 0.0155, 8, leve ? 18 : 28), mat)
    cuff.rotation.x = Math.PI / 2
    cuff.scale.set(1, 0.95, 1)
    cuff.position.set(0, 0.185, 0.004)
    g.add(cuff)
    const strapB = new THREE.Mesh(new THREE.TorusGeometry(0.053 * k, 0.0085, 6, leve ? 18 : 28), mat)
    strapB.rotation.x = Math.PI / 2
    strapB.scale.set(1, 0.95, 1)
    strapB.position.set(0, 0.145, 0.004)
    g.add(strapB)
    if (metal) {
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.008), metal)
      buckle.position.set(0, 0.145, 0.06 * k)
      g.add(buckle)
    }
    return g
  }
  arc(0.13 * k, 0.046 * k, -0.026)
  arc(0.06 * k, 0.042 * k, -0.018)
  strap(Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    return new THREE.Vector3(Math.sin(a) * 0.04 * k, -0.012 + 0.004 * Math.cos(a), Math.cos(a) * 0.038 * k + 0.004)
  }), 0.004, true)
  strap([new THREE.Vector3(0, -0.066, -0.055 * k), new THREE.Vector3(0, -0.04, -0.045 * k), new THREE.Vector3(0, -0.014, -0.036 * k)])
  if (item.style === 'tiras') {
    strap(Array.from({ length: 60 }, (_, i) => {
      const a = (i / 59) * Math.PI * 5
      const y = -0.01 + (i / 59) * 0.12
      const rr = 0.041 + (i / 59) * 0.008
      return new THREE.Vector3(Math.sin(a) * rr * k, y, Math.cos(a) * rr * k)
    }), 0.0035)
  }
  return g
}
