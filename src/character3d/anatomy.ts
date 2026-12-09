import * as THREE from 'three'
import { backSeamSphere, deform, gauss, memoGeo, smoothstep, taperedTube } from './math'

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
  let X = x * (female ? 0.88 : 0.84)
  const Y = y * (female ? 0.94 : 0.97)
  let Z = z * 0.84
  const jaw = smoothstep(0.02, -0.95, y)
  // maxilar curto e macio: o rosto afina das bochechas para um queixo pequeno
  X *= 1 - (marcante ? 0.14 : female ? 0.19 : 0.17) * jaw
  if (z > 0) Z += 0.026 * jaw * smoothstep(0.3, 1, z)
  // bochechas cheias e redondas, o traço principal do rosto da referência
  X *= 1 + 0.12 * gauss(x, y, 0, -0.28, 2, 0.38)
  // testa ampla e lisa, sem saliência sobre as sobrancelhas
  if (z > 0) Z -= 0.012 * gauss(x, y, 0, 0.52, 0.55, 0.3) * smoothstep(0.2, 0.9, z)
  if (z < 0) Z *= 1 - 0.3 * smoothstep(-0.15, -0.95, y)
  if (z < 0 && y > -0.1) Z *= 1.05
  const f = smoothstep(0.35, 0.8, z)
  if (f > 0) {
    let d = 0
    // órbitas rasas e largas para os olhos grandes e amendoados
    d -= 0.018 * (gauss(x, y, 0.32, -0.02, 0.25, 0.2) + gauss(x, y, -0.32, -0.02, 0.25, 0.2))
    // arco da sobrancelha bem suave
    d += (marcante ? 0.026 : 0.01) * (gauss(x, y, 0.31, 0.28, 0.22, 0.07) + gauss(x, y, -0.31, 0.28, 0.22, 0.07))
    // nariz pequeno e arrebitado: ponte curta, ponta redonda, asas discretas
    d += 0.045 * gauss(x, y, 0, -0.07, 0.05, 0.12)
    d += 0.098 * gauss(x, y, 0, -0.195, 0.072, 0.058)
    d += 0.042 * (gauss(x, y, 0.078, -0.225, 0.045, 0.04) + gauss(x, y, -0.078, -0.225, 0.045, 0.04))
    d -= 0.014 * gauss(x, y, 0, -0.27, 0.09, 0.03)
    // maçãs do rosto salientes e macias
    d += 0.068 * (gauss(x, y, 0.48, -0.18, 0.2, 0.16) + gauss(x, y, -0.48, -0.18, 0.2, 0.16))
    // lábios pequenos e queixo curto e redondo
    d += 0.028 * gauss(x, y, 0, -0.375, 0.15, 0.032)
    d += (female ? 0.038 : 0.033) * gauss(x, y, 0, -0.45, 0.13, 0.038)
    d -= 0.014 * gauss(x, y, 0, -0.415, 0.15, 0.013)
    d += (marcante ? 0.04 : 0.024) * gauss(x, y, 0, -0.8, 0.22, 0.13)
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
  mats: { skin: THREE.Material; eye: THREE.Material; brow: THREE.Material; lash: THREE.Material; mouth: THREE.Material; teeth: THREE.Material; lip: THREE.Material; crease: THREE.Material; blush?: THREE.Material; nose?: THREE.Material },
  browWeight: number,
  leve = false,
  marcante = false,
): FaceParts {
  const group = new THREE.Group()
  const lids: THREE.Object3D[] = []
  const brows: THREE.Object3D[] = []
  // olhos grandes, amendoados e vivos, como na referência: íris larga com
  // brilho na textura, linha de cílios macia que afina nos cantos
  const eyeR = female ? 0.048 : 0.045
  const seg = leve ? 22 : 34
  for (const s of [-1, 1]) {
    const p = facePoint(0.32 * s, -0.02, female, marcante)
    const eyeGroup = new THREE.Group()
    eyeGroup.position.set(p.x, p.y, p.z - 0.006)
    eyeGroup.rotation.y = s * 0.06
    eyeGroup.rotation.z = s * 0.02
    const ball = new THREE.Mesh(backSeamSphere(eyeR, seg, Math.round(seg * 0.72)), mats.eye)
    ball.scale.set(0.95, 1.12, 0.62)
    eyeGroup.add(ball)
    // pálpebra superior (gira para piscar): cobre só o topo do olho aberto
    const lidPivot = new THREE.Group()
    const lid = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.05, seg, leve ? 8 : 12, 0, Math.PI * 2, 0, 0.82), mats.skin)
    lid.scale.copy(ball.scale)
    lidPivot.add(lid)
    // linha de cílios: arco afinado sobre a pálpebra, mais grossa no canto externo
    const lashPts: THREE.Vector3[] = []
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8 - 0.5) * 2.15
      lashPts.push(new THREE.Vector3(
        Math.sin(a) * eyeR * 0.94,
        eyeR * 1.14 * Math.cos(a * 0.82) * 0.86 + eyeR * 0.1,
        eyeR * 0.62 * Math.cos(a) + 0.004,
      ))
    }
    const lash = new THREE.Mesh(taperedTube(lashPts, female ? 0.0034 : 0.0026, female ? 0.0052 : 0.0038, leve ? 12 : 20, 5), mats.lash)
    lidPivot.add(lash)
    // cílios individuais curtos e curvados no canto externo (sem espetar)
    const nLash = leve ? 3 : 5
    for (let i = 0; i < nLash; i++) {
      const a = s * (0.55 + i * 0.16)
      const base = new THREE.Vector3(Math.sin(a) * eyeR * 0.94, eyeR * 0.78 - i * 0.004, eyeR * 0.5)
      const tip = base.clone().add(new THREE.Vector3(s * 0.009, 0.007 - i * 0.0016, 0.004))
      lidPivot.add(new THREE.Mesh(taperedTube([base, base.clone().lerp(tip, 0.55).add(new THREE.Vector3(0, 0.0025, 0.001)), tip], 0.0016, 0.0004, 5, 4), mats.lash))
    }
    lidPivot.rotation.x = -0.1
    lidPivot.userData.open = -0.1
    eyeGroup.add(lidPivot)
    lids.push(lidPivot)
    // pálpebra inferior e linha suave sob o olho
    const lower = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 1.03, seg, 8, 0, Math.PI * 2, Math.PI - 0.5, 0.5), mats.skin)
    lower.scale.copy(ball.scale)
    lower.rotation.x = -0.12
    eyeGroup.add(lower)
    const underPts: THREE.Vector3[] = []
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6 - 0.5) * 1.9
      underPts.push(new THREE.Vector3(Math.sin(a) * eyeR * 0.9, -eyeR * 1.02 + Math.abs(Math.sin(a)) * eyeR * 0.22, eyeR * 0.55 * Math.cos(a) + 0.002))
    }
    eyeGroup.add(new THREE.Mesh(taperedTube(underPts, 0.0009, 0.0009, leve ? 8 : 14, 4), mats.crease))
    group.add(eyeGroup)

    // sobrancelha macia e arqueada: traço afinado nas pontas, achatado no rosto
    const pts = [0.1, 0.21, 0.34, 0.47, 0.58].map((x, i) => {
      const y = [0.235, 0.28, 0.3, 0.285, 0.24][i]
      const q = facePoint(x * s, y, female, marcante)
      q.z += 0.005
      return q
    })
    const browGeo = taperedTube(pts, browWeight * 0.55, browWeight * 0.3, leve ? 12 : 22, 6)
    // engrossa o meio do traço (sobrancelha natural, não um fio uniforme)
    const bp = browGeo.attributes.position as THREE.BufferAttribute
    const curve = new THREE.CatmullRomCurve3(pts)
    const v = new THREE.Vector3()
    for (let i = 0; i < bp.count; i++) {
      const ring = Math.min(leve ? 12 : 22, Math.floor(i / 7))
      const k = ring / (leve ? 12 : 22)
      const c = curve.getPointAt(k)
      v.fromBufferAttribute(bp, i).sub(c).multiplyScalar(0.75 + 0.85 * Math.sin(Math.PI * Math.min(1, k * 1.15))).add(c)
      bp.setXYZ(i, v.x, v.y, c.z + (v.z - c.z) * 0.72)
    }
    browGeo.computeVertexNormals()
    const brow = new THREE.Mesh(browGeo, mats.brow)
    brows.push(brow)
    group.add(brow)

    // rubor difuso com volume leve (além do pintado na textura da pele)
    if (mats.blush) {
      const bp2 = facePoint(0.5 * s, -0.25, female, marcante)
      const blush = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 12 : 18, leve ? 8 : 12), mats.blush)
      blush.scale.set(0.052, 0.029, 0.01)
      blush.position.set(bp2.x, bp2.y, bp2.z - 0.003)
      blush.rotation.y = s * 0.55
      group.add(blush)
    }
  }

  // nariz com volume próprio: ponte curta, ponta redonda e asas suaves
  const noseMat = mats.nose ?? mats.crease
  const bridge = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 14 : 22, leve ? 10 : 16), noseMat)
  bridge.scale.set(0.015, 0.036, 0.018)
  const bAt = facePoint(0, -0.11, female, marcante)
  bridge.position.set(0, bAt.y, bAt.z - 0.008)
  bridge.rotation.x = 0.28
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 16 : 24, leve ? 10 : 16), noseMat)
  tip.scale.set(0.023, 0.017, 0.019)
  const tAt = facePoint(0, -0.205, female, marcante)
  tip.position.set(0, tAt.y, tAt.z - 0.004)
  group.add(bridge, tip)
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 10 : 16, leve ? 8 : 12), noseMat)
    wing.scale.set(0.013, 0.0095, 0.011)
    const wAt = facePoint(0.085 * s, -0.23, female, marcante)
    wing.position.set(wAt.x, wAt.y, wAt.z - 0.003)
    group.add(wing)
  }

  // lábios macios e pequenos, proporcionais ao rosto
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
    m.position.set(at.x, at.y, at.z - d * 0.55)
    return m
  }
  group.add(lip(-0.385, female ? 0.034 : 0.03, female ? 0.006 : 0.005, 0.007, true))
  group.add(lip(-0.442, female ? 0.031 : 0.027, female ? 0.0076 : 0.0062, 0.0076, false))

  // boca: três expressões (sorriso suave, sorriso aberto, alegria/surpresa)
  const line = (lift: number, w = 0.19) => {
    const pts = [-1, -0.55, 0, 0.55, 1].map((k) => {
      const x = k * w
      const y = -0.415 + lift * k * k
      const q = facePoint(x, y, female, marcante)
      q.z += 0.0025
      return q
    })
    return new THREE.Mesh(taperedTube(pts, 0.0016, 0.0016, leve ? 10 : 18, 5), mats.mouth)
  }
  const neutral = line(0.034)
  const smile = line(0.07, 0.215)
  const open = new THREE.Group()
  const mp = facePoint(0, -0.43, female, marcante)
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.019, leve ? 14 : 20, leve ? 8 : 12), mats.mouth)
  cavity.scale.set(1.25, 0.7, 0.45)
  cavity.position.set(mp.x, mp.y, mp.z - 0.003)
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.0065, 0.007), mats.teeth)
  teeth.position.set(mp.x, mp.y + 0.0075, mp.z + 0.001)
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), mats.lip)
  tongue.scale.set(1.2, 0.45, 0.5)
  tongue.position.set(mp.x, mp.y - 0.0075, mp.z + 0.001)
  open.add(cavity, teeth, tongue)
  smile.visible = false
  open.visible = false
  group.add(neutral, smile, open)
  return { group, lids, brows, mouths: { neutral, smile, open } }
}

export function buildEars(female: boolean, skin: THREE.Material, inner?: THREE.Material, leve = false, marcante = false) {
  const g = new THREE.Group()
  for (const s of [-1, 1]) {
    const geo = backSeamSphere(1, leve ? 16 : 26, leve ? 12 : 18)
    deform(geo, (p) => {
      p.set(p.x * 0.013, p.y * 0.046, p.z * 0.031)
      // borda externa dobrada e lóbulo macio embaixo
      p.x += 0.008 * (p.z / 0.031) ** 2
      if (p.y < -0.026) { p.z *= 0.82; p.x *= 0.9 }
      if (p.y > 0.03) p.z *= 0.92
    })
    const ear = new THREE.Mesh(geo, skin)
    const side = headShape(new THREE.Vector3(s, -0.04, -0.06).normalize(), female, undefined, marcante)
    ear.position.set(side.x + s * 0.004, side.y - 0.012, side.z - 0.004)
    ear.rotation.y = s * 0.32
    ear.rotation.x = -0.1
    ear.scale.setScalar(female ? 0.88 : 0.98)
    ear.name = 'orelha'
    g.add(ear)
    if (inner) {
      // concha interna discreta, sem virar um disco colado
      const dentro = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 10 : 16, leve ? 8 : 12), inner)
      dentro.scale.set(0.006, 0.027, 0.016)
      dentro.position.copy(ear.position).add(new THREE.Vector3(s * 0.009, 0.002, 0.001))
      dentro.rotation.copy(ear.rotation)
      g.add(dentro)
      const helixPts: THREE.Vector3[] = []
      for (let i = 0; i <= 8; i++) {
        const a = -0.7 + (i / 8) * 2.5
        helixPts.push(new THREE.Vector3(
          ear.position.x + s * 0.011,
          ear.position.y + Math.sin(a) * 0.036 * ear.scale.x,
          ear.position.z + Math.cos(a) * 0.024 * ear.scale.x,
        ))
      }
      g.add(new THREE.Mesh(taperedTube(helixPts, 0.0022, 0.0022, leve ? 10 : 16, 5), skin))
    }
  }
  return g
}

export function buildNeck(female: boolean, skin: THREE.Material) {
  // pescoço curto e macio, com abertura suave para os ombros (trapézio)
  const pts = [
    new THREE.Vector2(female ? 0.082 : 0.09, -0.012),
    new THREE.Vector2(female ? 0.062 : 0.068, 0.018),
    new THREE.Vector2(female ? 0.052 : 0.057, 0.055),
    new THREE.Vector2(female ? 0.049 : 0.054, 0.11),
    new THREE.Vector2(female ? 0.05 : 0.055, 0.17),
  ]
  const geo = new THREE.LatheGeometry(pts, 28, Math.PI)
  geo.scale(1, 1, 0.88)
  const m = new THREE.Mesh(geo, skin)
  m.name = 'pescoco'
  return m
}

/** Mão com palma e cinco dedos articulados. `side` = -1 (direita) ou 1 (esquerda). */
export function buildHand(side: number, skin: THREE.Material, female: boolean, leve = false, nail?: THREE.Material) {
  const hand = new THREE.Group()
  const k = (female ? 0.94 : 1.04) * 1.08
  // palma macia e levemente côncava, mais larga que espessa (mão de criança)
  const palmGeo = backSeamSphere(1, leve ? 16 : 26, leve ? 12 : 18)
  deform(palmGeo, (p) => {
    const taper = 1 - 0.16 * smoothstep(0.2, 1, p.y)
    p.set(p.x * 0.0165 * k, p.y * 0.046 * k, p.z * 0.03 * k * taper)
    if (p.y < -0.02) p.z *= 1.05
  })
  const palm = new THREE.Mesh(palmGeo, skin)
  palm.position.y = -0.042 * k
  hand.add(palm)
  // dorso da mão com leve volume sobre os nós dos dedos
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 12 : 18, leve ? 8 : 12), skin)
  back.scale.set(0.013 * k, 0.03 * k, 0.026 * k)
  back.position.set(side * -0.004, -0.062 * k, 0)
  hand.add(back)
  const fingers: THREE.Group[] = []
  const zs = [0.019, 0.0065, -0.006, -0.0175]
  const lens = [0.036, 0.041, 0.038, 0.03]
  const radii = [0.0078, 0.0081, 0.0078, 0.0068]
  zs.forEach((z, i) => {
    const base = new THREE.Group()
    base.position.set(0, -0.084 * k, z * k)
    // leve abertura natural entre os dedos
    base.rotation.x = (i - 1.5) * 0.045
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(radii[i] * 1.12 * k, leve ? 8 : 12, leve ? 6 : 10), skin)
    knuckle.scale.set(0.92, 0.9, 1)
    base.add(knuckle)
    const prox = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i] * k, lens[i] * 0.5 * k, 3, leve ? 7 : 10), skin)
    prox.position.y = -lens[i] * 0.28 * k
    base.add(prox)
    const tipPivot = new THREE.Group()
    tipPivot.position.y = -lens[i] * 0.56 * k
    const mid = new THREE.Mesh(new THREE.CapsuleGeometry(radii[i] * 0.92 * k, lens[i] * 0.3 * k, 3, leve ? 7 : 10), skin)
    mid.position.y = -lens[i] * 0.17 * k
    tipPivot.add(mid)
    const tip = new THREE.Mesh(new THREE.SphereGeometry(radii[i] * 0.88 * k, leve ? 8 : 12, leve ? 6 : 10), skin)
    tip.scale.set(0.9, 1.25, 0.95)
    tip.position.y = -lens[i] * 0.4 * k
    tipPivot.add(tip)
    if (nail) {
      const unha = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 8 : 12, leve ? 6 : 8), nail)
      unha.scale.set(0.0022, radii[i] * 0.95 * k, radii[i] * 0.78 * k)
      unha.position.set(side * -radii[i] * 0.82 * k, -lens[i] * 0.38 * k, 0)
      tipPivot.add(unha)
    }
    base.add(tipPivot)
    base.userData.tip = tipPivot
    base.userData.side = side
    fingers.push(base)
    hand.add(base)
  })
  // polegar oposto, nascendo da base da palma e curvando para a frente
  const thumb = new THREE.Group()
  thumb.position.set(side * -0.002, -0.028 * k, 0.026 * k)
  const thenar = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 10 : 16, leve ? 8 : 12), skin)
  thenar.scale.set(0.013 * k, 0.026 * k, 0.016 * k)
  thenar.position.y = -0.012 * k
  thumb.add(thenar)
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0086 * k, 0.024 * k, 3, leve ? 7 : 10), skin)
  t1.position.y = -0.02 * k
  thumb.add(t1)
  const tTip = new THREE.Mesh(new THREE.SphereGeometry(0.0078 * k, leve ? 8 : 12, leve ? 6 : 10), skin)
  tTip.scale.set(0.9, 1.25, 0.95)
  tTip.position.y = -0.042 * k
  thumb.add(tTip)
  if (nail) {
    const unha = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 8 : 12, leve ? 6 : 8), nail)
    unha.scale.set(0.0022, 0.0074 * k, 0.0062 * k)
    unha.position.set(side * -0.0068 * k, -0.04 * k, 0.001)
    thumb.add(unha)
  }
  thumb.rotation.set(-0.42, side * 0.18, side * 0.3)
  hand.add(thumb)
  hand.userData.fingers = fingers
  return hand
}

/** Fecha os dedos (0 = mão relaxada, 1 = punho fechado segurando algo). */
export function curlHand(hand: THREE.Object3D, amount: number) {
  for (const f of hand.userData.fingers as THREE.Group[]) {
    const s = f.userData.side as number
    f.rotation.z = -s * (0.22 + amount * 1.2)
    ;(f.userData.tip as THREE.Group).rotation.z = -s * (0.28 + amount * 1.3)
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
