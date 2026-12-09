import * as THREE from 'three'
import type { AccessoryItem } from '../data/character/items'
import { HEAD_H, headShape } from './anatomy'
import { TUNIC_X, TUNIC_Z, tunicRadius } from './clothing'
import { deform, noise3, ribbon, rng, roundedBox, smoothstep, table } from './math'
import { fabricTexture, leatherTexture, weaveBump, wickerTexture, woodTexture } from './textures'

/*
 * ACESSÓRIOS DE ÉPOCA
 * Itens de mão são presos à mão direita; os demais ao corpo ou à cabeça.
 */

export interface AccessoryParts {
  hand?: THREE.Object3D
  /** Força da mão fechando ao segurar o item (0 a 1). */
  grip: number
  /** Pose do braço direito ao segurar (cotovelo dobrado). */
  carry: 'cajado' | 'frente' | 'pendurado' | null
  body?: THREE.Object3D
  head?: THREE.Object3D
  chest?: THREE.Object3D
  /** O cabelo é coberto (lenço). */
  coversHair: boolean
  light?: THREE.PointLight
}

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o)

export function buildAccessories(items: AccessoryItem[], female: boolean, quality: 'alta' | 'leve', marcante = false): AccessoryParts {
  const leve = quality === 'leve'
  const out: AccessoryParts = { grip: 0, carry: null, coversHair: false }
  for (const it of items) {
    switch (it.kind) {
      case 'cajado': {
        const wood = std({ map: woodTexture(), roughness: 0.75 })
        const pts: THREE.Vector3[] = []
        for (let i = 0; i <= 20; i++) {
          const y = -0.66 + i * 0.066
          pts.push(new THREE.Vector3(0.007 * Math.sin(i * 0.9), y, 0.005 * Math.cos(i * 1.3)))
        }
        // curva no alto (cajado de pastor)
        pts.push(new THREE.Vector3(0.013, 0.68, 0), new THREE.Vector3(0.045, 0.74, 0), new THREE.Vector3(0.09, 0.73, 0), new THREE.Vector3(0.105, 0.68, 0), new THREE.Vector3(0.09, 0.63, 0))
        const staff = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), leve ? 70 : 110, 0.013, leve ? 7 : 10), wood)
        staff.rotation.y = Math.PI / 2
        out.hand = staff
        out.grip = 1
        out.carry = 'cajado'
        break
      }
      case 'pergaminho': {
        const g = new THREE.Group()
        const parchment = std({ color: '#e8d7ae', roughness: 0.85 })
        const woodM = std({ map: woodTexture(), roughness: 0.7 })
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 24), parchment)
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.25, 10), woodM)
        g.add(roll, rod)
        for (const s of [-1, 1]) {
          const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), woodM)
          knob.position.y = s * 0.13
          g.add(knob)
        }
        const tie = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0025, 6, 24), std({ color: '#8e3328', roughness: 0.8 }))
        tie.rotation.x = Math.PI / 2
        g.add(tie)
        g.rotation.x = Math.PI / 2
        g.position.set(0, -0.09, 0.02)
        out.hand = g
        out.grip = 0.8
        out.carry = 'frente'
        break
      }
      case 'lamparina': {
        const g = new THREE.Group()
        const clay = std({ color: '#a8643a', roughness: 0.9 })
        const body = new THREE.LatheGeometry([[0.001, 0], [0.04, 0.004], [0.05, 0.018], [0.038, 0.03], [0.012, 0.032], [0.01, 0.026]].map(([r, y]) => new THREE.Vector2(r, y)), 28)
        deform(body, (p) => {
          if (p.z > 0) p.z *= 1 + 0.9 * smoothstep(0.01, 0.05, p.z) * (1 - Math.abs(p.x) / 0.05)
        })
        g.add(new THREE.Mesh(body, clay))
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd27a' }))
        flame.scale.set(0.7, 1.7, 0.7)
        flame.position.set(0, 0.045, 0.085)
        flame.name = 'chama'
        g.add(flame)
        if (quality === 'alta') {
          const light = new THREE.PointLight('#ffb35c', 0.6, 0.9, 2)
          light.position.copy(flame.position)
          g.add(light)
          out.light = light
        }
        g.position.set(0.0, -0.11, 0.03)
        g.rotation.y = -Math.PI / 2
        out.hand = g
        out.grip = 0.6
        out.carry = 'frente'
        break
      }
      case 'cesto': {
        const g = new THREE.Group()
        const wick = std({ map: wickerTexture(), roughness: 0.9, side: THREE.DoubleSide })
        g.add(new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.075, 0.03], [0.09, 0.09], [0.093, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 32), wick))
        const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), wick)
        bottom.rotation.x = -Math.PI / 2
        g.add(bottom)
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 8, 30, Math.PI), wick)
        handle.position.y = 0.1
        g.add(handle)
        g.position.set(0, -0.3, 0.0)
        out.hand = g
        out.grip = 0.9
        out.carry = 'pendurado'
        break
      }
      case 'bolsa':
      case 'odre': {
        const leather = std({ map: leatherTexture(it.kind === 'bolsa' ? '#7d5230' : '#7a5232'), roughness: 0.62 })
        const leatherDark = std({ map: leatherTexture('#5f3d22'), roughness: 0.66 })
        const g = new THREE.Group()
        // bolsa no quadril direito (lado esquerdo de quem olha), alça diagonal
        // do ombro esquerdo, como na referência
        const hy = 0.57
        const r = tunicRadius(hy, female)
        const bagPos = new THREE.Vector3(-(r * TUNIC_X * 0.86), hy, r * TUNIC_Z * 0.55 + 0.04)
        if (it.kind === 'bolsa') {
          const corpo = new THREE.Mesh(roundedBox(0.046, 0.045, 0.017, leve ? 18 : 28, leve ? 12 : 20), leather)
          corpo.position.copy(bagPos)
          corpo.rotation.y = -0.55
          corpo.rotation.z = 0.04
          g.add(corpo)
          // aba que fecha a bolsa, com fecho de metal
          const flap = new THREE.Mesh(roundedBox(0.048, 0.021, 0.019, leve ? 16 : 24, leve ? 10 : 16), leatherDark)
          flap.position.copy(bagPos).add(new THREE.Vector3(-0.002, 0.034, 0.002))
          flap.rotation.y = -0.55
          g.add(flap)
          const clasp = new THREE.Mesh(roundedBox(0.011, 0.013, 0.006, 12, 10), std({ color: '#c9a24a', metalness: 0.7, roughness: 0.35 }))
          clasp.position.copy(bagPos).add(new THREE.Vector3(-0.011, 0.013, 0.017))
          clasp.rotation.y = -0.55
          g.add(clasp)
          // pesponto na borda inferior
          const stitchPts: THREE.Vector3[] = []
          for (let i = 0; i <= 10; i++) {
            const a = (i / 10 - 0.5) * 1.7
            stitchPts.push(new THREE.Vector3(bagPos.x + Math.sin(a) * 0.04, hy - 0.035 + Math.cos(a) * 0.006, bagPos.z + Math.cos(a) * 0.018))
          }
          g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stitchPts), 20, 0.0016, 4), std({ color: '#e2bf6e', roughness: 0.7 })))
        } else {
          const bag = new THREE.SphereGeometry(1, leve ? 18 : 28, leve ? 12 : 20)
          deform(bag, (p) => {
            const t = 1 - 0.35 * smoothstep(0, 1, p.y)
            p.set(p.x * 0.06 * t, p.y * 0.11, p.z * 0.045 * t)
          })
          const bagM = new THREE.Mesh(bag, leather)
          bagM.position.copy(bagPos)
          bagM.rotation.y = -0.7
          g.add(bagM)
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.035, 12), leatherDark)
          neck.position.copy(bagPos).add(new THREE.Vector3(0, 0.115, 0))
          g.add(neck)
        }
        // alça a tiracolo achatada: do ombro esquerdo, pela frente e pelas costas
        const shoulder = new THREE.Vector3(0.135, 0.92, 0)
        const front: THREE.Vector3[] = []
        const back: THREE.Vector3[] = []
        for (let i = 0; i <= 12; i++) {
          const t = i / 12
          const y = THREE.MathUtils.lerp(shoulder.y, hy + 0.055, t)
          const x = THREE.MathUtils.lerp(shoulder.x, bagPos.x, t)
          const rr = tunicRadius(y, female)
          const zf = Math.sqrt(Math.max(0, 1 - (x / (rr * TUNIC_X + 0.02)) ** 2)) * (rr * TUNIC_Z + 0.02)
          front.push(new THREE.Vector3(x, y, zf))
          back.push(new THREE.Vector3(x, y, -zf))
        }
        const path = [...back.reverse(), new THREE.Vector3(0.155, 0.945, 0), ...front]
        const strapMat = std({ map: leatherTexture('#7a5a38'), roughness: 0.64, side: THREE.DoubleSide })
        const strap = new THREE.Mesh(
          ribbon(path, 0.0155, 0.0155, (pt) => new THREE.Vector3(pt.x, 0, pt.z).normalize(), leve ? 48 : 80),
          strapMat,
        )
        g.add(strap)
        out.body = g
        break
      }
      case 'lenco': {
        const cloth = new THREE.MeshPhysicalMaterial({ map: fabricTexture(it.color ?? '#d9c7a0', { stripes: '#8b5e34' }), bumpMap: weaveBump(), bumpScale: 0.6, roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#fff2d6'), sheenRoughness: 0.8, side: THREE.DoubleSide })
        const geo = new THREE.SphereGeometry(1, leve ? 44 : 72, leve ? 30 : 48)
        const u = new THREE.Vector3()
        deform(geo, (p) => {
          u.copy(p).normalize()
          const base = headShape(u, female, undefined, marcante)
          const a = Math.abs(Math.atan2(u.x, u.z))
          const lineY = table([[0, 0.6], [0.6, 0.5], [1.1, 0.0], [1.6, -0.6], [Math.PI, -1]], a)
          const m = smoothstep(lineY - 0.02, lineY + 0.08, u.y)
          if (m < 0.01) return void p.copy(base).multiplyScalar(0.95)
          p.copy(base).add(base.clone().normalize().multiplyScalar((0.2 + 0.03 * noise3(u.x * 5, u.y * 5, u.z * 5)) * HEAD_H * m))
          // tecido cai até os ombros nas costas e laterais
          if (u.y < -0.3 && a > 1.2) p.y -= 0.06 * smoothstep(-0.3, -1, u.y)
        })
        const scarf = new THREE.Mesh(geo, cloth)
        out.head = scarf
        out.coversHair = true
        break
      }
      case 'louros': {
        const g = new THREE.Group()
        const leaf = new THREE.SphereGeometry(0.017, 8, 6)
        leaf.scale(1, 0.35, 2.2)
        const n = 46
        const inst = new THREE.InstancedMesh(leaf, std({ color: '#5f7d3a', roughness: 0.6 }), n)
        const m4 = new THREE.Matrix4()
        const r = rng(41)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          const dir = new THREE.Vector3(Math.sin(a), 0.42, Math.cos(a)).normalize()
          const p = headShape(dir, female, undefined, marcante).multiplyScalar(1.16)
          const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() - 0.5, a + Math.PI / 2 + (i % 2 ? 0.5 : -0.5), 0.3))
          m4.compose(p, q, new THREE.Vector3(1, 1, 1))
          inst.setMatrixAt(i, m4)
        }
        g.add(inst)
        out.head = g
        break
      }
      case 'colar': {
        const n = 26
        const bead = new THREE.SphereGeometry(0.0065, 10, 8)
        const inst = new THREE.InstancedMesh(bead, std({ roughness: 0.4, metalness: 0.1 }), n)
        const m4 = new THREE.Matrix4()
        const cols = ['#b5562f', '#d9c7a0', '#2f6b6b', '#8a5a2b']
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2
          const front = Math.max(0, Math.cos(a))
          const p = new THREE.Vector3(Math.sin(a) * 0.07, 0.015 - 0.055 * front, Math.cos(a) * 0.062 + 0.005)
          m4.makeTranslation(p.x, p.y, p.z)
          inst.setMatrixAt(i, m4)
          inst.setColorAt(i, new THREE.Color(cols[i % cols.length]))
        }
        out.chest = inst
        break
      }
    }
  }
  return out
}
