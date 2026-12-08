import type { FlavorId } from '../config';

/** Cores do painel de cada sabor (mesmo tom clarinho do fundo da cena; `text` é o marrom/verde escuro de leitura). */
export interface PanelTheme {
  bg1: string;
  bg2: string;
  ink: string;
  text: string;
  accent: string;
  soft: string;
}

export interface Story {
  /** Linha pequena acima do título (número e sabor). */
  kicker: string;
  title: string;
  /** “Para quem é”: a frase principal do sabor. */
  forWho: string;
  paragraphs: string[];
  /** “Você é do time ... se”: três jeitos de reconhecer a pessoa. */
  traitsTitle: string;
  traits: string[];
  /** Frase de impacto no fim (em inglês, como no resto do site). */
  punch: string;
  /** Cartão da vibe: fecham a frase “Minha vybe é <sabor> …”, sempre ligadas a tarefas do dia a dia (minúsculas, com ponto final). */
  daily: string[];
  theme: PanelTheme;
}

/**
 * Textos do painel de cada sabor: tom motivacional, direto, falando com "você". Sem ingredientes e sem dados de rótulo.
 */
export const STORIES: Record<FlavorId, Story> = {
  laranja: {
    kicker: '01 · Laranja',
    title: 'Seu limite é só um ponto de partida',
    forWho: 'Para quem quer passar dos próprios limites.',
    paragraphs: [
      'Existe um momento, perto do fim do treino, da prova ou do dia, em que uma vozinha sussurra “já deu”. A Laranja existe para esse momento. Ela chega com cor forte, cheiro cítrico e uma ideia fixa: você ainda tem um pouco mais aí dentro.',
      'Ninguém passa do próprio limite de uma vez só. Passa um pouquinho hoje, um pouquinho amanhã, e quando vê, aquilo que parecia parede virou degrau. É assim que se cresce: sem plateia, com constância e uma boa dose de teimosia.',
      'Então respire fundo, ajeite o pé na largada e comece antes de se sentir pronto. Ficar pronto é desculpa bem-vestida. Começar, mesmo torto, já é metade do caminho.',
      'A Laranja não promete que vai ser fácil. Promete que vai valer a pena, e que você vai chegar do outro lado com o sorriso de quem não desistiu.',
    ],
    traitsTitle: 'Você é do time Laranja se…',
    traits: [
      'treina um pouquinho além do combinado, só para ver o que acontece;',
      'transforma “não dá” em “ainda não”;',
      'prefere tentar e errar a ficar na dúvida.',
    ],
    punch: 'Hit it.',
    daily: [
      'pra começar a segunda com o pé direito.',
      'pra dar conta da lista de tarefas de hoje.',
      'pra encarar o trânsito e a fila do café.',
      'pra acordar o ânimo antes das 9h.',
    ],
    theme: { bg1: '#FDEEDD', bg2: '#F9D5B2', ink: '#C24A00', text: '#4F2308', accent: '#F65A0A', soft: '#FFF6EC' },
  },

  verde: {
    kicker: '02 · Maçã Verde',
    title: 'Cabeça leve, foco total',
    forWho: 'Para quem precisa de foco, leveza e a cabeça no lugar.',
    paragraphs: [
      'Foco não é força de vontade, é espaço livre. Quando a cabeça está cheia de ruído, até a tarefa mais simples pesa. A Maçã Verde chega fresca, gelada e afiada para limpar a mesa, abrir a janela e deixar só o que importa na sua frente.',
      'Tem dias em que o plano é grande demais para ser olhado de uma vez. Tudo bem. Escolha a próxima coisa, só a próxima, e faça bem feita. Depois a seguinte. Quem avança passo a passo chega mais longe do que quem espera o impulso perfeito.',
      'Pense rápido, mas respire devagar. As melhores ideias costumam aparecer quando você para de brigar com elas, e calma é uma vantagem subestimada.',
      'Seja a prova de amanhã, a reunião difícil ou aquele projeto que você vem adiando: você já tem o que precisa. Falta só começar com a cabeça leve.',
    ],
    traitsTitle: 'Você é do time Maçã Verde se…',
    traits: [
      'estuda, trabalha ou cria melhor quando a cabeça está leve;',
      'pensa rápido, mas gosta de pensar certo;',
      'sabe que clareza também é uma forma de força.',
    ],
    punch: 'Fresh out the water.',
    daily: [
      'pra render na reunião das 9.',
      'pra focar na planilha até o fim.',
      'pra estudar sem ver a hora passar.',
      'pra terminar o relatório de hoje.',
    ],
    theme: { bg1: '#F1F9EF', bg2: '#C9E9C4', ink: '#208A0F', text: '#13350C', accent: '#1FA012', soft: '#F7FCF5' },
  },

  framboesa: {
    kicker: '03 · Framboesa',
    title: 'Chegue chegando',
    forWho: 'Para quem gosta de chegar chegando e não passa despercebido.',
    paragraphs: [
      'Ninguém nasceu para passar despercebido. Em toda sala existe um jeito de entrar que deixa a sua marca, e esse jeito é o seu. A Framboesa é para quem decidiu que hoje é dia de aparecer.',
      'Ousadia não é falta de medo. É sentir o frio na barriga e entrar mesmo assim. Quem espera o medo passar fica a vida inteira na porta, olhando os outros viverem. Dê o passo, faça a sua entrada e deixe o nervoso virar combustível.',
      'Seja a ideia diferente na reunião, o visual que ninguém ousou, a pergunta que quebra o silêncio. Fazer igual é seguro; fazer diferente é memorável. E memorável é o que fica.',
      'Então levante a cabeça, ajeite o que for preciso e vá. Se for para derrapar, que seja com estilo.',
    ],
    traitsTitle: 'Você é do time Framboesa se…',
    traits: [
      'entra no lugar e o lugar percebe;',
      'prefere fazer diferente a fazer igual, mesmo que dê mais trabalho;',
      'transforma qualquer “tudo bem” em “vamos fazer um evento”.',
    ],
    punch: 'Make an entrance.',
    daily: [
      'pra treinar depois do expediente.',
      'pra animar a faxina de sábado.',
      'pra fechar o dia com energia.',
      'pra encarar o mercado e as contas do mês.',
    ],
    theme: { bg1: '#FDEEEF', bg2: '#F8CBCD', ink: '#BF181D', text: '#561012', accent: '#FB5A60', soft: '#FFF5F5' },
  },
};