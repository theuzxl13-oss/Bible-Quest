import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { CharacterAppearance } from '../types'
import { appearanceKey } from '../data/character/look'
import { buildCharacter, soCores, type Pose3D, type Quality3D, type Rig } from './rig'
import { montarGerado } from './gerado'
import { usaModeloGerado } from '../data/character/modeloGerado'
import { createRenderer, createScene, enquadrar, fitDistance, FRAMES, liberarCena, type Framing } from './stage'

/*
 * PONTO DE ENTRADA 3D (carregado sob demanda, fora do pacote inicial)
 * - personagem: nas combinações cobertas (visual padrão e personalização
 *   de cor/rosto/expressão e itens recoloríveis), o modelo gerado da
 *   imagem-conceito (gerado-<corpo>.glb, ou -leve); o que muda a forma
 *   (acessórios/barba/outros cabelos como objetos separados no rig;
 *   matriz em data/character/modeloGerado.ts).
 *   GLB/máscara que falham caem no procedural;
 * - createViewer: personagem ao vivo, com rotação 360°, zoom e vistas.
 * - snapshot: imagem do MESMO modelo, para miniaturas (mapa, topo, cartões),
 *   usando um único renderizador compartilhado. Assim o jogo não abre dezenas
 *   de contextos WebGL.
 */

export type View = 'frente' | 'lado' | 'costas'

/**
 * Enquadramento de retrato/rosto/busto medido na junta da cabeça do GLB.
 * O enquadramento genérico (stage) deriva a altura da cabeça da caixa das
 * malhas visíveis, que nas malhas esqueletizadas pode vir inflada antes do
 * primeiro render — o retrato do HUD mostrava o corpo inteiro minúsculo.
 * Aqui o rosto manda: retrato é cabeça e ombros, com o rosto grande.
 * Sem junta `head` (personagem procedural), usa o enquadramento do palco.
 */
export function enquadramentoFoto(root: THREE.Object3D, framing: Framing): { target: THREE.Vector3; height: number } {
  if (framing === 'corpo') return enquadrar(root, framing)
  root.updateMatrixWorld(true)
  // modelo gerado: marcador cranio no centro da cabeça (y≈1,44 de 1,70);
  // o rosto é grande e o enquadramento genérico cortava o queixo nas
  // miniaturas de Rosto/Expressão — abre um pouco e desce o alvo
  const cranio = root.getObjectByName('cranio')
  if (cranio && !root.getObjectByName('head')) {
    const y = cranio.getWorldPosition(new THREE.Vector3()).y
    if (framing === 'rosto') return { target: new THREE.Vector3(0, y - 0.03, 0), height: 0.64 }
    if (framing === 'retrato') return { target: new THREE.Vector3(0, y - 0.08, 0), height: 0.82 }
    return enquadrar(root, framing)
  }
  const cabeca = root.getObjectByName('head')
  if (!cabeca) return enquadrar(root, framing)
  const y = cabeca.getWorldPosition(new THREE.Vector3()).y
  if (framing === 'rosto') return { target: new THREE.Vector3(0, y + 0.10, 0), height: 0.50 }
  if (framing === 'retrato') return { target: new THREE.Vector3(0, y + 0.03, 0), height: 0.64 }
  return { target: new THREE.Vector3(0, y - 0.16, 0), height: 0.98 }
}

/** Fonte do modelo em uso: gerado nas combinações cobertas, procedural no resto/reserva. */
export const modeloEmUso: 'gerado-personalizacao-completa' = 'gerado-personalizacao-completa'

/**
 * Monta o personagem da qualidade pedida (alta ou leve).
 * Todas as opções normais (matriz em data/character/modeloGerado.ts):
 * modelo gerado da imagem-conceito, cores repintadas por região e
 * acessórios/barba/outros cabelos como objetos separados no rig.
 * Se o GLB ou a máscara falharem
 * (rede, arquivo ainda inexistente), cai para o procedural; sem WebGL,
 * quem chama já usa o desenho 2D. Central, viewer e snapshot compartilham
 * esta montagem, então todos mostram o mesmo modelo.
 */
export async function montar(a: CharacterAppearance, quality: Quality3D): Promise<Rig> {
  if (usaModeloGerado(a)) {
    try {
      return await montarGerado(a, quality)
    } catch {
      // reserva silenciosa só na falha de carregamento: o procedural padrão
      // é o mesmo visual de antes desta integração
    }
  }
  return buildCharacter(a, quality)
}

export interface ViewerOptions {
  quality: Quality3D
  framing: Framing
  pose: Pose3D
  controls: boolean
  autoRotate: boolean
  reduced: boolean
  onReady?: () => void
}

export interface ViewerHandle {
  setAppearance(a: CharacterAppearance): void
  setPose(p: Pose3D): void
  setView(v: View): void
  zoom(factor: number): void
  setAutoRotate(on: boolean): void
  dispose(): void
}

export function createViewer(container: HTMLElement, appearance: CharacterAppearance, opts: ViewerOptions): ViewerHandle {
  const renderer = createRenderer(opts.quality)
  const canvas = renderer.domElement
  canvas.className = 'char3d-canvas'
  container.appendChild(canvas)
  const scene = createScene(renderer, opts.quality)
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 30)
  let frame = FRAMES[opts.framing]
  let enquadrado = false
  let rig: Rig | null = null
  let key = ''
  let pose = opts.pose
  let disposed = false

  let pedido = 0
  let ultima: CharacterAppearance | null = null
  const setAppearance = (a: CharacterAppearance) => {
    const k = appearanceKey(a)
    if (k === key) return
    key = k
    // só mudou cor no mesmo modelo: troca ao vivo, sem remontar nem recarregar
    // (cruzar gerado↔procedural remonta: ex. cor dos olhos, que é procedural)
    if (rig?.recolorir && ultima && soCores(ultima, a) && usaModeloGerado(ultima) === usaModeloGerado(a)) {
      ultima = a
      rig.recolorir(a)
      return
    }
    ultima = a
    const meu = ++pedido
    montar(a, opts.quality).then(async (next) => {
      if (disposed || meu !== pedido) return next.dispose()
      // compila os shaders sem travar a página (KHR_parallel_shader_compile quando disponível)
      const tmp = new THREE.Scene()
      tmp.environment = scene.environment
      tmp.add(next.root)
      if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(tmp, camera).catch(() => undefined)
      tmp.remove(next.root)
      if (disposed || meu !== pedido) return next.dispose()
      if (rig) {
        scene.remove(rig.root)
        rig.dispose()
      }
      rig = next
      scene.add(rig.root)
      if (!enquadrado) {
        // primeiro personagem: o enquadramento passa a ser medido nele (altura e cabeça reais)
        enquadrado = true
        frame = enquadramentoFoto(rig.root, opts.framing)
        controls.target.copy(frame.target)
        baseDist = 0
        resize()
      }
      container.classList.remove('is-loading')
      opts.onReady?.()
    })
  }
  setAppearance(appearance)

  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(frame.target)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minPolarAngle = 0.55
  controls.maxPolarAngle = 1.75
  controls.enabled = opts.controls
  controls.enableZoom = opts.controls
  controls.autoRotate = opts.autoRotate && !opts.reduced
  controls.autoRotateSpeed = 1.6
  controls.addEventListener('start', () => (controls.autoRotate = false))
  // sem controles, o personagem não captura o toque (a página continua rolando);
  // com controles, o arrasto horizontal gira e o vertical rola a página
  canvas.style.touchAction = opts.controls ? 'pan-y' : 'auto'
  if (!opts.controls) canvas.style.pointerEvents = 'none'

  let baseDist = 0
  const resize = () => {
    const w = Math.max(1, container.clientWidth)
    const h = Math.max(1, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.quality === 'alta' ? 2 : 1.25))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const d = fitDistance(camera, frame.height)
    if (!baseDist) {
      camera.position.copy(frame.target).add(new THREE.Vector3(0.14, 0.06, 1).setLength(d))
    } else {
      const off = camera.position.clone().sub(controls.target)
      camera.position.copy(controls.target).add(off.setLength((off.length() * d) / baseDist))
    }
    baseDist = d
    controls.minDistance = d * 0.35
    controls.maxDistance = d * 1.6
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(container)

  // animação apenas quando visível
  let visible = true
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting)
    loop()
  })
  io.observe(container)
  let last = performance.now()
  let t = 0
  let viewAnim: { from: number; to: number; start: number } | null = null
  const minFrame = opts.quality === 'leve' ? 1 / 30 : 0
  const tick = () => {
    const now = performance.now()
    const passou = (now - last) / 1000
    if (passou < minFrame) return
    const dt = Math.min(0.05, passou)
    last = now
    t += dt
    if (viewAnim) {
      const k = Math.min(1, (performance.now() - viewAnim.start) / 600)
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      const az = viewAnim.from + (viewAnim.to - viewAnim.from) * e
      const off = camera.position.clone().sub(controls.target)
      const sph = new THREE.Spherical().setFromVector3(off)
      sph.theta = az
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph))
      if (k >= 1) viewAnim = null
    }
    rig?.update(pose, t, dt, opts.reduced)
    controls.update(dt)
    renderer.render(scene, camera)
  }
  const loop = () => renderer.setAnimationLoop(!disposed && visible && document.visibilityState !== 'hidden' ? tick : null)
  const onVis = () => loop()
  document.addEventListener('visibilitychange', onVis)
  loop()
  renderer.render(scene, camera)

  return {
    setAppearance,
    setPose(p) {
      pose = p
    },
    setView(v) {
      controls.autoRotate = false
      const off = camera.position.clone().sub(controls.target)
      const sph = new THREE.Spherical().setFromVector3(off)
      let to = v === 'frente' ? 0 : v === 'lado' ? Math.PI / 2 : Math.PI
      // menor caminho
      while (to - sph.theta > Math.PI) to -= Math.PI * 2
      while (sph.theta - to > Math.PI) to += Math.PI * 2
      viewAnim = { from: sph.theta, to, start: performance.now() }
    },
    zoom(f) {
      const off = camera.position.clone().sub(controls.target)
      const d = THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance)
      camera.position.copy(controls.target).add(off.setLength(d))
    },
    setAutoRotate(on) {
      controls.autoRotate = on && !opts.reduced
    },
    dispose() {
      disposed = true
      renderer.setAnimationLoop(null)
      document.removeEventListener('visibilitychange', onVis)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      if (rig) {
        scene.remove(rig.root)
        // liberar o rig não afeta a Central nem as fotos (o GLB em cache fica)
        rig.dispose()
      }
      liberarCena(scene)
      scene.environment?.dispose()
      renderer.dispose()
      // sem forceContextLoss(): ele bloqueia a página até a GPU terminar (1–10 s medidos na saída da
      // Central). Sem nada mais prendendo o renderizador, o contexto some quando o coletor de lixo o
      // recolher (CENA3D_MENU_AUDITORIA.md § 3.3 e § 7).
      canvas.remove()
    },
  }
}

// ---------- miniaturas ----------

let shared: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; quality: Quality3D } | null = null
const images = new Map<string, string>()
const rigs = new Map<string, Rig>()
let queue: Promise<unknown> = Promise.resolve()

export interface SnapshotOptions {
  quality: Quality3D
  pose: Pose3D
  framing: Framing
  width: number
  height: number
  /** Instante da animação (para quadros de caminhada). */
  time?: number
  /** Ângulo da câmera em torno do personagem (0 = frente levemente de lado). */
  azimuth?: number
}

export function snapshotKey(a: CharacterAppearance, o: SnapshotOptions) {
  return `${appearanceKey(a)}|${o.quality}|${o.pose}|${o.framing}|${o.width}x${o.height}|${o.time ?? 0}|${o.azimuth ?? 0.14}`
}

export function cachedSnapshot(a: CharacterAppearance, o: SnapshotOptions) {
  return images.get(snapshotKey(a, o))
}

export function snapshot(a: CharacterAppearance, o: SnapshotOptions): Promise<string> {
  const k = snapshotKey(a, o)
  const hit = images.get(k)
  if (hit) return Promise.resolve(hit)
  const job = queue.then(
    () =>
      new Promise<string>((resolve) => {
        const run = async () => {
          const again = images.get(k)
          if (again) return resolve(again)
          if (!shared || shared.quality !== o.quality) {
            if (shared) {
              // outra qualidade: o renderizador das fotos é trocado; solta os personagens e o palco dele
              for (const r of rigs.values()) {
                shared.scene.remove(r.root)
                r.dispose()
              }
              rigs.clear()
              liberarCena(shared.scene)
              shared.scene.environment?.dispose()
              shared.renderer.dispose()
            }
            const renderer = createRenderer(o.quality, undefined, true)
            shared = { renderer, scene: createScene(renderer, o.quality), camera: new THREE.PerspectiveCamera(26, 1, 0.05, 30), quality: o.quality }
          }
          const { renderer, scene, camera } = shared
          const ak = `${appearanceKey(a)}|${o.quality}`
          let rig = rigs.get(ak)
          if (!rig) {
            rig = await montar(a, o.quality)
            rigs.set(ak, rig)
            if (rigs.size > 4) {
              const [oldK, old] = rigs.entries().next().value!
              old.dispose()
              rigs.delete(oldK)
            }
          }
          scene.add(rig.root)
          rig.update(o.pose, o.time ?? 0.6, 10)
          if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera).catch(() => undefined)
          const scale = Math.min(2, window.devicePixelRatio || 1)
          renderer.setPixelRatio(scale)
          renderer.setSize(o.width, o.height, false)
          camera.aspect = o.width / o.height
          camera.updateProjectionMatrix()
          const f = enquadramentoFoto(rig.root, o.framing)
          const d = fitDistance(camera, f.height)
          const az = o.azimuth ?? 0.14
          camera.position.set(Math.sin(az) * d, f.target.y + d * 0.06, Math.cos(az) * d)
          camera.lookAt(f.target)
          renderer.render(scene, camera)
          const url = renderer.domElement.toDataURL('image/png')
          scene.remove(rig.root)
          images.set(k, url)
          if (images.size > 300) images.delete(images.keys().next().value!)
          resolve(url)
        }
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
        if (ric) ric(() => void run(), { timeout: 120 })
        else setTimeout(() => void run(), 0)
      }),
  )
  queue = job.catch(() => undefined)
  return job
}
