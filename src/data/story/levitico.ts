import type { Experience } from '../../types'
import { experiences } from './helpers'

/* LEVÍTICO — 7 experiências temáticas (capítulos 1–27). Mesmas regras de conteúdo de Gênesis e Êxodo. */
export const LEVITICO: Experience[] = experiences('levitico', [
  {
    id: 'lv-ofertas',
    title: 'As ofertas no tabernáculo',
    scope: 'Levítico 1–7',
    image: 'place-catherine',
    intro: [
      'Levítico começa onde Êxodo terminou: o tabernáculo está levantado no meio do acampamento, e o povo aprende como se aproximar de Deus com ofertas.',
    ],
    narrative: [
      'Há ofertas de gratidão, de comunhão e de reparação. Cada uma ensina algo: entregar o melhor, reconhecer o erro e consertar o que foi quebrado.',
      'Quem era pobre podia oferecer algo simples, como farinha ou duas aves. Ninguém ficava de fora por não ter muito.',
    ],
    passages: [
      { reference: 'Levítico 1:9', text: 'É holocausto, oferta queimada de cheiro suave ao Senhor.' },
      { reference: 'Levítico 6:7', text: 'E lhe será perdoado qualquer dos delitos de que se fez culpado.' },
    ],
    references: ['Levítico 1:1–17', 'Levítico 2:1–16', 'Levítico 3:1–17', 'Levítico 4:1–35', 'Levítico 5:1–19', 'Levítico 6:1–30', 'Levítico 7:1–38'],
    learning: [
      'Os sacrifícios são tratados aqui com sobriedade: o foco do livro é a aproximação, a gratidão e a reparação, não o detalhe do ritual (Levítico 1–7).',
      'Na oferta pela culpa, quem havia prejudicado outra pessoa devia restituir o dano e acrescentar uma quinta parte (Levítico 6:4–5): pedir perdão incluía consertar.',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-sacerdotes',
    title: 'Arão e seus filhos consagrados',
    scope: 'Levítico 8–10',
    image: 'moses-sinai',
    intro: [
      'Arão e seus filhos são separados para o sacerdócio, com vestes próprias e uma semana de consagração. O serviço no tabernáculo começa.',
    ],
    narrative: [
      'No oitavo dia, Arão apresenta as primeiras ofertas pelo povo, e a glória do Senhor aparece a toda a congregação.',
      'Logo depois, dois filhos de Arão desobedecem às instruções do culto e morrem. O episódio é grave e ensina reverência no serviço sagrado.',
    ],
    passages: [
      { reference: 'Levítico 9:23', text: 'E a glória do Senhor apareceu a todo o povo.' },
      { reference: 'Levítico 10:3', text: 'Nos que se chegam a mim serei santificado, e serei glorificado diante de todo o povo.' },
    ],
    references: ['Levítico 8:1–36', 'Levítico 9:1–24', 'Levítico 10:1–20'],
    learning: [
      'A consagração durou sete dias, com o povo reunido à porta do tabernáculo (Levítico 8:33–35).',
      'Nadabe e Abiú são lembrados com sobriedade: a fase resume o juízo sem detalhar, destacando que servir a Deus pede obediência e reverência (Levítico 10:1–3).',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-pureza',
    title: 'Pureza e cuidado com o povo',
    scope: 'Levítico 11–15',
    image: 'place-raheh',
    intro: [
      'Estes capítulos tratam de alimentos, do nascimento, de doenças de pele e da vida do corpo. Na linguagem do livro, puro e impuro falam de estar ou não em condição de se aproximar do santuário.',
    ],
    narrative: [
      'Os sacerdotes examinavam sinais na pele e nas casas, separavam quem precisava de cuidado e, depois da cura, conduziam a pessoa de volta à comunidade.',
      'O chamado que resume o tema é ser santo porque Deus é santo: o cuidado com o corpo e com o próximo faz parte da adoração.',
    ],
    passages: [
      { reference: 'Levítico 11:44', text: 'Santificai-vos, pois, e sede santos, porque eu sou santo.' },
      { reference: 'Levítico 14:7', text: 'E o declarará limpo, e soltará a ave viva sobre a face do campo.' },
    ],
    references: ['Levítico 11:1–47', 'Levítico 12:1–8', 'Levítico 13:1–59', 'Levítico 14:1–57', 'Levítico 15:1–33'],
    learning: [
      'A palavra traduzida por lepra abrangia várias doenças de pele; o exame pelos sacerdotes também protegia a comunidade e previa o retorno de quem sarava (Levítico 13–14).',
      'Para quem era pobre, as ofertas de purificação eram menores, para ninguém ficar excluído por falta de recursos (Levítico 14:21–22).',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-expiacao',
    title: 'O Dia da Expiação',
    scope: 'Levítico 16–17',
    image: 'moses-sinai',
    intro: [
      'Uma vez por ano, no Dia da Expiação, o sumo sacerdote entrava no lugar santíssimo para fazer expiação pelo santuário, pelos sacerdotes e por todo o povo.',
    ],
    narrative: [
      'Dois bodes eram apresentados: um era oferecido, e o outro, carregando simbolicamente os pecados confessados, era enviado ao deserto.',
      'O dia era de descanso e humilhação diante de Deus. O capítulo seguinte ensina o respeito pela vida, representada no sangue.',
    ],
    passages: [
      { reference: 'Levítico 16:30', text: 'Porque naquele dia se fará expiação por vós, para purificar-vos.' },
      { reference: 'Levítico 17:11', text: 'Porque a vida da carne está no sangue.' },
    ],
    references: ['Levítico 16:1–34', 'Levítico 17:1–16'],
    learning: [
      'O bode enviado ao deserto é a origem da expressão bode expiatório: os pecados do povo eram confessados sobre ele e levados para longe (Levítico 16:21–22).',
      'O Dia da Expiação, Yom Kippur, continua sendo o dia mais solene do calendário judaico (Levítico 16:29–31).',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-santidade',
    title: 'Santidade no dia a dia',
    scope: 'Levítico 18–22',
    image: 'place-catherine',
    intro: [
      'O coração de Levítico está no capítulo 19: ser santo aparece em atitudes concretas — honestidade, justiça, cuidado com o pobre e amor ao próximo.',
    ],
    narrative: [
      'A colheita devia deixar sobras para o pobre e o estrangeiro. Salários não podiam ser retidos, pesos deviam ser justos e o idoso devia ser honrado.',
      'O estrangeiro que vivia entre o povo devia ser amado como o próprio israelita, porque o povo também tinha sido estrangeiro no Egito.',
    ],
    passages: [
      { reference: 'Levítico 19:2', text: 'Santos sereis, porque eu, o Senhor vosso Deus, sou santo.' },
      { reference: 'Levítico 19:18', text: 'Amarás o teu próximo como a ti mesmo: eu sou o Senhor.' },
    ],
    references: ['Levítico 18:1–30', 'Levítico 19:1–37', 'Levítico 20:1–27', 'Levítico 21:1–24', 'Levítico 22:1–33'],
    learning: [
      'Levítico 19:18, amar o próximo como a si mesmo, é citado por Jesus como um dos dois grandes mandamentos (Mateus 22:37–40).',
      'As leis de santidade protegem também quem trabalha e quem compra: não reter salário, não enganar no peso e na medida (Levítico 19:13, 35–36).',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-festas',
    title: 'As festas do Senhor',
    scope: 'Levítico 23–24',
    image: 'place-raheh',
    intro: [
      'O calendário do povo é marcado por festas: tempos de descanso, memória e gratidão ao longo do ano, começando pelo sábado semanal.',
    ],
    narrative: [
      'A Páscoa e os Pães Asmos lembram a saída do Egito. As Primícias e a festa das Semanas celebram a colheita, e as Trombetas anunciam o sétimo mês.',
      'A festa dos Tabernáculos manda o povo morar em cabanas por sete dias, para lembrar a vida no deserto. A lâmpada e os pães ficavam sempre diante do Senhor.',
    ],
    passages: [
      { reference: 'Levítico 23:2', text: 'As solenidades do Senhor, que convocareis, serão santas convocações.' },
      { reference: 'Levítico 23:43', text: 'Para que saibam as vossas gerações que eu fiz habitar os filhos de Israel em cabanas.' },
    ],
    references: ['Levítico 23:1–44', 'Levítico 24:1–9'],
    learning: [
      'Na colheita, os cantos do campo e as sobras ficavam para o pobre e o estrangeiro, mesmo em tempo de festa (Levítico 23:22).',
      'O azeite da lâmpada e os doze pães da proposição eram renovados continuamente no tabernáculo (Levítico 24:1–9). O restante do capítulo 24 trata de um caso grave de blasfêmia, resumido aqui sem detalhe.',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
  {
    id: 'lv-jubileu',
    title: 'Descanso da terra e jubileu',
    scope: 'Levítico 25–27',
    image: 'moses-leaving',
    intro: [
      'Levítico termina olhando para a terra prometida: a cada sete anos a terra descansaria, e no ano do jubileu haveria liberdade e retorno das propriedades.',
    ],
    narrative: [
      'No jubileu, escravos eram libertados e cada família voltava à sua terra. A mensagem é que a terra pertence a Deus e ninguém devia ficar sem recomeço.',
      'O livro fecha com bênçãos para a obediência, advertências sérias para a desobediência e instruções sobre votos e ofertas dedicadas.',
    ],
    passages: [
      { reference: 'Levítico 25:10', text: 'E proclamareis liberdade na terra a todos os seus moradores.' },
      { reference: 'Levítico 26:12', text: 'E andarei no meio de vós, e eu vos serei por Deus, e vós me sereis por povo.' },
    ],
    references: ['Levítico 25:1–55', 'Levítico 26:1–46', 'Levítico 27:1–34'],
    learning: [
      'O jubileu acontecia depois de sete ciclos de sete anos: no quinquagésimo ano tocava-se a trombeta da liberdade (Levítico 25:8–10).',
      'Mesmo nas advertências, o texto guarda esperança: se o povo se humilhasse, Deus se lembraria da aliança (Levítico 26:40–42). É aqui que Números vai começar, com o povo contado e pronto para partir.',
    ],
    characters: ['moises', 'arao'],
    places: ['horebe'],
  },
])
