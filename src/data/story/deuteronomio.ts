import type { Experience } from '../../types'
import { experiences } from './helpers'

/* DEUTERONÔMIO — 7 experiências (capítulos 1–34), fechando o Pentateuco. Mesmas regras de conteúdo dos livros anteriores. */
export const DEUTERONOMIO: Experience[] = experiences('deuteronomio', [
  {
    id: 'dt-lembrar',
    title: 'Lembrar o caminho',
    scope: 'Deuteronômio 1–4',
    image: 'moses-leaving',
    intro: [
      'Nas planícies de Moabe, diante do Jordão, Moisés fala ao povo pela última vez. Antes de atravessar, é preciso lembrar: Deuteronômio começa contando de novo a jornada.',
    ],
    narrative: [
      'Moisés recorda a saída do Horebe, os juízes que ajudaram a cuidar do povo, os espias e os quarenta anos no deserto, e as vitórias recentes sobre Seom e Ogue. A nova geração ouve a história que não viveu, para não repetir os erros dos pais.',
      'Ele também adverte contra a idolatria e lembra que Deus falou do meio do fogo no Sinai sem mostrar forma alguma: o povo ouviu a voz, mas não viu figura. A memória, aqui, é proteção.',
    ],
    passages: [
      { reference: 'Deuteronômio 1:31', text: 'O Senhor teu Deus te levou, como um homem leva a seu filho.' },
      { reference: 'Deuteronômio 4:9', text: 'Guarda-te a ti mesmo, e guarda bem a tua alma, que te não esqueças daquelas coisas que os teus olhos têm visto.' },
    ],
    references: ['Deuteronômio 1:1–46', 'Deuteronômio 2:1–37', 'Deuteronômio 3:1–29', 'Deuteronômio 4:1–49'],
    learning: [
      'Deuteronômio significa "segunda lei": Moisés repete e explica a lei para a geração que entrará na terra (Deuteronômio 1:5).',
      'Moisés pediu para atravessar o Jordão, mas não foi atendido; em vez disso, ele devia animar Josué, que conduziria o povo (Deuteronômio 3:23–28).',
    ],
    characters: ['moises', 'josue', 'calebe'],
    places: ['moabe', 'horebe'],
  },
  {
    id: 'dt-amar',
    title: 'Amar ao Senhor',
    scope: 'Deuteronômio 5–11',
    image: 'moses-sinai',
    intro: [
      'Moisés repete os Dez Mandamentos e apresenta o coração de toda a lei: o Shemá, a confissão de que o Senhor é um só, e o mandamento de amá-lo de todo o coração.',
    ],
    narrative: [
      'As palavras deviam estar no coração, ser ensinadas aos filhos em casa e no caminho, ao deitar e ao levantar. A fé, em Deuteronômio, se aprende na mesa e na estrada, não só no santuário.',
      'Moisés lembra também o maná e as roupas que não envelheceram no deserto, e adverte: quando a terra der fartura, não se esqueçam de quem tirou vocês do Egito. Jesus citaria o mandamento de amar a Deus como o primeiro e maior.',
    ],
    passages: [
      { reference: 'Deuteronômio 6:4', text: 'Ouve, Israel, o Senhor nosso Deus é o único Senhor.' },
      { reference: 'Deuteronômio 6:5', text: 'Amarás, pois, ao Senhor teu Deus de todo o teu coração, e de toda a tua alma, e de todo o teu poder.' },
      { reference: 'Deuteronômio 8:3', text: 'Nem só de pão viverá o homem, mas de tudo o que sai da boca do Senhor viverá o homem.' },
    ],
    references: ['Deuteronômio 5:1–33', 'Deuteronômio 6:1–25', 'Deuteronômio 7:1–26', 'Deuteronômio 8:1–20', 'Deuteronômio 9:1–29', 'Deuteronômio 10:1–22', 'Deuteronômio 11:1–32'],
    learning: [
      'O Shemá, de Deuteronômio 6:4–5, é citado por Jesus como o primeiro mandamento (Marcos 12:29–30).',
      'Deuteronômio 8:3, sobre não viver só de pão, é a resposta de Jesus na tentação no deserto (Mateus 4:4).',
    ],
    characters: ['moises'],
    places: ['moabe', 'horebe'],
  },
  {
    id: 'dt-adoracao-justica',
    title: 'Adoração e justiça',
    scope: 'Deuteronômio 12–16',
    image: 'place-catherine',
    intro: [
      'Na terra nova, a adoração teria um lugar escolhido por Deus, e a vida do povo seria marcada por festas, dízimos partilhados e justiça para todos.',
    ],
    narrative: [
      'As três festas de peregrinação — Páscoa, Semanas e Tabernáculos — deviam incluir filhos, servos, levitas, estrangeiros, órfãos e viúvas: ninguém celebra sozinho. A cada sete anos, as dívidas eram perdoadas e os servos libertados com generosidade.',
      'Juízes deviam julgar sem suborno e sem parcialidade, porque a justiça não se compra. O trecho sobre destruir altares de outros deuses é resumido aqui com sobriedade: o foco da fase é adorar no lugar certo e tratar as pessoas com retidão.',
    ],
    passages: [
      { reference: 'Deuteronômio 15:11', text: 'Nunca cessará o pobre do meio da terra; pelo que te ordeno, dizendo: Livremente abrirás a tua mão para o teu irmão, para o teu necessitado, e para o teu pobre na tua terra.' },
      { reference: 'Deuteronômio 16:20', text: 'A justiça, somente a justiça seguirás.' },
    ],
    references: ['Deuteronômio 12:1–32', 'Deuteronômio 13:1–18', 'Deuteronômio 14:1–29', 'Deuteronômio 15:1–23', 'Deuteronômio 16:1–22'],
    learning: [
      'O dízimo do terceiro ano era guardado na própria cidade para o levita, o estrangeiro, o órfão e a viúva comerem e se fartarem (Deuteronômio 14:28–29).',
      'Quem era libertado no sétimo ano não saía de mãos vazias: recebia do rebanho, da eira e do lagar (Deuteronômio 15:12–14).',
    ],
    characters: ['moises'],
    places: ['moabe'],
  },
  {
    id: 'dt-lideranca',
    title: 'Liderança sob a lei',
    scope: 'Deuteronômio 17–21',
    image: 'place-raheh',
    intro: [
      'Deuteronômio imagina o futuro do povo: juízes, um rei, sacerdotes e um profeta. Todos, sem exceção, ficam debaixo da lei — ninguém está acima dela.',
    ],
    narrative: [
      'O futuro rei não devia acumular cavalos, esposas nem ouro, e devia escrever para si uma cópia da lei e lê-la todos os dias, para o coração não se levantar acima dos irmãos. E Deus promete levantar um profeta como Moisés, a quem o povo deve ouvir.',
      'Cidades de refúgio protegem quem matou sem intenção, testemunhas falsas recebem a pena que queriam para o outro, e até a guerra tem limites, resumidos aqui com sobriedade. Liderança, neste livro, é serviço vigiado pela Palavra.',
    ],
    passages: [
      { reference: 'Deuteronômio 17:19', text: 'E o terá consigo, e nele lerá todos os dias da sua vida.' },
      { reference: 'Deuteronômio 18:15', text: 'O Senhor teu Deus te levantará um profeta do meio de ti, de teus irmãos, como eu; a ele ouvireis.' },
    ],
    references: ['Deuteronômio 17:1–20', 'Deuteronômio 18:1–22', 'Deuteronômio 19:1–21', 'Deuteronômio 20:1–20', 'Deuteronômio 21:1–23'],
    learning: [
      'O rei de Deuteronômio 17 é o contrário dos reis das nações: em vez de acumular poder, ele copia e lê a lei todos os dias.',
      'A promessa do profeta como Moisés, em Deuteronômio 18:15, é citada no Novo Testamento em referência a Jesus (Atos 3:22).',
    ],
    characters: ['moises', 'eleazar'],
    places: ['moabe'],
  },
  {
    id: 'dt-comunidade',
    title: 'Vida em comunidade',
    scope: 'Deuteronômio 22–26',
    image: 'place-raheh',
    intro: [
      'As leis de Deuteronômio descem aos detalhes da vida comum: o animal perdido do vizinho, o salário do trabalhador, o feixe esquecido no campo. Santidade se vê no cuidado diário.',
    ],
    narrative: [
      'Quem colhe não volta para buscar o feixe esquecido, nem sacode a oliveira segunda vez: o que sobra é do estrangeiro, do órfão e da viúva. Pesos e medidas deviam ser justos, e o salário do pobre era pago no mesmo dia.',
      'O livro fecha este trecho com a oferta das primícias: ao entregar os primeiros frutos, cada um contava a história da família, do pai errante à libertação do Egito. Gratidão com memória, e partilha com quem não tem terra.',
    ],
    passages: [
      { reference: 'Deuteronômio 24:19', text: 'Quando no teu campo segares a tua sega, e esqueceres um feixe no campo, não voltarás a tomá-lo; para o estrangeiro, para o órfão, e para a viúva será.' },
      { reference: 'Deuteronômio 26:5', text: 'Arameu, prestes a perecer, foi meu pai, e desceu ao Egito.' },
    ],
    references: ['Deuteronômio 22:1–30', 'Deuteronômio 23:1–25', 'Deuteronômio 24:1–22', 'Deuteronômio 25:1–19', 'Deuteronômio 26:1–19'],
    learning: [
      'Deixar sobras da colheita para o estrangeiro, o órfão e a viúva aparece em Deuteronômio 24:19–21 e já estava em Levítico 19:9–10.',
      'A confissão das primícias, em Deuteronômio 26:5–10, resume toda a história de Israel em poucas frases, do pai errante à terra que mana leite e mel.',
    ],
    characters: ['moises'],
    places: ['moabe'],
  },
  {
    id: 'dt-escolha',
    title: 'A escolha: vida ou morte',
    scope: 'Deuteronômio 27–30',
    image: 'moses-sinai',
    intro: [
      'Diante de dois montes, Gerizim e Ebal, o povo ouviria bênçãos e advertências. Moisés coloca a decisão em palavras claras: há um caminho de vida e um caminho de morte.',
    ],
    narrative: [
      'As advertências de Deuteronômio 28 são duras e são resumidas aqui com sobriedade, sem detalhe. Mas o discurso não termina em ameaça: mesmo depois do exílio, Deus promete reunir o povo e circuncidar o coração, para que ame ao Senhor de todo o coração.',
      'A palavra não está longe, nem no céu, nem além do mar: está perto, na boca e no coração. Por isso o apelo final é um convite, não um peso: escolhe, pois, a vida.',
    ],
    passages: [
      { reference: 'Deuteronômio 30:14', text: 'Mas a palavra está mui perto de ti, na tua boca e no teu coração, para a fazeres.' },
      { reference: 'Deuteronômio 30:19', text: 'Escolhe pois a vida, para que vivas, tu e a tua semente.' },
    ],
    references: ['Deuteronômio 27:1–26', 'Deuteronômio 28:1–68', 'Deuteronômio 29:1–29', 'Deuteronômio 30:1–20'],
    learning: [
      'Deuteronômio 30:11–14, sobre a palavra perto da boca e do coração, é citado por Paulo em Romanos 10:6–8.',
      'A promessa de um coração renovado, em Deuteronômio 30:6, aponta para além da obediência externa: Deus mesmo transforma o coração do povo.',
    ],
    characters: ['moises', 'josue'],
    places: ['moabe', 'siquem'],
  },
  {
    id: 'dt-despedida',
    title: 'A despedida de Moisés',
    scope: 'Deuteronômio 31–34',
    image: 'place-petra',
    intro: [
      'Com cento e vinte anos, Moisés entrega a liderança a Josué, ensina um cântico ao povo, abençoa as tribos e sobe ao monte Nebo para ver a terra prometida.',
    ],
    narrative: [
      'Diante de todo o Israel, Moisés anima Josué: o Senhor vai adiante e não o deixará. A lei é escrita e entregue aos levitas, para ser lida diante do povo a cada sete anos, incluindo as crianças que ainda não a conhecem.',
      'Do alto do Nebo, Moisés vê a terra inteira, de Gileade até Dã, e morre ali, sepultado por Deus em lugar que ninguém conhece. O Pentateuco termina com o povo chorando, Josué cheio do Espírito de sabedoria, e a promessa ainda adiante, do outro lado do Jordão.',
    ],
    passages: [
      { reference: 'Deuteronômio 31:8', text: 'O Senhor é aquele que vai adiante de ti; ele será contigo, não te deixará, nem te desamparará; não temas, nem te espantes.' },
      { reference: 'Deuteronômio 33:27', text: 'O Deus eterno te seja por habitação, e por baixo de ti estejam os braços eternos.' },
      { reference: 'Deuteronômio 34:10', text: 'E nunca mais se levantou em Israel profeta algum como Moisés.' },
    ],
    references: ['Deuteronômio 31:1–30', 'Deuteronômio 32:1–52', 'Deuteronômio 33:1–29', 'Deuteronômio 34:1–12'],
    learning: [
      'A leitura pública da lei, a cada sete anos na Festa dos Tabernáculos, incluía homens, mulheres, crianças e estrangeiros (Deuteronômio 31:10–13).',
      'Deuteronômio 34:10–12 fecha o Pentateuco elogiando Moisés como profeta sem igual em Israel, conhecido face a face pelo Senhor.',
    ],
    characters: ['moises', 'josue', 'eleazar'],
    places: ['moabe', 'nebo'],
  },
])
