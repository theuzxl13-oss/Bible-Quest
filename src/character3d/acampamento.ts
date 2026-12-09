import * as THREE from 'three'
import type { CharacterAppearance } from '../types'
import { appearanceKey } from '../data/character/look'
import { montar } from './runtime'
import { createRenderer } from './stage'
import { soCores, type Pose3D, type Quality3D, type Rig } from './rig'

/*
 * CENA 3D DO ACAMPAMENTO (Central do Jogador; redesign visual 1.0)
 * - Composição da imagem-conceito aprovada: luz de dia, tenda listrada à
 *   esquerda, mesa da Biblioteca e fogueira à frente dela, personagem em
 *   destaque no centro-direita, placa do Desafio diário e baú de Recompensas
 *   à direita, colinas, pinheiros e montanhas ao fundo. Tudo procedural.
 * - Acampamento de aventura em meio à natureza, de dia. Tudo é geometria
 *   e textura geradas aqui (sem arquivos extras para baixar): céu, cordilheiras
 *   com névoa, florestas, rochas, caminho, tendas, fogueira, baú, quadro de
 *   missões, mesa de estudos e os elementos que o jogador libera com o progresso
 *   (src/data/acampamento.ts, sem mudanças). Sem cidades nem construções urbanas.
 * - O personagem é o MESMO modelo 3D do criador (montar), no centro.
 * - Um único renderizador. Na qualidade "leve": sem sombras, 30 quadros por
 *   segundo e menos partículas. A animação para quando a cena não está visível.
 * - Os rótulos clicáveis são botões HTML posicionados sobre os objetos
 *   (acessíveis por teclado e leitores de tela); tocar no próprio objeto 3D
 *   tem o mesmo efeito.
 */

export type AlvoAcampamento = 'personagem' | 'tenda' | 'mesa' | 'quadro' | 'bau'

export interface CampOptions {
  quality: Quality3D
  reduced: boolean
  /** Elementos liberados (ver src/data/acampamento.ts). */
  elementos: string[]
  /** Há baú pronto para abrir no mapa: o baú do acampamento fica aberto e brilhando. */
  bauPronto: boolean
  /** Rótulos HTML que acompanham cada alvo. */
  rotulos: Map<AlvoAcampamento, HTMLElement>
  onSelect(alvo: AlvoAcampamento): void
  onReady?(): void
}

export interface CampHandle {
  setAppearance(a: CharacterAppearance): void
  /** Toca um gesto (comemoração, descoberta, aceno) e volta à espera. */
  gesto(p: Pose3D, segundos?: number): void
  /**
   * Destrói a cena. Com `perderContexto`, libera a GPU na hora com forceContextLoss(), que BLOQUEIA
   * a página até a GPU terminar: só usar com o aplicativo fora da tela (CENA3D_MENU_AUDITORIA.md § 3.3).
   */
  dispose(opcoes?: { perderContexto?: boolean }): void
}

/**
 * CENTRAL PERSISTENTE: a mesma cena serve a todas as visitas da sessão.
 * - pausar(): sai da página sem destruir nada; para laço, intervalo, observadores e eventos e solta
 *   o contêiner, os rótulos e os callbacks da tela que saiu;
 * - retomar(): volta à página com o contêiner, os rótulos e os callbacks da tela nova; o personagem
 *   acena de novo, como numa chegada. Nada é reconstruído nem recompilado.
 */
export interface CentralHandle extends CampHandle {
  pausar(): void
  retomar(container: HTMLElement, rotulos: Map<AlvoAcampamento, HTMLElement>, onSelect: (a: AlvoAcampamento) => void, onReady?: () => void): void
  /** O personagem já está na cena. */
  readonly pronta: boolean
  readonly pausada: boolean
}

// ---------- materiais e utilidades ----------

const lerp = THREE.MathUtils.lerp

/**
 * Telas (canvas) das texturas desenhadas UMA vez por sessão: todas são determinísticas (sementes
 * fixas), então recriar a cena (outra qualidade, novo elemento) reaproveita o desenho. Cada cena
 * cria as suas CanvasTexture sobre a mesma tela; descartar a textura não apaga a tela.
 */
const telas = new Map<string, HTMLCanvasElement>()
function tela(chave: string, largura: number, altura: number, desenhar: (g: CanvasRenderingContext2D) => void) {
  let c = telas.get(chave)
  if (!c) {
    c = document.createElement('canvas')
    c.width = largura
    c.height = altura
    desenhar(c.getContext('2d')!)
    telas.set(chave, c)
  }
  return c
}

function criarMateriais(quality: Quality3D) {
  const cache = new Map<string, THREE.Material>()
  // texturas geradas em código (nenhum arquivo novo); na qualidade "leve", sem textura
  const grao = quality === 'leve' ? null : texturaGrao()
  const veios = quality === 'leve' ? null : texturaVeios()
  const hsl = { h: 0, s: 0, l: 0 }
  const std = (cor: string, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const k = cor + JSON.stringify(extra)
    let m = cache.get(k)
    if (!m) {
      new THREE.Color(cor).getHSL(hsl)
      // marrons médios e escuros = madeira (veios); o resto ganha só um grão discreto
      const madeira = hsl.h > 0.04 && hsl.h < 0.13 && hsl.s > 0.25 && hsl.l < 0.5
      // grão só em superfícies grandes de pedra e lona (claras); o resto, cor lisa
      const pedraOuLona = !madeira && hsl.s < 0.22 && hsl.l > 0.45
      const map = extra.map ?? (madeira ? veios : pedraOuLona ? grao : null)
      m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.88, metalness: 0, flatShading: quality === 'alta', ...extra, map })
      cache.set(k, m)
    }
    return m
  }
  return { std, cache }
}

/** Grão discreto (terra, pedra, tecido): variação de tom em manchas pequenas. */
function texturaGrao() {
  const c = tela('grao', 128, 128, (g) => {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 128, 128)
    let semente = 7
    const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 900; i++) {
      const v = 200 + Math.floor(aleatorio() * 55)
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(aleatorio() * 128, aleatorio() * 128, 1 + aleatorio() * 3, 1 + aleatorio() * 3)
    }
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Veios de madeira: faixas onduladas em tons próximos. */
function texturaVeios() {
  const c = tela('veios', 128, 128, (g) => {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 2) {
      const v = 205 + Math.round(Math.sin(y * 0.45) * 22 + Math.sin(y * 0.13) * 14)
      g.strokeStyle = `rgb(${v},${v},${v})`
      g.lineWidth = 1.5
      g.beginPath()
      for (let x = 0; x <= 128; x += 8) g.lineTo(x, y + Math.sin(x * 0.08 + y * 0.3) * 1.6)
      g.stroke()
    }
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

type Mats = ReturnType<typeof criarMateriais>

function malha(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

/** Textura de tecido listrado (tendas e estandarte). */
function texturaListrada(base: string, listra: string, n = 6) {
  const c = tela(`listrada|${base}|${listra}|${n}`, 128, 128, (g) => {
    g.fillStyle = base
    g.fillRect(0, 0, 128, 128)
    g.fillStyle = listra
    for (let i = 0; i < n; i++) g.fillRect((i * 128) / n, 0, 128 / n / 3, 128)
    // trama discreta
    g.globalAlpha = 0.08
    g.fillStyle = '#000'
    for (let y = 0; y < 128; y += 3) g.fillRect(0, y, 128, 1)
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Mancha suave e redonda (fumaça, brilho, sombra). */
function texturaMancha(cor = '255,255,255') {
  const c = tela(`mancha|${cor}`, 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    gr.addColorStop(0, `rgba(${cor},1)`)
    gr.addColorStop(1, `rgba(${cor},0)`)
    g.fillStyle = gr
    g.fillRect(0, 0, 64, 64)
  })
  return new THREE.CanvasTexture(c)
}

// ---------- paisagem ----------

function construirCeu() {
  const geo = new THREE.SphereGeometry(220, 24, 12)
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { topo: { value: new THREE.Color('#3d8fd1') }, meio: { value: new THREE.Color('#a5dcf6') }, horizonte: { value: new THREE.Color('#eaf6e3') } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader:
      'uniform vec3 topo; uniform vec3 meio; uniform vec3 horizonte; varying vec3 vP; void main(){ float h = clamp(vP.y, -0.1, 1.0); vec3 c = mix(horizonte, meio, smoothstep(0.0, 0.18, h)); c = mix(c, topo, smoothstep(0.18, 0.75, h)); gl_FragColor = vec4(c, 1.0); }',
  })
  const ceu = new THREE.Mesh(geo, mat)
  ceu.renderOrder = -1
  return ceu
}

function construirNuvens(m: Mats) {
  const g = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#eaf4ff', emissiveIntensity: 0.55, fog: false, flatShading: false, transparent: true, opacity: 0.95 })
  m.cache.set('nuvem', mat)
  const geo = new THREE.IcosahedronGeometry(1, 1)
  const nuvens: [number, number, number, number][] = [
    [-72, 52, -170, 8],
    [-28, 62, -190, 6],
    [18, 56, -185, 7],
    [58, 64, -180, 9],
    [104, 50, -160, 7],
    [-112, 44, -150, 6],
  ]
  for (const [x, y, z, s] of nuvens) {
    const n = new THREE.Group()
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(geo, mat)
      b.position.set((i - 2.5) * s * 0.72, Math.sin(i * 1.7) * s * 0.28 + (i % 2) * s * 0.18, Math.cos(i) * s * 0.3)
      b.scale.set(s * (1 - Math.abs(i - 2.5) * 0.16), s * 0.34, s * 0.5)
      n.add(b)
    }
    n.position.set(x, y, z)
    g.add(n)
  }
  return g
}

function alturaTerreno(x: number, z: number) {
  const d = Math.hypot(x, z)
  if (d < 9) return 0
  const k = Math.min(1, (d - 9) / 30)
  return k * k * (3 + 2.2 * Math.sin(x * 0.11) + 1.8 * Math.cos(z * 0.09 + x * 0.05))
}

function construirChao() {
  const geo = new THREE.PlaneGeometry(160, 160, 80, 80)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const cores: number[] = []
  const terra = new THREE.Color('#c99a63')
  const caminho = new THREE.Color('#bd9260')
  const grama = new THREE.Color('#79b34e')
  const gramaLonge = new THREE.Color('#4e7f3a')
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    pos.setY(i, alturaTerreno(x, z))
    const d = Math.hypot(x, z * 1.2)
    const ruido = Math.sin(x * 1.3) * Math.cos(z * 1.1) * 0.5 + 0.5
    if (d < 4.6) c.copy(terra)
    else if (d < 7.5) c.copy(terra).lerp(grama, (d - 4.6) / 2.9)
    else c.copy(grama).lerp(gramaLonge, Math.min(1, (d - 7.5) / 25))
    // caminho de terra: vem da frente da câmera, passa ao lado do personagem
    // e some entre a tenda e a placa, como na referência
    const eixo = 0.55 + Math.sin(z * 0.22) * 0.9 - Math.max(0, z) * 0.12
    if (Math.abs(x - eixo) < 0.95 + Math.max(0, -z) * 0.025) c.lerp(caminho, 0.8)
    c.offsetHSL(0, 0, (ruido - 0.5) * 0.05)
    cores.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3))
  geo.computeVertexNormals()
  const mapa = texturaChao()
  const chao = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: mapa }))
  chao.receiveShadow = true
  return chao
}

/** Terra com cascalho e tufos (repetida no chão). */
function texturaChao() {
  const c = tela('chao', 256, 256, (g) => {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, 256, 256)
    let semente = 11
    const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 2200; i++) {
      const v = 185 + Math.floor(aleatorio() * 70)
      g.fillStyle = `rgb(${v},${v - 4},${v - 12})`
      const r = 0.6 + aleatorio() * 2.2
      g.beginPath()
      g.arc(aleatorio() * 256, aleatorio() * 256, r, 0, Math.PI * 2)
      g.fill()
    }
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(40, 40)
  return t
}

function construirPedrasDoCaminho(m: Mats) {
  const g = new THREE.Group()
  const geo = new THREE.CylinderGeometry(1, 1, 0.06, 7)
  for (let i = 0; i < 30; i++) {
    const z = 2.6 - i * 0.62
    const x = 0.55 + Math.sin(z * 0.22) * 0.9 - Math.max(0, z) * 0.12 + (i % 2 ? 0.34 : -0.34) + Math.sin(i * 7.3) * 0.12
    const p = malha(geo, m.std(i % 3 ? '#a59a8a' : '#968a78'), x, alturaTerreno(x, z) + 0.02, z)
    const s = 0.22 + (Math.sin(i * 3.1) * 0.5 + 0.5) * 0.14
    p.scale.set(s, 1, s * 0.8)
    p.rotation.y = i
    p.castShadow = false
    g.add(p)
  }
  return g
}

function construirMontanhas(m: Mats) {
  const g = new THREE.Group()
  const picos: [number, number, number, number][] = [
    [-95, -175, 40, 30],
    [-50, -190, 46, 38],
    [-5, -200, 40, 30],
    [45, -185, 50, 42],
    [100, -170, 36, 28],
    [-140, -150, 30, 22],
    [150, -140, 30, 24],
  ]
  picos.forEach(([x, z, r, h], i) => {
    const monte = malha(new THREE.ConeGeometry(r, h, 10), m.std(i % 2 ? '#7d97b4' : '#6b87a6'), x, h / 2 - 2, z)
    monte.rotation.y = i
    monte.castShadow = false
    g.add(monte)
    const neve = malha(new THREE.ConeGeometry(r * 0.24, h * 0.24, 10), m.std('#f4f8fb'), x, h - 2 - h * 0.12 + 0.2, z)
    neve.rotation.y = i
    neve.castShadow = false
    g.add(neve)
  })
  return g
}

/** Cordilheira média em musgo, com névoa (ocupa o lugar das antigas cidades). */
function construirCordilheira(m: Mats) {
  const g = new THREE.Group()
  const morros: [number, number, number, number, string][] = [
    [-70, -95, 26, 16, '#6f9a4e'],
    [-35, -88, 22, 13, '#639146'],
    [0, -100, 30, 18, '#77a454'],
    [34, -86, 24, 14, '#67964a'],
    [72, -96, 28, 17, '#639146'],
    [-105, -80, 22, 12, '#6f9a4e'],
    [108, -78, 22, 12, '#67964a'],
  ]
  morros.forEach(([x, z, r, h, cor], i) => {
    const morro = malha(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.std(cor), x, -1, z)
    morro.scale.set(1.5, h / r, 1)
    morro.rotation.y = i
    morro.castShadow = false
    g.add(morro)
  })
  return g
}

/** Florestas em instâncias (uma malha por tipo): ciprestes e árvores de copa redonda. */
function construirFlorestas(m: Mats, quality: Quality3D) {
  const g = new THREE.Group()
  let semente = 3
  const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647)
  const pontos: [number, number, number][] = []
  // laterais e fundo do acampamento, longe do caminho (x ≈ 0) e do centro
  const total = quality === 'leve' ? 60 : 110
  for (let i = 0; i < total * 3 && pontos.length < total; i++) {
    const x = (aleatorio() * 2 - 1) * 46
    const z = -6 - aleatorio() * 52
    const corredor = Math.abs(x - (0.55 + Math.sin(z * 0.22) * 0.9)) < 3.4 + Math.max(0, -z) * 0.05
    if (corredor || Math.hypot(x, z) < 9) continue
    pontos.push([x, z, 0.8 + aleatorio() * 0.9])
  }
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 5), m.std('#4e3420'), pontos.length)
  const ciprestes = pontos.filter((_, i) => i % 3 !== 0)
  const redondas = pontos.filter((_, i) => i % 3 === 0)
  const copaC = new THREE.InstancedMesh(new THREE.ConeGeometry(0.62, 1.7, 7), m.std('#2e5d33'), ciprestes.length)
  // camadas do pinheiro (base larga, meio e ponta), cada uma uma instância só
  const copaC2 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.48, 1.45, 7), m.std('#38703c'), ciprestes.length)
  const copaC3 = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 1.2, 7), m.std('#468548'), ciprestes.length)
  const copaR = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.9, 0), m.std('#55803c'), redondas.length)
  const mt = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const esc = new THREE.Vector3()
  const pos = new THREE.Vector3()
  pontos.forEach(([x, z, s], i) => {
    const y = alturaTerreno(x, z)
    tronco.setMatrixAt(i, mt.compose(pos.set(x, y + 0.35 * s, z), q.identity(), esc.set(s, s, s)))
  })
  ciprestes.forEach(([x, z, s], i) => {
    const y = alturaTerreno(x, z)
    const alto = 0.9 + (i % 4) * 0.08
    copaC.setMatrixAt(i, mt.compose(pos.set(x, y + 1.15 * s, z), q.setFromAxisAngle(pos.clone().set(0, 1, 0), x), esc.set(s, s * alto, s)))
    copaC2.setMatrixAt(i, mt.compose(pos.set(x, y + (1.15 + 0.72 * alto) * s, z), q.setFromAxisAngle(pos.clone().set(0, 1, 0), x + 1), esc.set(s, s * alto, s)))
    copaC3.setMatrixAt(i, mt.compose(pos.set(x, y + (1.15 + 1.38 * alto) * s, z), q.setFromAxisAngle(pos.clone().set(0, 1, 0), x + 2), esc.set(s, s * alto, s)))
  })
  redondas.forEach(([x, z, s], i) => {
    const y = alturaTerreno(x, z)
    copaR.setMatrixAt(i, mt.compose(pos.set(x, y + 1.25 * s, z), q.setFromAxisAngle(pos.clone().set(0, 1, 0), z), esc.set(s * 1.1, s * 0.85, s * 1.1)))
  })
  for (const im of [tronco, copaC, copaC2, copaC3, copaR]) {
    im.castShadow = false
    im.receiveShadow = true
    im.instanceMatrix.needsUpdate = true
    g.add(im)
  }
  return g
}

/** Tufos de grama em volta do acampamento, fora do caminho e da área central. */
function construirTufos(m: Mats, quality: Quality3D) {
  let semente = 19
  const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647)
  const total = quality === 'leve' ? 70 : 170
  const geo = new THREE.ConeGeometry(0.1, 0.36, 4)
  const tufos = new THREE.InstancedMesh(geo, m.std('#5f9a3e'), total)
  const mt = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const pos = new THREE.Vector3()
  const esc = new THREE.Vector3()
  let n = 0
  for (let i = 0; i < total * 4 && n < total; i++) {
    const a = aleatorio() * Math.PI * 2
    const r = 3.6 + aleatorio() * 7
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.9 - 1.5
    if (z > 1.6 || Math.abs(x - (0.55 + Math.sin(z * 0.22) * 0.9)) < 1.15) continue
    const k = 0.55 + aleatorio() * 0.6
    tufos.setMatrixAt(n++, mt.compose(pos.set(x, alturaTerreno(x, z) + 0.12 * k, z), q.setFromAxisAngle(esc.set(0, 1, 0), a), esc.set(k, k, k)))
  }
  tufos.count = n
  tufos.castShadow = false
  tufos.receiveShadow = true
  tufos.instanceMatrix.needsUpdate = true
  // flores do campo: uma instância só, cor por instância
  const grupo = new THREE.Group()
  grupo.add(tufos)
  const nFlores = quality === 'leve' ? 24 : 56
  const flores = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ roughness: 0.8 }), nFlores)
  const coresFlor = ['#f6e27a', '#ffffff', '#f2a7c3', '#c9a7eb'].map((c) => new THREE.Color(c))
  let nf = 0
  for (let i = 0; i < nFlores * 4 && nf < nFlores; i++) {
    const a = aleatorio() * Math.PI * 2
    const r = 3.4 + aleatorio() * 6.5
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r * 0.9 - 1.2
    if (z > 1.4 || Math.abs(x - (0.55 + Math.sin(z * 0.22) * 0.9)) < 1.2) continue
    flores.setMatrixAt(nf, mt.compose(pos.set(x, alturaTerreno(x, z) + 0.16, z), q.identity(), esc.set(1, 0.8, 1)))
    flores.setColorAt(nf, coresFlor[nf % coresFlor.length])
    nf++
  }
  flores.count = nf
  flores.castShadow = false
  flores.instanceMatrix.needsUpdate = true
  if (flores.instanceColor) flores.instanceColor.needsUpdate = true
  grupo.add(flores)
  return grupo
}

/** Formações rochosas nas laterais (emolduram o acampamento). */
function construirRochedos(m: Mats) {
  const g = new THREE.Group()
  const grupos: [number, number, number][] = [
    [-8.5, -1.5, 1.4], [-11, -6.5, 1.8], [9.2, -2.5, 1.5], [12, -8, 2], [-6.8, 3.2, 0.9], [7.2, 3.4, 1],
  ]
  grupos.forEach(([x, z, s], i) => {
    for (let k = 0; k < 3; k++) {
      const r = malha(new THREE.DodecahedronGeometry(0.6, 0), m.std(k % 2 ? '#8a8172' : '#9a9080'), x + (k - 1) * 0.55 * s, 0, z + Math.sin(i + k) * 0.4)
      const sk = s * (1 - k * 0.22)
      r.scale.set(sk, sk * (0.75 + (k % 2) * 0.3), sk * 0.85)
      r.position.y = alturaTerreno(r.position.x, r.position.z) + 0.25 * sk
      r.rotation.set(i * 0.7 + k, i + k * 1.3, 0)
      r.castShadow = false
      g.add(r)
    }
  })
  return g
}

function cipreste(m: Mats, x: number, z: number, s: number) {
  const g = new THREE.Group()
  g.add(malha(new THREE.CylinderGeometry(0.09, 0.13, 0.7, 6), m.std('#5a3d24'), 0, 0.35, 0))
  const camadas: [number, number, number, string][] = [
    [0.66, 1.5, 1.15, '#2e5d33'],
    [0.52, 1.3, 1.85, '#38703c'],
    [0.36, 1.1, 2.5, '#468548'],
  ]
  for (const [r, h, y, cor] of camadas) g.add(malha(new THREE.ConeGeometry(r, h, 8), m.std(cor), 0, y, 0))
  g.position.set(x, alturaTerreno(x, z), z)
  g.scale.setScalar(s)
  return g
}

function arbusto(m: Mats, x: number, z: number, s: number, cor = '#5da244') {
  const b = malha(new THREE.IcosahedronGeometry(0.4, 0), m.std(cor), x, 0.22 * s + alturaTerreno(x, z), z)
  b.scale.set(s, s * 0.7, s)
  return b
}

function pedra(m: Mats, x: number, z: number, s: number, rot = 0) {
  const p = malha(new THREE.DodecahedronGeometry(0.5, 0), m.std('#9c9283'), x, 0.18 * s, z)
  p.scale.set(s, s * 0.6, s * 0.85)
  p.rotation.set(rot, rot * 2, 0)
  return p
}

// ---------- objetos do acampamento ----------

function construirTenda(m: Mats, largura: number, fundo: number, altura: number, base: string, listra: string) {
  const g = new THREE.Group()
  const w = largura / 2
  const d = fundo / 2
  const h = altura
  // telhado em duas águas + parede do fundo
  const v = [
    // esquerda
    -w, 0, d, -w, 0, -d, 0, h, -d,
    -w, 0, d, 0, h, -d, 0, h, d,
    // direita
    w, 0, d, 0, h, d, 0, h, -d,
    w, 0, d, 0, h, -d, w, 0, -d,
    // fundo
    -w, 0, -d, w, 0, -d, 0, h, -d,
  ]
  const uv = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0.5, 1]
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const tex = texturaListrada(base, listra, 7)
  tex.repeat.set(2, 1)
  const tecido = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide })
  m.cache.set(`tenda-${base}-${listra}-${largura}`, tecido)
  g.add(malha(geo, tecido))
  // entrada escura com brilho quente no fundo e abas abertas amarradas
  const porta = new THREE.BufferGeometry()
  porta.setAttribute('position', new THREE.Float32BufferAttribute([-w * 0.52, 0, d - 0.02, w * 0.52, 0, d - 0.02, 0, h * 0.8, d - 0.02], 3))
  porta.computeVertexNormals()
  g.add(malha(porta, m.std('#33200f', { side: THREE.DoubleSide })))
  const brilhoPorta = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.5, h * 0.34),
    new THREE.MeshBasicMaterial({ map: texturaMancha('255,176,92'), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }),
  )
  brilhoPorta.position.set(0, h * 0.2, d + 0.01)
  g.add(brilhoPorta)
  for (const lado of [-1, 1]) {
    const aba = new THREE.BufferGeometry()
    aba.setAttribute('position', new THREE.Float32BufferAttribute([0, h, d, lado * w * 0.6, 0, d, lado * w * 1.08, 0, d + 0.42], 3))
    aba.setAttribute('uv', new THREE.Float32BufferAttribute([0.5, 1, 0, 0, 1, 0], 2))
    aba.computeVertexNormals()
    g.add(malha(aba, tecido))
    // laço que segura a aba aberta
    const laco = malha(new THREE.TorusGeometry(0.055, 0.018, 5, 10), m.std('#8e4a2a'), lado * w * 0.78, h * 0.34, d + 0.24)
    laco.rotation.y = lado * 0.6
    g.add(laco)
  }
  // mastros da frente e do fundo, cumeeira e ponteiras
  const madeira = m.std('#6b4a2b')
  const mastro = new THREE.CylinderGeometry(0.04, 0.045, h + 0.42, 7)
  g.add(malha(mastro, madeira, 0, (h + 0.42) / 2, d + 0.05))
  g.add(malha(mastro, madeira, 0, (h + 0.42) / 2, -d - 0.05))
  const cumeeira = malha(new THREE.CylinderGeometry(0.035, 0.035, fundo + 0.34, 7), madeira, 0, h + 0.03, 0)
  cumeeira.rotation.x = Math.PI / 2
  g.add(cumeeira)
  const ponteira = new THREE.SphereGeometry(0.06, 8, 6)
  g.add(malha(ponteira, madeira, 0, h + 0.44, d + 0.05), malha(ponteira, madeira, 0, h + 0.44, -d - 0.05))
  // cordas de sustentação com estacas nos quatro cantos
  const cordaMat = m.std('#a8895c')
  const estacaGeo = new THREE.CylinderGeometry(0.02, 0.03, 0.3, 5)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const topo = new THREE.Vector3(sx * w * 0.92, h * 0.42, sz * d * 0.96)
      const chao = new THREE.Vector3(sx * (w + 0.55), 0.05, sz * (d + 0.4))
      const meio = topo.clone().add(chao).multiplyScalar(0.5)
      const corda = malha(new THREE.CylinderGeometry(0.012, 0.012, topo.distanceTo(chao), 4), cordaMat, meio.x, meio.y, meio.z)
      corda.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), chao.clone().sub(topo).normalize())
      corda.castShadow = false
      g.add(corda)
      const estaca = malha(estacaGeo, madeira, chao.x, 0.1, chao.z)
      estaca.rotation.z = sx * 0.35
      g.add(estaca)
    }
  }
  // tapete na entrada
  const tapete = malha(new THREE.BoxGeometry(w * 1.15, 0.025, 0.72), m.std('#9c4a34'), 0, 0.015, d + 0.42)
  tapete.castShadow = false
  g.add(tapete)
  const faixa = malha(new THREE.BoxGeometry(w * 1.15, 0.028, 0.1), m.std('#d9a441'), 0, 0.016, d + 0.68)
  faixa.castShadow = false
  g.add(faixa)
  return g
}

function construirFogueira(m: Mats, quality: Quality3D) {
  const g = new THREE.Group()
  // cinzas no centro e anel de pedras de tamanhos variados
  const cinza = malha(new THREE.CircleGeometry(0.46, 14), m.std('#6e6257'), 0, 0.012, 0)
  cinza.rotation.x = -Math.PI / 2
  cinza.castShadow = false
  g.add(cinza)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.sin(i * 3.7) * 0.08
    const s = 0.3 + (Math.sin(i * 5.3) * 0.5 + 0.5) * 0.16
    g.add(pedra(m, Math.cos(a) * 0.52, Math.sin(a) * 0.52, s, i))
  }
  // troncos cruzados com pontas claras de corte
  const tora = new THREE.CylinderGeometry(0.055, 0.07, 0.8, 7)
  const ponta = new THREE.CylinderGeometry(0.056, 0.056, 0.02, 7)
  for (let i = 0; i < 4; i++) {
    const t = malha(tora, m.std(i % 2 ? '#5a3a20' : '#4a2f1a'), 0, 0.09 + (i % 2) * 0.05, 0)
    t.rotation.set(Math.PI / 2 - 0.3, (i / 4) * Math.PI * 2 + 0.4, 0, 'YXZ')
    g.add(t)
    const corte = malha(ponta, m.std('#c9a06a'), Math.sin((i / 4) * Math.PI * 2 + 0.4) * 0.36, 0.2, Math.cos((i / 4) * Math.PI * 2 + 0.4) * 0.36)
    corte.rotation.copy(t.rotation)
    g.add(corte)
  }
  // brasas acesas entre os troncos
  const brasaGeo = new THREE.IcosahedronGeometry(0.045, 0)
  const brasaMat = new THREE.MeshBasicMaterial({ color: '#ff7a26' })
  m.cache.set('brasa-viva', brasaMat)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const b = new THREE.Mesh(brasaGeo, brasaMat)
    b.position.set(Math.cos(a) * 0.16, 0.05, Math.sin(a) * 0.16)
    b.scale.y = 0.6
    g.add(b)
  }
  const brasa = malha(new THREE.CircleGeometry(0.32, 10), new THREE.MeshBasicMaterial({ color: '#ff6a1c' }), 0, 0.02, 0)
  brasa.rotation.x = -Math.PI / 2
  g.add(brasa)
  const chamas: THREE.Mesh[] = []
  // chamas em gota (perfil de torno), translúcidas e em camadas — não cones sólidos
  const perfil = [[0, 0], [0.15, 0.04], [0.19, 0.2], [0.14, 0.45], [0.06, 0.7], [0.015, 0.88], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y))
  const geoChama = new THREE.LatheGeometry(perfil, quality === 'alta' ? 12 : 9)
  const cores = ['#f26a12', '#ff9e2c', '#ffd76a']
  cores.forEach((cor, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.5 + i * 0.18, depthWrite: false })
    m.cache.set(`chama-${i}`, mat)
    for (let j = 0; j < (i === 2 ? 1 : 3); j++) {
      const c = new THREE.Mesh(geoChama, mat)
      const a = (j / 3) * Math.PI * 2 + i
      const esc = 1 - i * 0.24
      c.scale.set(esc, esc * (0.92 + j * 0.07), esc)
      c.position.set(i === 2 ? 0 : Math.cos(a) * 0.1, 0.06, i === 2 ? 0 : Math.sin(a) * 0.1)
      c.userData.fase = i * 1.7 + j * 2.3
      c.userData.esc = esc
      chamas.push(c)
      g.add(c)
    }
  })
  const luz = new THREE.PointLight('#ff9a3c', quality === 'alta' ? 7 : 5, 7, 1.6)
  luz.position.set(0, 0.7, 0)
  g.add(luz)
  const brilhoTex = texturaMancha('255,170,90')
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }))
  halo.scale.set(2.2, 2.2, 1)
  halo.position.set(0, 0.55, 0)
  g.add(halo)
  const chaoQuente = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ map: brilhoTex, transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending }))
  chaoQuente.rotation.x = -Math.PI / 2
  chaoQuente.position.y = 0.015
  g.add(chaoQuente)
  // fumaça e faíscas
  const fumacaTex = texturaMancha('200,190,180')
  const fumaca: THREE.Sprite[] = []
  for (let i = 0; i < (quality === 'alta' ? 6 : 3); i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumacaTex, transparent: true, opacity: 0, depthWrite: false }))
    s.userData.fase = i / 6
    fumaca.push(s)
    g.add(s)
  }
  const nFaiscas = quality === 'alta' ? 36 : 14
  const fp = new Float32Array(nFaiscas * 3)
  const faiscas = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(fp, 3)), new THREE.PointsMaterial({ color: '#ffc06a', size: 0.04, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  g.add(faiscas)
  const animar = (t: number) => {
    for (const c of chamas) {
      const f = c.userData.fase as number
      const esc = c.userData.esc as number
      c.scale.set(esc * (1 + Math.sin(t * 9 + f) * 0.12), esc * (1 + Math.sin(t * 13 + f * 2) * 0.2), esc * (1 + Math.cos(t * 8 + f) * 0.12))
      c.rotation.y = t * 0.6 + f
      c.rotation.z = Math.sin(t * 6 + f) * 0.09
    }
    luz.intensity = (quality === 'alta' ? 7 : 5) * (0.85 + Math.sin(t * 17) * 0.08 + Math.sin(t * 7.3) * 0.07)
    for (const s of fumaca) {
      const k = (t * 0.12 + (s.userData.fase as number)) % 1
      s.position.set(Math.sin(k * 6 + (s.userData.fase as number) * 9) * 0.15, 0.8 + k * 2.2, 0)
      s.scale.setScalar(0.35 + k * 1.1)
      ;(s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.22
    }
    for (let i = 0; i < nFaiscas; i++) {
      const k = (t * 0.35 + i / nFaiscas) % 1
      fp[i * 3] = Math.sin(i * 12.9 + k * 4) * 0.25 * k
      fp[i * 3 + 1] = 0.25 + k * 1.6
      fp[i * 3 + 2] = Math.cos(i * 7.7 + k * 3) * 0.25 * k
    }
    faiscas.geometry.attributes.position.needsUpdate = true
  }
  return { grupo: g, animar }
}

function construirBau(m: Mats, pronto: boolean) {
  const g = new THREE.Group()
  const madeira = m.std('#96622f')
  const madeiraEscura = m.std('#7a4c22')
  const metal = m.std('#8d939c', { metalness: 0.65, roughness: 0.38, flatShading: false })
  const ouro = m.std('#e0b44c', { metalness: 0.6, roughness: 0.35, flatShading: false })
  // pés curtos: o baú apoia no chão, como na referência
  for (const [x, z] of [[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]])
    g.add(malha(new THREE.BoxGeometry(0.1, 0.09, 0.1), madeiraEscura, x, 0.045, z))
  const corpo = new THREE.Group()
  corpo.position.y = 0.09
  corpo.add(malha(new THREE.BoxGeometry(0.78, 0.42, 0.5), madeira, 0, 0.21, 0))
  // tábuas da frente e das laterais (frisos finos)
  for (const y of [0.1, 0.24, 0.37]) {
    corpo.add(malha(new THREE.BoxGeometry(0.79, 0.018, 0.012), madeiraEscura, 0, y, 0.252))
    corpo.add(malha(new THREE.BoxGeometry(0.012, 0.018, 0.51), madeiraEscura, -0.392, y, 0))
    corpo.add(malha(new THREE.BoxGeometry(0.012, 0.018, 0.51), madeiraEscura, 0.392, y, 0))
  }
  // cintas de metal verticais com rebites
  const rebite = new THREE.SphereGeometry(0.016, 6, 5)
  for (const x of [-0.3, 0.3]) {
    corpo.add(malha(new THREE.BoxGeometry(0.07, 0.44, 0.52), metal, x, 0.21, 0))
    for (const y of [0.06, 0.21, 0.36]) corpo.add(malha(rebite, metal, x, y, 0.265))
  }
  corpo.add(malha(new THREE.BoxGeometry(0.8, 0.05, 0.52), madeiraEscura, 0, 0.025, 0))
  // fechadura: placa, argola e buraco da chave
  corpo.add(malha(new THREE.BoxGeometry(0.13, 0.16, 0.035), metal, 0, 0.36, 0.26))
  const argola = malha(new THREE.TorusGeometry(0.045, 0.012, 6, 14), metal, 0, 0.3, 0.285)
  corpo.add(argola)
  const buraco = malha(new THREE.CircleGeometry(0.02, 10), m.std('#1d130b'), 0, 0.39, 0.28)
  corpo.add(buraco)
  corpo.add(malha(new THREE.BoxGeometry(0.016, 0.035, 0.01), m.std('#1d130b'), 0, 0.365, 0.28))
  // alças laterais
  for (const lado of [-1, 1]) {
    const alca = malha(new THREE.TorusGeometry(0.075, 0.016, 6, 14, Math.PI), metal, lado * 0.4, 0.24, 0)
    alca.rotation.set(0, Math.PI / 2, Math.PI)
    corpo.add(alca)
    corpo.add(malha(new THREE.BoxGeometry(0.03, 0.09, 0.16), metal, lado * 0.395, 0.27, 0))
  }
  // tampa arqueada com dobradiça atrás, tábuas e cintas
  const tampa = new THREE.Group()
  tampa.position.set(0, 0.42, -0.25)
  const arco = malha(new THREE.CylinderGeometry(0.26, 0.26, 0.78, 14, 1, false, 0, Math.PI), madeira, 0, 0, 0.25)
  arco.rotation.z = Math.PI / 2
  tampa.add(arco)
  for (const x of [-0.3, 0.3]) {
    const fita = malha(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 14, 1, false, 0, Math.PI), metal, x, 0, 0.25)
    fita.rotation.z = Math.PI / 2
    tampa.add(fita)
  }
  const cintaCentral = malha(new THREE.CylinderGeometry(0.268, 0.268, 0.09, 14, 1, false, 0, Math.PI), madeiraEscura, 0, 0, 0.25)
  cintaCentral.rotation.z = Math.PI / 2
  tampa.add(cintaCentral)
  // tampas laterais do arco
  for (const lado of [-1, 1]) {
    const lateral = malha(new THREE.CircleGeometry(0.26, 14, 0, Math.PI), madeiraEscura, lado * 0.39, 0, 0.25)
    lateral.rotation.y = lado * Math.PI / 2
    tampa.add(lateral)
  }
  corpo.add(tampa)
  g.add(corpo)
  let animar = (_t: number) => {}
  if (pronto) {
    const brilho = new THREE.PointLight('#ffd166', 4, 2.5, 1.5)
    brilho.position.set(0, 0.95, 0)
    g.add(brilho)
    const luzInterna = malha(new THREE.PlaneGeometry(0.64, 0.42), new THREE.MeshBasicMaterial({ color: '#ffe7a0' }), 0, 0.53, 0)
    luzInterna.rotation.x = -Math.PI / 2
    g.add(luzInterna)
    // moedas e uma gema espreitando da abertura
    const moeda = new THREE.CylinderGeometry(0.045, 0.045, 0.012, 10)
    for (let i = 0; i < 8; i++) {
      const a = i * 2.2
      const mo = malha(moeda, ouro, Math.cos(a) * 0.22, 0.55 + (i % 3) * 0.015, Math.sin(a) * 0.13)
      mo.rotation.set(Math.sin(i) * 0.4, i, Math.cos(i) * 0.4)
      g.add(mo)
    }
    g.add(malha(new THREE.OctahedronGeometry(0.055), m.std('#b8456e', { roughness: 0.25 }), 0.12, 0.6, 0.05))
    const tex = texturaMancha('255,214,120')
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))
    aura.position.set(0, 1.0, 0)
    aura.scale.setScalar(1.4)
    g.add(aura)
    const estrela = new THREE.OctahedronGeometry(0.05)
    const brilhos = Array.from({ length: 6 }, (_, i) => {
      const b = new THREE.Mesh(estrela, new THREE.MeshBasicMaterial({ color: '#fff3c4' }))
      b.userData.fase = i
      g.add(b)
      return b
    })
    animar = (t) => {
      tampa.rotation.x = -0.95 + Math.sin(t * 2) * 0.05
      aura.material.opacity = 0.45 + Math.sin(t * 3) * 0.12
      for (const b of brilhos) {
        const k = (t * 0.4 + (b.userData.fase as number) / 6) % 1
        const a = (b.userData.fase as number) * 1.05
        b.position.set(Math.cos(a) * 0.3, 0.8 + k * 0.7, Math.sin(a) * 0.2)
        b.scale.setScalar(Math.sin(k * Math.PI))
        b.rotation.y = t * 3
      }
    }
  }
  return { grupo: g, animar }
}

/**
 * Papel do quadro, sem texto (0.17.3): um sol nascente (o desafio de cada dia)
 * sobre três bilhetes presos por alfinetes. É só decoração; o acesso é o rótulo
 * "Desafio diário" e a placa "Missões" do HUD.
 */
function texturaQuadro() {
  const c = tela('quadro', 256, 192, (g) => {
    g.fillStyle = '#efe0bb'
    g.fillRect(0, 0, 256, 192)
    g.strokeStyle = 'rgba(92, 61, 34, 0.35)'
    g.lineWidth = 3
    g.strokeRect(8, 8, 240, 176)
    // sol nascente
    g.fillStyle = '#d9a441'
    g.beginPath()
    g.arc(128, 62, 22, Math.PI, 0)
    g.fill()
    g.strokeStyle = '#d9a441'
    g.lineWidth = 4
    g.lineCap = 'round'
    for (let i = 1; i < 8; i++) {
      const a = Math.PI + (i * Math.PI) / 8
      g.beginPath()
      g.moveTo(128 + Math.cos(a) * 30, 62 + Math.sin(a) * 30)
      g.lineTo(128 + Math.cos(a) * 40, 62 + Math.sin(a) * 40)
      g.stroke()
    }
    g.fillStyle = 'rgba(92, 61, 34, 0.55)'
    g.fillRect(70, 64, 116, 3)
    // três bilhetes presos por alfinetes
    const bilhetes: [number, number, number][] = [[44, 84, -0.06], [104, 80, 0.04], [164, 86, -0.03]]
    for (const [x, y, r] of bilhetes) {
      g.save()
      g.translate(x + 24, y + 30)
      g.rotate(r)
      g.fillStyle = 'rgba(0, 0, 0, 0.12)'
      g.fillRect(-22, -26, 48, 60)
      g.fillStyle = '#fbf3df'
      g.fillRect(-24, -30, 48, 60)
      g.fillStyle = 'rgba(92, 61, 34, 0.4)'
      for (let i = 0; i < 4; i++) g.fillRect(-16, -12 + i * 11, 32 - (i % 2) * 10, 3)
      g.fillStyle = '#a63a2a'
      g.beginPath()
      g.arc(0, -24, 4, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function construirQuadro(m: Mats) {
  const g = new THREE.Group()
  const madeira = m.std('#7a4c22')
  const madeiraClara = m.std('#96622f')
  // postes grossos com ponteiras e pés
  for (const x of [-0.78, 0.78]) {
    g.add(malha(new THREE.BoxGeometry(0.11, 2.15, 0.11), madeira, x, 1.07, 0))
    g.add(malha(new THREE.BoxGeometry(0.17, 0.09, 0.17), madeiraClara, x, 2.18, 0))
    g.add(malha(new THREE.BoxGeometry(0.2, 0.12, 0.2), madeira, x, 0.06, 0))
  }
  // travessas horizontais (topo e base da placa)
  g.add(malha(new THREE.BoxGeometry(1.78, 0.13, 0.14), madeira, 0, 2.06, 0.01))
  g.add(malha(new THREE.BoxGeometry(1.7, 0.11, 0.12), madeira, 0, 0.82, 0.01))
  // painel de tábuas com pergaminho por cima
  g.add(malha(new THREE.BoxGeometry(1.52, 1.14, 0.07), madeiraClara, 0, 1.44, 0))
  for (const y of [1.15, 1.44, 1.73]) g.add(malha(new THREE.BoxGeometry(1.53, 0.02, 0.012), madeira, 0, y, 0.038))
  const papel = new THREE.MeshStandardMaterial({ map: texturaQuadro(), roughness: 1 })
  m.cache.set('quadro-papel', papel)
  g.add(malha(new THREE.PlaneGeometry(1.34, 0.98), papel, 0, 1.44, 0.045))
  // bilhetes soltos sobre o pergaminho, presos por alfinetes (sem texto: o
  // nome "Desafio diário" é o botão HTML sobre a placa)
  const bilhete = new THREE.PlaneGeometry(0.3, 0.4)
  const papelSolto = m.std('#fbf3df', { side: THREE.DoubleSide })
  const alfinete = new THREE.SphereGeometry(0.022, 8, 6)
  ;[[-0.42, 1.22, -0.05], [0, 1.26, 0.03], [0.42, 1.21, -0.02]].forEach(([x, y, r]) => {
    const b = malha(bilhete, papelSolto, x, y, 0.06)
    b.rotation.z = r
    b.castShadow = false
    g.add(b)
    g.add(malha(alfinete, m.std('#b03a2a'), x, y + 0.17, 0.075))
    for (let i = 0; i < 3; i++) {
      const linha = malha(new THREE.BoxGeometry(0.2 - (i % 2) * 0.06, 0.014, 0.004), m.std('#9a8266'), x, y + 0.06 - i * 0.09, 0.065)
      linha.rotation.z = r
      linha.castShadow = false
      g.add(linha)
    }
  })
  return g
}

function construirMesa(m: Mats) {
  const g = new THREE.Group()
  const madeira = m.std('#8a5a2e')
  const madeiraEscura = m.std('#6e4423')
  // tampo de três tábuas grossas
  for (let i = 0; i < 3; i++) g.add(malha(new THREE.BoxGeometry(1.24, 0.07, 0.23), i % 2 ? madeiraEscura : madeira, 0, 0.74, -0.24 + i * 0.24))
  for (const [x, z] of [[-0.54, -0.28], [0.54, -0.28], [-0.54, 0.28], [0.54, 0.28]])
    g.add(malha(new THREE.BoxGeometry(0.09, 0.74, 0.09), madeiraEscura, x, 0.37, z))
  // travessas entre as pernas
  g.add(malha(new THREE.BoxGeometry(1.08, 0.06, 0.05), madeiraEscura, 0, 0.18, 0.28))
  g.add(malha(new THREE.BoxGeometry(1.08, 0.06, 0.05), madeiraEscura, 0, 0.18, -0.28))
  g.add(malha(new THREE.BoxGeometry(0.05, 0.06, 0.56), madeiraEscura, -0.54, 0.18, 0))
  g.add(malha(new THREE.BoxGeometry(0.05, 0.06, 0.56), madeiraEscura, 0.54, 0.18, 0))
  // plaquinha de madeira no canto (o nome "Biblioteca" é o botão HTML sobre ela)
  const poste = malha(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6), madeiraEscura, -0.5, 0.98, -0.24)
  g.add(poste)
  const plaquinha = malha(new THREE.BoxGeometry(0.52, 0.2, 0.035), madeira, -0.34, 1.14, -0.24)
  plaquinha.rotation.z = -0.03
  g.add(plaquinha)
  g.add(malha(new THREE.BoxGeometry(0.54, 0.035, 0.045), madeiraEscura, -0.34, 1.25, -0.24))
  // livro aberto com capa e páginas
  const pagina = m.std('#f7efda')
  g.add(malha(new THREE.BoxGeometry(0.52, 0.025, 0.36), m.std('#7a2e22'), -0.05, 0.79, 0.08))
  for (const lado of [-1, 1]) {
    const p = malha(new THREE.BoxGeometry(0.24, 0.02, 0.33), pagina, -0.05 + lado * 0.12, 0.815, 0.08)
    p.rotation.z = -lado * 0.1
    g.add(p)
    for (let i = 0; i < 3; i++) {
      const linha = malha(new THREE.BoxGeometry(0.16, 0.004, 0.016), m.std('#a68d64'), -0.05 + lado * 0.12, 0.828, 0.0 + i * 0.08)
      linha.rotation.z = -lado * 0.1
      linha.castShadow = false
      g.add(linha)
    }
  }
  // pilha de livros fechados, com páginas claras e lombada colorida
  const cores = ['#31527e', '#a03a2c', '#4d7a44']
  cores.forEach((c, i) => {
    const livro = new THREE.Group()
    livro.add(malha(new THREE.BoxGeometry(0.3, 0.055, 0.22), m.std(c), 0, 0, 0))
    livro.add(malha(new THREE.BoxGeometry(0.285, 0.04, 0.205), pagina, 0.012, 0, 0))
    livro.position.set(0.42, 0.805 + i * 0.058, -0.14)
    livro.rotation.y = i * 0.28 - 0.15
    g.add(livro)
  })
  // pergaminhos enrolados com pontas e fita
  for (let i = 0; i < 2; i++) {
    const rolo = new THREE.Group()
    const tubo = malha(new THREE.CylinderGeometry(0.042, 0.042, 0.4, 10), m.std('#ecd9ac'), 0, 0, 0)
    tubo.rotation.z = Math.PI / 2
    rolo.add(tubo)
    for (const lado of [-1, 1]) {
      const tampaRolo = malha(new THREE.CylinderGeometry(0.046, 0.046, 0.02, 10), m.std('#d9bd82'), lado * 0.2, 0, 0)
      tampaRolo.rotation.z = Math.PI / 2
      rolo.add(tampaRolo)
    }
    const fita = malha(new THREE.TorusGeometry(0.045, 0.012, 5, 12), m.std('#a03a2c'), 0.05, 0, 0)
    fita.rotation.y = Math.PI / 2
    rolo.add(fita)
    rolo.position.set(-0.38, 0.82, 0.12 + i * 0.13)
    rolo.rotation.y = 0.25 * i - 0.1
    g.add(rolo)
  }
  // lamparina acesa no canto da mesa
  g.add(malha(new THREE.CylinderGeometry(0.07, 0.09, 0.03, 10), m.std('#8c6a2a', { metalness: 0.5, roughness: 0.4 }), 0.5, 0.79, 0.22))
  const chamaLamparina = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 8), new THREE.MeshBasicMaterial({ color: '#ffb02e' }))
  chamaLamparina.position.set(0.5, 0.87, 0.22)
  m.cache.set('chama-lamparina', chamaLamparina.material as THREE.Material)
  g.add(chamaLamparina)
  return g
}

function barril(m: Mats, x: number, z: number) {
  const g = new THREE.Group()
  g.add(malha(new THREE.CylinderGeometry(0.26, 0.24, 0.62, 10), m.std('#7d5230'), 0, 0.31, 0))
  for (const y of [0.12, 0.5]) g.add(malha(new THREE.TorusGeometry(0.262, 0.015, 4, 14), m.std('#3d2b1f'), 0, y, 0).rotateX(Math.PI / 2))
  g.position.set(x, 0, z)
  return g
}

// ---------- elementos liberados com o progresso ----------

function jarros(m: Mats) {
  const g = new THREE.Group()
  const perfil = [new THREE.Vector2(0, 0), new THREE.Vector2(0.12, 0.02), new THREE.Vector2(0.17, 0.15), new THREE.Vector2(0.14, 0.3), new THREE.Vector2(0.07, 0.38), new THREE.Vector2(0.08, 0.44)]
  const geo = new THREE.LatheGeometry(perfil, 10)
  ;[[0, 0, 1], [0.32, 0.1, 0.8], [0.15, -0.28, 0.9]].forEach(([x, z, s], i) => {
    const j = malha(geo, m.std(i % 2 ? '#b0623a' : '#c47a48'), x, 0, z)
    j.scale.setScalar(s)
    g.add(j)
  })
  return g
}

function palmeira(m: Mats, s: number) {
  const g = new THREE.Group()
  const tronco = m.std('#8a6a44')
  let y = 0
  let x = 0
  for (let i = 0; i < 7; i++) {
    const seg = malha(new THREE.CylinderGeometry(0.09 - i * 0.004, 0.11 - i * 0.004, 0.42, 6), tronco, x, y + 0.21, 0)
    seg.rotation.z = -0.06 * i
    g.add(seg)
    y += 0.4
    x += 0.03 * i
  }
  const folha = m.std('#4f8a3a', { side: THREE.DoubleSide })
  for (let i = 0; i < 7; i++) {
    const f = malha(new THREE.ConeGeometry(0.14, 1.3, 4), folha, x, y, 0)
    f.scale.set(1, 1, 0.25)
    f.geometry.translate(0, 0.65, 0)
    f.rotation.set(0, (i / 7) * Math.PI * 2, 1.15 + (i % 2) * 0.2, 'YXZ')
    g.add(f)
  }
  g.scale.setScalar(s)
  return g
}

function lanterna(m: Mats) {
  const g = new THREE.Group()
  g.add(malha(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), m.std('#5a3d24'), 0, 0.75, 0))
  g.add(malha(new THREE.BoxGeometry(0.28, 0.03, 0.03), m.std('#5a3d24'), 0.12, 1.48, 0))
  const lamp = malha(new THREE.BoxGeometry(0.12, 0.16, 0.12), new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 1.6 }), 0.24, 1.36, 0)
  m.cache.set(`lanterna-${Math.random()}`, lamp.material as THREE.Material)
  g.add(lamp)
  return g
}

function estandarte(m: Mats) {
  const g = new THREE.Group()
  g.add(malha(new THREE.CylinderGeometry(0.04, 0.045, 3, 6), m.std('#5a3d24'), 0, 1.5, 0))
  g.add(malha(new THREE.SphereGeometry(0.07, 8, 6), m.std('#e0b44c', { metalness: 0.6, roughness: 0.4 }), 0, 3.03, 0))
  const c = tela('estandarte', 64, 96, (x) => {
    x.fillStyle = '#8e3328'
    x.fillRect(0, 0, 64, 96)
    x.fillStyle = '#e0b44c'
    x.fillRect(0, 8, 64, 4)
    x.fillRect(0, 84, 64, 4)
    // lamparina estilizada
    x.beginPath()
    x.ellipse(32, 52, 16, 8, 0, 0, Math.PI * 2)
    x.fill()
    x.beginPath()
    x.moveTo(32, 26)
    x.quadraticCurveTo(40, 36, 32, 44)
    x.quadraticCurveTo(24, 36, 32, 26)
    x.fill()
  })
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  const geo = new THREE.PlaneGeometry(0.62, 0.95, 8, 1)
  const pano = malha(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.95 }), 0.33, 2.45, 0)
  m.cache.set('estandarte', pano.material as THREE.Material)
  g.add(pano)
  const base = geo.attributes.position.array.slice() as Float32Array
  const animar = (t: number) => {
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const bx = base[i * 3]
      p.setZ(i, Math.sin(t * 2.4 + bx * 6) * 0.06 * (bx + 0.31))
    }
    p.needsUpdate = true
  }
  return { grupo: g, animar }
}

function poco(m: Mats) {
  const g = new THREE.Group()
  g.add(malha(new THREE.CylinderGeometry(0.55, 0.6, 0.6, 12, 1, true), m.std('#a39784', { side: THREE.DoubleSide }), 0, 0.3, 0))
  g.add(malha(new THREE.TorusGeometry(0.56, 0.07, 5, 14), m.std('#958a78'), 0, 0.6, 0).rotateX(Math.PI / 2))
  const agua = malha(new THREE.CircleGeometry(0.5, 12), m.std('#3d6f8c', { roughness: 0.2 }), 0, 0.35, 0)
  agua.rotation.x = -Math.PI / 2
  g.add(agua)
  for (const x of [-0.55, 0.55]) g.add(malha(new THREE.BoxGeometry(0.07, 1.3, 0.07), m.std('#5a3d24'), x, 0.65, 0))
  g.add(malha(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), m.std('#5a3d24'), 0, 1.2, 0).rotateZ(Math.PI / 2))
  g.add(malha(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 8), m.std('#7d5230'), 0.2, 0.85, 0))
  return g
}

function ovelhas(m: Mats) {
  const g = new THREE.Group()
  const la = m.std('#f1ebdf')
  const escuro = m.std('#3a3029')
  const cabecas: THREE.Object3D[] = []
  ;[[0, 0, 0], [1.1, 0.5, 1.2], [-0.9, 0.7, -0.6]].forEach(([x, z, r], i) => {
    const o = new THREE.Group()
    const corpo = malha(new THREE.IcosahedronGeometry(0.32, 1), la, 0, 0.42, 0)
    corpo.scale.set(1.25, 0.9, 0.9)
    o.add(corpo)
    const cab = malha(new THREE.BoxGeometry(0.16, 0.18, 0.2), escuro, 0.42, 0.5, 0)
    cab.userData.fase = i * 1.3
    cabecas.push(cab)
    o.add(cab)
    for (const [lx, lz] of [[-0.2, -0.12], [-0.2, 0.12], [0.2, -0.12], [0.2, 0.12]]) o.add(malha(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 4), escuro, lx, 0.11, lz))
    o.position.set(x, 0, z)
    o.rotation.y = r
    g.add(o)
  })
  const animar = (t: number) => {
    for (const c of cabecas) c.position.y = 0.46 + Math.sin(t * 0.9 + (c.userData.fase as number)) * 0.06
  }
  return { grupo: g, animar }
}

function jardim(m: Mats) {
  const g = new THREE.Group()
  const caule = m.std('#4f7a35')
  const cores = ['#e8a1b5', '#f2d36b', '#f4f0e8', '#b98ad6']
  for (let i = 0; i < 26; i++) {
    const lado = i % 2 ? 1 : -1
    const z = -1.4 - (i >> 1) * 0.9
    const x = 0.55 + Math.sin(z * 0.22) * 0.9 + lado * (1.25 + Math.sin(i * 5.1) * 0.2)
    g.add(malha(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 3), caule, x, 0.11, z))
    g.add(malha(new THREE.IcosahedronGeometry(0.05, 0), m.std(cores[i % 4]), x, 0.24, z))
    if (i % 3 === 0) g.add(arbusto(m, x + lado * 0.3, z + 0.2, 0.55, '#6b9a44'))
  }
  return g
}

// ---------- disposição (larga no computador, compacta no celular) ----------

/**
 * [x, z] na tela larga, [x, z] na tela estreita e, opcionalmente, a escala na
 * tela estreita. Só a posição e o tamanho na cena mudam; quais são os elementos
 * e quando são liberados continua igual (src/data/acampamento.ts).
 *
 * Tela estreita (0.17.2): composição própria em três planos, para que nada
 * dispute o espaço do personagem, que fica no centro:
 * - perto, nas laterais: fogueira (à esquerda) e baú (à direita);
 * - meio: mesa (esquerda), jarros e quadro (direita), lanternas no caminho;
 * - fundo: tendas, barris e estandarte à esquerda; poço, palmeiras e ovelhas
 *   à direita, aparecendo acima dos objetos da frente.
 */
const POSICOES: Record<string, [number, number, number, number, number?]> = {
  // tela larga | tela estreita (celular em pé, composição da referência):
  // tenda à esquerda ao fundo, mesa e fogueira à frente dela, personagem no
  // centro-direita, placa à direita ao fundo e baú à frente dela
  tenda: [-3.6, -3.0, -1.25, -3.4, 0.82],
  fogueira: [-1.35, 0.55, -0.45, 0.5, 0.68],
  mesa: [-2.9, -0.7, -0.88, -1.2, 0.85],
  quadro: [2.6, -3.6, 1.12, -3.0, 0.8],
  bau: [1.55, -0.7, 0.82, -0.75, 0.82],
  barris: [-4.7, -1.3, -1.7, -2.6, 0.8],
  jarros: [-2.1, -1.9, -1.35, -2.2, 0.75],
  palmeiras: [4.2, -7.6, 2.2, -10.5],
  lanternas: [2.1, -1.6, 1.55, -4.6],
  'tenda-grande': [-5.6, -7.0, -2.6, -11.5],
  estandarte: [-1.4, -4.2, -0.9, -7.0],
  poco: [4.1, -5.6, 1.7, -5.2, 0.75],
  ovelhas: [5.0, -9.2, 2.6, -12.5],
}

/**
 * Tablet em pé (0.17.3): para alguns objetos, um ponto intermediário [x, z]
 * entre a tela larga e a estreita, para que fiquem inteiros no quadro. A
 * posição segue em linha reta da tela larga até este ponto e dele até a tela
 * estreita (E_MEIO é o fator de tela estreita de um tablet de 768 × 1024).
 */
const E_MEIO = 0.64
const MEIO: Record<string, [number, number]> = {
  poco: [2.2, -5.4],
  barris: [-2.6, -2.2],
  'tenda-grande': [-3.2, -10.5],
  quadro: [1.7, -3.4],
  tenda: [-2.4, -3.4],
}

export function createCamp(container0: HTMLElement, appearance: CharacterAppearance, opts: CampOptions): CentralHandle {
  // tudo o que vem da tela que mostra a cena é trocável (retomar) e solto ao pausar
  let container: HTMLElement | null = container0
  let rotulos = opts.rotulos
  let aoSelecionar = opts.onSelect
  let aoPronto = opts.onReady
  // as opções guardadas não seguram os rótulos nem os callbacks da 1ª tela (a cena vive a sessão toda)
  opts = { ...opts, rotulos: new Map(), onSelect: () => undefined, onReady: undefined }
  const { quality, reduced } = opts
  const renderer = createRenderer(quality)
  renderer.setClearColor('#8fd0f2', 1)
  renderer.toneMappingExposure = 0.98
  const canvas = renderer.domElement
  canvas.className = 'camp-canvas'
  container0.appendChild(canvas)

  const scene = new THREE.Scene()
  // névoa clara de dia: dá profundidade às colinas e montanhas
  scene.fog = new THREE.Fog('#cfe8d8', 30, 340)
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400)
  const m = criarMateriais(quality)
  const animacoes: ((t: number) => void)[] = []

  // luz de fim de tarde
  const sol = new THREE.DirectionalLight('#fff3dc', 2.55)
  sol.position.set(7, 9, 5)
  if (quality === 'alta') {
    sol.castShadow = true
    sol.shadow.mapSize.set(1024, 1024)
    Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 })
    sol.shadow.bias = -0.0005
    sol.shadow.normalBias = 0.03
  }
  // preenchimento vindo da câmera, para o rosto do personagem não ficar escuro
  const frente = new THREE.DirectionalLight('#fff4e2', 0.8)
  frente.position.set(-1, 3, 8)
  // (sem luz extra de contorno: custava cerca de 10% dos quadros em aparelhos
  // sem placa de vídeo; o céu mais frio da luz hemisférica faz esse papel)
  scene.add(sol, sol.target, frente, new THREE.HemisphereLight('#d6efff', '#5f7f42', 1.05))

  scene.add(construirCeu(), construirNuvens(m), construirChao(), construirPedrasDoCaminho(m), construirMontanhas(m))
  scene.add(construirCordilheira(m), construirFlorestas(m, quality), construirRochedos(m), construirTufos(m, quality))
  for (const [x, z, s] of [[-7, -6, 1.1], [-8.5, -3, 0.9], [7.5, -7, 1.2], [9, -4, 0.9], [-10, -9, 1.3], [11, -10, 1.1], [-5, -10, 1], [6, -12, 1.2], [-13, -6, 1], [13, -6, 1.2]]) scene.add(cipreste(m, x, z, s))
  // pinheiros grandes emoldurando as bordas, como na referência
  for (const [x, z, s] of [[-5.6, -4.5, 1.9], [5.9, -4.8, 2.0], [-7.2, -1.5, 1.5], [7.6, -1.8, 1.6]]) scene.add(cipreste(m, x, z, s))
  for (const [x, z, s] of [[-5, 1.6, 0.9], [4.4, 1.8, 0.8], [-6.5, -1.2, 1.1], [6.4, -2.2, 1], [3.4, 2.6, 0.7], [-2.9, 1.9, 0.65], [2.8, 2.2, 0.6]]) scene.add(arbusto(m, x, z, s))
  for (const [x, z, s] of [[3.7, 1.2, 0.8], [-4.4, 2.2, 0.7], [5.4, 0.2, 1.1], [-2.6, 2.6, 0.5], [2.2, 1.5, 0.45], [-1.9, 2.4, 0.4]]) scene.add(pedra(m, x, z, s, x))

  // objetos com posição adaptável
  const posicionaveis = new Map<string, THREE.Object3D>()
  const colocar = (id: string, o: THREE.Object3D, rotY = 0) => {
    o.rotation.y = rotY
    posicionaveis.set(id, o)
    scene.add(o)
    return o
  }
  const tenda = colocar('tenda', construirTenda(m, 2.5, 2.7, 2.0, '#f0e3c8', '#a97e56'), 0.42)
  const fogo = construirFogueira(m, quality)
  colocar('fogueira', fogo.grupo)
  if (!reduced) animacoes.push(fogo.animar)
  const mesa = colocar('mesa', construirMesa(m), 0.32)
  const quadro = colocar('quadro', construirQuadro(m), -0.28)
  const bau = construirBau(m, opts.bauPronto)
  colocar('bau', bau.grupo, -0.22)
  if (!reduced) animacoes.push(bau.animar)
  else bau.animar(0)
  const barris = new THREE.Group()
  barris.add(barril(m, 0, 0), barril(m, 0.55, 0.2), barril(m, 0.25, -0.45))
  colocar('barris', barris)

  const tem = new Set(opts.elementos)
  if (tem.has('jarros')) colocar('jarros', jarros(m))
  if (tem.has('palmeiras')) {
    const p = new THREE.Group()
    p.add(palmeira(m, 1.2), palmeira(m, 0.9).translateX(1.2).translateZ(0.8))
    colocar('palmeiras', p)
  }
  if (tem.has('lanternas')) {
    const l = new THREE.Group()
    l.add(lanterna(m), lanterna(m).translateX(-2.6).translateZ(-1.4))
    colocar('lanternas', l)
  }
  if (tem.has('tenda-grande')) colocar('tenda-grande', construirTenda(m, 3.2, 3.4, 2.5, '#e6d5b4', '#8a5f3a'), 0.55)
  if (tem.has('estandarte')) {
    const e = estandarte(m)
    colocar('estandarte', e.grupo)
    if (!reduced) animacoes.push(e.animar)
  }
  if (tem.has('poco')) colocar('poco', poco(m))
  if (tem.has('ovelhas')) {
    const o = ovelhas(m)
    colocar('ovelhas', o.grupo, -0.6)
    if (!reduced) animacoes.push(o.animar)
  }
  if (tem.has('jardim')) scene.add(jardim(m))

  // ---------- personagem ----------
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), new THREE.MeshBasicMaterial({ map: texturaMancha('0,0,0'), transparent: true, opacity: 0.45, depthWrite: false }))
  sombra.rotation.x = -Math.PI / 2
  sombra.position.y = 0.01
  scene.add(sombra)
  // no celular o personagem fica no centro-direita; a personalização não muda,
  // só a posição da raiz do modelo na cena (ajustada em resize)
  let personagemX = 0
  let rig: Rig | null = null
  let chave = ''
  let ultima: CharacterAppearance | null = null
  let pedido = 0
  let disposed = false
  let pausada = false
  const paralelo = renderer.extensions.has('KHR_parallel_shader_compile')
  const setAppearance = (a: CharacterAppearance) => {
    const k = appearanceKey(a)
    if (k === chave) return
    chave = k
    if (rig?.recolorir && ultima && soCores(ultima, a)) {
      ultima = a
      rig.recolorir(a)
      return
    }
    ultima = a
    const meu = ++pedido
    montar(a, quality).then(async (novo) => {
      if (disposed || meu !== pedido) return novo.dispose()
      // compila os shaders do personagem sem travar a página (KHR_parallel_shader_compile)
      if (paralelo) await renderer.compileAsync(novo.root, camera, scene).catch(() => undefined)
      if (disposed || meu !== pedido) return novo.dispose()
      if (rig) {
        scene.remove(rig.root)
        rig.dispose()
      }
      rig = novo
      rig.root.position.x = personagemX
      rig.root.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = quality === 'alta'
      })
      scene.add(rig.root)
      aoPronto?.()
    })
  }
  setAppearance(appearance)

  // gestos: aceno ao chegar, depois espera com pequenos gestos de vez em quando
  let pose: Pose3D = reduced ? 'idle' : 'wave'
  let fimGesto = reduced ? 0 : 3.2
  let proximoGesto = 14
  const gesto = (p: Pose3D, s = 3) => {
    if (reduced) return
    pose = p
    fimGesto = t + s
  }
  if (opts.bauPronto && !reduced) proximoGesto = 5

  // ---------- alvos clicáveis ----------
  const alvos: { id: AlvoAcampamento; obj: THREE.Object3D; ancora: () => THREE.Vector3 }[] = [
    {
      id: 'tenda',
      obj: tenda,
      // "Personagem": sobre a tenda na tela larga; no celular, a plaquinha
      // desce para o canto inferior esquerdo, acima das ações (referência)
      ancora: () => tenda.localToWorld(new THREE.Vector3(0, 2.4, 0)).lerp(new THREE.Vector3(-1.05, 0.1, 0.95), estreita * estreita),
    },
    { id: 'mesa', obj: mesa, ancora: () => mesa.localToWorld(new THREE.Vector3(-0.34, 1.34, -0.24)) },
    { id: 'quadro', obj: quadro, ancora: () => quadro.localToWorld(new THREE.Vector3(0, 2.3, 0)) },
    { id: 'bau', obj: bau.grupo, ancora: () => bau.grupo.localToWorld(new THREE.Vector3(0, 0.4, 0.32)) },
    { id: 'personagem', obj: sombra, ancora: () => new THREE.Vector3(personagemX, 1.86, 0) },
  ]
  const raycaster = new THREE.Raycaster()
  const ponteiro = new THREE.Vector2()
  const alvoEm = (ev: PointerEvent): AlvoAcampamento | null => {
    const r = canvas.getBoundingClientRect()
    ponteiro.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ponteiro, camera)
    const objs = alvos.filter((a) => a.id !== 'personagem').map((a) => a.obj)
    if (rig) objs.push(rig.root)
    const hit = raycaster.intersectObjects(objs, true)[0]
    if (!hit) return null
    let o: THREE.Object3D | null = hit.object
    while (o) {
      if (rig && o === rig.root) return 'personagem'
      const a = alvos.find((x) => x.obj === o)
      if (a) return a.id
      o = o.parent
    }
    return null
  }
  let inicio: { x: number; y: number } | null = null
  const onDown = (ev: PointerEvent) => (inicio = { x: ev.clientX, y: ev.clientY })
  const onUp = (ev: PointerEvent) => {
    if (!inicio || Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > 8) return
    inicio = null
    const a = alvoEm(ev)
    if (a) aoSelecionar(a)
  }
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerType !== 'mouse') return
    canvas.style.cursor = alvoEm(ev) ? 'pointer' : 'default'
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointermove', onMove)

  // áreas da interface que os rótulos não podem cobrir nem encostar (HUD, placa
  // "Missões"): atualizadas a cada segundo, em coordenadas do palco da cena
  let evitar: { e: number; t: number; d: number; b: number }[] = []
  let evitarBaixo: { e: number; t: number; d: number; b: number }[] = []
  const medirInterface = () => {
    const palco = container?.closest('.camp-stage')
    if (!palco || !container) return
    const base = container.getBoundingClientRect()
    const medirEl = (el: Element) => {
      const r = el.getBoundingClientRect()
      return { e: r.left - base.left, t: r.top - base.top, d: r.right - base.left, b: r.bottom - base.top }
    }
    evitar = Array.from(palco.querySelectorAll('.camp-hud > *, .camp-missoes-botao')).map(medirEl)
    evitarBaixo = Array.from(palco.querySelectorAll('.camp-acoes')).map(medirEl)
  }

  // ---------- câmera e disposição ----------
  let estreita = 0
  const alvoCamera = new THREE.Vector3()
  const posCamera = new THREE.Vector3()
  const tamanho = { w: 0, h: 0, d: 0 }
  const resize = () => {
    if (!container) return
    const w = Math.max(1, container.clientWidth)
    const h = Math.max(1, container.clientHeight)
    const densidade = Math.min(window.devicePixelRatio || 1, quality === 'alta' ? 1.75 : 1)
    // só realoca o buffer de desenho quando o tamanho muda de fato: na volta à Central (retomar),
    // o mesmo tamanho não pode recriar o buffer a cada visita
    if (w !== tamanho.w || h !== tamanho.h || densidade !== tamanho.d) {
      tamanho.w = w
      tamanho.h = h
      tamanho.d = densidade
      renderer.setPixelRatio(densidade)
      renderer.setSize(w, h, false)
    }
    const aspect = w / h
    camera.aspect = aspect
    estreita = THREE.MathUtils.clamp((1.25 - aspect) / 0.7, 0, 1)
    container.dataset.estreita = estreita.toFixed(2)
    camera.fov = lerp(33, 46, estreita)
    camera.updateProjectionMatrix()
    for (const [id, o] of posicionaveis) {
      const p = POSICOES[id]
      if (!p) continue
      const meio = MEIO[id]
      if (meio && estreita <= E_MEIO) o.position.set(lerp(p[0], meio[0], estreita / E_MEIO), 0, lerp(p[1], meio[1], estreita / E_MEIO))
      else if (meio) o.position.set(lerp(meio[0], p[2], (estreita - E_MEIO) / (1 - E_MEIO)), 0, lerp(meio[1], p[3], (estreita - E_MEIO) / (1 - E_MEIO)))
      else o.position.set(lerp(p[0], p[2], estreita), 0, lerp(p[1], p[3], estreita))
      o.scale.setScalar(lerp(1, p[4] ?? 1, estreita))
    }
    // Redesign 1.0: câmera na altura do personagem, horizonte no terço
    // superior (céu, montanhas e colinas atrás), personagem ocupando cerca de
    // 45% da altura da cena e deslocado para o centro-direita no celular.
    const lado = lerp(-0.8, 0.02, estreita)
    personagemX = lerp(0, 0.2, estreita)
    if (rig) rig.root.position.x = personagemX
    sombra.position.x = personagemX
    alvoCamera.set(lado, lerp(1.08, 1.12, estreita), -0.45)
    posCamera.set(lado, lerp(1.3, 1.62, estreita), lerp(6.15, 4.35, estreita))
    camera.position.copy(posCamera)
    camera.lookAt(alvoCamera)
  }
  resize()
  window.setTimeout(medirInterface, 0)
  const ro = new ResizeObserver(() => {
    resize()
    medirInterface()
  })
  ro.observe(container0)

  // ---------- laço ----------
  let visivel = true
  const io = new IntersectionObserver((e) => {
    visivel = e.some((x) => x.isIntersecting)
    laco()
  })
  io.observe(container0)
  let t = 0
  let ultimo = performance.now()
  const minimo = quality === 'leve' ? 1 / 30 : 0
  const v = new THREE.Vector3()
  const FOLGA = 18
  const ENTRE = 28
  const posicionarRotulos = () => {
    if (!container) return
    const w = container.clientWidth
    const h = container.clientHeight
    const postos: { e: number; t: number; d: number; b: number }[] = []
    for (const a of alvos) {
      const el = rotulos.get(a.id)
      if (!el) continue
      v.copy(a.ancora()).project(camera)
      // Etapa 2: se o objeto sai do quadro pelos lados (telas estreitas), o rótulo
      // continua visível, preso à borda — nenhum acesso da cena se perde
      const dentro = v.z < 1 && v.y < 0.98 && v.y > -0.98
      // o rótulo nunca sai da tela: fica preso às bordas
      const meia = el.offsetWidth / 2 + 12
      const x = Math.min(w - meia, Math.max(meia, ((v.x + 1) / 2) * w))
      // se encostar no HUD ou na placa "Missões", desce até ficar com folga abaixo dela
      let y = ((1 - v.y) / 2) * h
      const alto = el.offsetHeight
      for (const r of evitar) {
        if (x + meia > r.e - FOLGA && x - meia < r.d + FOLGA && y > r.t - FOLGA && y - alto < r.b + FOLGA) y = r.b + FOLGA + alto
      }
      // dois rótulos nunca ficam colados: se encostar num rótulo já posto, desce
      for (const r of postos) {
        if (x + meia > r.e - ENTRE && x - meia < r.d + ENTRE && y > r.t - ENTRE && y - alto < r.b + ENTRE) y = r.b + ENTRE + alto
      }
      // nunca por cima da barra de ações: a plaquinha sobe para logo acima dela
      for (const r of evitarBaixo) {
        if (x + meia > r.e && x - meia < r.d && y > r.t - 8) y = r.t - 8
      }
      if (dentro) postos.push({ e: x - meia, t: y - alto, d: x + meia, b: y })
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
      el.dataset.visivel = dentro ? 'sim' : 'nao'
    }
  }
  // medição do personagem na tela (fração da altura e da largura), usada nas
  // conferências de composição: data-personagem="topo,base,esquerda,direita"
  // (do chão ao topo da cabeça, sem contar o cajado erguido)
  let quadros = 0
  const canto = new THREE.Vector3()
  const medirPersonagem = () => {
    if (!rig || !container) return
    const cabeca = rig.root.getObjectByName('cranio') ?? rig.root.getObjectByName('head')
    rig.root.updateWorldMatrix(true, true)
    const topoY = cabeca ? cabeca.getWorldPosition(canto).y + 0.35 : 1.73
    const pts = [[personagemX, 0], [personagemX, topoY], [personagemX - 0.32, topoY * 0.6], [personagemX + 0.32, topoY * 0.6]].map(([x, y]) => {
      canto.set(x, y, 0).project(camera)
      return [(canto.x + 1) / 2, (1 - canto.y) / 2]
    })
    const xs = pts.map((q) => q[0])
    container.dataset.personagem = [pts[1][1], pts[0][1], Math.min(...xs), Math.max(...xs)].map((n) => n.toFixed(3)).join(',')
    // área de cada objeto do acampamento na tela (esquerda, topo, direita, base), para conferir composição
    const areas: Record<string, number[]> = {}
    const caixaObj = new THREE.Box3()
    for (const [id, o] of posicionaveis) {
      caixaObj.setFromObject(o)
      let e = 9, t = 9, d = -9, b = -9
      for (let i = 0; i < 8; i++) {
        canto.set(i & 1 ? caixaObj.max.x : caixaObj.min.x, i & 2 ? caixaObj.max.y : caixaObj.min.y, i & 4 ? caixaObj.max.z : caixaObj.min.z).project(camera)
        e = Math.min(e, (canto.x + 1) / 2); d = Math.max(d, (canto.x + 1) / 2); t = Math.min(t, (1 - canto.y) / 2); b = Math.max(b, (1 - canto.y) / 2)
      }
      areas[id] = [e, t, d, b].map((n) => +n.toFixed(3))
    }
    container.dataset.objetos = JSON.stringify(areas)
  }
  const medir = () => {
    medirPersonagem()
    medirInterface()
  }
  let medidor = window.setInterval(medir, 1000)
  const tick = () => {
    const agora = performance.now()
    const passou = (agora - ultimo) / 1000
    if (passou < minimo) return
    const dt = Math.min(0.05, passou)
    ultimo = agora
    t += dt
    if (fimGesto && t > fimGesto) {
      pose = 'idle'
      fimGesto = 0
      proximoGesto = t + 12 + Math.random() * 8
    }
    if (!reduced && !fimGesto && t > proximoGesto) gesto(opts.bauPronto && Math.random() < 0.5 ? 'celebrate' : 'react', 3)
    for (const f of animacoes) f(t)
    rig?.update(pose, t, dt, reduced)
    if (!reduced) {
      camera.position.set(posCamera.x + Math.sin(t * 0.15) * 0.12, posCamera.y + Math.sin(t * 0.21) * 0.04, posCamera.z)
      camera.lookAt(alvoCamera)
    }
    renderer.render(scene, camera)
    posicionarRotulos()
    if (++quadros % 30 === 0) medirPersonagem()
  }
  const laco = () => renderer.setAnimationLoop(!disposed && !pausada && visivel && document.visibilityState !== 'hidden' ? tick : null)
  const onVis = () => laco()
  document.addEventListener('visibilitychange', onVis)
  if (reduced) animacoes.length = 0
  fogo.animar(0)
  const comecar = () => {
    if (disposed || pausada) return
    laco()
    renderer.render(scene, camera)
    posicionarRotulos()
    medirPersonagem()
  }
  // shaders do cenário compilados em paralelo antes do primeiro quadro, quando o aparelho permite
  if (paralelo) renderer.compileAsync(scene, camera).then(comecar, comecar)
  else comecar()

  // solta tudo o que veio da tela que mostrava a cena (para não reter o DOM desmontado)
  const soltarTela = () => {
    container = null
    rotulos = new Map()
    aoSelecionar = () => undefined
    aoPronto = undefined
    evitar = []
    evitarBaixo = []
    inicio = null
  }
  const pararTudo = () => {
    renderer.setAnimationLoop(null)
    window.clearInterval(medidor)
    document.removeEventListener('visibilitychange', onVis)
    ro.disconnect()
    io.disconnect()
  }

  return {
    setAppearance,
    gesto,
    get pronta() {
      return rig !== null
    },
    get pausada() {
      return pausada
    },
    pausar() {
      if (disposed || pausada) return
      pausada = true
      pararTudo()
      canvas.remove()
      soltarTela()
    },
    retomar(c, novosRotulos, onSelect, onReady) {
      if (disposed) return
      container = c
      rotulos = novosRotulos
      aoSelecionar = onSelect
      aoPronto = onReady
      c.appendChild(canvas)
      pausada = false
      visivel = true
      document.addEventListener('visibilitychange', onVis)
      ro.observe(c)
      io.observe(c)
      medidor = window.setInterval(medir, 1000)
      resize()
      window.setTimeout(medirInterface, 0)
      ultimo = performance.now()
      // chegada: o personagem acena, como quando a cena era montada a cada visita
      if (!reduced) {
        pose = 'wave'
        fimGesto = t + 3.2
        proximoGesto = t + (opts.bauPronto ? 5 : 14)
      }
      laco()
      renderer.render(scene, camera)
      posicionarRotulos()
      medirPersonagem()
      if (rig) onReady?.()
    },
    dispose(opcoes = {}) {
      if (disposed) return
      disposed = true
      pararTudo()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointermove', onMove)
      if (rig) {
        scene.remove(rig.root)
        rig.dispose()
      }
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []
        for (const mt of mats) {
          for (const val of Object.values(mt)) if (val instanceof THREE.Texture) val.dispose()
          mt.dispose()
        }
      })
      renderer.dispose()
      // só fora da tela: a perda forçada do contexto bloqueia a página até a GPU terminar
      if (opcoes.perderContexto) renderer.forceContextLoss()
      canvas.remove()
      soltarTela()
    },
  }
}
