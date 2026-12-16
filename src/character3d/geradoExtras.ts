import * as THREE from 'three'
import type { CharacterAppearance } from '../types'
import { CABELOS_GERADO, type CorpoGerado } from '../data/character/modeloGerado'
import { beardOf, resolveLook } from '../data/character/look'
import { buildAccessories } from './accessories'
import { buildBeard, buildHair } from './hair'
import { hairTexture } from './textures'
import type { Pose3D, Quality3D } from './rig'

/*
 * EXTRAS DO MODELO GERADO
 * Acessórios, barba e estilos de cabelo fora da forma da print entram como
 * objetos 3D separados presos ao esqueleto do modelo gerado (punho, cabeça,
 * pescoço e tronco), reaproveitando a geometria procedural. Assim nenhuma
 * opção normal do Personalizar precisa voltar ao personagem antigo.
 * A bolsa e o cabelo fundidos na malha são encolhidos em gerado.ts quando a
 * escolha pede outra forma (sem bolsa, odre, lenço ou outro cabelo).
 */

export interface ExtrasGerado {
  /** Mantém o cajado vertical/apoiado e anima a chama da lamparina. */
  update(pose: Pose3D, t: number, reduced: boolean): void
  /** Cor do cabelo ao vivo (o resto dos extras remonta com a aparência). */
  recolorir(a: CharacterAppearance): void
}

/**
 * Recorta triângulos da casca procedural que ficariam sobre o rosto do
 * gerado (a camada "escondida dentro da cabeça" do procedural aparece na
 * frente mais plana da print). Coordenadas locais da geometria.
 */
function recortarFrente(obj: THREE.Object3D, manter: (x: number, y: number, z: number) => boolean) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !m.geometry.index) return
    const geo = m.geometry.clone()
    const pos = geo.attributes.position
    const idx = geo.index!.array
    const novos: number[] = []
    for (let i = 0; i < idx.length; i += 3) {
      const cx = (pos.getX(idx[i]) + pos.getX(idx[i + 1]) + pos.getX(idx[i + 2])) / 3
      const cy = (pos.getY(idx[i]) + pos.getY(idx[i + 1]) + pos.getY(idx[i + 2])) / 3
      const cz = (pos.getZ(idx[i]) + pos.getZ(idx[i + 1]) + pos.getZ(idx[i + 2])) / 3
      if (manter(cx, cy, cz)) novos.push(idx[i], idx[i + 1], idx[i + 2])
    }
    geo.setIndex(novos)
    m.geometry = geo
  })
}

const ESCALA_MAO = 1.22
const ESCALA_CABECA = 1.1

export function montarExtrasGerado(
  root: THREE.Group,
  a: CharacterAppearance,
  corpo: CorpoGerado,
  quality: Quality3D,
): ExtrasGerado {
  const look = resolveLook(a)
  const female = corpo === 'feminino'
  const leve = quality === 'leve'
  const marcante = a.face === 'marcante'
  const osso = (nome: string) => root.getObjectByName(nome)

  const hairMat = new THREE.MeshStandardMaterial({
    map: hairTexture(look.hair), color: '#e9d9cb', roughness: 0.42,
    envMapIntensity: 0.5, side: THREE.DoubleSide,
  })
  const lockMat = hairMat.clone()

  // acessórios: a bolsa da print já está fundida na malha; os demais são
  // objetos separados. O odre substitui a bolsa (fundida encolhida).
  // cajado do masculino já vem fundido no modelo Tripo: acessório duplicaria
  const itens = look.accessories.filter((i) => i.kind !== 'bolsa' && !(corpo === 'masculino' && i.kind === 'cajado'))
  const acc = buildAccessories(itens, female, quality, marcante)

  let holder: THREE.Group | null = null
  let itemMao: THREE.Object3D | null = null
  const ehCajado = itens.some((i) => i.kind === 'cajado')
  if (acc.hand) {
    holder = new THREE.Group()
    holder.name = 'extra-mao'
    // itens de mão "na frente" sobem para a altura da cintura/peito, já que
    // o braço do gerado repousa para baixo (sem pose de carregar própria)
    holder.position.set(acc.carry === 'frente' ? -0.03 : 0, acc.carry === 'frente' ? 0.03 : -0.11, acc.carry === 'frente' ? 0.13 : 0.015)
    const dentro = new THREE.Group()
    dentro.scale.setScalar(acc.carry === 'frente' ? 1.55 : ESCALA_MAO)
    dentro.add(acc.hand)
    holder.add(dentro)
    itemMao = acc.hand
    osso('punho-d')?.add(holder)
  }
  if (acc.body) {
    // odre/alça: coordenadas internas do procedural, sobre o tronco gerado
    const g = new THREE.Group()
    g.name = 'extra-corpo'
    g.scale.setScalar(1.28)
    g.position.y = 0.1
    g.add(acc.body)
    root.add(g)
  }
  if (acc.chest) {
    const g = new THREE.Group()
    g.name = 'extra-colar'
    g.scale.setScalar(1.9)
    g.position.set(0, -0.16, 0.09)
    g.add(acc.chest)
    osso('pescoco')?.add(g)
  }

  // cabeça: lenço/louros sobre o cabelo da print; cabelo de outro estilo e
  // barba como sobreposição (o cabelo fundido é encolhido em gerado.ts)
  const cranio = osso('cranio')
  if (cranio) {
    const cabeca = new THREE.Group()
    cabeca.name = 'extra-cabeca'
    cabeca.scale.setScalar(ESCALA_CABECA)
    cabeca.position.y = -0.015
    cranio.add(cabeca)
    const estiloNativo = CABELOS_GERADO[corpo].includes(a.hairStyle)
    // cabelo/barba procedurais nascem numa cabeça mais estreita e funda que
    // a do gerado: abrir em x/z e recuar para não cobrir o rosto
    const sobreposto = new THREE.Group()
    sobreposto.scale.set(1.16, 1.05, 1.26)
    sobreposto.position.set(0, 0.01, -0.03)
    cabeca.add(sobreposto)
    if (!estiloNativo && !acc.coversHair) {
      const cabelo = buildHair(a.hairStyle, female, hairMat, {
        covered: false, lockMat, mantle: Boolean(look.mantle), leve, marcante,
      })
      if (a.hairStyle === 'raspado') cabelo.scale.setScalar(0.9)
      recortarFrente(cabelo, (x, y, z) => !(z > 0.06 && y < 0.03 && Math.abs(x) < 0.15))
      sobreposto.add(cabelo)
    }
    const barba = buildBeard(beardOf(a), female, hairMat, leve, marcante)
    if (barba) {
      recortarFrente(barba, (_x, y, z) => !(z > 0.04 && y > -0.13))
      barba.scale.set(0.94, 0.88, 1)
      barba.position.y = -0.035
      sobreposto.add(barba)
    }
    if (acc.head) {
      recortarFrente(acc.head, (x, y, z) => !(z > 0.06 && y < 0.03 && Math.abs(x) < 0.15))
      cabeca.add(acc.head)
    }
  }

  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && o.name.startsWith('extra')) m.castShadow = quality === 'alta'
  })
  const chama = root.getObjectByName('chama')

  return {
    update(pose, t, reduced) {
      if (chama) chama.scale.y = 1.7 + (reduced ? 0 : 0.25 * Math.sin(t * 13) * Math.sin(t * 7))
      if (!holder || !itemMao || !ehCajado) return
      // cajado sempre vertical e apoiado no chão, como no procedural
      root.updateMatrixWorld(true)
      const punho = osso('punho-d')
      if (!punho) return
      const qw = punho.getWorldQuaternion(new THREE.Quaternion())
      const qr = root.getWorldQuaternion(new THREE.Quaternion())
      holder.quaternion.copy(qw.invert().multiply(qr))
      const grip = holder.getWorldPosition(new THREE.Vector3())
      root.worldToLocal(grip)
      const levantar = pose === 'celebrate' || pose === 'walk' ? 0.18 : 0
      itemMao.position.y = (0.84 + levantar - grip.y) / ESCALA_MAO
    },
    recolorir(b) {
      const l = resolveLook(b)
      hairMat.map = hairTexture(l.hair)
      hairMat.needsUpdate = true
      lockMat.map = hairTexture(l.hair)
      lockMat.needsUpdate = true
    },
  }
}
