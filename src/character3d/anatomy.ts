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
  // crânio oval e mais estreito que largo; queixo pequeno e arredondado
  // (a versão anterior afinava desde os olhos e lia triangular/pontuda)
  let X = x * ((female ? 0.795 : 0.78) + (marcante ? 0.02 : 0))
  let Y = y * (female ? 0.95 : 0.965)
  let Z = z * 0.84
  // só o terço inferior afina, e pouco: a silhueta fica oval convexa,
  // com bochechas cheias descendo até um queixo curto e redondo
  const jaw = smoothstep(-0.25, -1, y)
  X *= 1 - (marcante ? 0.14 : female ? 0.085 : 0.075) * jaw
  if (z > 0) Z += 0.02 * jaw * smoothstep(0.3, 1, z)
  // bochechas cheias e redondas, o traço principal do rosto da referência
  X *= 1 + 0.06 * gauss(x, y, 0, -0.32, 2, 0.36)
  // testa um pouco mais estreita que as bochechas (oval, não retângulo)
  X *= 1 - 0.032 * gauss(x, y, 0, 0.55, 2, 0.35)
  // polo inferior levantado: queixo curto e rombudo, sem ponta
  if (y < -0.6) Y += 0.04 * smoothstep(-0.6, -1, y)
  // testa ampla e lisa, sem saliência sobre as sobrancelhas
  if (z > 0) Z -= 0.012 * gauss(x, y, 0, 0.52, 0.55, 0.3) * smoothstep(0.2, 0.9, z)
  if (z < 0) Z *= 1 - 0.3 * smoothstep(-0.15, -0.95, y)
  if (z < 0 && y > -0.1) Z *= 1.05
  const f = smoothstep(0.35, 0.8, z)
  if (f > 0) {
    let d = 0
    // órbitas rasas e largas para os olhos grandes e amendoados
    d -= 0.010 * (gauss(x, y, 0.385, -0.06, 0.26, 0.2) + gauss(x, y, -0.385, -0.06, 0.26, 0.2))
    // arco da sobrancelha bem suave
    d += (marcante ? 0.026 : 0.01) * (gauss(x, y, 0.37, 0.2, 0.23, 0.07) + gauss(x, y, -0.37, 0.2, 0.23, 0.07))
    // nariz pequeno e arrebitado: ponte curta, ponta redonda, asas discretas
    d += 0.020 * gauss(x, y, 0, -0.08, 0.045, 0.11)
    d += 0.052 * gauss(x, y, 0, -0.205, 0.062, 0.05)
    d += 0.020 * (gauss(x, y, 0.068, -0.235, 0.04, 0.036) + gauss(x, y, -0.068, -0.235, 0.04, 0.036))
    d -= 0.014 * gauss(x, y, 0, -0.27, 0.09, 0.03)
    // maçãs do rosto salientes e macias
    d += 0.055 * (gauss(x, y, 0.48, -0.28, 0.21, 0.18) + gauss(x, y, -0.48, -0.28, 0.21, 0.18))
    // lábios pequenos e queixo curto e redondo
    d += 0.012 * gauss(x, y, 0, -0.39, 0.13, 0.03)
    d += (female ? 0.02 : 0.017) * gauss(x, y, 0, -0.455, 0.12, 0.034)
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
  /** Piscar: 0 = aberto, 1 = fechado (troca a linha do atlas do olho). */
  blink(v: number): void
}

/** Retalho curvo que abraça o rosto (decalque de olho/sobrancelha/boca). */
function facePatch(w: number, h: number, bulge: number, leve = false) {
  const geo = new THREE.PlaneGeometry(w, h, leve ? 10 : 18, leve ? 8 : 14)
  const pos = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    const kx = x / (w / 2), ky = y / (h / 2)
    // convexidade do globo + curvatura do rosto nas bordas
    pos.setZ(i, bulge * Math.max(0, 1 - kx * kx * 0.72 - ky * ky * 0.5) - (x * x) / 0.42 - (y * y) / 0.9)
  }
  geo.computeVertexNormals()
  return geo
}

/** Material de decalque espelhado para o lado esquerdo (canto externo à esquerda). */
function mirrored(mat: THREE.Material, mirror: boolean) {
  const m = mat.clone() as THREE.MeshStandardMaterial
  if (m.map) {
    m.map = m.map.clone()
    m.map.wrapS = THREE.RepeatWrapping
    if (mirror) {
      m.map.repeat.x = -1
      m.map.offset.x = 1
    }
    m.map.needsUpdate = true
    // o brilho próprio usa o MESMO mapa clonado (senão o atlas inteiro vaza)
    if ((m as THREE.MeshStandardMaterial).emissiveMap) m.emissiveMap = m.map
  }
  return m
}

export function buildFace(
  female: boolean,
  mats: { eye: THREE.Material; brow: THREE.Material; mouths: { neutral: THREE.Material; smile: THREE.Material; open: THREE.Material }; nose: THREE.Material },
  leve = false,
  marcante = false,
): FaceParts {
  const group = new THREE.Group()
  const brows: THREE.Object3D[] = []
  const eyeMaps: THREE.Texture[] = []
  // olhos amendoados pintados (textura de alta resolução), proporcionais ao
  // rosto da referência: largos, ovais, com branco nos cantos — sem esfera
  const eyeW = female ? 0.112 : 0.108
  const eyeH = female ? 0.092 : 0.088
  for (const s of [-1, 1]) {
    const p = facePoint(0.385 * s, -0.045, female, marcante)
    const mat = mirrored(mats.eye, s < 0)
    if (mat.map) {
      mat.map.wrapT = THREE.RepeatWrapping
      mat.map.repeat.y = 1 / 3
      mat.map.offset.y = 2 / 3
      eyeMaps.push(mat.map)
    }
    const eye = new THREE.Mesh(facePatch(eyeW, eyeH, 0.0075, leve), mat)
    eye.position.set(p.x, p.y, p.z + 0.0045)
    eye.rotation.y = s * 0.24
    eye.rotation.z = s * 0.035
    eye.name = 'olho'
    group.add(eye)

    // sobrancelha pintada com fios, arqueada e macia
    const bp = facePoint(0.395 * s, 0.21, female, marcante)
    const brow = new THREE.Mesh(facePatch(female ? 0.112 : 0.114, 0.04, 0.002, leve), mirrored(mats.brow, s < 0))
    brow.position.set(bp.x, bp.y, bp.z + 0.006)
    brow.rotation.y = s * 0.24
    brow.rotation.z = s * (marcante ? 0.02 : 0.07)
    brow.name = 'sobrancelha'
    brow.userData.baseY = brow.position.y
    brows.push(brow)
    group.add(brow)
  }

  // nariz pequeno e modelado: só a pontinha redonda e asas discretas,
  // o resto é sombreamento pintado na textura da pele
  const tip = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 14 : 22, leve ? 10 : 16), mats.nose)
  tip.scale.set(0.013, 0.0075, 0.006)
  const tAt = facePoint(0, -0.245, female, marcante)
  tip.position.set(0, tAt.y, tAt.z - 0.009)
  group.add(tip)
  // asas do nariz só no sombreamento pintado (bolinhas liam como palhaço)

  // boca pintada em três expressões (sorriso suave, sorriso, aberta)
  const mp = facePoint(0, -0.445, female, marcante)
  const mkMouth = (mat: THREE.Material) => {
    const m = new THREE.Mesh(facePatch(female ? 0.116 : 0.11, female ? 0.066 : 0.062, 0.003, leve), mat)
    m.position.set(mp.x, mp.y, mp.z + 0.005)
    m.name = 'boca'
    return m
  }
  const neutral = mkMouth(mats.mouths.neutral)
  const smile = mkMouth(mats.mouths.smile)
  const open = mkMouth(mats.mouths.open)
  smile.visible = false
  open.visible = false
  group.add(neutral, smile, open)

  let blinkRow = 0
  const blink = (v: number) => {
    const row = v > 0.72 ? 2 : v > 0.3 ? 1 : 0
    if (row === blinkRow) return
    blinkRow = row
    // procura os mapas atuais (recolorir pode ter trocado as texturas)
    group.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh && mesh.name === 'olho') {
        const m = mesh.material as THREE.MeshStandardMaterial
        if (m.map) m.map.offset.y = (2 - row) / 3
      }
    })
    void eyeMaps
  }
  return { group, lids: [], brows, mouths: { neutral, smile, open }, blink }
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
    ear.scale.setScalar(female ? 0.8 : 0.9)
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
