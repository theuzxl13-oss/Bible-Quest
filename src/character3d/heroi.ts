import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { CharacterAppearance } from '../types'
import { bodyOf, resolveLook } from '../data/character/look'
import { hexShade } from './math'
import { faixaTecidaTexture } from './textures'
import type { Pose3D, Quality3D, Rig } from './rig'

/*
 * PERSONAGEM 3D A PARTIR DO MODELO GLB (tools/personagem → public/models/personagem)
 * Desde a reformulação visual (entrega 1), os dois modelos (masculino e feminino) são
 * MODULARES e do mesmo estilo (tools/personagem/modular): corpo estilizado com o rosto
 * repintado, e peças separadas no mesmo esqueleto (7 cabelos esculpidos, barbas,
 * sobrancelhas, sardas, túnicas, mantos, cintos, calçados e acessórios), animações e
 * expressões. A aparência do jogador decide o que fica visível e as cores.
 * O caminho do modelo v0.7 (MakeHuman) e o do estilizado de peça única (v0.8) continuam
 * aceitos, para um GLB antigo em cache não quebrar o jogo.
 */

const BASE = (import.meta.env?.BASE_URL ?? './') + 'models/personagem/'
const cache = new Map<string, Promise<GLTF>>()

/**
 * Personagens (bases) que já têm modelo estilizado próprio em `heroi-<base>.glb`.
 * As outras usam o modelo do corpo (`heroi-masculino.glb` ou `heroi-feminino.glb`).
 * O Viajante usa `heroi-masculino.glb`, que já é o modelo estilizado dele.
 */
export const MODELOS_POR_BASE: readonly string[] = []

/** Arquivo do modelo de uma aparência: o da base, se existir e o corpo for o da base; senão, o do corpo. */
export function modeloDe(a: CharacterAppearance): string {
  const body = bodyOf(a)
  const doCorpo = bodyOf({ ...a, body: undefined }) === body
  return MODELOS_POR_BASE.includes(a.base) && doCorpo ? a.base : body
}

/**
 * Entre duas aparências, só mudam cores no modelo estilizado? (mesmo arquivo de modelo e
 * mesmos acessórios: cabelo, túnica, manto, cinto e calçado mudam apenas a cor nele).
 */
export function soCores(a: CharacterAppearance, b: CharacterAppearance) {
  return modeloDe(a) === modeloDe(b) && a.equipped.acessorios.join(',') === b.equipped.acessorios.join(',')
}

/**
 * Variante do modo gráfico leve: mesmas peças, esqueleto, animações e expressões; cabelos, roupas
 * e acessórios com metade dos triângulos e texturas (exceto a pele do rosto) com metade da resolução.
 */
export function arquivoLeve(modelo: string) {
  return `${modelo}-leve`
}

export function heroUrl(modelo: string) {
  return `${BASE}heroi-${modelo}.glb`
}

export function loadHero(modelo: string): Promise<GLTF> {
  let p = cache.get(modelo)
  if (!p) {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    p = loader.loadAsync(heroUrl(modelo))
    p.catch(() => cache.delete(modelo))
    cache.set(modelo, p)
  }
  return p
}

const peles = new Map<string, Promise<THREE.Texture>>()
function pele(nome: string) {
  let p = peles.get(nome)
  if (!p) {
    p = new THREE.TextureLoader().loadAsync(`${BASE}${nome}.webp`).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.flipY = false
      return t
    })
    peles.set(nome, p)
  }
  return p
}

/** Correspondência dos estilos do jogo com as malhas do modelo. */
const CABELO: Record<string, string> = {
  curto: 'Cabelo_curto', raspado: 'Cabelo_raspado', longo: 'Cabelo_longo', ondulado: 'Cabelo_ondulado',
  cacheado: 'Cabelo_cacheado', coque: 'Cabelo_coque', tranca: 'Cabelo_tranca',
}
const MANTO: Record<string, string[]> = { manto: ['Manto'], longo: ['Manto_longo'], xale: ['Xale'], capuz: ['Manto', 'Capuz'] }
const CINTO: Record<string, string> = { couro: 'Cinto_couro', corda: 'Cinto_corda', faixa: 'Cinto_faixa' }
const CALCADO: Record<string, string> = { simples: 'Sandalia_simples', tiras: 'Sandalia_tiras', botas: 'Botas' }
const ACESSORIO: Record<string, string> = {
  cajado: 'Acessorio_cajado', pergaminho: 'Acessorio_pergaminho', lamparina: 'Acessorio_lamparina', cesto: 'Acessorio_cesto',
  bolsa: 'Bolsa', odre: 'Odre', lenco: 'Lenco', colar: 'Colar', louros: 'Acessorio_louros',
}
const CLIPE: Record<Pose3D, string> = { idle: 'Idle', walk: 'Walk', celebrate: 'Victory', react: 'Discovery', wave: 'Greeting', still: 'Idle' }
/** Expressão de repouso escolhida pelo jogador (v0.8): morph targets de cada uma. */
export const EXPRESSAO_BASE: Record<string, Record<string, number>> = {
  // as formas do modelo modular já foram desenhadas para serem legíveis nas miniaturas na intensidade 1
  // (sorriso: linha da boca curvada; alegria: sorriso largo e olhos sorrindo; surpresa: olhos e boca abertos)
  neutra: {},
  sorriso: { Sorriso: 1 },
  alegria: { Alegria: 1 },
  surpresa: { Surpresa: 1.3 },
}
const EXPRESSAO: Partial<Record<Pose3D, Record<string, number>>> = {
  celebrate: { Alegria: 1 },
  react: { Surpresa: 0.85 },
  wave: { Sorriso: 0.9 },
  walk: { Sorriso: 0.35 },
}

/** Cor escolhida com saturação e luz levemente reforçadas, sem trocar o matiz. */
function rica(cor: string, saturacao = 0.04, luz = 0.01) {
  const c = new THREE.Color(cor)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  c.setHSL(hsl.h, Math.min(1, hsl.s + saturacao), Math.min(1, Math.max(0, hsl.l + luz)))
  return c
}

/** Tinge a textura pela luminância (cabelo, barba, sobrancelhas): mantém os fios e troca a cor. */
function tingirPorLuminancia(m: THREE.MeshStandardMaterial, cor: string, ganho = 1.9) {
  m.color.set(cor)
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec4 texelColor = texture2D( map, vMapUv );
        float lum = dot( texelColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
        diffuseColor.rgb *= vec3( clamp( lum * ${ganho.toFixed(2)}, 0.0, 1.6 ) );
        diffuseColor.a *= texelColor.a;
      #endif`,
    )
  }
  m.customProgramCacheKey = () => `lum-${ganho}`
}

/**
 * Modelo estilizado (v0.8): troca a cor de uma região da textura pintada.
 * Só os texels com cor parecida com a de base mudam (olhos, bordados e sobrancelhas ficam).
 */
function tingirRegiao(m: THREE.MeshStandardMaterial, base: string, alvo: string, saturacao = 1) {
  const existente = m.userData.regiao as { uAlvo: { value: THREE.Color }; uSat: { value: number } } | undefined
  if (existente) {
    existente.uAlvo.value.set(alvo)
    existente.uSat.value = saturacao
    return
  }
  const u = { uBase: { value: new THREE.Color(base) }, uAlvo: { value: new THREE.Color(alvo) }, uSat: { value: saturacao }, uExp: { value: 0.5 } }
  // guardado no material: a cor muda ao vivo (recolorir), sem recompilar o shader nem remontar o personagem
  m.userData.regiao = u
  m.color.set('#ffffff')
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBase; uniform vec3 uAlvo; uniform float uSat; uniform float uExp;')
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
        vec4 texelColor = texture2D( map, vMapUv );
        vec3 c = texelColor.rgb;
        const vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
        vec3 cn = c / max( dot( c, LUM ), 0.004 );
        vec3 bn = uBase / max( dot( uBase, LUM ), 0.004 );
        float w = 1.0 - smoothstep( 0.35, 0.8, length( cn - bn ) );
        // a cor nova recebe o claro-escuro da textura (relação de luminância com a cor de base)
        // a diferença de claridade entre alvo e base é suavizada (expoente uExp: 0,5 na pele, para os tons claros
        // não estourarem; 0,9 nas outras regiões, para um cabelo escuro poder virar loiro, por exemplo)
        float lb = max( dot( uBase, LUM ), 0.004 );
        float r = max( dot( uAlvo, LUM ), 0.002 ) / lb;
        float k = dot( c, LUM ) / lb * pow( r, uExp ) / r;
        vec3 tinto = uAlvo * k;
        // pele: um pouco mais de saturação, porque a luz do palco e o tone mapping acinzentam os tons claros
        tinto = min( mix( vec3( dot( tinto, LUM ) ), tinto, uSat ), vec3( 1.0 ) );
        diffuseColor *= vec4( mix( c, tinto, w ), texelColor.a );
      #endif`,
      )
  }
  m.customProgramCacheKey = () => 'regiao'
}

/** Cores da faixa bordada (fundo, fio): a barra do item, ou um tom profundo da túnica puxado para o ocre. */
export function coresDaBarra(tunica: string, trim?: string): [string, string] {
  const fundo = trim ?? `#${new THREE.Color(hexShade(tunica, -0.3)).lerp(new THREE.Color('#6e3a1a'), 0.35).getHexString()}`
  const lf = new THREE.Color(fundo)
  const l = 0.2126 * lf.r + 0.7152 * lf.g + 0.0722 * lf.b
  // fio claro sobre fundo escuro; sobre barra já dourada, um ouro mais claro
  const fio = l > 0.35 ? hexShade(fundo, 0.22) : '#e2bf6e'
  return [fundo, fio]
}

/** Linha do pesponto: um pouco mais escura que a túnica clara, mais clara que a túnica escura. */
export function corDaCostura(tunica: string) {
  const c = new THREE.Color(tunica)
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  return hexShade(tunica, l > 0.4 ? -0.22 : 0.2)
}

/** Faixa bordada: a textura traz o claro-escuro do tecido (R) e o desenho do fio (G). */
function bordado(m: THREE.MeshStandardMaterial, fundo: string, fio: string) {
  const existente = m.userData.bordado as { uFundo: { value: THREE.Color }; uFio: { value: THREE.Color } } | undefined
  if (existente) {
    existente.uFundo.value.set(fundo)
    existente.uFio.value.set(fio)
    return
  }
  const u = { uFundo: { value: new THREE.Color(fundo) }, uFio: { value: new THREE.Color(fio) } }
  m.userData.bordado = u
  m.color.set('#ffffff')
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uFundo; uniform vec3 uFio;')
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
        vec4 t = texture2D( map, vMapUv );
        diffuseColor.rgb = mix( uFundo * t.r, uFio * ( 0.75 + 0.35 * t.r ), clamp( t.g, 0.0, 1.0 ) );
      #endif`,
      )
  }
  m.customProgramCacheKey = () => 'bordado'
}

interface Faixas { listra?: string; barra?: string; bainha: number; bordas?: boolean; bordadoCentral?: string }

/** Tecido com listras e barra bordada desenhadas no shader (pela posição de repouso). */
function tecidoComFaixas(m: THREE.MeshStandardMaterial, f: Faixas, limites?: THREE.Box3 | null) {
  // limites da peça na posição de repouso: normalizam o desenho (a posição crua do GLB
  // quantizado não está em metros, por isso a barra antiga por altura absoluta não aparecia)
  const existente = m.userData.faixas as Record<string, { value: unknown }> | undefined
  if (existente) {
    ;(existente.uListra as { value: THREE.Color }).value.set(f.listra ?? '#000')
    existente.uListraOn.value = f.listra ? 1 : 0
    ;(existente.uBarra as { value: THREE.Color }).value.set(f.barra ?? '#000')
    existente.uBarraOn.value = f.barra ? 1 : 0
    existente.uBainha.value = f.bainha
    existente.uBordas.value = f.bordas ? 1 : 0
    ;(existente.uFio as { value: THREE.Color }).value.set(f.bordadoCentral ?? '#000')
    existente.uFioOn.value = f.bordadoCentral ? 1 : 0
    return
  }
  const u = {
    uListra: { value: new THREE.Color(f.listra ?? '#000') },
    uListraOn: { value: f.listra ? 1 : 0 },
    uBarra: { value: new THREE.Color(f.barra ?? '#000') },
    uBarraOn: { value: f.barra ? 1 : 0 },
    uBainha: { value: f.bainha },
    uBordas: { value: f.bordas ? 1 : 0 },
    uFio: { value: new THREE.Color(f.bordadoCentral ?? '#000') },
    uFioOn: { value: f.bordadoCentral ? 1 : 0 },
    uMin: { value: limites?.min.clone() ?? new THREE.Vector3() },
    uMax: { value: limites?.max.clone() ?? new THREE.Vector3(1, 1, 1) },
  }
  m.userData.faixas = u
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRepouso;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRepouso = position;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRepouso;\nuniform vec3 uListra; uniform float uListraOn; uniform vec3 uBarra; uniform float uBarraOn; uniform float uBainha; uniform float uBordas; uniform vec3 uFio; uniform float uFioOn; uniform vec3 uMin; uniform vec3 uMax;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float ang = atan( vRepouso.x, vRepouso.z );
        if ( uListraOn > 0.5 ) {
          float s = fract( ang * 3.8197 );
          if ( s < 0.12 || ( s > 0.2 && s < 0.24 ) ) diffuseColor.rgb = uListra * ( diffuseColor.rgb / max( vec3(0.001), diffuseColor.rgb ) ) * 0.95;
        }
        vec3 pn = ( vRepouso - uMin ) / max( uMax - uMin, vec3( 0.0001 ) );
        if ( uBarraOn > 0.5 ) {
          bool barra = pn.y > 0.012 && pn.y < 0.075;
          #ifdef USE_MAP
          if ( uBordas > 0.5 && ( vMapUv.x < 0.035 || vMapUv.x > 1.965 ) ) barra = true;
          #endif
          if ( barra ) diffuseColor.rgb = uBarra * 0.95;
        }
        if ( uFioOn > 0.5 ) {
          // bordado de videira no centro da frente (losangos e caule em fio dourado),
          // como a túnica bordada do conceito; só na face da frente, longe da gola e da barra
          float frente = smoothstep( 0.66, 0.86, pn.z );
          float centro = 1.0 - smoothstep( 0.04, 0.085, abs( pn.x - 0.5 ) );
          float fase = fract( pn.y * 7.0 );
          float losango = 1.0 - smoothstep( 0.1, 0.17, abs( fase - 0.5 ) + abs( pn.x - 0.5 ) * 3.4 );
          float caule = 1.0 - smoothstep( 0.006, 0.015, abs( pn.x - 0.5 ) );
          float motivo = max( losango * 0.92, caule * 0.55 ) * frente * centro;
          motivo *= smoothstep( 0.03, 0.1, pn.y ) * ( 1.0 - smoothstep( 0.93, 0.99, pn.y ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, uFio * ( 0.8 + 0.35 * diffuseColor.r ), clamp( motivo, 0.0, 1.0 ) * 0.9 );
        }`,
      )
  }
  m.customProgramCacheKey = () => `faixas-${f.listra ? 1 : 0}${f.barra ? 1 : 0}${f.bordas ? 1 : 0}${f.bordadoCentral ? 1 : 0}`
}

/**
 * Copia o material do GLB (Physical, por causa das extensões ior/specular) para
 * MeshStandardMaterial: shader menor e compilação bem mais rápida em celulares.
 */
function paraStandard(src: THREE.Material): THREE.MeshStandardMaterial {
  const m = src as THREE.MeshStandardMaterial
  const out = new THREE.MeshStandardMaterial({
    name: m.name, color: m.color?.clone(), map: m.map ?? null, normalMap: m.normalMap ?? null,
    roughness: m.roughness ?? 0.8, metalness: m.metalness ?? 0, transparent: m.transparent, alphaTest: m.alphaTest,
    side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite, opacity: m.opacity,
  })
  if (m.normalScale) out.normalScale.copy(m.normalScale)
  out.userData = { ...m.userData }
  return out
}

/** Nome da peça (variante) a partir do material "<tipo>__<peça>" gravado pelo construtor. */
export function pecaDe(m: THREE.Mesh) {
  const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material
  const parts = mat?.name?.split('__')
  return parts && parts.length > 1 ? parts[1].replace(/\.\d+$/, '') : m.name
}

const BAINHA: Record<string, number> = { Tunica_saia: 0.07, Tunica_saia_curta: 0.38, Manto: 0.32, Manto_longo: 0.12, Xale: 0.92 }

/**
 * Peças do modelo que ficam visíveis para uma aparência (regra única, testada).
 * O corpo, os olhos, os dentes, a língua, as sobrancelhas e os cílios estão sempre visíveis.
 */
export function pecasVisiveis(a: CharacterAppearance): string[] {
  const look = resolveLook(a)
  const acess = look.accessories.map((x) => x.kind)
  const out: string[] = ['Tunica_cima', look.tunic.short ? 'Tunica_saia_curta' : 'Tunica_saia']
  // acabamento costurado da túnica (modelo modular): gola e punhos bordados, barra da saia em uso
  out.push('Tunica_gola', look.tunic.short ? 'Tunica_barra_curta' : 'Tunica_barra')
  // rosto (modelo modular): sobrancelhas normais ou marcantes, e sardas
  out.push(look.face === 'marcante' ? 'Sobrancelhas_marcantes' : 'Sobrancelhas')
  if (look.face === 'sardas') out.push('Sardas')
  if (!acess.includes('lenco')) out.push(CABELO[look.hairStyle] ?? 'Cabelo_curto')
  // exceções estruturais do conceito (as mesmas do procedural): colete bege sem
  // manto, faixa tecida na testa sem lenço, louros ou capuz
  if (!look.mantle) out.push('Colete')
  if (!acess.includes('lenco') && !acess.includes('louros') && look.mantle?.style !== 'capuz') out.push('Faixa_cabeca')
  if (look.mantle) out.push(...(MANTO[look.mantle.style] ?? ['Manto']))
  if (look.belt) out.push(CINTO[look.belt.style] ?? 'Cinto_couro')
  if (look.belt?.buckle) out.push('Cinto_fivela')
  out.push(CALCADO[look.foot.style] ?? 'Sandalia_simples')
  if (look.beard !== 'nenhuma') out.push(look.beard === 'cheia' ? 'Barba_cheia' : 'Barba_curta')
  for (const k of acess) out.push(ACESSORIO[k])
  return out
}

/** Todas as peças opcionais que o modelo GLB precisa conter. */
export const PECAS_DO_MODELO = [
  ...Object.values(CABELO), 'Tunica_cima', 'Tunica_saia', 'Tunica_saia_curta', 'Tunica_gola', 'Tunica_barra', 'Tunica_barra_curta',
  'Cinto_fivela', 'Manto', 'Manto_longo', 'Xale', 'Capuz',
  ...Object.values(CINTO), ...Object.values(CALCADO), 'Barba_curta', 'Barba_cheia', ...Object.values(ACESSORIO),
  'Colete', 'Faixa_cabeca',
]

/** Peças do rosto do modelo modular (além de PECAS_DO_MODELO). */
export const PECAS_DO_ROSTO = ['Sobrancelhas', 'Sobrancelhas_marcantes', 'Sardas']

/**
 * Pele um pouco mais clara e quente que o tom escolhido (o conceito é luminoso
 * e a luz/tone mapping escurecem): mistura em direção a um bege quente,
 * preservando a ordem dos tons — quem escolheu pele escura continua escuro.
 */
export function clarearPele(hex: string) {
  return `#${new THREE.Color(hex).lerp(new THREE.Color('#f6cfab'), 0.24).getHexString()}`
}

/**
 * Saturação extra da pele no modelo estilizado: só os tons claros ganham (a luz azulada do
 * palco e o tone mapping os acinzentam); os tons médios e escuros ficam como estão.
 */
export function saturacaoPele(hex?: string) {
  if (!hex) return 1
  const c = new THREE.Color(hex)
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  return 1 + 0.8 * Math.min(1, Math.max(0, (l - 0.25) / 0.4))
}

/** Regiões do modelo estilizado (v0.8), em que a aparência troca a cor. */
export const REGIOES_ESTILIZADO = ['Pele', 'Cabelo', 'Tunica', 'Manto', 'Faixa', 'Couro'] as const

/** O GLB é o modelo modular da reformulação visual (peças separadas, mesmo estilo nos dois corpos)? */
export function ehModular(gltf: { scene: { userData: Record<string, unknown> } }) {
  return gltf.scene.userData?.estilo === 'modular'
}

/** O GLB é o modelo estilizado (gerado de imagem, peça única com regiões de cor)? */
export function ehEstilizado(gltf: { scene: { userData: Record<string, unknown> } }) {
  return gltf.scene.userData?.estilo === 'animacao'
}

/** Cor de cada região do modelo estilizado para uma aparência (sem item: a cor original, `undefined`). */
export function coresEstilizado(a: CharacterAppearance): Record<(typeof REGIOES_ESTILIZADO)[number], string | undefined> {
  const look = resolveLook(a)
  return {
    Pele: look.skin,
    Cabelo: look.hair,
    Tunica: look.tunic.color,
    Manto: look.mantle?.color,
    Faixa: look.belt?.color,
    Couro: look.foot.color,
  }
}

export interface HeroRig extends Rig {
  ready: Promise<void>
}

/*
 * RECURSOS PRÓPRIOS DE CADA PERSONAGEM (auditoria CENA3D_MENU_AUDITORIA.md, § 3.1)
 * O GLB fica em cache e é compartilhado (Central, Guarda-roupa, fotos do HUD). Quando um
 * renderizador envia uma geometria ou textura à GPU, o three.js põe nela um ouvinte de "dispose"
 * que aponta para ele; se a geometria é a do cache, nunca descartada, o renderizador antigo fica
 * preso a ela para sempre. Por isso cada personagem montado recebe as SUAS geometrias e texturas:
 * - geometria própria: um BufferGeometry novo que aponta para os MESMOS atributos (mesmos vértices,
 *   sem duplicar memória do processador);
 * - textura própria: clone que aponta para a MESMA imagem (Source), sem duplicar memória.
 * Ao descartar o personagem, só os ouvintes dele saem; nenhum outro renderizador é afetado.
 */
export function geometriaPropria(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const n = new THREE.BufferGeometry()
  n.name = g.name
  n.setIndex(g.index)
  for (const [k, at] of Object.entries(g.attributes)) n.setAttribute(k, at)
  Object.assign(n.morphAttributes, g.morphAttributes)
  n.morphTargetsRelative = g.morphTargetsRelative
  for (const gr of g.groups) n.addGroup(gr.start, gr.count, gr.materialIndex)
  n.drawRange.start = g.drawRange.start
  n.drawRange.count = g.drawRange.count
  n.boundingBox = g.boundingBox?.clone() ?? null
  n.boundingSphere = g.boundingSphere?.clone() ?? null
  n.userData = g.userData
  return n
}

/** Troca, num material, cada textura pelo clone próprio do personagem (mesma imagem). */
function texturasProprias(m: THREE.Material, proprias: Map<THREE.Texture, THREE.Texture>) {
  const reg = m as unknown as Record<string, unknown>
  for (const [k, v] of Object.entries(reg)) {
    if (!(v instanceof THREE.Texture)) continue
    let c = proprias.get(v)
    if (!c) {
      c = v.clone()
      proprias.set(v, c)
    }
    reg[k] = c
  }
}

/** Monta um personagem a partir do GLB carregado e da aparência salva. */
export function buildHero(gltf: GLTF, a: CharacterAppearance, quality: Quality3D): HeroRig {
  const look = resolveLook(a)
  const root = cloneSkinned(gltf.scene) as THREE.Group
  root.name = 'personagem'
  const proprias = new Map<THREE.Texture, THREE.Texture>()
  const meshes = new Map<string, THREE.Mesh[]>()
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh) {
      const k = pecaDe(m)
      m.userData.peca = k
      meshes.set(k, [...(meshes.get(k) ?? []), m])
      m.castShadow = quality === 'alta'
      m.frustumCulled = false
      // cada personagem tem seus próprios materiais (cores independentes)
      m.material = Array.isArray(m.material) ? m.material.map(paraStandard) : paraStandard(m.material as THREE.Material)
      // e as suas próprias geometria e texturas (mesmos dados; ver geometriaPropria)
      m.geometry = geometriaPropria(m.geometry)
      for (const mt of Array.isArray(m.material) ? m.material : [m.material]) texturasProprias(mt, proprias)
    }
  })
  const mostrar = (nome: string, v: boolean) => meshes.get(nome)?.forEach((m) => (m.visible = v))
  const todos = [...meshes.keys()]
  for (const n of todos) {
    if (/^(Cabelo_|Tunica_saia|Tunica_gola|Tunica_barra|Manto|Xale|Capuz|Cinto_|Sandalia_|Botas|Barba_|Acessorio_|Bolsa|Odre|Lenco|Colar|Sardas|Sobrancelhas_|Colete|Faixa_cabeca)/.test(n)) mostrar(n, false)
  }

  const acess = look.accessories.map((x) => x.kind)
  const modular = ehModular(gltf)
  if (modular) mostrar('Sobrancelhas', false)
  for (const n of pecasVisiveis(a)) mostrar(n, true)
  const estilizado = ehEstilizado(gltf)
  if (estilizado) {
    // corpo, cabelo e roupa são uma peça só: aparecem sempre; a aparência troca as cores
    const alvo = coresEstilizado(a)
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const m = mesh.material as THREE.MeshStandardMaterial
      const [tipo] = m.name.split('__')
      const base = (m.userData as { base?: string }).base
      if (base && tipo in alvo) {
        mesh.visible = true
        tingirRegiao(m, base, alvo[tipo as keyof typeof alvo] ?? base, tipo === 'Pele' ? saturacaoPele(alvo.Pele) : 1)
        ;(m.userData.regiao as { uExp: { value: number } }).uExp.value = tipo === 'Pele' ? 0.5 : 0.9
        m.roughness = tipo === 'Pele' ? 0.6 : 0.85
        if (quality === 'leve') m.envMapIntensity = 0.8
      }
    })
  }

  // materiais e cores: função própria para o recolorir trocar só as cores,
  // sem remontar (uniforms dos shaders são atualizados no lugar)
  const pintar = (look: ReturnType<typeof resolveLook>) => {
  const hairHex = look.hair
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || estilizado) return
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[]
    for (const m of mats) {
      // sem o sufixo numérico do Blender (Sobrancelhas.001, Barba.001, Cabelo.001)
      const n = m.name.split('__')[0].replace(/\.\d+$/, '')
      if (modular && (n.startsWith('Cabelo') || n === 'Barba')) {
        // cabelo e barba esculpidos (sólidos): a textura em cinza dá os fios e a cor vem do jogador
        // ganho alto: com 1,3 o castanho lia como capacete preto no palco
        tingirPorLuminancia(m, hairHex, 2.35)
        m.roughness = 0.5
        m.envMapIntensity = 1.2
      } else if (modular && n === 'Pele') {
        // pele: só os texels com cor de pele mudam de tom (olhos, lábios e cílios pintados ficam)
        const base = (m.userData as { base?: string }).base ?? '#dd9375'
        tingirRegiao(m, base, clarearPele(look.skin), saturacaoPele(look.skin))
        ;(m.userData.regiao as { uExp: { value: number } }).uExp.value = 0.5
        m.roughness = 0.54
        m.envMapIntensity = 1.05
      } else if (n === 'Sardas') {
        m.color.set('#6a3018')
        m.transparent = true
        m.depthWrite = false
        m.polygonOffset = true
        m.polygonOffsetFactor = -2
      } else if (n.startsWith('Cabelo')) {
        tingirPorLuminancia(m, hairHex, 1.12)
        m.transparent = true
        m.depthWrite = true
        m.alphaTest = 0.05
        m.side = THREE.DoubleSide
      } else if (n === 'Sobrancelhas') {
        // sobrancelhas marcantes (peça própria no modelo modular): mais escuras que o cabelo
        const marcante = look.face === 'marcante' || mesh.userData.peca === 'Sobrancelhas_marcantes'
        tingirPorLuminancia(m, hexShade(hairHex, marcante ? -0.3 : -0.16), marcante ? 0.9 : 1.2)
        m.roughness = 0.68
      } else if (n === 'Barba') {
        tingirPorLuminancia(m, hairHex, 1.1)
        m.vertexColors = true
        m.transparent = true
        m.depthWrite = false
      } else if (n === 'Cilios') {
        m.color.set('#1a120d')
      } else if (n === 'Tunica') {
        m.color.copy(rica(look.tunic.color))
        m.roughness = 0.84
        m.envMapIntensity = 0.8
        const nome = mesh.userData.peca as string
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        // no modelo modular a barra é uma peça costurada (Tunica_barra); o shader faz as
        // listras e o bordado central da frente (peça listrada mantém só as listras)
        tecidoComFaixas(m, {
          listra: look.tunic.stripes, barra: modular ? undefined : look.tunic.trim, bainha: modular ? -1 : BAINHA[nome] ?? -1,
          bordadoCentral: modular && !look.tunic.stripes ? coresDaBarra(look.tunic.color, look.tunic.trim)[1] : undefined,
        }, mesh.geometry.boundingBox)
      } else if (n === 'Barra') {
        // faixa bordada da gola, dos punhos e da barra: cor da barra do item (ou um tom profundo da
        // túnica com ocre) e fio do bordado em ouro claro
        const [fundo, fio] = coresDaBarra(look.tunic.color, look.tunic.trim)
        bordado(m, fundo, fio)
        m.roughness = 0.56
        m.envMapIntensity = 1.1
        m.emissive.set(fio)
        m.emissiveIntensity = 0.07
      } else if (n === 'Costura') {
        m.color.set(corDaCostura(look.tunic.color))
        m.roughness = 0.8
        m.alphaTest = 0.5
        m.transparent = false
      } else if (n === 'Metal') {
        m.color.copy(rica(look.belt?.buckle ?? '#b08840', 0.1, 0.02))
        m.metalness = 0.88
        m.roughness = 0.26
        m.envMapIntensity = 1.35
        m.emissive.set(look.belt?.buckle ?? '#b08840')
        m.emissiveIntensity = 0.05
      } else if (n === 'Manto' && look.mantle) {
        m.color.copy(rica(look.mantle.color, 0.06))
        m.roughness = 0.88
        m.envMapIntensity = 0.75
        const nome = mesh.userData.peca as string
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        tecidoComFaixas(m, {
          listra: look.mantle.stripes, barra: look.mantle.trim, bainha: BAINHA[nome] ?? -1, bordas: true,
          bordadoCentral: look.mantle.trim,
        }, mesh.geometry.boundingBox)
      } else if (n === 'Couro') {
        const peca = mesh.userData.peca as string
        m.color.copy(rica(look.belt && peca.startsWith('Cinto') ? look.belt.color : look.foot.color, 0.08, 0.015))
        if (peca === 'Bolsa' || peca === 'Odre') m.color.set('#96683a')
        m.roughness = peca === 'Botas' ? 0.44 : 0.5
        m.envMapIntensity = 0.95
      } else if (n === 'Corda' && look.belt) {
        m.color.copy(rica(look.belt.color, 0.05))
        m.roughness = 0.8
      } else if (n === 'Faixa' && look.belt) {
        m.color.copy(rica(look.belt.color, 0.09))
        m.roughness = 0.76
      } else if (n === 'Lenco') {
        const cor = look.accessories.find((x) => x.kind === 'lenco')?.color ?? '#d9c7a0'
        m.color.copy(rica(cor, 0.05))
        m.roughness = 0.82
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        tecidoComFaixas(m, { listra: hexShade(cor, -0.28), bainha: -1 }, mesh.geometry.boundingBox)
      } else if (n === 'Colete') {
        // colete bege evidente do conceito (a textura de linho escurece:
        // a cor entra clara para o resultado ser bege, não dourado/oliva)
        m.color.copy(rica('#f2e2c2', 0.02))
        m.roughness = 0.88
        m.envMapIntensity = 0.85
      } else if (n === 'FaixaTecida') {
        // faixa vinho tecida, sempre vinho: não tinge pela cor do cinto,
        // da barra da túnica nem de outro item
        bordado(m, '#7e2430', '#d9b36a')
        m.roughness = 0.78
        m.envMapIntensity = 0.85
      } else if (n === 'Folhas') {
        m.color.set('#5f7d3a')
        m.roughness = 0.55
        m.envMapIntensity = 0.9
      } else if (n === 'Madeira') {
        m.color.set('#e0bd90')
        m.roughness = 0.62
        m.envMapIntensity = 0.85
      } else if (n === 'Vime') {
        m.color.set('#eccd96')
        m.roughness = 0.8
      } else if (n === 'Barro') {
        m.color.copy(rica('#a8643a', 0.1, 0.02))
        m.roughness = 0.8
      } else if (n === 'Pergaminho') {
        m.color.set('#f3e5bd')
        m.roughness = 0.78
      } else if (n === 'Contas') {
        m.color.set('#a85a38')
        m.roughness = 0.3
        m.metalness = 0.15
        m.envMapIntensity = 1.25
      } else if (n === 'Pele') {
        m.roughness = 0.55
        if ('sheen' in m) Object.assign(m, { sheen: 0.25 })
      }
      if (quality === 'leve') m.envMapIntensity *= 0.75
    }
  })
  }
  pintar(look)

  // Faixa tecida da testa: peça do GLB (Faixa_cabeca). A geometria procedural
  // abaixo é só reserva para um GLB antigo em cache, sem essa peça.
  if (modular && !meshes.has('Faixa_cabeca') && !acess.includes('lenco') && !acess.includes('louros') && look.mantle?.style !== 'capuz') {
    const cabeca = root.getObjectByName('head')
    const cabelo = meshes.get(CABELO[look.hairStyle] ?? 'Cabelo_curto') ?? []
    if (cabeca && cabelo.length) {
      root.updateMatrixWorld(true)
      const caixa = new THREE.Box3()
      for (const m of cabelo) caixa.expandByObject(m, false)
      if (!caixa.isEmpty()) {
        const centro = caixa.getCenter(new THREE.Vector3())
        const tamanho = caixa.getSize(new THREE.Vector3())
        const recuo: Record<string, number> = { raspado: 0.062, coque: 0.088, cacheado: 0.09 }
        const mapa = faixaTecidaTexture('#7e2430', '#d9b36a').clone()
        mapa.needsUpdate = true
        proprias.set(mapa, mapa) // textura própria: liberada com o personagem
        const faixa = new THREE.Mesh(
          new THREE.TorusGeometry(1, 0.17, quality === 'alta' ? 12 : 8, quality === 'alta' ? 64 : 40),
          new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.78, envMapIntensity: quality === 'leve' ? 0.6 : 0.85 }),
        )
        faixa.name = 'Faixa_cabeca'
        faixa.userData.peca = 'Faixa_cabeca'
        faixa.castShadow = quality === 'alta'
        faixa.scale.set(
          THREE.MathUtils.clamp((tamanho.x / 2) * 0.74, 0.07, 0.094),
          THREE.MathUtils.clamp((tamanho.z / 2) * 0.82, 0.068, 0.098),
          0.13,
        )
        const alvo = new THREE.Vector3(centro.x, caixa.max.y - (recuo[look.hairStyle] ?? 0.045), centro.z + 0.018)
        faixa.position.copy(cabeca.worldToLocal(alvo.clone()))
        const giroMundo = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + 0.16, 0, 0.035))
        const giroCabeca = cabeca.getWorldQuaternion(new THREE.Quaternion())
        faixa.quaternion.copy(giroCabeca.invert().multiply(giroMundo))
        cabeca.add(faixa)
      }
    }
  }

  // pele: textura conforme o tom (clara, média ou escura) e ajuste fino de cor
  const tom = a.skin
  const arquivo = `pele-${look.body === 'feminino' ? 'f' : 'm'}-${tom <= 1 ? 'clara' : tom <= 3 ? 'media' : 'escura'}`
  const ajuste = ['#ffffff', '#f1d9c4', '#ffffff', '#e7c6a8', '#ffffff', '#d9b9a2'][tom] ?? '#ffffff'
  const peleMats: THREE.MeshStandardMaterial[] = []
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh && !estilizado && (mesh.material as THREE.Material).name.startsWith('Pele')) peleMats.push(mesh.material as THREE.MeshStandardMaterial)
  })
  if (!estilizado && !modular) peleMats.forEach((m) => m.color.set(ajuste))
  let descartado = false
  const ready = estilizado || modular || arquivo.endsWith('clara')
    ? Promise.resolve()
    : pele(arquivo).then((t) => peleMats.forEach((m) => {
        if (descartado) return
        m.map = t
        texturasProprias(m, proprias)
        m.needsUpdate = true
      })).catch(() => undefined)

  // animação
  const mixer = new THREE.AnimationMixer(root)
  const clipes = new Map(gltf.animations.map((c) => [c.name, c]))
  let atual: THREE.AnimationAction | null = null
  let poseAtual: Pose3D | null = null
  const morphMeshes: THREE.Mesh[] = []
  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (m.isMesh && m.morphTargetDictionary) morphMeshes.push(m)
  })
  let expressaoBase: string = look.expressao
  const expr: Record<string, number> = { Piscar: 0, Sorriso: 0, Surpresa: 0, Alegria: 0 }
  const alvo: Record<string, number> = { ...expr }
  const dedosR: THREE.Bone[] = []
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone && /^finger[2-5]-[1-3]R$|^finger[2-5]-[1-3]\.R$/.test(o.name)) dedosR.push(o as THREE.Bone)
  })
  const segura = acess.some((k) => ['cajado', 'pergaminho', 'lamparina', 'cesto'].includes(k))
  let piscarEm = 2
  const tocar = (pose: Pose3D) => {
    if (pose === poseAtual) return
    poseAtual = pose
    const clip = clipes.get(CLIPE[pose])
    if (!clip) return
    const nova = mixer.clipAction(clip)
    nova.reset()
    nova.enabled = true
    nova.setEffectiveWeight(1)
    nova.play()
    if (pose === 'still') nova.paused = true
    if (atual && atual !== nova) atual.crossFadeTo(nova, 0.35, false)
    atual = nova
    for (const k of Object.keys(alvo)) alvo[k] = 0
    Object.assign(alvo, EXPRESSAO[pose] ?? EXPRESSAO_BASE[expressaoBase] ?? {})
  }

  function update(pose: Pose3D, t: number, dt: number, reduced = false) {
    const p = reduced && pose !== 'still' ? 'still' : pose
    tocar(p)
    mixer.update(p === 'still' ? 0 : Math.min(dt, 0.1))
    if (dt >= 1) {
      // quadro isolado (miniaturas): vai direto ao instante pedido
      if (atual && p !== 'still') atual.time = t % (atual.getClip().duration || 1)
      mixer.update(0)
      for (const k of Object.keys(expr)) expr[k] = alvo[k]
    }
    // expressão suave + piscar
    const k = Math.min(1, dt * 6)
    for (const n of Object.keys(expr)) expr[n] += (alvo[n] - expr[n]) * k
    let pisca = 0
    if (!reduced && p !== 'still') {
      if (t > piscarEm + 0.16) piscarEm = t + 2.5 + ((t * 7.31) % 1) * 3
      if (t > piscarEm) pisca = Math.sin(((t - piscarEm) / 0.16) * Math.PI)
    }
    for (const m of morphMeshes) {
      const d = m.morphTargetDictionary!
      const inf = m.morphTargetInfluences!
      for (const n of Object.keys(expr)) if (n in d) inf[d[n]] = expr[n]
      if ('Piscar' in d) inf[d.Piscar] = pisca
    }
    // mão direita fechada quando segura um objeto
    if (segura) for (const b of dedosR) b.rotation.x += 0.9
  }

  update('still', 0, 1)
  const alvo0 = alvo

  /** Troca só as cores (e a expressão), sem remontar nem recarregar o GLB. */
  const recolorir = (b: CharacterAppearance) => {
        if (!estilizado) {
          expressaoBase = resolveLook(b).expressao
          if (poseAtual && !EXPRESSAO[poseAtual]) {
            for (const k of Object.keys(alvo0)) alvo0[k] = 0
            Object.assign(alvo0, EXPRESSAO_BASE[expressaoBase] ?? {})
          }
          pintar(resolveLook(b))
          return
        }
        // expressão de repouso: vale na próxima troca de pose ou já, se estiver parado
        expressaoBase = resolveLook(b).expressao
        if (poseAtual && !EXPRESSAO[poseAtual]) {
          for (const k of Object.keys(alvo0)) alvo0[k] = 0
          Object.assign(alvo0, EXPRESSAO_BASE[expressaoBase] ?? {})
        }
        const alvo = coresEstilizado(b)
        root.traverse((o) => {
          const mesh = o as THREE.Mesh
          if (!mesh.isMesh) return
          const m = mesh.material as THREE.MeshStandardMaterial
          const u = m.userData.regiao as { uBase: { value: THREE.Color }; uAlvo: { value: THREE.Color }; uSat: { value: number } } | undefined
          if (!u) return
          const tipo = m.name.split('__')[0] as keyof typeof alvo
          const hex = alvo[tipo]
          if (hex) u.uAlvo.value.set(hex)
          else u.uAlvo.value.copy(u.uBase.value)
          u.uSat.value = tipo === 'Pele' ? saturacaoPele(alvo.Pele) : 1
        })
      }

  return Object.assign(
    {
      root,
      update,
      dispose() {
        // libera só o que é deste personagem: materiais, geometrias e texturas próprias e o
        // esqueleto (textura dos ossos); o GLB em cache continua intacto para os outros
        descartado = true
        mixer.stopAllAction()
        mixer.uncacheRoot(root)
        root.traverse((o) => {
          const m = o as THREE.Mesh
          if (m.isMesh) {
            const mats = Array.isArray(m.material) ? m.material : [m.material]
            mats.forEach((x) => x.dispose())
            m.geometry.dispose()
            ;(m as THREE.SkinnedMesh).skeleton?.dispose()
          }
        })
        for (const t of proprias.values()) t.dispose()
        proprias.clear()
      },
    },
    { ready, recolorir },
  )
}
