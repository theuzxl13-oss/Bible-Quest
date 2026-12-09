import * as THREE from 'three'
import { backSeamSphere, deform, gauss, memoGeo, smoothstep } from './math'

/*
 * ANATOMIA DO PERSONAGEM (novo visual procedural)
 * Proporções estilizadas da referência: cabeça grande (cerca de um terço da
 * altura visual), rosto redondo de bochechas cheias, olhos grandes e vivos,
 * nariz pequeno e boca sorridente, sobre um corpo pequeno. A cabeça é uma
 * esfera esculpida por funções (saliências gaussianas suaves); cabelo, barba
 * e lenço reutilizam a mesma forma. Unidades internas do rig (a raiz é
 * escalada em rig.ts). O personagem olha para +Z.
 */

/** Meia altura da cabeça (do centro ao queixo), em unidades internas do rig. */
export const HEAD_H = 0.235

/** Forma da cabeça a partir de uma direção da esfera unitária. */
export function headShape(u: THREE.Vector3, female: boolean, out = new THREE.Vector3(), marcante = false) {
  const { x, y, z } = u
  // crânio largo e redondo; queixo curto e suave (sem mandíbula adulta)
  let X = x * 0.79
  const Y = y * 0.98
  let Z = z * 0.82
  const jaw = smoothstep(0.05, -0.95, y)
  X *= 1 - (marcante ? 0.16 : female ? 0.24 : 0.2) * jaw
  if (z > 0) Z += 0.03 * jaw * smoothstep(0.3, 1, z)
  // bochechas cheias e redondas, o traço principal do rosto da referência
  X *= 1 + 0.09 * gauss(x, y, 0, -0.32, 2, 0.38)
  if (z < 0) Z *= 1 - 0.3 * smoothstep(-0.15, -0.95, y)
  if (z < 0 && y > -0.1) Z *= 1.05
  const f = smoothstep(0.35, 0.8, z)
  if (f > 0) {
    let d = 0
    // órbitas rasas e largas para os olhos grandes
    d -= 0.035 * (gauss(x, y, 0.32, -0.04, 0.24, 0.19) + gauss(x, y, -0.32, -0.04, 0.24, 0.19))
    // arco da sobrancelha bem suave
    d += (marcante ? 0.03 : 0.012) * (gauss(x, y, 0.32, 0.27, 0.22, 0.07) + gauss(x, y, -0.32, 0.27, 0.22, 0.07))
    // nariz pequeno: ponte curta e ponta redondinha
    d += 0.045 * gauss(x, y, 0, -0.08, 0.055, 0.13)
    d += 0.075 * gauss(x, y, 0, -0.2, 0.075, 0.06)
    d += 0.028 * (gauss(x, y, 0.08, -0.22, 0.045, 0.04) + gauss(x, y, -0.08, -0.22, 0.045, 0.04))
    // maçãs do rosto salientes
    d += 0.055 * (gauss(x, y, 0.48, -0.16, 0.18, 0.14) + gauss(x, y, -0.48, -0.16, 0.18, 0.14))
    // lábios e queixo curto
    d += 0.032 * gauss(x, y, 0, -0.37, 0.16, 0.035)
    d += (female ? 0.042 : 0.036) * gauss(x, y, 0, -0.45, 0.14, 0.04)
    d -= 0.016 * gauss(x, y, 0, -0.415, 0.16, 0.014)
    d += (marcante ? 0.045 : 0.028) * gauss(x, y, 0, -0.78, 0.24, 0.14)
    Z += d * f
  }
  return out.set(X, Y, Z).multiplyScalar(HEAD_H)
}

/** Ponto da superfície da cabeça para coordenadas (x, y) da frente da esfera unitária. */
export function facePoint(x: number, y: number, female: boolean, marcante = false) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
  return headShape(new THREE.Vector3(x, y, z), female, undefined, marcante)
}

export function buildHeadMesh(female: boolean, skin: THREE.Material, leve = false, marcante = false) {
  const geo = memoGeo(`cabeca|${female}|${leve}|${marcante}`, () => {
    const g = backSeamSphere(1, leve ? 44 : 72, leve ? 32 : 52)
    const u = new THREE.Vector3()
    return deform(g, (p) => {
      u.copy(p).normalize()
      headShape(u, female, p, marcante)
    })
  })
  const m = new THREE.Mesh(geo, skin)
  m.name = 'cabeca'
  return m
}

export interface FaceParts {
  group: THREE.Group
  lids: THREE.Object3D[]
  brows: THREE.Object3D[]
  mouths: { neutral: THREE.Object3D; smile: THREE.Object3D; open: THREE.Object3D }
}

export function buildFace(
  female: boolean,
  mats: { skin: THREE.Material; eye: THREE.Material; brow: THREE.Material; lash: THREE.Material; mouth: THREE.Material; teeth: THREE.Material; lip: THREE.Material; crease: THREE.Material; blush?: THREE.Material },
  browWeight: number,
  leve = false,
  marcante = false,
): FaceParts {
  const group = new THREE.Group()
  const lids: THREE.Object3D[] = []
  const brows: THREE.Object3D[] = []
  // olhos grandes e vivos, como na referência (íris escura com brilho na textura)
  const eyeR = 0.04
  const seg = leve ? 20 : 32
  for (const s of [-1, 1]) {
    const p = facePoint(0.32 * s, -0.04, female, marcante)
    const eyeGroup = new THREE.Group()
    eyeGroup.position.set(p.x, p.y, p.z - 0.004)
    eyeGroup.rotation.y = s * 0.14
    const ball = new THREE.Mesh(backSeamSphere(eyeR, seg, Math.round(seg * 0.7)), mats.eye)
    ball.scale.set(0.95, 1.12, 0.68)
    eyeGroup.add(ball)
    // pálpebra superior (gira para piscar) com linha grossa de cílios
    const lidPivot = new THREE.Group()
    const lid = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.06, seg, leve ? 8 : 12, 0, Math.PI * 2, 0, 0.95), mats.skin)
    lid.scale.copy(ball.scale)
    lidPivot.add(lid)
    const lashR = eyeR * 1.06 * Math.sin(0.95)
    const lash = new THREE.Mesh(new THREE.TorusGeometry(lashR, female ? 0.0038 : 0.0029, 5, leve ? 18 : 28, Math.PI), mats.lash)
    lash.rotation.x = Math.PI / 2
    lash.scale.set(0.95, 0.68, 1)
    lash.position.y = eyeR * 1.06 * Math.cos(0.95) * 1.12
    lidPivot.add(lash)
    // cílios individuais no canto externo/superior (mais longos no feminino)
    const nLash = leve ? 4 : 6
    for (let i = 0; i < nLash; i++) {
      const a = (i / (nLash - 1) - 0.5) * 1.5
      const cilio = new THREE.Mesh(new THREE.ConeGeometry(0.0022, female ? 0.018 : 0.012, 5), mats.lash)
      cilio.position.set(Math.sin(a) * lashR * 0.95 + s * 0.005, lash.position.y + Math.cos(a) * 0.005, Math.cos(a) * lashR * 0.55)
      cilio.rotation.set(-0.7, 0, -Math.sin(a) * 0.9 - s * 0.25)
      lidPivot.add(cilio)
    }
    lidPivot.rotation.x = 0.04
    lidPivot.userData.open = 0.04
    eyeGroup.add(lidPivot)
    lids.push(lidPivot)
    const lower = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.04, seg, 8, 0, Math.PI * 2, Math.PI - 0.62, 0.62), mats.skin)
    lower.scale.copy(ball.scale)
    lower.rotation.x = -0.16
    eyeGroup.add(lower)
    group.add(eyeGroup)

    // sobrancelha suave e arqueada: um traço macio sobre a órbita
    const pts = [0.13, 0.24, 0.36, 0.48, 0.56].map((x, i) => {
      const y = [0.245, 0.29, 0.31, 0.29, 0.24][i]
      const q = facePoint(x * s, y, female, marcante)
      q.z += 0.006
      return q
    })
    const browGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), leve ? 12 : 20, browWeight, 6, false)
    const brow = new THREE.Mesh(browGeo, mats.brow)
    brows.push(brow)
    group.add(brow)

    // bochecha rosada com volume leve (além do rubor pintado na textura da pele)
    if (mats.blush) {
      const bp = facePoint(0.5 * s, -0.24, female, marcante)
      const blush = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 12 : 18, leve ? 8 : 12), mats.blush)
      blush.scale.set(0.04, 0.022, 0.01)
      blush.position.set(bp.x, bp.y, bp.z - 0.002)
      blush.rotation.y = s * 0.55
      group.add(blush)
    }
  }

  // lábios macios, proporcionais ao rosto novo
  const lip = (y: number, w: number, h: number, d: number, upper: boolean) => {
    const geo = new THREE.SphereGeometry(1, leve ? 18 : 28, leve ? 8 : 12)
    deform(geo, (p) => {
      const ax = Math.abs(p.x)
      p.y *= 1 - 0.55 * ax * ax
      if (upper && p.y > 0) p.y *= 1 + 0.3 * gauss(p.x, 0, 0.32, 0, 0.18, 1) + 0.3 * gauss(p.x, 0, -0.32, 0, 0.18, 1) - 0.2 * gauss(p.x, 0, 0, 0, 0.12, 1)
      p.z *= 1 - 0.4 * ax * ax
      p.set(p.x * w, p.y * h, p.z * d)
    })
    const m = new THREE.Mesh(geo, mats.lip)
    const at = facePoint(0, y, female, marcante)
    m.position.set(at.x, at.y, at.z - d * 0.5)
    return m
  }
  group.add(lip(-0.382, female ? 0.03 : 0.028, female ? 0.006 : 0.005, 0.007, true))
  group.add(lip(-0.442, female ? 0.027 : 0.025, female ? 0.0075 : 0.0062, 0.0075, false))

  // boca: três expressões (sorriso suave, sorriso aberto, alegria/surpresa)
  const line = (lift: number, w = 0.17) => {
    const pts = [-1, -0.55, 0, 0.55, 1].map((k) => {
      const x = k * w
      const y = -0.415 + lift * k * k
      const q = facePoint(x, y, female, marcante)
      q.z += 0.002
      return q
    })
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), leve ? 10 : 16, 0.0016, 5, false), mats.mouth)
  }
  const neutral = line(0.022)
  const smile = line(0.055, 0.19)
  const open = new THREE.Group()
  const mp = facePoint(0, -0.43, female, marcante)
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.02, leve ? 14 : 20, leve ? 8 : 12), mats.mouth)
  cavity.scale.set(1.3, 0.72, 0.45)
  cavity.position.set(mp.x, mp.y, mp.z - 0.003)
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.007, 0.007), mats.teeth)
  teeth.position.set(mp.x, mp.y + 0.008, mp.z + 0.001)
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), mats.lip)
  tongue.scale.set(1.2, 0.45, 0.5)
  tongue.position.set(mp.x, mp.y - 0.008, mp.z + 0.001)
  open.add(cavity, teeth, tongue)
  smile.visible = false
  open.visible = false
  group.add(neutral, smile, open)
  return { group, lids, brows, mouths: { neutral, smile, open } }
}

export function buildEars(female: boolean, skin: THREE.Material, inner?: THREE.Material, leve = false, marcante = false) {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    const geo = backSeamSphere(1, leve ? 14 : 24, leve ? 10 : 16)
    deform(geo, (p) => {
      p.set(p.x * 0.016, p.y * 0.052, p.z * 0.036)
      // curva da orelha: borda dobrada para fora e lóbulo
      p.x += 0.01 * (p.z / 0.036) ** 2
      if (p.y < -0.03) p.z *= 0.8
    })
    const ear = new THREE.Mesh(geo, skin)
    const side = headShape(new THREE.Vector3(s, -0.02, -0.08).normalize(), female, undefined, marcante)
    ear.position.set(side.x + s * 0.006, side.y - 0.01, side.z - 0.006)
    ear.rotation.y = s * 0.35
    ear.rotation.x = -0.12
    ear.scale.setScalar(female ? 0.9 : 1)
    ear.name = 'orelha'
    g.add(ear)
    if (inner) {
      const dentro = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 10 : 16, leve ? 8 : 12), inner)
      dentro.scale.set(0.008, 0.032, 0.02)
      dentro.position.copy(ear.position).add(new THREE.Vector3(s * 0.012, 0.004, 0.002))
      dentro.rotation.copy(ear.rotation)
      g.add(dentro)
    }
  }
  return g
}

export function buildNeck(female: boolean, skin: THREE.Material) {
  const pts = [
    new THREE.Vector2(female ? 0.068 : 0.076, 0),
    new THREE.Vector2(female ? 0.054 : 0.06, 0.025),
    new THREE.Vector2(female ? 0.05 : 0.056, 0.07),
    new THREE.Vector2(female ? 0.05 : 0.055, 0.17),
  ]
  const geo = new THREE.LatheGeometry(pts, 24, Math.PI)
  geo.scale(1, 1, 0.9)
  const m = new THREE.Mesh(geo, skin)
  m.name = 'pescoco'
  return m
}

/** Mão com palma e cinco dedos articulados. `side` = -1 (direita) ou 1 (esquerda). */
export function buildHand(side: number, skin: THREE.Material, female: boolean, leve = false) {
  const hand = new THREE.Group()
  const k = (female ? 0.95 : 1.05) * 1.12
  const palmGeo = backSeamSphere(1, leve ? 14 : 24, leve ? 10 : 16)
  deform(palmGeo, (p) => {
    p.set(p.x * 0.014 * k, p.y * 0.045 * k, p.z * 0.026 * k)
    if (p.y < 0) p.z *= 1.08
  })
  const palm = new THREE.Mesh(palmGeo, skin)
  palm.position.y = -0.045 * k
  hand.add(palm)
  const fingers: THREE.Group[] = []
  const zs = [0.014, 0.0048, -0.0045, -0.013]
  const lens = [0.034, 0.038, 0.036, 0.029]
  zs.forEach((z, i) => {
    const base = new THREE.Group()
    base.position.set(0, -0.086 * k, z * k)
    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(0.0084 * k, lens[i] * 0.55 * k, 3, leve ? 7 : 10), skin)
    prox.position.y = -lens[i] * 0.3 * k
    base.add(prox)
    const tipPivot = new THREE.Group()
    tipPivot.position.y = -lens[i] * 0.6 * k
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0076 * k, lens[i] * 0.42 * k, 3, leve ? 7 : 10), skin)
    tip.position.y = -lens[i] * 0.24 * k
    tipPivot.add(tip)
    base.add(tipPivot)
    base.userData.tip = tipPivot
    base.userData.side = side
    fingers.push(base)
    hand.add(base)
  })
  const thumb = new THREE.Group()
  thumb.position.set(side * -0.004, -0.03 * k, 0.022 * k)
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088 * k, 0.027 * k, 3, leve ? 7 : 10), skin)
  t1.position.y = -0.018 * k
  thumb.add(t1)
  thumb.rotation.set(-0.5, 0, side * 0.35)
  hand.add(thumb)
  hand.userData.fingers = fingers
  return hand
}

/** Fecha os dedos (0 = mão relaxada, 1 = punho fechado segurando algo). */
export function curlHand(hand: THREE.Object3D, amount: number) {
  for (const f of hand.userData.fingers as THREE.Group[]) {
    const s = f.userData.side as number
    f.rotation.z = -s * (0.35 + amount * 1.15)
    ;(f.userData.tip as THREE.Group).rotation.z = -s * (0.35 + amount * 1.25)
  }
}

export function buildShin(female: boolean, skin: THREE.Material, leve = false) {
  const k = female ? 0.92 : 1
  const pts = [
    [0.03, 0.0], [0.034, 0.04], [0.043, 0.1], [0.052, 0.18], [0.05, 0.23], [0.047, 0.27],
  ].map(([r, y]) => new THREE.Vector2(r * k, y))
  const geo = new THREE.LatheGeometry(pts, leve ? 14 : 24, Math.PI)
  geo.scale(1, 1, 0.92)
  const m = new THREE.Mesh(geo, skin)
  m.position.y = -0.26
  return m
}

export function buildThigh(female: boolean, skin: THREE.Material, leve = false) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.06 : 0.064, 0.15, 4, leve ? 10 : 16), skin)
  m.position.y = -0.14
  return m
}

/** Pé com dedos. A sola fica em y = -0,08 a partir do tornozelo. */
export function buildFoot(female: boolean, skin: THREE.Material, leve = false) {
  const k = (female ? 0.96 : 1.04) * 1.08
  const g = new THREE.Group()
  const geo = backSeamSphere(1, leve ? 18 : 32, leve ? 12 : 20)
  deform(geo, (p) => {
    const z = p.z
    let X = p.x * 0.042 * (1 + 0.15 * smoothstep(-0.2, 0.6, z))
    let Y = p.y * 0.034
    const Z = z * 0.115 + 0.065
    if (Y < -0.02) Y = -0.02 - (Y + 0.02) * 0.2
    Y -= 0.012 * smoothstep(0, 1, z)
    if (z < -0.5) X *= 0.9
    p.set(X * k, Y - 0.046, Z * k)
  })
  g.add(new THREE.Mesh(geo, skin))
  const toes = [0.0085, 0.0072, 0.0066, 0.006, 0.0055]
  toes.forEach((r, i) => {
    const t = new THREE.Mesh(new THREE.SphereGeometry(r * k, 12, 8), skin)
    t.scale.set(1, 0.85, 1.25)
    t.position.set((0.026 - i * 0.0128) * k, -0.064, (0.168 - Math.abs(i - 0.3) * 0.0065) * k)
    g.add(t)
  })
  return g
}
