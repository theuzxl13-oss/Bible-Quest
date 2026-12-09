import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Quality3D } from './rig'
import { contactShadow } from './textures'

/*
 * PALCO DO PERSONAGEM: iluminação de três pontos (principal quente, contraluz
 * fria e preenchimento), ambiente para reflexos suaves, sombra de contato e
 * câmera enquadrada no corpo inteiro ou no retrato.
 */

export type Framing = 'corpo' | 'retrato' | 'busto' | 'rosto'

export const FRAMES: Record<Framing, { target: THREE.Vector3; height: number }> = {
  corpo: { target: new THREE.Vector3(0, 0.9, 0), height: 1.98 },
  busto: { target: new THREE.Vector3(0, 1.38, 0), height: 0.95 },
  retrato: { target: new THREE.Vector3(0, 1.6, 0), height: 0.42 },
  /** Só o rosto (miniaturas de rosto e expressão no guarda-roupa). */
  rosto: { target: new THREE.Vector3(0, 1.57, 0), height: 0.25 },
}

export function createRenderer(quality: Quality3D, canvas?: HTMLCanvasElement, preserve = false) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve, powerPreference: quality === 'alta' ? 'high-performance' : 'low-power' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.setClearColor(0x000000, 0)
  // Conferência de erros de shader: no desenvolvimento, sim (diagnóstico); em produção, não.
  // Ela chama getProgramInfoLog no primeiro uso de cada programa, o que espera a compilação
  // terminar e trava a página (760–840 ms por entrada na Central, CENA3D_MENU_AUDITORIA.md § 3.2).
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  if (quality === 'alta') {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
  }
  return renderer
}

const ambientes = new WeakMap<THREE.WebGLRenderer, THREE.Texture>()

/**
 * Libera geometrias, materiais e texturas de uma cena (as do palco são próprias: a sombra de
 * contato é um clone da textura em cache). Usado quando o renderizador dela vai embora, para
 * nenhum recurso que sobrevive prender o renderizador antigo (CENA3D_MENU_AUDITORIA.md § 3.1).
 */
export function liberarCena(scene: THREE.Object3D) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
    for (const mt of mats) {
      for (const val of Object.values(mt)) if (val instanceof THREE.Texture) val.dispose()
      mt.dispose()
    }
  })
}

export function createScene(renderer: THREE.WebGLRenderer, quality: Quality3D) {
  const scene = new THREE.Scene()
  // ambiente de reflexos: gerado uma vez por renderizador (é caro em aparelhos simples)
  let env = ambientes.get(renderer)
  if (!env) {
    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    env = pmrem.fromScene(room, 0.04).texture
    pmrem.dispose()
    room.dispose()
    ambientes.set(renderer, env)
  }
  scene.environment = env
  scene.environmentIntensity = 0.58

  // luz de fim de tarde: principal quente e dourada (como no conceito), contraluz
  // âmbar recortando cabelo/ombros e preenchimento frio de céu para o rosto não achatar
  const key = new THREE.DirectionalLight('#ffdfae', 2.45)
  key.position.set(2.3, 2.9, 2.1)
  if (quality === 'alta') {
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -1
    key.shadow.camera.right = 1
    key.shadow.camera.top = 2.2
    key.shadow.camera.bottom = -0.2
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    key.shadow.radius = 8
  }
  const rim = new THREE.DirectionalLight('#ffb877', 2.5)
  rim.position.set(-2.4, 2.6, -2.4)
  const fill = new THREE.HemisphereLight('#eaf2ff', '#5a3d24', 0.72)
  const face = new THREE.DirectionalLight('#fff1dc', 0.55)
  face.position.set(-1.4, 1.7, 3)
  scene.add(key, key.target, rim, fill, face)

  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshBasicMaterial({ map: contactShadow().clone(), transparent: true, depthWrite: false }))
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.002
  scene.add(contact)
  if (quality === 'alta') {
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.34 }))
    catcher.rotation.x = -Math.PI / 2
    catcher.receiveShadow = true
    scene.add(catcher)
  }
  return scene
}

/** Distância da câmera para caber a altura desejada. */
/**
 * Enquadramento medido no próprio personagem (reformulação visual): os corpos masculino e
 * feminino têm alturas diferentes, então o retrato, o busto e o corpo inteiro são calculados
 * pela altura real (malhas visíveis) e pela posição do osso da cabeça. Sem o osso, usa FRAMES.
 */
export function enquadrar(root: THREE.Object3D, framing: Framing): { target: THREE.Vector3; height: number } {
  root.updateMatrixWorld(true)
  let nuca: number | null = null
  root.traverse((o) => {
    if (nuca === null && (o as THREE.Bone).isBone && o.name === 'head') nuca = o.getWorldPosition(new THREE.Vector3()).y
  })
  const caixa = new THREE.Box3()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    let visivel = m.visible
    for (let p = m.parent; p && visivel; p = p.parent) visivel = p.visible
    if (m.isMesh && visivel) caixa.expandByObject(m, false)
  })
  const base = FRAMES[framing]
  if (nuca === null || caixa.isEmpty()) return base
  const topo = caixa.max.y
  const k = Math.max(0.6, Math.min(1.6, (topo - nuca) / 0.21))
  // rosto: enquadramento fechado (olhos, sobrancelhas e boca legíveis nas miniaturas pequenas)
  if (framing === 'rosto') return { target: new THREE.Vector3(0, nuca + (topo - nuca) * 0.2, 0), height: 0.21 * k }
  if (framing === 'retrato') return { target: new THREE.Vector3(0, nuca + (topo - nuca) * 0.46, 0), height: 0.4 * k }
  if (framing === 'busto') return { target: new THREE.Vector3(0, nuca - 0.1 * k, 0), height: 0.9 * k }
  return { target: new THREE.Vector3(0, topo * 0.52, 0), height: topo * 1.1 }
}

export function fitDistance(camera: THREE.PerspectiveCamera, height: number) {
  const fov = THREE.MathUtils.degToRad(camera.fov)
  const byH = height / 2 / Math.tan(fov / 2)
  const byW = height * 0.5 / 2 / (Math.tan(fov / 2) * camera.aspect)
  return Math.max(byH, byW) * 1.03
}
