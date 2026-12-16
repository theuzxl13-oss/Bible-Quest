// Baixa os modelos 3D binários (GLB/máscaras) do site oficial publicado e
// confere tamanho + SHA-256 de cada um antes de aceitar.
//
// Por que: o envio do código para o GitHub é por snapshot de texto (UTF-8);
// binários não vão nesse snapshot. Os modelos já estão públicos no site
// oficial (o mesmo build aprovado), então o fluxo de lançamento baixa daí,
// sem segredo nenhum, e só segue se cada arquivo bater exatamente com o
// tamanho e o hash registrados abaixo. Se o site mudar um modelo sem
// atualizar esta lista, o fluxo para — de propósito.
//
// Uso: node tools/android/baixar-modelos.mjs
// Arquivo local já correto é mantido (não baixa de novo).

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const ORIGEM = 'https://bible-quest-8ja.pages.dev'

// [caminho no repositório, tamanho em bytes, sha256]
const MODELOS = [
  ['public/models/personagem/gerado-feminino-leve-mascara.png', 220162, 'eca8e7a398566dc62996e1f43d3d7598438910eef41905805a207d42ccde59ad'],
  ['public/models/personagem/gerado-feminino-leve.glb', 1231896, 'a7e5872918b314c8660abf6610d4362012b5d3f27de49f0a1f04679609afc913'],
  ['public/models/personagem/gerado-feminino-mascara.png', 591739, '12739d6f838e2843d34e8af8f4fcc95a399c682fa80c286e452ad2596f656634'],
  ['public/models/personagem/gerado-feminino.glb', 2327568, '1cd7118d366c3f87d686c8850f0a8a35edcf9c184e1e4aa5259cd5351c765282'],
  ['public/models/personagem/gerado-masculino-leve-mascara.png', 277432, '80abd51249f78c3f8e6c46d19c63f1b6be12fb25d163a42bd548a3754d1d8ac1'],
  ['public/models/personagem/gerado-masculino-leve.glb', 1851820, '9d4316703876d46e2018acf4785c629ada07dada8e2de0505340efe0c3a02f58'],
  ['public/models/personagem/gerado-masculino-mascara.png', 740167, '90f5e9514c433610fae026355da9e2ae21602fceb619bde8cc63af69e38d678a'],
  ['public/models/personagem/gerado-masculino.glb', 3278396, 'dcb17c1e9a95c0f3be65d6dfd254b4c9118850cde70a219f6c117a52756c7b83'],
  ['public/models/personagem/heroi-feminino-leve.glb', 1342164, '4819fcc1b1a5550230366d65d67a222a5972cd62a208687c68987d257ac29f4a'],
  ['public/models/personagem/heroi-feminino.glb', 2408140, '3ceb9bc901fa87349a30ba5f54ba190d0b9b8c4774de5c8c1e63453ce5b37941'],
  ['public/models/personagem/heroi-masculino-leve.glb', 1408544, 'a7a8807d1b1e017f31fbf32793304dc0c5162e03e011407156b2259bf1536ed7'],
  ['public/models/personagem/heroi-masculino.glb', 2600580, '0f2ae8aa46bb66a55f13db4e4b393d6654398fa45c1b5ebc8f7fcd6acb4567e7'],
  ['public/models/acampamento/barril.glb', 83888, '9343a7105b9ac1769e4c81bdebb6291c5a60ba8f0722de1dcb6394ad82a0b46b'],
  ['public/models/acampamento/bau-recompensas.glb', 362532, 'ece6ab39de6d8853ad94e27fddaeebec598073afa2ff973dcb8dbb29fcff6094'],
  ['public/models/acampamento/fogueira.glb', 159088, 'a393da0845e618ca6456dd373e54ce71aca11dfde99891eacf27098a50351a36'],
  ['public/models/acampamento/mesa-biblioteca.glb', 333808, '5bdd738481329b2ddc0bd57162c5709a7b7abd9e267a2582a7fb6c8278524fd9'],
  ['public/models/acampamento/pinheiro.glb', 140140, '019099a79f0684ffe885c5e7fb879f8c8bc0579de7600e120117c53ade40d1cb'],
  ['public/models/acampamento/quadro-desafio.glb', 237252, '0a38936b18f204ae6b20c014286f16c95646ef448ee00a0173ccba1bb278ce04'],
  ['public/models/acampamento/tenda.glb', 156680, '69f96d017eca89e4fe761afce5a42b93532a9ce777d4d84b99e2cd6cfa8aabe9'],
]

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const confere = (buf, tamanho, hash) => buf.length === tamanho && sha256(buf) === hash

let baixados = 0
let mantidos = 0
for (const [caminho, tamanho, hash] of MODELOS) {
  if (existsSync(caminho) && confere(readFileSync(caminho), tamanho, hash)) {
    mantidos++
    continue
  }
  const url = `${ORIGEM}/${caminho.replace(/^public\//, '')}`
  let buf = null
  let ultimoErro = null
  for (let tentativa = 1; tentativa <= 3 && !buf; tentativa++) {
    try {
      const r = await fetch(url)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const dados = Buffer.from(await r.arrayBuffer())
      if (!confere(dados, tamanho, hash)) {
        throw new Error(`tamanho/hash não confere (recebido ${dados.length} bytes, esperado ${tamanho})`)
      }
      buf = dados
    } catch (e) {
      ultimoErro = e
      if (tentativa < 3) await new Promise((res) => setTimeout(res, 2000 * tentativa))
    }
  }
  if (!buf) {
    console.error(`::error::Não foi possível obter ${caminho} de ${url}: ${ultimoErro?.message}`)
    process.exit(1)
  }
  mkdirSync(dirname(caminho), { recursive: true })
  writeFileSync(caminho, buf)
  baixados++
  console.log(`baixado e conferido: ${caminho} (${tamanho} bytes)`)
}
console.log(`Modelos prontos: ${baixados} baixados, ${mantidos} já estavam corretos, ${MODELOS.length} no total.`)
