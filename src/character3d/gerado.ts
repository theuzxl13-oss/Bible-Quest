import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { CharacterAppearance } from '../types'
import {
  arquivoMascaraGerado, arquivoModeloGerado, coresGerado, encolherCabeloGerado,
  esconderBolsaGerado, type CorpoGerado, type RegiaoGerado,
} from '../data/character/modeloGerado'
import { bodyOf } from '../data/character/look'
import { geometriaPropria } from './heroi'
import { montarExtrasGerado } from './geradoExtras'
import type { Pose3D, Quality3D, Rig } from './rig'

/*
 * PERSONAGEM DO MODELO GERADO (imagem-conceito, peça única rigada)
 * A regra de cobertura (o que fica no gerado × o que cai no procedural)
 * está em data/character/modeloGerado.ts. Aqui:
 * - ROSTO TRAVADO (decisão de Matheus, 15/12/2026): os morph targets do
 *   GLB (Piscar/Sorriso/Alegria/Surpresa/Tristeza) ficam sempre em 0 — sem
 *   piscar, sem sorriso ocasional e sem expressão de pose; o rosto é
 *   sempre o original do modelo. Só o corpo anima (clipes do esqueleto);
 * - personalização de cor repintando a textura por região (máscara de
 *   tools/personagem/gerado/mascaras.py), ancorada no padrão da base:
 *   pele, cabelo, túnica (+listras/barra), colete/manto, faixa/cinto,
 *   botas e bolsa. Rosto (sobrancelhas marcantes/sardas) e a boca da
 *   expressão escolhida são pintados por cima, pelos UVs da região.
 * Acessórios/barba/outros cabelos são objetos separados presos ao
 * esqueleto (geradoExtras.ts); bolsa/cabelo fundidos encolhem quando a
 * escolha pede outra forma. Clipes: Idle, Aceno, Comemoracao, Caminhada
 * e Reacao. recolorir() troca cores/rosto/olhos ao vivo (expressão, não).
 */

const BASE = (import.meta.env?.BASE_URL ?? './') + 'models/personagem/'
const cache = new Map<string, Promise<GLTF>>()

export function urlModeloGerado(corpo: CorpoGerado, quality: Quality3D): string {
  return BASE + arquivoModeloGerado(corpo, quality)
}

function carregar(corpo: CorpoGerado, quality: Quality3D): Promise<GLTF> {
  const arquivo = arquivoModeloGerado(corpo, quality)
  let p = cache.get(arquivo)
  if (!p) {
    p = new GLTFLoader().loadAsync(urlModeloGerado(corpo, quality))
    // falha (rede/arquivo ainda inexistente) não fica em cache: próxima
    // tentativa pode conseguir, e montar() cai no procedural enquanto isso
    p.catch(() => cache.delete(arquivo))
    cache.set(arquivo, p)
  }
  return p
}

const CLIPE: Record<Pose3D, string> = {
  idle: 'Idle',
  still: 'Idle',
  wave: 'Aceno',
  celebrate: 'Comemoracao',
  walk: 'Caminhada',
  react: 'Reacao',
}

type Rosto = CharacterAppearance['face']
type Expressao = NonNullable<CharacterAppearance['expressao']>

/* ---------- repintura da textura por região ---------- */

// ids da máscara (mascaras.py) por região repintável
const ID_REGIAO: Record<RegiaoGerado, number> = {
  pele: 1, tunica: 2, cabelo: 3, faixa: 4, botas: 5, colete: 6, barra: 7, bolsa: 9,
}
// mediana e luminância p65 de cada região na textura original (mascaras.py);
// são a referência de sombreamento da repintura
const MEDIANAS: Record<CorpoGerado, Record<RegiaoGerado, [string, number]>> = {
  // feminino: modelo gerado no Tripo por Matheus, em TESTE desde 15/12/2026
  // (licença do plano gratuito incerta — não é modelo de lançamento; o
  // original embelezado está em tools/personagem/gerado/reserva/pre-tripo-2026-12-15/)
  feminino: {
    pele: ['#86472c', 108], tunica: ['#885b68', 130], cabelo: ['#2b160e', 36],
    faixa: ['#1a0e12', 26], botas: ['#33160a', 42], colete: ['#875538', 118],
    barra: ['#76432b', 85], bolsa: ['#582d1e', 67],
  },
  // masculino: idem, modelo gerado no Tripo por Matheus a partir da
  // referência no padrão da feminina (17/12/2026); anterior em
  // reserva/masculino-tripo-2026-12-16/
  masculino: {
    pele: ['#a36d46', 145], tunica: ['#184b5b', 66], cabelo: ['#482617', 58],
    faixa: ['#734f36', 106], botas: ['#532a12', 56], colete: ['#967453', 132],
    barra: ['#935b33', 108], bolsa: ['#693e24', 111],
  },
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16),
]

const mascaras = new Map<string, Promise<ImageData>>()
function carregarMascara(corpo: CorpoGerado, quality: Quality3D): Promise<ImageData> {
  const arquivo = arquivoMascaraGerado(corpo, quality)
  let p = mascaras.get(arquivo)
  if (!p) {
    p = (async () => {
      const img = new Image()
      img.src = BASE + arquivo
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('canvas 2d indisponível')
      ctx.drawImage(img, 0, 0)
      return ctx.getImageData(0, 0, canvas.width, canvas.height)
    })()
    p.catch(() => mascaras.delete(arquivo))
    mascaras.set(arquivo, p)
  }
  return p
}

// texturas repintadas são compartilhadas entre montagens (miniaturas do
// guarda-roupa repetem as mesmas combinações); não são descartadas por rig
const pintadas = new Map<string, THREE.CanvasTexture>()

interface Pintura {
  cores: ReturnType<typeof coresGerado>
  rosto: Rosto
  expressao: Expressao
  olhos?: string
}

function precisaPintar(p: Pintura): boolean {
  return Object.keys(p.cores).length > 0 || p.rosto !== 'suave' || p.expressao !== 'neutra' || Boolean(p.olhos)
}

/** Vértice da bolsa/alça fundida (região espacial real, frente do tronco). */
function naBolsa(x: number, y: number, z: number): boolean {
  if (z < 0.015 || y < 0.52 || y > 1.2) return false
  if (x < -0.1 && y < 0.98) return true // corpo da bolsa no quadril
  // alça diagonal do quadril ao ombro oposto
  const t = Math.min(1, Math.max(0, (y - 0.82) / 0.34))
  const xAlca = -0.18 + t * 0.31
  return Math.abs(x - xAlca) < 0.045
}

/** Vértice do cabelo fundido (cabeça e tranças laterais, não o corpo). */
function noCabelo(x: number, y: number, z: number): boolean {
  return y > 1.1 || (Math.abs(x) > 0.14 && y > 0.72 && z < 0.1)
}

/**
 * Repinta a textura: regiões pela máscara + rosto/boca pelos UVs.
 * A cor nova entra como tinta absoluta com o sombreamento original
 * (multiplicativo × luminância), misturada pelo quanto o alvo se afasta
 * da âncora do padrão — alvo igual à âncora é a print intacta.
 */
async function texturaPintada(
  corpo: CorpoGerado, quality: Quality3D, orig: THREE.Texture,
  geo: THREE.BufferGeometry, pintura: Pintura,
): Promise<THREE.Texture> {
  const chave = `${corpo}|${quality}|${JSON.stringify(pintura)}`
  const pronta = pintadas.get(chave)
  if (pronta) return pronta
  const img = orig.image as HTMLImageElement | ImageBitmap
  const w = (img as HTMLImageElement).naturalWidth || img.width
  const h = (img as HTMLImageElement).naturalHeight || img.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return orig
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h)

  const { cores, rosto, expressao, olhos } = pintura
  if (Object.keys(cores).length > 0) {
    const mascara = await carregarMascara(corpo, quality)
    const dados = ctx.getImageData(0, 0, w, h)
    const px = dados.data
    const mx = mascara.data
    // transformação pré-calculada por região presente
    interface Transf {
      k: number; mult: [number, number, number]; alvo: [number, number, number]; ref: number
      /** fração do matiz original que fica (pele/cabelo: rubor e mechas) */
      matiz: number
    }
    const transf = new Map<number, Transf>()
    for (const [regiao, cor] of Object.entries(cores) as [RegiaoGerado, { alvo: string; ancora: string }][]) {
      if (regiao === ('listras' as RegiaoGerado)) continue
      const [medianaHex, ref] = MEDIANAS[corpo][regiao]
      const mediana = rgb(medianaHex)
      const alvo = rgb(cor.alvo)
      const ancora = rgb(cor.ancora)
      const dist = Math.hypot(alvo[0] - ancora[0], alvo[1] - ancora[1], alvo[2] - ancora[2])
      transf.set(ID_REGIAO[regiao], {
        k: Math.min(1, dist / 45),
        mult: [0, 1, 2].map((i) => Math.min(1.4, Math.max(0.5, alvo[i] / Math.max(1, mediana[i])))) as [number, number, number],
        alvo, ref,
        // tecido/couro: cor limpa absoluta (misturar o matiz original
        // enlameava — túnica terra sobre o lilás virava marrom sujo,
        // print do Matheus em 14/12/2026); pele/cabelo guardam um pouco
        // do matiz para o rubor/sardas e as mechas não sumirem
        matiz: regiao === 'pele' ? 0.3 : regiao === 'cabelo' ? 0.22 : 0,
      })
    }
    const listras = cores.listras ? rgb(cores.listras) : null
    const total = Math.min(px.length, mx.length)
    for (let i = 0; i < total; i += 4) {
      const id = Math.round(mx[i] / 28)
      const t = transf.get(id)
      if (t) {
        const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
        // sombreamento só pela luminância (dobras/bordado viram luz e
        // sombra da cor nova, sem arrastar o matiz da cor original)
        const tinta = Math.min(1.16, Math.max(0.32, Math.pow(lum / t.ref, 0.45)))
        for (let c = 0; c < 3; c++) {
          const absoluto = (1 - t.matiz) * Math.min(255, t.alvo[c] * tinta)
            + t.matiz * Math.min(255, px[i + c] * t.mult[c])
          px[i + c] = px[i + c] * (1 - t.k) + absoluto * t.k
        }
      }
      // listras tecidas da túnica/manto: fase gravada no canal B da máscara
      if (listras && id === ID_REGIAO.tunica && mx[i + 2] > 168) {
        const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
        const f = Math.min(1.2, Math.max(0.25, lum / 120))
        for (let c = 0; c < 3; c++) px[i + c] = px[i + c] * 0.25 + Math.min(255, listras[c] * f) * 0.75
      }
    }
    ctx.putImageData(dados, 0, 0)
  }

  // rosto e boca da expressão: pontos nos UVs dos vértices da região
  if (rosto !== 'suave' || expressao !== 'neutra' || olhos) {
    const pos = geo.attributes.position
    const uv = geo.attributes.uv
    const escala = w / 1024
    const ponto = (i: number, raio: number, cor: string) => {
      ctx.fillStyle = cor
      ctx.beginPath()
      ctx.arc(uv.getX(i) * w, uv.getY(i) * h, raio * escala, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / 1.7
      const y = pos.getY(i) / 1.7
      const z = pos.getZ(i) / 1.7
      if (z < 0.045) continue
      if (rosto === 'marcante') {
        if (y > 0.888 && y < 0.922 && Math.abs(x) > 0.018 && Math.abs(x) < 0.105 && i % 2 === 0) {
          ponto(i, 3.4, 'rgba(43,26,16,0.5)')
        }
      } else if (rosto === 'sardas') {
        const bochecha = y > 0.785 && y < 0.845 && Math.abs(x) > 0.028 && Math.abs(x) < 0.105
        const nariz = y > 0.795 && y < 0.845 && Math.abs(x) <= 0.028
        if ((bochecha || nariz) && ((i * 2654435761) >>> 0) % 11 < 2) {
          ponto(i, 1.7, 'rgba(122,72,40,0.55)')
        }
      }
      // cor livre dos olhos: repinta a íris (centros medidos em riggar.py),
      // poupando o centro escuro da pupila
      if (olhos) {
        for (const lado of [-1, 1]) {
          const dx = (x - lado * 0.065) / 0.02
          const dy = (y - 0.855) / 0.018
          const d2 = dx * dx + dy * dy
          if (z > 0.085 && d2 < 1 && d2 > 0.08) {
            const [r, g, b] = rgb(olhos)
            ponto(i, 1.6, `rgba(${r},${g},${b},0.88)`)
          }
        }
      }
      // boca pintada da expressão (o morph deforma junto): reforça a leitura
      // no tamanho da Central sem virar desenho por cima da print
      if (expressao === 'sorriso' || expressao === 'alegria') {
        const arco = 0.758 + Math.abs(x) * 0.22
        if (Math.abs(y - arco) < 0.006 && Math.abs(x) < 0.042) ponto(i, 2.2, 'rgba(120,52,38,0.45)')
        if (expressao === 'alegria' && Math.abs(x) < 0.026 && y > 0.736 && y < 0.760) {
          ponto(i, 3.0, 'rgba(96,36,30,0.55)') // boca aberta
        }
      } else if (expressao === 'surpresa') {
        if ((x / 0.020) ** 2 + ((y - 0.752) / 0.017) ** 2 < 1) ponto(i, 2.8, 'rgba(96,36,30,0.6)') // boca em "o"
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.flipY = false
  // clamp + anisotropia: o atlas é fragmentado; repeat/mip sem anisotropia
  // puxava a cor da carta vizinha e desenhava riscos nas emendas
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 8
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  pintadas.set(chave, tex)
  return tex
}

/**
 * Encolhe partes fundidas que a escolha substitui: bolsa (sem bolsa/odre)
 * e cabelo (outro estilo/lenço). A máscara de regiões diz quais vértices
 * são de cada parte; eles são puxados para dentro do corpo/cabeça, onde o
 * objeto separado (ou nada) passa a mandar no visual.
 */
async function encolherFundidos(
  root: THREE.Group, corpo: CorpoGerado, quality: Quality3D, a: CharacterAppearance,
): Promise<void> {
  const bolsa = esconderBolsaGerado(a)
  const cabelo = encolherCabeloGerado(a)
  if (!bolsa && !cabelo) return
  const mascara = await carregarMascara(corpo, quality)
  const mx = mascara.data
  const mw = mascara.width
  const mh = mascara.height
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || !m.morphTargetDictionary) return
    const pos = m.geometry.attributes.position
    const uv = m.geometry.attributes.uv
    for (let i = 0; i < pos.count; i++) {
      const px = Math.min(mw - 1, Math.max(0, Math.floor(uv.getX(i) * mw)))
      const py = Math.min(mh - 1, Math.max(0, Math.floor(uv.getY(i) * mh)))
      const id = Math.round(mx[(py * mw + px) * 4] / 28)
      let x = pos.getX(i)
      let y = pos.getY(i)
      let z = pos.getZ(i)
      if (bolsa && id === ID_REGIAO.bolsa && naBolsa(x, y, z)) {
        if (x < -0.1 && y < 0.98) {
          // corpo da bolsa: recolhe para dentro do quadril
          x = -0.12 + (x + 0.12) * 0.28
          y = 0.9 + (y - 0.9) * 0.4
          z *= 0.18
        } else {
          // alça: achata contra o tronco, atrás do colete
          x *= 0.8
          z *= 0.16
        }
        pos.setXYZ(i, x, y, z)
      } else if (cabelo && id === ID_REGIAO.cabelo && noCabelo(x, y, z)) {
        if (y < 1.22) {
          // tranças/mechas longas: recolhem para dentro do tronco
          x *= 0.34
          z = z * 0.4 - 0.02
          y = 1.2 + (y - 1.2) * 0.42
        } else {
          x *= 0.6
          y = 1.43 + (y - 1.43) * 0.76
          z = z * 0.6 - 0.015
        }
        pos.setXYZ(i, x, y, z)
      }
    }
    pos.needsUpdate = true
  })
}

/** Monta o personagem gerado. Rejeita se o GLB falhar (montar usa o procedural). */
export async function montarGerado(a: CharacterAppearance, quality: Quality3D): Promise<Rig> {
  const corpo = bodyOf(a)
  const gltf = await carregar(corpo, quality)
  const root = cloneSkinned(gltf.scene) as THREE.Group
  root.name = 'personagem'
  // Proporção do par: o masculino novo do Tripo (17/12/2026, referência no
  // padrão dela) já vem fino — profundidade igual à dela (0,449 × 0,452 m)
  // na mesma altura (1,70) — então a afinação 0,88 do modelo anterior saiu.
  // recursos próprios por personagem (mesmos dados do cache; ver heroi.ts)
  const texturas = new Map<THREE.Texture, THREE.Texture>()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = quality === 'alta'
    m.frustumCulled = false
    m.geometry = geometriaPropria(m.geometry)
    // posições próprias: encolher bolsa/cabelo fundidos não pode vazar p/ o cache
    m.geometry.setAttribute('position', m.geometry.attributes.position.clone())
    const src = m.material as THREE.MeshStandardMaterial
    const mat = new THREE.MeshStandardMaterial({
      name: src.name,
      map: src.map ?? null,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
      // a textura já traz o sombreamento pintado: ambiente baixo para não lavar
      envMapIntensity: quality === 'alta' ? 0.5 : 0.38,
    })
    if (mat.map) {
      let copia = texturas.get(mat.map)
      if (!copia) {
        copia = mat.map.clone()
        copia.anisotropy = 8
        copia.generateMipmaps = true
        copia.minFilter = THREE.LinearMipmapLinearFilter
        copia.magFilter = THREE.LinearFilter
        copia.wrapS = copia.wrapT = THREE.ClampToEdgeWrapping
        texturas.set(mat.map, copia)
      }
      mat.map = copia
    }
    m.material = mat
  })

  // morphs de expressão + textura original (para repintar ao vivo)
  const morphMeshes: THREE.Mesh[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && m.morphTargetDictionary && m.morphTargetInfluences) morphMeshes.push(m)
  })
  // rosto travado: expressão salva antiga é ignorada (nem morph, nem boca pintada)
  let pinturaAtual: Pintura = { cores: coresGerado(a), rosto: a.face, expressao: 'neutra', olhos: a.cores?.olhos }
  let pedidoPintura = 0
  const aplicarPintura = async () => {
    const meu = ++pedidoPintura
    const pintura = pinturaAtual
    for (const m of morphMeshes) {
      const mat = m.material as THREE.MeshStandardMaterial
      const orig = [...texturas.values()][0]
      if (!orig) return
      const nova = precisaPintar(pintura)
        ? await texturaPintada(corpo, quality, orig, m.geometry, pintura)
        : orig
      if (meu !== pedidoPintura) return
      mat.map = nova
      mat.needsUpdate = true
    }
  }
  await encolherFundidos(root, corpo, quality, a)
  const extras = montarExtrasGerado(root, a, corpo, quality)
  await aplicarPintura()

  const mixer = new THREE.AnimationMixer(root)
  const clipes = new Map(gltf.animations.map((c) => [c.name, c]))
  // Corpo mexe leve, sem gesto que levante o braço (15/12/2026): mesmo
  // misturados com peso baixo, aceno/comemoração puxavam a manga/saia da
  // peça única e entortavam o cajado fundido do masculino (observação de
  // Matheus). Agora qualquer pose pedida vira só o Idle suave — o cajado
  // ainda foi travado rígido no osso do quadril
  // (tools/personagem/gerado/cajado_rigido.py). Os clipes seguem no GLB
  // para uma atualização futura, mas não tocam nesta versão.
  const PESO_GESTO: Partial<Record<Pose3D, number>> = {}
  const clipIdle = clipes.get('Idle')
  const baseIdle = clipIdle ? mixer.clipAction(clipIdle) : null
  if (baseIdle) {
    baseIdle.enabled = true
    baseIdle.setEffectiveWeight(1)
    baseIdle.play()
  }
  let atual: THREE.AnimationAction | null = null
  let poseAtual: Pose3D | null = null
  const tocar = (pose: Pose3D) => {
    if (pose === poseAtual) return
    poseAtual = pose
    const peso = PESO_GESTO[pose]
    if (!peso) {
      // idle/still: só a base (still congela no quadro inicial)
      if (atual) atual.fadeOut(0.3)
      atual = null
      if (baseIdle) {
        baseIdle.enabled = true
        baseIdle.setEffectiveWeight(1)
        baseIdle.paused = pose === 'still'
        if (pose === 'still') baseIdle.time = 0
        baseIdle.play()
      }
      return
    }
    const clip = clipes.get(CLIPE[pose])
    if (!clip) return
    const nova = mixer.clipAction(clip)
    nova.reset()
    nova.enabled = true
    nova.setEffectiveWeight(peso)
    nova.fadeIn(0.3)
    nova.play()
    if (baseIdle) baseIdle.paused = false
    if (atual && atual !== nova) atual.fadeOut(0.3)
    atual = nova
  }

  // ROSTO TRAVADO: todos os morphs sempre em 0, em repouso e em qualquer
  // pose/gesto. Antes, o sorriso ocasional do idle (e o piscar) deformava
  // o rosto 1–2 s depois de entrar no site (observação de Matheus).
  function travarRosto() {
    for (const m of morphMeshes) {
      const inf = m.morphTargetInfluences!
      for (let i = 0; i < inf.length; i++) inf[i] = 0
    }
  }
  travarRosto()

  function update(pose: Pose3D, t: number, dt: number, reduced = false) {
    // redução de movimento: parado no quadro inicial, como o procedural
    const p = reduced && pose !== 'still' ? 'still' : pose
    tocar(p)
    if (dt >= 1) {
      // quadro isolado (miniaturas/retrato): vai direto ao instante pedido;
      // o rosto segue travado no original
      if (baseIdle && p !== 'still') baseIdle.time = t % (baseIdle.getClip().duration || 1)
      if (atual && p !== 'still') atual.time = t % (atual.getClip().duration || 1)
      travarRosto()
      mixer.update(0)
      extras.update(p, t, true)
      return
    }
    travarRosto()
    mixer.update(p === 'still' ? 0 : Math.min(dt, 0.1))
    extras.update(p, t, reduced)
  }
  update('still', 0, 1)

  return {
    root,
    update,
    /** Troca cores/rosto ao vivo, sem remontar. Expressão não existe mais:
     *  o rosto fica travado no original (15/12/2026). */
    recolorir(b: CharacterAppearance) {
      pinturaAtual = { cores: coresGerado(b), rosto: b.face, expressao: 'neutra', olhos: b.cores?.olhos }
      extras.recolorir(b)
      void aplicarPintura()
    },
    dispose() {
      pedidoPintura++
      mixer.stopAllAction()
      mixer.uncacheRoot(root)
      root.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          ;(m.material as THREE.Material).dispose()
          if (!m.geometry.userData.shared) m.geometry.dispose()
          ;(m as THREE.SkinnedMesh).skeleton?.dispose()
        }
      })
      // texturas repintadas são cache compartilhado; só as cópias da original saem
      for (const t of texturas.values()) t.dispose()
      texturas.clear()
    },
  }
}
