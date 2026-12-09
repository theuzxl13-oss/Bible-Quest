import * as THREE from 'three'
import type { CharacterAppearance } from '../types'
import { beardOf, bodyOf, resolveLook } from '../data/character/look'
import { buildAccessories } from './accessories'
import { buildEars, buildFace, buildFoot, buildHand, buildHeadMesh, buildNeck, buildShin, buildThigh, curlHand, type FaceParts } from './anatomy'
import { buildBelt, buildCollar, buildEmbroidery, buildFootwear, buildMantle, buildSleeves, buildTunic, buildVest } from './clothing'
import { buildBeard, buildHair, buildHeadband } from './hair'
import { hexShade, tomSuave } from './math'
import { eyeTexture, fabricTexture, faixaTecidaTexture, hairBump, hairTexture, leatherTexture, skinTexture, weaveBump } from './textures'

/*
 * MONTAGEM E ANIMAÇÃO DO PERSONAGEM 3D PROCEDURAL (fonte principal, sem GLB)
 * Novo visual da referência: cabeça grande (cerca de um terço da altura),
 * corpo pequeno, túnica longa com bordado dourado, colete curto e faixa
 * tecida na testa como elementos estruturais. Toda a personalização é
 * preservada (base, pele, rosto, cabelo, barba, itens equipados e cores);
 * itens não equipados não são forçados — as únicas exceções estruturais são
 * o colete (omitido quando há manto) e a faixa da testa (omitida com lenço,
 * louros ou capuz), que não substituem nenhuma opção existente.
 * Esqueleto simples por grupos; animações procedurais suaves.
 */

export type Pose3D = 'idle' | 'walk' | 'celebrate' | 'react' | 'wave' | 'still'
export type Quality3D = 'alta' | 'leve'

const HIP = 0.6
/** Escala da raiz: leva o corpo interno (≈1,31) à altura visual de ≈1,73. */
const ESCALA = 1.22

interface Joints {
  body: THREE.Group
  chest: THREE.Group
  neck: THREE.Group
  head: THREE.Group
  shoulder: [THREE.Group, THREE.Group]
  elbow: [THREE.Group, THREE.Group]
  wrist: [THREE.Group, THREE.Group]
  hip: [THREE.Group, THREE.Group]
  knee: [THREE.Group, THREE.Group]
  ankle: [THREE.Group, THREE.Group]
}

export interface Rig {
  root: THREE.Group
  update(pose: Pose3D, t: number, dt: number, reduced?: boolean): void
  dispose(): void
  /** Troca só as cores, ao vivo, sem remontar (quando o modelo permite). */
  recolorir?: (a: CharacterAppearance) => void
}

/**
 * Entre duas aparências, só mudam cores/expressão? Nesse caso o rig troca as
 * cores ao vivo (recolorir), sem remontar. Qualquer mudança de geometria
 * (corpo, rosto, cabelo, barba ou itens equipados) exige remontagem.
 */
export function soCores(a: CharacterAppearance, b: CharacterAppearance) {
  const e = (x: CharacterAppearance) => [x.equipped.tunica, x.equipped.manto ?? '-', x.equipped.calcado, x.equipped.cinto ?? '-', x.equipped.acessorios.join(',')].join('|')
  return bodyOf(a) === bodyOf(b) && a.face === b.face && a.hairStyle === b.hairStyle && beardOf(a) === beardOf(b) && e(a) === e(b)
}

const g = (name: string, x = 0, y = 0, z = 0) => {
  const o = new THREE.Group()
  o.name = name
  o.position.set(x, y, z)
  return o
}

// Pele no 3D: só tira um pouco da saturação (proporcional ao tom, sem clarear
// nem acinzentar peles escuras) — o reforço antigo de saturação + luz quente
// deixava o rosto laranja comparado à referência rosada e suave.
const tomPele = (hex: string) => {
  const c = new THREE.Color(hex)
  const hsl = c.getHSL({ h: 0, s: 0, l: 0 })
  // aquece e satura de leve; tons claros descem um ponto (sem estourar pálidos na luz)
  c.offsetHSL(-0.004, hsl.s * 0.12 + 0.015, hsl.l > 0.55 ? -0.018 : -0.006)
  return `#${c.getHexString()}`
}
// Cabelo escuro no 3D: aprofunda os castanhos escuros (o padrão da referência
// é quase preto, liso e com brilho); claros, ruivos e grisalhos ficam como estão.
const tomCabelo = (hex: string) => {
  const hsl = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 })
  return hsl.l < 0.36 ? hexShade(hex, 0.016, 0.045) : hex
}

export function buildCharacter(a: CharacterAppearance, quality: Quality3D): Rig {
  const look = resolveLook(a)
  look.skin = tomPele(look.skin)
  look.hair = tomCabelo(look.hair)
  const female = look.body === 'feminino'
  const phys = quality === 'alta'
  const M = (p: THREE.MeshPhysicalMaterialParameters) => {
    if (phys) return new THREE.MeshPhysicalMaterial(p)
    // qualidade leve: material padrão, sem brilho de tecido nem verniz
    const { sheen: _s, sheenColor: _sc, sheenRoughness: _sr, clearcoat: _c, clearcoatRoughness: _cr, specularIntensity: _si, ...rest } = p
    void _s, void _sc, void _sr, void _c, void _cr, void _si
    return new THREE.MeshStandardMaterial(rest)
  }
  const leve = quality === 'leve'
  const marcante = look.face === 'marcante'
  // íris escura por padrão; cor livre dos olhos (cores.olhos) tem prioridade
  const irisDe = (l: typeof look, ap: CharacterAppearance) => l.eyes ?? (ap.skin <= 1 && [2, 3, 4].includes(ap.hairColor) ? '#5b6a3c' : '#2e1a0e')
  const ouroDe = (l: typeof look) => l.tunic.trim ?? '#c9a24a'

  // pele: brilho avermelhado nas bordas imita a luz atravessando a pele (subsurface)
  const sss = { roughness: 0.62, sheen: 0.22, sheenColor: new THREE.Color('#e8a08c'), sheenRoughness: 0.55, specularIntensity: 0.3 }
  const skinFace = M({ map: skinTexture(look.skin, { freckles: look.face === 'sardas', female, beard: look.beard !== 'nenhuma', hair: look.hair }), ...sss })
  const skin = M({ color: look.skin, ...sss })
  const eye = M({ map: eyeTexture(irisDe(look, a)), roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 })
  const browMat = new THREE.MeshStandardMaterial({ color: hexShade(look.hair, -0.02), roughness: 0.9 })
  const lash = new THREE.MeshStandardMaterial({ color: '#1a120d', roughness: 0.8 })
  const mouth = new THREE.MeshStandardMaterial({ color: '#4a1f1a', roughness: 0.7 })
  const teeth = new THREE.MeshStandardMaterial({ color: '#f1ead8', roughness: 0.4 })
  const blush = new THREE.MeshStandardMaterial({ color: '#dd7f6e', roughness: 0.9, transparent: true, opacity: female ? 0.26 : 0.12, depthWrite: false })
  const hairMat = M({ map: hairTexture(look.hair), bumpMap: hairBump(), bumpScale: 0.18, roughness: 0.42, sheen: 0.7, sheenColor: new THREE.Color(hexShade(look.hair, 0.18)), sheenRoughness: 0.32, side: THREE.DoubleSide })
  const cloth = (color: string, opt: { stripes?: string; trim?: string; edges?: boolean }) => {
    // acabamento de animação: cor viva vira tom empoeirado (roxo → lilás)
    const suave = tomSuave(color)
    return M({ map: fabricTexture(suave, opt), bumpMap: weaveBump(), bumpScale: 0.35, roughness: 0.88, sheen: 0.55, sheenColor: new THREE.Color(hexShade(suave, 0.15)), sheenRoughness: 0.75, side: THREE.DoubleSide })
  }
  // bordado dourado da barra é estrutural: usa o trim do item ou o dourado padrão
  const tunicMat = cloth(look.tunic.color, { stripes: look.tunic.stripes, trim: ouroDe(look) })
  const leather = (c: string) => new THREE.MeshStandardMaterial({ map: leatherTexture(c), roughness: 0.56 })
  const metal = new THREE.MeshStandardMaterial({ color: '#c08a3e', metalness: 0.85, roughness: 0.32 })
  const gold = new THREE.MeshStandardMaterial({ color: ouroDe(look), metalness: 0.35, roughness: 0.48 })
  // colete bege de couro macio, como na referência; acompanha um pouco a cor
  // livre do couro sem deixar de ser bege
  const corColete = (couro: string) => `#${new THREE.Color(couro).lerp(new THREE.Color('#a67c4e'), 0.72).getHexString()}`
  const vestMat = M({ map: leatherTexture(corColete(look.foot.color)), roughness: 0.84, sheen: 0.25, sheenColor: new THREE.Color('#c9a24a'), sheenRoughness: 0.85, side: THREE.DoubleSide })
  const faixaMat = new THREE.MeshStandardMaterial({ map: faixaTecidaTexture('#7e2f35', ouroDe(look)), roughness: 0.72, side: THREE.DoubleSide })

  const root = new THREE.Group()
  root.name = 'personagem'
  const sx = female ? 0.142 : 0.152
  const J: Joints = {
    body: g('quadril', 0, HIP, 0),
    chest: g('peito', 0, 0.15, 0),
    neck: g('pescoco', 0, 0.16, 0),
    head: g('cabeca', 0, 0.01, 0.006),
    shoulder: [g('ombro-d', -sx, 0.125, 0), g('ombro-e', sx, 0.125, 0)],
    elbow: [g('cotovelo-d', 0, -0.19, 0), g('cotovelo-e', 0, -0.19, 0)],
    wrist: [g('punho-d', 0, -0.17, 0), g('punho-e', 0, -0.17, 0)],
    hip: [g('quadril-d', -0.07, 0, 0), g('quadril-e', 0.07, 0, 0)],
    knee: [g('joelho-d', 0, -0.26, 0), g('joelho-e', 0, -0.26, 0)],
    ankle: [g('tornozelo-d', 0, -0.25, 0), g('tornozelo-e', 0, -0.25, 0)],
  }
  root.add(J.body)
  J.body.add(J.chest)
  J.chest.add(J.neck)
  J.neck.add(J.head)
  root.scale.setScalar(ESCALA * (female ? 0.97 : 1))

  // roupas presas ao corpo (coordenadas internas, pés em y = 0)
  const dress = g('vestes', 0, -HIP, 0)
  // tronco curto: as vestes comprimem na vertical para a cabeça grande não
  // ficar enterrada nos ombros (queixo acima do colete, pescoço curto visível)
  dress.scale.y = 0.92
  J.body.add(dress)
  const tunicBody = tunicMat.clone()
  tunicBody.vertexColors = true
  dress.add(buildTunic(female, Boolean(look.tunic.short), tunicBody, leve))
  dress.add(buildCollar(female, tunicMat, gold))
  dress.add(buildEmbroidery(female, gold, leve))
  // peito sob o decote (evita o vão escuro na gola)
  const chestFill = new THREE.Mesh(new THREE.SphereGeometry(1, leve ? 14 : 24, leve ? 10 : 16), skin)
  chestFill.scale.set(female ? 0.062 : 0.07, 0.052, female ? 0.05 : 0.056)
  chestFill.position.set(0, 0.925, 0.004)
  dress.add(chestFill)
  let mantleMats: { outer: THREE.MeshStandardMaterial; inner: THREE.MeshStandardMaterial } | null = null
  if (look.mantle) {
    const mOuter = cloth(look.mantle.color, { stripes: look.mantle.stripes, trim: look.mantle.trim, edges: true })
    const mInner = new THREE.MeshStandardMaterial({ color: hexShade(look.mantle.color, -0.05), roughness: 0.95, side: THREE.BackSide })
    ;(mOuter as THREE.MeshStandardMaterial).side = THREE.FrontSide
    mOuter.vertexColors = true
    mInner.vertexColors = true
    mantleMats = { outer: mOuter as THREE.MeshStandardMaterial, inner: mInner }
    dress.add(buildMantle(look.mantle, female, mOuter, mInner, leve))
  } else {
    // colete estrutural só sem manto: com manto equipado, ele é a peça externa
    dress.add(buildVest(female, vestMat, gold, leve))
  }
  let beltMat: THREE.MeshStandardMaterial | null = null
  if (look.belt) {
    beltMat = (look.belt.style === 'faixa' ? cloth(look.belt.color, {}) : leather(look.belt.color)) as THREE.MeshStandardMaterial
    dress.add(buildBelt(look.belt, female, beltMat, metal, leve))
  }

  // pescoço e cabeça grande
  J.neck.add(buildNeck(female, skin))
  const headPivot = g('cranio', 0, 0.24, 0)
  J.head.add(headPivot)
  headPivot.add(buildHeadMesh(female, skinFace, leve, marcante))
  // cor dos lábios acompanha o tom de pele (mais escura em peles escuras)
  const lipDe = (skinHex: string) => {
    const dark = new THREE.Color(skinHex).getHSL({ h: 0, s: 0, l: 0 }).l < 0.4
    return new THREE.Color(skinHex).lerp(new THREE.Color(dark ? '#5a2a26' : female ? '#b45a5a' : '#9a5a4a'), dark ? 0.35 : female ? 0.5 : 0.35)
  }
  const lipMat = M({ color: lipDe(look.skin), roughness: 0.48, map: null })
  const crease = new THREE.MeshStandardMaterial({ color: hexShade(look.skin, -0.14), roughness: 0.8 })
  const nailMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).lerp(new THREE.Color('#f3d9c8'), 0.55), roughness: 0.35 })
  const face: FaceParts = buildFace(
    female,
    { skin: skinFace, eye, brow: browMat, lash, mouth, teeth, lip: lipMat, crease, blush, nose: skin },
    marcante ? 0.0056 : female ? 0.0048 : 0.0046,
    leve,
    marcante,
  )
  headPivot.add(face.group)
  headPivot.add(buildEars(female, skin, crease, leve, marcante))

  const acc = buildAccessories(look.accessories, female, quality, marcante)
  const lockMat = M({ map: hairTexture(look.hair), roughness: 0.44, sheen: 0.7, sheenColor: new THREE.Color(hexShade(look.hair, 0.18)), sheenRoughness: 0.3, side: THREE.DoubleSide })
  headPivot.add(buildHair(look.hairStyle, female, hairMat, { covered: acc.coversHair, lockMat, mantle: Boolean(look.mantle), leve, marcante, tieMat: faixaMat }))
  const beard = buildBeard(look.beard, female, hairMat, leve, marcante)
  if (beard) headPivot.add(beard)
  // faixa tecida estrutural: some com lenço, louros ou capuz equipados
  const temFaixa = !acc.coversHair && !look.accessories.some((i) => i.kind === 'louros') && look.mantle?.style !== 'capuz'
  if (temFaixa) headPivot.add(buildHeadband(look.hairStyle, faixaMat, leve))
  if (acc.head) headPivot.add(acc.head)
  if (acc.chest) J.neck.add(acc.chest)
  if (acc.body) dress.add(acc.body)

  // braços proporcionais ao corpo pequeno, mangas largas com bordado no punho
  const sleeves = buildSleeves(tunicMat, gold, leve)
  const hands: THREE.Group[] = []
  ;[0, 1].forEach((i) => {
    const side = i === 0 ? -1 : 1
    J.chest.add(J.shoulder[i])
    J.shoulder[i].add(J.elbow[i])
    J.elbow[i].add(J.wrist[i])
    const upperSkin = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.036 : 0.04, 0.13, 3, leve ? 9 : 14), skin)
    upperSkin.position.y = -0.095
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.058, leve ? 14 : 24, leve ? 10 : 16), tunicMat)
    cap.scale.set(1, 0.9, 1)
    cap.position.y = -0.01
    J.shoulder[i].add(upperSkin, sleeves.upper(), cap)
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.032 : 0.036, 0.12, 3, leve ? 9 : 14), skin)
    fore.position.y = -0.085
    J.elbow[i].add(fore, sleeves.lower())
    const hand = buildHand(side, skin, female, leve, nailMat)
    J.wrist[i].add(hand)
    hands.push(hand)
  })
  curlHand(hands[1], 0.15)
  curlHand(hands[0], acc.grip || 0.15)
  let holder: THREE.Group | null = null
  if (acc.hand) {
    holder = g('item-mao', 0, -0.05, 0)
    holder.add(acc.hand)
    J.wrist[0].add(holder)
  }

  // pernas curtas e pés/botas proporcionais
  const footMat = leather(look.foot.color)
  ;[0, 1].forEach((i) => {
    J.body.add(J.hip[i])
    J.hip[i].add(J.knee[i])
    J.knee[i].add(J.ankle[i])
    J.hip[i].add(buildThigh(female, skin, leve))
    J.knee[i].add(buildShin(female, skin, leve))
    const foot = buildFoot(female, skin, leve)
    const shoe = buildFootwear(look.foot, footMat, female, leve, metal)
    const fg = g('pe')
    fg.add(foot, shoe)
    if (i === 1) fg.scale.x = -1
    fg.rotation.y = i === 0 ? 0.08 : -0.08
    J.ankle[i].add(fg)
  })

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = phys
      o.receiveShadow = false
    }
  })

  // ---------- animação ----------
  const carry = acc.carry
  const cur = new Map<THREE.Object3D, THREE.Vector3>()
  const target = (o: THREE.Object3D, x: number, y: number, z: number) => {
    let v = cur.get(o)
    if (!v) cur.set(o, (v = new THREE.Vector3(o.rotation.x, o.rotation.y, o.rotation.z)))
    return { o, x, y, z }
  }
  let bodyY = HIP
  let blinkAt = 2
  // expressão de repouso escolhida (cores/expressão mudam ao vivo em recolorir)
  let expressaoBase = look.expressao
  const exprDe = (): { e: 'neutral' | 'smile' | 'open'; brows: number } =>
    expressaoBase === 'alegria' ? { e: 'open', brows: 0.7 } : expressaoBase === 'surpresa' ? { e: 'open', brows: 1 } : expressaoBase === 'sorriso' ? { e: 'smile', brows: 0.3 } : { e: 'neutral', brows: 0 }
  const flame = root.getObjectByName('chama')

  function update(pose: Pose3D, t: number, dt: number, reduced = false) {
    const p = reduced && pose !== 'still' ? 'still' : pose
    const T: ReturnType<typeof target>[] = []
    const s = Math.sin
    let by = HIP
    // repouso
    let arm = [{ x: -0.14, z: -0.16 }, { x: -0.14, z: 0.16 }]
    let elbow = [-0.18, -0.18]
    let elbowZ = [0, 0]
    let hip = [0, 0]
    let knee = [0, 0]
    let chestX = 0
    let headX = 0, headY = 0, headZ = 0, bodyZ = 0, bodyRY = 0
    let breathe = 0
    let { e: expression, brows } = exprDe()
    if (carry === 'cajado') {
      arm[0] = { x: -0.32, z: -0.2 }
      elbow[0] = -0.75
    } else if (carry === 'frente') {
      arm[0] = { x: -0.25, z: -0.16 }
      elbow[0] = -1.15
    } else if (carry === 'pendurado') {
      arm[0] = { x: -0.12, z: -0.2 }
      elbow[0] = -0.25
    }
    if (p === 'idle') {
      breathe = s(t * 1.7)
      by += 0.003 * breathe
      bodyZ = 0.007 * s(t * 0.45)
      headY = 0.055 * s(t * 0.33)
      headX = 0.018 * s(t * 0.5 + 1)
      arm = arm.map((v, i) => ({ x: v.x + 0.025 * s(t * 0.9 + i), z: v.z }))
      if (expressaoBase === 'neutra') expression = Math.sin(t * 0.21) > 0.4 ? 'smile' : 'neutral'
    } else if (p === 'walk') {
      const f = t * 6.6
      hip = [-0.42 * s(f), 0.42 * s(f)]
      knee = [0.65 * Math.max(0, s(f - 1.3)), 0.65 * Math.max(0, s(f - 1.3 + Math.PI))]
      by += -0.012 + 0.022 * Math.abs(Math.cos(f))
      bodyRY = 0.06 * s(f)
      arm = [{ x: carry ? arm[0].x : 0.34 * s(f), z: arm[0].z }, { x: -0.34 * s(f), z: 0.13 }]
      expression = 'smile'
      headX = 0.05
    } else if (p === 'celebrate') {
      const j = Math.max(0, s(t * 5.2))
      by += 0.055 * j
      arm = [{ x: -0.1, z: -2.55 }, { x: -0.1, z: 2.55 }]
      elbow = [-0.35, -0.35]
      knee = [0.3 * j, 0.3 * j]
      hip = [-0.15 * j, -0.15 * j]
      headX = -0.18
      expression = 'open'
      brows = 1
    } else if (p === 'react') {
      chestX = 0.1
      headZ = 0.12
      headX = 0.06 + 0.04 * s(t * 1.2)
      arm[1] = { x: -1.05, z: 0.32 }
      elbow[1] = -1.95
      expression = 'open'
      brows = 1
    } else if (p === 'wave') {
      arm[1] = { x: -0.15, z: 2.35 }
      elbow[1] = -0.35
      elbowZ[1] = 0.35 * s(t * 8)
      headZ = -0.08
      headY = 0.1
      expression = 'smile'
      brows = 0.5
    }
    T.push(
      target(J.chest, chestX, 0, 0),
      target(J.head, headX, headY, headZ),
      target(J.body, 0, bodyRY, bodyZ),
      target(J.shoulder[0], arm[0].x, 0, arm[0].z),
      target(J.shoulder[1], arm[1].x, 0, arm[1].z),
      target(J.elbow[0], elbow[0], 0, elbowZ[0]),
      target(J.elbow[1], elbow[1], 0, elbowZ[1]),
      target(J.hip[0], hip[0], 0, 0),
      target(J.hip[1], hip[1], 0, 0),
      target(J.knee[0], knee[0], 0, 0),
      target(J.knee[1], knee[1], 0, 0),
      target(J.ankle[0], -(hip[0] + knee[0]) * 0.7, 0, 0),
      target(J.ankle[1], -(hip[1] + knee[1]) * 0.7, 0, 0),
      target(J.wrist[0], carry === 'cajado' ? 0.75 - arm[0].x * 0 : carry === 'frente' ? 0.2 : 0, 0, 0),
    )
    const k = Math.min(1, dt * 7)
    for (const { o, x, y, z } of T) {
      const v = cur.get(o)!
      v.x += (x - v.x) * k
      v.y += (y - v.y) * k
      v.z += (z - v.z) * k
      o.rotation.set(v.x, v.y, v.z)
    }
    bodyY += (by - bodyY) * Math.min(1, dt * 10)
    J.body.position.y = bodyY
    J.chest.scale.set(1 + 0.006 * breathe, 1 + 0.01 * breathe, 1 + 0.012 * breathe)
    // expressão e piscar
    face.mouths.neutral.visible = expression === 'neutral'
    face.mouths.smile.visible = expression === 'smile'
    face.mouths.open.visible = expression === 'open'
    for (const b of face.brows) b.position.y = 0.007 * brows
    let lid = 0
    if (!reduced && p !== 'still') {
      if (t > blinkAt + 0.16) blinkAt = t + 2.5 + ((t * 7.3) % 1) * 3
      if (t > blinkAt) lid = Math.sin(((t - blinkAt) / 0.16) * Math.PI)
    }
    for (const l of face.lids) l.rotation.x = l.userData.open + lid * 1.3 - brows * 0.08
    // o cajado fica sempre na vertical, apoiado no chão
    if (holder && carry === 'cajado') {
      root.updateMatrixWorld(true)
      const qw = J.wrist[0].getWorldQuaternion(new THREE.Quaternion())
      const qr = root.getWorldQuaternion(new THREE.Quaternion())
      holder.quaternion.copy(qw.invert().multiply(qr))
      const grip = holder.getWorldPosition(new THREE.Vector3())
      root.worldToLocal(grip)
      acc.hand!.position.y = 0.66 - grip.y + (p === 'celebrate' || p === 'walk' ? 0.2 : 0)
    }
    if (flame) flame.scale.y = 1.7 + (reduced ? 0 : 0.25 * s(t * 13) * s(t * 7))
  }

  update('still', 0, 1)

  /** Troca só cores/expressão ao vivo (texturas procedurais em cache compartilhado). */
  function recolorir(b: CharacterAppearance) {
    const l = resolveLook(b)
    l.skin = tomPele(l.skin)
    l.hair = tomCabelo(l.hair)
    expressaoBase = l.expressao
    skinFace.map = skinTexture(l.skin, { freckles: l.face === 'sardas', female, beard: l.beard !== 'nenhuma', hair: l.hair })
    skinFace.needsUpdate = true
    skin.color.set(l.skin)
    crease.color.set(hexShade(l.skin, -0.14))
    lipMat.color.copy(lipDe(l.skin))
    eye.map = eyeTexture(irisDe(l, b))
    eye.needsUpdate = true
    hairMat.map = hairTexture(l.hair)
    hairMat.needsUpdate = true
    lockMat.map = hairTexture(l.hair)
    lockMat.needsUpdate = true
    browMat.color.set(hexShade(l.hair, -0.02))
    const mapaTunica = fabricTexture(tomSuave(l.tunic.color), { stripes: l.tunic.stripes, trim: ouroDe(l) })
    tunicMat.map = mapaTunica
    tunicMat.needsUpdate = true
    tunicBody.map = mapaTunica
    tunicBody.needsUpdate = true
    gold.color.set(ouroDe(l))
    vestMat.map = leatherTexture(corColete(l.foot.color))
    vestMat.needsUpdate = true
    faixaMat.map = faixaTecidaTexture('#7e2f35', ouroDe(l))
    faixaMat.needsUpdate = true
    footMat.map = leatherTexture(l.foot.color)
    footMat.needsUpdate = true
    if (mantleMats && l.mantle) {
      mantleMats.outer.map = fabricTexture(tomSuave(l.mantle.color), { stripes: l.mantle.stripes, trim: l.mantle.trim, edges: true })
      mantleMats.outer.needsUpdate = true
      mantleMats.inner.color.set(hexShade(l.mantle.color, -0.05))
    }
    if (beltMat && l.belt) {
      beltMat.map = l.belt.style === 'faixa' ? fabricTexture(tomSuave(l.belt.color), {}) : leatherTexture(l.belt.color)
      beltMat.needsUpdate = true
    }
  }

  return {
    root,
    update,
    recolorir,
    dispose() {
      // libera só recursos próprios, uma vez cada; geometrias memoizadas
      // compartilhadas (userData.shared) e texturas em cache ficam intactas
      const geos = new Set<THREE.BufferGeometry>()
      const mats = new Set<THREE.Material>()
      root.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry && !m.geometry.userData.shared) geos.add(m.geometry)
        const list = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
        for (const mat of list) mats.add(mat)
        ;(o as THREE.InstancedMesh).dispose?.()
      })
      geos.forEach((g2) => g2.dispose())
      mats.forEach((m2) => m2.dispose())
    },
  }
}
