// Nomes e textos dos papéis e das cartas de Trama (usados pelas regras e pela tela).
export type Papel = 'agente' | 'espiao' | 'merlin' | 'percival' | 'leal' | 'assassino' | 'morgana' | 'mordred' | 'oberon' | 'capanga';
export const MAUS: Papel[] = ['espiao', 'assassino', 'morgana', 'mordred', 'oberon', 'capanga'];
export const PAPEIS: Record<Papel, { nome: string; texto: string }> = {
  agente: { nome: 'Agente da Resistência', texto: 'Descubra os espiões. Na missão, só Sucesso.' },
  espiao: { nome: 'Espião', texto: 'Sabote três missões sem se entregar.' },
  merlin: { nome: 'Merlin', texto: 'Você enxerga o Mal, menos Mordred. Se o Assassino descobrir você, o Mal vence.' },
  percival: { nome: 'Percival', texto: 'Você vê Merlin. Se houver Morgana, não sabe qual é qual.' },
  leal: { nome: 'Leal a Artur', texto: 'Complete três missões. Você não sabe de ninguém.' },
  assassino: { nome: 'Assassino', texto: 'Se o Bem cumprir três missões, aponte Merlin para vencer.' },
  morgana: { nome: 'Morgana', texto: 'Percival vê você como se fosse Merlin.' },
  mordred: { nome: 'Mordred', texto: 'Merlin não enxerga você.' },
  oberon: { nome: 'Oberon', texto: 'Você não conhece os outros do Mal, e eles não conhecem você.' },
  capanga: { nome: 'Capanga de Mordred', texto: 'Sabote as missões sem se entregar.' },
};

export type Trama = 'ouvir' | 'opiniao' | 'confiar' | 'abrir' | 'semconfianca' | 'vigiar' | 'lider' | 'holofote' | 'assumir';
export const TRAMAS: Record<Trama, { nome: string; texto: string }> = {
  ouvir: { nome: 'Conversa ouvida', texto: 'Na hora: olhe a lealdade de uma pessoa ao seu lado.' },
  opiniao: { nome: 'Formador de opinião', texto: 'Até o fim: você vota primeiro e à vista de todos.' },
  confiar: { nome: 'Ganhar confiança', texto: 'Na hora: quem receber vê a lealdade do líder.' },
  abrir: { nome: 'Abrir o jogo', texto: 'Na hora: mostre sua lealdade a uma pessoa.' },
  semconfianca: { nome: 'Sem confiança', texto: 'Uma vez: derrube uma equipe aprovada. Conta como rejeição.' },
  vigiar: { nome: 'De olho em você', texto: 'Uma vez: olhe a carta de missão de alguém.' },
  lider: { nome: 'Líder forte', texto: 'Uma vez: tome a liderança antes de o líder agir.' },
  holofote: { nome: 'Holofote', texto: 'Uma vez: alguém da equipe joga a carta de missão aberta.' },
  assumir: { nome: 'Assumir a responsabilidade', texto: 'Na hora: pegue uma carta de Trama de outra pessoa.' },
};
// 7+ pessoas: as 15. Com 5 ou 6 o manual usa 7, mas a lista não saiu no texto: ver docs/resistance.md.
export const BARALHO_7: Trama[] = ['ouvir', 'opiniao', 'abrir', 'semconfianca', 'vigiar', 'lider', 'assumir'];
export const BARALHO_15: Trama[] = ['ouvir', 'ouvir', 'opiniao', 'opiniao', 'confiar', 'abrir', 'semconfianca', 'semconfianca', 'semconfianca', 'vigiar', 'vigiar', 'lider', 'lider', 'holofote', 'assumir'];
