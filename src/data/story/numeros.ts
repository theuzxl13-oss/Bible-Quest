import type { Experience } from '../../types'
import { experiences } from './helpers'

/* NÚMEROS — 8 experiências (capítulos 1–36). Mesmas regras de conteúdo dos livros anteriores. */
export const NUMEROS: Experience[] = experiences('numeros', [
  {
    id: 'nm-censo',
    title: 'O povo contado e organizado',
    scope: 'Números 1–6',
    image: 'place-catherine',
    intro: [
      'Números começa com uma contagem: as tribos são recenseadas e o acampamento é organizado ao redor do tabernáculo, cada tribo no seu lugar e com o seu estandarte.',
    ],
    narrative: [
      'Os levitas são separados para cuidar do tabernáculo e dos seus utensílios, enquanto as outras tribos se preparam para a jornada e para a defesa do povo.',
      'Estes capítulos também trazem a bênção sacerdotal, palavras de cuidado que Arão e seus filhos deviam pronunciar sobre o povo.',
    ],
    passages: [
      { reference: 'Números 6:24', text: 'O Senhor te abençoe e te guarde.' },
      { reference: 'Números 6:26', text: 'O Senhor sobre ti levante o seu rosto, e te dê a paz.' },
    ],
    references: ['Números 1:1–54', 'Números 2:1–34', 'Números 3:1–51', 'Números 4:1–49', 'Números 5:1–31', 'Números 6:1–27'],
    learning: [
      'O censo contou os homens de vinte anos para cima aptos para o serviço, tribo por tribo, com chefes nomeados para ajudar Moisés e Arão (Números 1:2–19).',
      'A bênção de Números 6:24–26 é uma das mais antigas do texto bíblico: nela, Deus é quem abençoa, guarda, faz resplandecer o rosto e dá a paz.',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'nm-partida',
    title: 'A partida do Sinai',
    scope: 'Números 7–12',
    image: 'moses-leaving',
    intro: [
      'Depois de quase um ano ao pé do monte, o povo levanta acampamento. A nuvem sobre o tabernáculo mostra quando partir e quando parar, e trombetas de prata chamam a congregação.',
    ],
    narrative: [
      'No caminho, o povo murmura por causa da comida, lembrando do Egito, mesmo recebendo maná todos os dias. Codornizes vêm em grande quantidade, e o episódio termina em juízo, resumido aqui com sobriedade.',
      'Moisés, sobrecarregado, recebe ajuda de setenta anciãos. Miriã e Arão falam contra ele, e Miriã é castigada com uma doença de pele, sendo depois restaurada após a intercessão de Moisés.',
    ],
    passages: [
      { reference: 'Números 9:23', text: 'Segundo o mandado do Senhor se alojavam, e segundo o mandado do Senhor partiam.' },
      { reference: 'Números 11:23', text: 'Ter-se-ia encurtado a mão do Senhor?' },
    ],
    references: ['Números 7:1–89', 'Números 8:1–26', 'Números 9:1–23', 'Números 10:1–36', 'Números 11:1–35', 'Números 12:1–16'],
    learning: [
      'As trombetas de prata serviam para convocar o povo, dar sinal de partida e tocar nas festas e nas batalhas (Números 10:1–10).',
      'O maná continuava caindo no deserto, mas o povo enjoou dele e pediu carne; o capítulo 11 mostra a murmuração e o cuidado de Deus lado a lado, sem esconder as consequências.',
    ],
    characters: ['moises', 'arao', 'miria'],
    places: ['horebe'],
  },
  {
    id: 'nm-espias',
    title: 'Os espias e a fé de Calebe e Josué',
    scope: 'Números 13–15',
    image: 'place-raheh',
    intro: [
      'Às portas de Canaã, doze espias são enviados para ver a terra. Eles voltam com um cacho de uvas enorme — e com um relatório que divide o povo.',
    ],
    narrative: [
      'Dez espias dizem que a terra é boa, mas que os moradores são fortes demais. Calebe e Josué respondem com fé: a terra é muito boa e Deus pode dá-la ao povo.',
      'O povo escolhe o medo, e aquela geração não entrará na terra; vagará quarenta anos no deserto, um ano por cada dia da espionagem. O juízo é sério, e a fase o resume sem detalhe. Leis sobre ofertas e sobre o estrangeiro fecham o trecho com esperança.',
    ],
    passages: [
      { reference: 'Números 14:24', text: 'Porém o meu servo Calebe, porquanto nele houve outro espírito, e perseverou em seguir-me, eu o levarei a esta terra.' },
      { reference: 'Números 15:41', text: 'Eu sou o Senhor vosso Deus, que vos tirei da terra do Egito, para ser vosso Deus.' },
    ],
    references: ['Números 13:1–33', 'Números 14:1–45', 'Números 15:1–41'],
    learning: [
      'Os espias passaram quarenta dias na terra e trouxeram frutos de Escol: uvas, romãs e figos (Números 13:23–25).',
      'Calebe e Josué não negaram as dificuldades; a diferença foi confiar que Deus cumpriria a promessa (Números 14:6–9).',
    ],
    characters: ['moises', 'calebe', 'josue'],
    places: ['cades'],
  },
  {
    id: 'nm-rebeliao',
    title: 'Rebelião e a vara de Arão',
    scope: 'Números 16–20',
    image: 'moses-sinai',
    intro: [
      'Corá e outros líderes se levantam contra Moisés e Arão, questionando quem Deus escolheu para conduzir e servir. O episódio termina em juízo grave, tratado aqui com sobriedade.',
    ],
    narrative: [
      'Para confirmar a escolha de Arão, cada tribo traz uma vara, e a vara de Arão floresce e dá amêndoas durante a noite — sinal guardado diante do testemunho.',
      'Anos depois, em Meribá, o povo reclama por água; Moisés fere a rocha em vez de falar a ela, e por isso não conduzirá o povo para dentro da terra. Miriã e Arão morrem neste trecho, e Eleazar sucede o pai no sacerdócio.',
    ],
    passages: [
      { reference: 'Números 17:8', text: 'Eis que a vara de Arão, pela casa de Levi, florescera.' },
      { reference: 'Números 20:12', text: 'Porquanto não crestes em mim, para me santificardes diante dos filhos de Israel.' },
    ],
    references: ['Números 16:1–50', 'Números 17:1–13', 'Números 18:1–32', 'Números 19:1–22', 'Números 20:1–29'],
    learning: [
      'A vara florescida de Arão foi guardada como sinal para as gerações seguintes (Números 17:10).',
      'Em Meribá, a água saiu da rocha e o povo bebeu, mas a desobediência de Moisés teve consequência: ele veria a terra, sem entrar nela (Números 20:7–13).',
    ],
    characters: ['moises', 'arao', 'miria', 'eleazar'],
    places: ['cades'],
  },
  {
    id: 'nm-serpente',
    title: 'A serpente de bronze',
    scope: 'Números 21',
    image: 'place-petra',
    intro: [
      'No caminho ao redor de Edom, o povo volta a murmurar contra Deus e contra Moisés, e serpentes venenosas aparecem no acampamento.',
    ],
    narrative: [
      'O povo reconhece o pecado e pede intercessão. Moisés faz uma serpente de bronze e a levanta sobre uma haste: quem era mordido e olhava para ela, vivia.',
      'A jornada continua com vitórias sobre os reis Seom e Ogue e com um cântico junto a um poço. O povo se aproxima das planícies de Moabe, diante de Jericó.',
    ],
    passages: [
      { reference: 'Números 21:8', text: 'Faze uma serpente ardente, e põe-na sobre uma haste; e será que viverá todo o mordido que olhar para ela.' },
      { reference: 'Números 21:17', text: 'Sobe, poço! Cantai dele.' },
    ],
    references: ['Números 21:1–35'],
    learning: [
      'A serpente de bronze é lembrada por Jesus no Evangelho de João como imagem do Filho do Homem levantado para dar vida (João 3:14–15).',
      'O cântico do poço, em Números 21:17–18, mostra o povo celebrando a água no meio do deserto.',
    ],
    characters: ['moises'],
    places: ['cades'],
  },
  {
    id: 'nm-balaao',
    title: 'Balaão e as bênçãos',
    scope: 'Números 22–25',
    image: 'place-raheh',
    intro: [
      'Balaque, rei de Moabe, com medo do povo acampado nas suas fronteiras, manda chamar Balaão para amaldiçoar Israel. Balaão parte, mas só consegue pronunciar bênçãos.',
    ],
    narrative: [
      'No caminho, a jumenta de Balaão vê o anjo que ele não vê e desvia três vezes. Depois, de três lugares diferentes, Balaão abençoa o povo em vez de amaldiçoá-lo, anunciando até uma estrela que procederá de Jacó.',
      'O trecho termina com a idolatria em Peor e uma praga, resumidas com sobriedade: nem a bênção recebida dispensa a fidelidade do povo.',
    ],
    passages: [
      { reference: 'Números 23:19', text: 'Deus não é homem, para que minta; nem filho do homem, para que se arrependa.' },
      { reference: 'Números 24:17', text: 'Uma estrela procederá de Jacó, e um cetro subirá de Israel.' },
    ],
    references: ['Números 22:1–41', 'Números 23:1–30', 'Números 24:1–25', 'Números 25:1–18'],
    learning: [
      'Balaão reconhece que só pode falar o que Deus puser na sua boca, e as maldições viram bênçãos (Números 22:38; 23:11–12).',
      'A profecia da estrela de Jacó, em Números 24:17, é lida na tradição cristã como anúncio de um rei futuro.',
    ],
    characters: ['balaao', 'moises'],
    places: ['moabe'],
  },
  {
    id: 'nm-nova-geracao',
    title: 'Nova geração e as filhas de Zelofeade',
    scope: 'Números 26–30',
    image: 'place-catherine',
    intro: [
      'Um segundo censo conta a nova geração, já nascida no deserto. Da geração que saiu do Egito, restam apenas Calebe e Josué, como Deus havia dito.',
    ],
    narrative: [
      'As cinco filhas de Zelofeade apresentam seu pedido: o pai morreu sem filhos homens, e elas pedem a herança dele para que o nome da família não desapareça. O pedido é ouvido e vira lei para todo o povo.',
      'Moisés, sabendo que não entrará na terra, pede um sucessor, e Josué é apresentado diante de Eleazar e de toda a congregação. Ofertas diárias, festas e votos fecham o trecho.',
    ],
    passages: [
      { reference: 'Números 27:7', text: 'As filhas de Zelofeade falam bem; certamente lhes darás possessão de herança.' },
      { reference: 'Números 27:18', text: 'Toma a Josué, filho de Num, homem em quem há o Espírito, e impõe a tua mão sobre ele.' },
    ],
    references: ['Números 26:1–65', 'Números 27:1–23', 'Números 28:1–31', 'Números 29:1–40', 'Números 30:1–16'],
    learning: [
      'O caso das filhas de Zelofeade — Maalá, Noa, Hogla, Milca e Tirza — estabeleceu que filhas herdariam quando não houvesse filho homem (Números 27:1–11).',
      'A passagem de liderança para Josué acontece em público, com imposição de mãos diante do sacerdote e do povo (Números 27:18–23).',
    ],
    characters: ['moises', 'josue', 'calebe', 'eleazar', 'filhas-zelofeade'],
    places: ['moabe'],
  },
  {
    id: 'nm-portas-terra',
    title: 'Às portas da terra',
    scope: 'Números 31–36',
    image: 'moses-leaving',
    intro: [
      'Números termina nas planícies de Moabe, diante do Jordão. O livro resume a jornada, organiza a herança e prepara o povo para atravessar.',
    ],
    narrative: [
      'Rúben, Gade e metade de Manassés pedem para ficar do lado de cá do Jordão, comprometendo-se a ajudar os irmãos na conquista. Um resumo de toda a viagem, de Ramessés até Moabe, guarda a memória do caminho.',
      'Cidades de refúgio são separadas para quem matasse alguém sem intenção ter julgamento justo, e o caso das filhas de Zelofeade é completado: elas se casam dentro da tribo, e a herança fica na família. O povo está pronto; Deuteronômio trará as últimas palavras de Moisés.',
    ],
    passages: [
      { reference: 'Números 33:2', text: 'E escreveu Moisés as suas saídas, segundo as suas jornadas, conforme ao mandado do Senhor.' },
      { reference: 'Números 35:11', text: 'Escolhei cidades que vos sejam cidades de refúgio.' },
    ],
    references: ['Números 31:1–54', 'Números 32:1–42', 'Números 33:1–56', 'Números 34:1–29', 'Números 35:1–34', 'Números 36:1–13'],
    learning: [
      'O capítulo 31, sobre a guerra contra Midiã, é resumido aqui sem detalhe: o foco da fase é a preparação para a terra e a justiça nas cidades de refúgio.',
      'As cidades de refúgio protegiam quem causasse uma morte sem intenção, até o julgamento pela congregação (Números 35:9–15).',
    ],
    characters: ['moises', 'josue', 'eleazar', 'filhas-zelofeade'],
    places: ['moabe'],
  },
])
