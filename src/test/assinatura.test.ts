import { describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

/*
 * ASSINATURA DO AAB DE LANÇAMENTO (docs/relatorios/AUDITORIA_ASSINATURA_ANDROID_1_0_0.md, C1–C7)
 * Os testes rodam de verdade os trechos de shell do fluxo, com arquivos de texto simulados.
 * Nenhuma chave ou senha é criada: só se testa a ausência, o formato e o texto que o jarsigner
 * e o keytool produzem.
 */

const raiz = join(__dirname, '..', '..')
const ler = (p: string) => readFileSync(join(raiz, p), 'utf8')
const FLUXO = '.github/workflows/android-lancamento.yml'
const fluxo = ler(FLUXO)

/** Script (bloco `run: |`) de uma etapa do fluxo, pelo nome. */
function etapa(nome: string): string {
  const linhas = fluxo.split('\n')
  const i = linhas.findIndex((l) => l.trim() === `- name: ${nome}`)
  if (i < 0) throw new Error(`etapa não encontrada: ${nome}`)
  let j = i + 1
  while (j < linhas.length && !/^\s*run: \|\s*$/.test(linhas[j])) {
    if (/^\s*- (name|uses):/.test(linhas[j])) throw new Error(`etapa sem run: ${nome}`)
    j++
  }
  const recuoRun = linhas[j].search(/\S/)
  const corpo: string[] = []
  for (let k = j + 1; k < linhas.length; k++) {
    const l = linhas[k]
    if (l.trim() && l.search(/\S/) <= recuoRun) break
    corpo.push(l)
  }
  const recuo = Math.min(...corpo.filter((l) => l.trim()).map((l) => l.search(/\S/)))
  return corpo.map((l) => l.slice(recuo)).join('\n')
}

function rodar(script: string, env: Record<string, string>, cwd = raiz) {
  const r = spawnSync('bash', ['-e', '-c', script], { cwd, env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', ...env }, encoding: 'utf8' })
  return { codigo: r.status, saida: `${r.stdout}${r.stderr}` }
}

const temJava = spawnSync('bash', ['-c', 'command -v jarsigner && command -v keytool'], { encoding: 'utf8' }).status === 0
const SEGREDOS = ['BQ_UPLOAD_KEYSTORE_BASE64', 'BQ_UPLOAD_KEYSTORE_PASSWORD', 'BQ_UPLOAD_KEY_ALIAS', 'BQ_UPLOAD_KEY_PASSWORD']

describe('fluxo de lançamento: disparo, ambiente e artefato', () => {
  it('dispara por etiqueta android-v* (funciona sem estar no main) e à mão; nunca por push de branch', () => {
    expect(fluxo).toMatch(/on:\s*\n\s*push:\s*\n\s*tags: \['android-v\*'\]\s*\n\s*workflow_dispatch:/)
    expect(fluxo).not.toMatch(/branches:/)
    expect(fluxo).not.toContain('pull_request')
  })

  it('usa o ambiente protegido assinatura-android e não cancela uma execução no meio', () => {
    expect(fluxo).toContain('environment: assinatura-android')
    expect(fluxo).toContain('cancel-in-progress: false')
    expect(fluxo).toMatch(/permissions:\s*\n\s*contents: read/)
  })

  it('nunca envia à Google Play', () => {
    expect(fluxo).not.toMatch(/upload-google-play|androidpublisher|play-publisher|fastlane|supply/i)
  })

  it('artefato com nome claro (versão, versionCode, assinado) e guardado por 1 dia', () => {
    expect(fluxo).toContain('name: bible-quest-${{ env.VERSAO }}-versionCode-${{ env.CODIGO }}-assinado')
    expect(fluxo).toContain('saida/bible-quest-${VERSAO}-versionCode-${CODIGO}-assinado.aab')
    expect(fluxo).toContain('retention-days: 1')
    expect(fluxo).toContain('if-no-files-found: error')
  })

  it('a chave temporária é apagada sempre, antes de o AAB virar artefato', () => {
    const apagar = fluxo.indexOf('- name: Apagar a chave temporária')
    expect(fluxo.slice(apagar, apagar + 120)).toMatch(/if: always\(\)\s*\n\s*run: rm -f "\$RUNNER_TEMP\/upload\.jks"/)
    expect(apagar).toBeLessThan(fluxo.indexOf('- name: Publicar o AAB como artefato'))
  })

  it('a conferência dos segredos vem antes de qualquer compilação', () => {
    expect(fluxo.indexOf('- name: Conferir os segredos de assinatura')).toBeLessThan(fluxo.indexOf('npm ci'))
    expect(fluxo.indexOf('- name: Conferir a assinatura do AAB')).toBeLessThan(fluxo.indexOf('- name: Publicar o AAB como artefato'))
  })
})

describe('nenhuma credencial no repositório', () => {
  it('só o fluxo de lançamento lê os segredos de assinatura', () => {
    const outros = readdirSync(join(raiz, '.github/workflows')).filter((f) => f !== 'android-lancamento.yml')
    for (const f of outros) expect(ler(`.github/workflows/${f}`), f).not.toContain('BQ_UPLOAD')
  })

  it('o android/gradle.properties versionado não traz dados de assinatura', () => {
    expect(ler('android/gradle.properties')).not.toContain('BQ_UPLOAD')
  })

  it('arquivos de chave ficam fora do Git', () => {
    const ignorados = ler('.gitignore')
    for (const p of ['*.jks', '*.keystore', 'keystore.properties']) expect(ignorados).toContain(p)
  })

  it('o build.gradle só assina com as 4 informações e as lê do ambiente, nunca de um valor fixo', () => {
    const g = ler('android/app/build.gradle')
    expect(g).toContain("def temAssinatura = assinatura('BQ_UPLOAD_KEYSTORE') && assinatura('BQ_UPLOAD_KEYSTORE_PASSWORD') && assinatura('BQ_UPLOAD_KEY_ALIAS') && assinatura('BQ_UPLOAD_KEY_PASSWORD')")
    expect(g).not.toMatch(/storePassword\s+['"]/)
    expect(g).not.toMatch(/keyPassword\s+['"]/)
  })
})

describe('C1: falta de qualquer segredo interrompe o fluxo', () => {
  const script = etapa('Conferir os segredos de assinatura')

  it('sem nenhum segredo: erro, citando os 4 nomes', () => {
    const r = rodar(script, {})
    expect(r.codigo).toBe(1)
    for (const s of SEGREDOS) expect(r.saida).toContain(s)
    expect(r.saida).toContain('Nada foi compilado')
  })

  it.each(SEGREDOS)('faltando só %s: erro, citando só ele', (faltando) => {
    const env = Object.fromEntries(SEGREDOS.filter((s) => s !== faltando).map((s) => [s, 'preenchido']))
    const r = rodar(script, env)
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain(`ausentes: ${faltando}.`)
  })

  it('com os 4 preenchidos: segue, sem exibir nenhum valor', () => {
    const env = Object.fromEntries(SEGREDOS.map((s, i) => [s, `valor-${i}-nao-deve-aparecer`]))
    const r = rodar(script, env)
    expect(r.codigo).toBe(0)
    expect(r.saida).not.toContain('nao-deve-aparecer')
  })
})

describe('etiqueta precisa bater com a versão e o versionCode do commit', () => {
  const script = etapa('Conferir a etiqueta (versão e versionCode)')
  const versao = JSON.parse(ler('package.json')).version as string
  const codigo = /def codigoDaVersao = (\d+)/.exec(ler('android/app/build.gradle'))![1]

  function comEtiqueta(tipo: string, nome: string) {
    const dir = mkdtempSync(join(tmpdir(), 'bq-etiqueta-'))
    const envFile = join(dir, 'env')
    writeFileSync(envFile, '')
    const r = rodar(script, { GITHUB_REF_TYPE: tipo, GITHUB_REF_NAME: nome, GITHUB_ENV: envFile })
    return { ...r, env: readFileSync(envFile, 'utf8') }
  }

  it(`android-v${versao}-${codigo} é aceita e define VERSAO e CODIGO`, () => {
    const r = comEtiqueta('tag', `android-v${versao}-${codigo}`)
    expect(r.codigo).toBe(0)
    expect(r.env).toContain(`VERSAO=${versao}`)
    expect(r.env).toContain(`CODIGO=${codigo}`)
  })

  it('versão ou versionCode diferentes são recusados', () => {
    expect(comEtiqueta('tag', `android-v${versao}-${Number(codigo) + 1}`).codigo).toBe(1)
    expect(comEtiqueta('tag', 'android-v9.9.9-1').codigo).toBe(1)
  })
})

describe('C2: AAB sem assinatura, com chave de depuração ou com outra chave é recusado', () => {
  const script = etapa('Conferir a assinatura do AAB')
  const SHA = 'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99'

  function conferir(assinatura: string, certificado: string, chaveSha: string) {
    const dir = mkdtempSync(join(tmpdir(), 'bq-assinatura-'))
    writeFileSync(join(dir, 'assinatura.txt'), assinatura)
    writeFileSync(join(dir, 'certificado.txt'), certificado)
    writeFileSync(join(dir, 'chave-sha256.txt'), chaveSha)
    writeFileSync(join(dir, 'resumo.md'), '')
    const r = rodar(script, { VERSAO: '1.0.0', CODIGO: '1', GITHUB_STEP_SUMMARY: join(dir, 'resumo.md') }, dir)
    return { ...r, resumo: readFileSync(join(dir, 'resumo.md'), 'utf8') }
  }

  it('sem assinatura ("jar is unsigned", com código de saída 0 do jarsigner): recusado', () => {
    const r = conferir('no manifest.\n\njar is unsigned.\n', 'Not a signed jar file\n', SHA)
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain('AAB SEM assinatura')
  })

  it('saída vazia ou inesperada do jarsigner: recusado', () => {
    expect(conferir('', '', SHA).codigo).toBe(1)
  })

  it('assinado com a chave de depuração: recusado', () => {
    const r = conferir('jar verified.\n', `Owner: C=US, O=Android, CN=Android Debug\nIssuer: C=US, O=Android, CN=Android Debug\n\t SHA256: ${SHA}\n`, SHA)
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain('chave de DEPURAÇÃO')
  })

  it('assinado com outra chave (impressão digital diferente da chave de upload): recusado', () => {
    const outra = SHA.replace(/^AA/, '00')
    const r = conferir('jar verified.\n', `Owner: CN=Kzann Tech\n\t SHA256: ${outra}\n`, SHA)
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain('não é o da chave de upload')
  })

  it('assinado com a chave de upload: aceito, com a impressão digital no resumo', () => {
    const r = conferir('jar verified.\n', `Owner: CN=Kzann Tech, O=Kzann Tech, C=BR\n\t SHA256: ${SHA}\n`, SHA)
    expect(r.codigo).toBe(0)
    expect(r.saida).toContain('AAB assinado com a chave de upload')
    expect(r.resumo).toContain(SHA)
  })

  it.skipIf(!temJava)('saída real do jarsigner num arquivo sem assinatura: recusado', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bq-jar-'))
    writeFileSync(join(dir, 'a.txt'), 'x')
    // um zip sem assinatura, montado com o próprio jar/zip do sistema, se houver; senão um zip mínimo em bytes
    const zip = spawnSync('bash', ['-c', 'cd "$0" && (command -v zip >/dev/null && zip -q t.zip a.txt || python3 -c "import zipfile;z=zipfile.ZipFile(\'t.zip\',\'w\');z.write(\'a.txt\');z.close()")', dir])
    expect(zip.status).toBe(0)
    const ler1 = rodar('jarsigner -verify -verbose -certs t.zip > assinatura.txt 2>&1 || true\nkeytool -printcert -jarfile t.zip > certificado.txt 2>&1 || true', {}, dir)
    expect(ler1.codigo).toBe(0)
    writeFileSync(join(dir, 'chave-sha256.txt'), SHA)
    writeFileSync(join(dir, 'resumo.md'), '')
    const r = rodar(script, { VERSAO: '1.0.0', CODIGO: '1', GITHUB_STEP_SUMMARY: join(dir, 'resumo.md') }, dir)
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain('AAB SEM assinatura')
  })
})

describe('C3: base64 do Windows é aceito; base64 inválido para com mensagem clara', () => {
  const script = etapa('Preparar a chave de upload')

  it('texto que não é base64: erro explicando como gerar de novo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bq-b64-'))
    const r = rodar(script, { KEYSTORE_B64: '@@ isto não é base64 @@', RUNNER_TEMP: dir, GITHUB_ENV: join(dir, 'env') })
    expect(r.codigo).toBe(1)
    expect(r.saida).toContain('não é um base64 válido')
    expect(r.saida).toContain('não use certutil')
  })

  it.skipIf(!temJava)('base64 com CRLF e linhas do certutil é decodificado (e o arquivo, que não é um keystore, é recusado pelo keytool)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bq-b64-'))
    const b64 = Buffer.from('conteúdo qualquer, não é uma chave').toString('base64')
    const certutil = `-----BEGIN CERTIFICATE-----\r\n${b64.slice(0, 20)}\r\n${b64.slice(20)}\r\n-----END CERTIFICATE-----\r\n`
    const r = rodar(script, { KEYSTORE_B64: certutil, RUNNER_TEMP: dir, GITHUB_ENV: join(dir, 'env'), BQ_UPLOAD_KEYSTORE_PASSWORD: '', BQ_UPLOAD_KEY_ALIAS: 'upload' })
    expect(r.codigo).toBe(1)
    expect(r.saida).not.toContain('não é um base64 válido')
    expect(r.saida).toContain('O arquivo da chave não abre')
    expect(readFileSync(join(dir, 'upload.jks'), 'utf8')).toBe('conteúdo qualquer, não é uma chave')
  })
})
