// "Todas as cartas" do Como jogar: cada jogo baixa o próprio conteúdo só quando a lista é aberta.
// Os textos vêm do conteúdo de cada jogo; nada de efeito escrito de memória.
export type Item = [nome: string, texto: string];
export interface Grupo { titulo: string; itens: Item[] }

const g = (titulo: string, itens: Item[]): Grupo => ({ titulo, itens: [...new Map(itens.map((x) => [`${x[0]}|${x[1]}`, x])).values()] });
type Nomeada = { nome: string; texto: string };
const deNomeadas = (titulo: string, l: Nomeada[]) => g(titulo, l.map((c) => [c.nome, c.texto]));

export const LISTAS: Record<string, () => Promise<Grupo[]>> = {
  coup: async () => {
    const [{ descCarta }, { temaClassico }] = await Promise.all([import('../games/coup/descCartas'), import('../../games/coup/themes/classico')]);
    return [g('Personagens', Object.entries(descCarta).map(([id, d]) => [temaClassico.cartas[id as keyof typeof descCarta].nome, `Ação: ${d.acao} Bloqueio: ${d.bloqueia}`]))];
  },
  loveletter: async () => {
    const { CARTAS } = await import('../../games/loveletter/cartas');
    return [g('Cartas', Object.values(CARTAS).map((c) => [`${c.valor} · ${c.nome}`, c.texto]))];
  },
  dracula: async () => {
    const { PODERES } = await import('../../games/dracula/game');
    return [g('Poder de cada valor (para quem descarta a carta)', Object.entries(PODERES).map(([v, t]) => [`Carta ${v}`, t]))];
  },
  'exploding-kittens': async () => {
    const { CARTAS } = await import('../../games/exploding-kittens/cartas');
    return [g('Cartas', CARTAS.map((c) => [c.nome, c.textoPt]))];
  },
  unstable: async () => {
    const { CARTAS } = await import('../../games/unstable/cartas');
    return [deNomeadas('Cartas', CARTAS)];
  },
  'unstable-solo': async () => {
    const { CARTAS } = await import('../../games/unstable-solo/cartas');
    return [g('Cartas Câmara', CARTAS.filter((c) => c.tipo === 'camara').map((c) => [c.nome, c.efeito])),
      g('Instantâneas', CARTAS.filter((c) => c.tipo === 'instantaneo').map((c) => [c.nome, c.efeito]))];
  },
  'unstable-oficial': async () => {
    const [{ CARTAS, PACOTES }, { default: pt }] = await Promise.all([import('../../games/unstable-oficial/cartas'), import('../../games/unstable-oficial/catalogo/pt.json')]);
    const traduz = (t: string) => (pt as Record<string, string>)[t] ?? t;
    return PACOTES.map((p) => g(`Pacote ${p.nome}`, CARTAS.filter((c) => c.pacote === p.id).map((c) => [c.nome, traduz(c.texto)]))).filter((x) => x.itens.length);
  },
  bang: async () => {
    const [{ CARTAS }, { PESSOAS }, { EQUIPS }, { EVENTOS }] = await Promise.all([import('../../games/bang/cartas'), import('../../games/bang/pessoas'), import('../../games/bang/ouro'), import('../../games/bang/eventos')]);
    return [deNomeadas('Cartas', Object.values(CARTAS)), deNomeadas('Personagens', Object.values(PESSOAS)),
      deNomeadas('Equipamentos (Corrida do Ouro)', Object.values(EQUIPS)), deNomeadas('Eventos', Object.values(EVENTOS))];
  },
  bangduel: async () => {
    const { TIPOS, PERSONAGENS } = await import('../../games/bangduel/cartas');
    return [deNomeadas('Cartas de BANG!', Object.values(TIPOS).filter((c) => c.cor === 'bang')), deNomeadas('Ações', Object.values(TIPOS).filter((c) => c.cor === 'acao')),
      deNomeadas('Equipamentos', Object.values(TIPOS).filter((c) => c.cor === 'equip')), deNomeadas('Personagens', Object.values(PERSONAGENS))];
  },
  root: async () => {
    const [{ CARTAS, MISSOES, LIDERES, MALANDROS }, { MARCOS }] = await Promise.all([import('../../games/root/cartas'), import('../../games/root/marcos')]);
    return [
      g('Cartas do baralho', CARTAS.map((c) => [`${c.nome} (${c.naipe === 'passaro' ? 'pássaro' : c.naipe})`, c.efeito])),
      g('Missões do Malandro', MISSOES.map((m) => [`${m.nome} (${m.naipe})`, `Pede os itens: ${m.itens.join(' e ')}.`])),
      g('Personagens do Malandro', MALANDROS.map((m) => [m.nome, m.efeito])),
      g('Líderes das Águias', LIDERES.map((l) => [l.nome, l.efeito])),
      g('Marcos', Object.values(MARCOS).map((m) => [m.nome, m.efeito])),
    ];
  },
  flamecraft: async () => {
    const d = await import('../../games/flamecraft/dados');
    return [
      g('Dragões artesãos (ao acender)', d.BENS.map((b) => [d.NOME_BEM[b], d.PODER[b]])),
      g('Dragões híbridos', Object.values(d.HIDRAS).map((h) => [h.nome, h.poder])),
      g('Lojas', d.LOJAS.filter((l) => l.texto).map((l) => [l.nome, l.texto!])),
      deNomeadas('Visitantes', [...d.CHIQUES, d.PARTITURA]),
      deNomeadas('Companheiros', Object.values(d.COMPANHEIROS)),
      g('Escamas (melhorias)', d.MELHORIAS.map((m) => [m.nome, d.TEXTO_MELHORIA[m.efeito]])),
    ];
  },
  flamecraftduals: async () => {
    const { DRAGOES, MIMOS } = await import('../../games/flamecraftduals/dados');
    return [g('Dragões', Object.values(DRAGOES).map((d) => [`${d.nome} (${d.oficio})`, d.poder])), deNomeadas('Mimos', Object.values(MIMOS))];
  },
  wingspan: async () => {
    const [{ TODAS, textoPoder }, { BONUS, textoBonus }] = await Promise.all([import('../../games/wingspan/cartas'), import('../../games/wingspan/objetivos')]);
    const pacotes = [['base', 'Base'], ['europa', 'Europa'], ['oceania', 'Oceania'], ['asia', 'Ásia'], ['americas', 'Américas']];
    return [...pacotes.map(([p, n]) => g(`Aves: ${n}`, TODAS.filter((a) => a.pacote === p).map((a) => [a.nome, textoPoder(a) || 'Sem poder.']))),
      g('Cartas de bônus', BONUS.map((b) => [b.nome, `${b.desc}. Pontos: ${textoBonus(b)}.`]))];
  },
  catan: async () => {
    const [{ CARTA_INFO }, { PROGRESSO, NOME_TRILHA }] = await Promise.all([import('../games/catan/arte'), import('../../games/catan/cidades')]);
    return [deNomeadas('Cartas de desenvolvimento', Object.values(CARTA_INFO)),
      ...Object.entries(NOME_TRILHA).map(([t, n]) => deNomeadas(`Cidades e Cavaleiros: progresso de ${n}`, Object.values(PROGRESSO).filter((c) => c.t === t)))];
  },
  monumentos: async () => {
    const { CARTAS, CIDADES, NOME_TIPO, descrever } = await import('../../games/monumentos/cartas');
    return [...([1, 2, 3] as const).map((era) => g(`Era ${era}`, CARTAS.filter((c) => c.era === era).map((c) => [`${c.nome} (${NOME_TIPO[c.tipo]})`, `${descrever(c.ef)}.`]))),
      g('Monumentos das cidades', CIDADES.map((c) => [`${c.nome}: ${c.monumento}`, c.etapas.map((e, i) => `Etapa ${i + 1}: ${descrever(e.ef)}.`).join(' ')]))];
  },
  masmorra: async () => {
    const { HEROIS, HABILIDADES, ACOES, EVENTOS } = await import('../../games/masmorra/dados');
    return [g('Heróis (descarte 3 cartas)', HEROIS.map((h) => [h.nome, HABILIDADES[h.hab]])), deNomeadas('Cartas de ação', Object.values(ACOES)), deNomeadas('Eventos', Object.values(EVENTOS))];
  },
  duelo: async () => {
    const [{ CARTAS, MARAVILHAS, DESCOBERTAS, NOME_COR }, { descreverDuelo }] = await Promise.all([import('../../games/duelo/cartas'), import('./duelo')]);
    return [...([1, 2, 3] as const).map((era) => g(`Era ${era}`, CARTAS.filter((c) => c.era === era).map((c) => [`${c.nome} (${NOME_COR[c.cor]})`, descreverDuelo(c)]))),
      g('Maravilhas', MARAVILHAS.map((m) => [m.nome, descreverDuelo(m)])), deNomeadas('Descobertas', DESCOBERTAS)];
  },
  coroasal: async () => {
    const { ITENS } = await import('../../games/coroasal/historia');
    return [g('Itens da mochila', Object.values(ITENS).map((n) => [n, 'Libera algumas escolhas da história.'])),
      // Mesmos textos dos botões de criação do herói.
      g('Poções (duas doses)', ['Habilidade', 'Energia', 'Sorte'].map((n) => [`Poção de ${n}`, `Restaura a ${n}.`]))];
  },
  cripta: async () => {
    const { COM_GEMA } = await import('../../games/cripta/content');
    return [g('Cartas com efeito', [
      [`${COM_GEMA.join(', ')} (de qualquer naipe)`, 'Carta com gema desenhada: põe 1 gema na vaza.'],
      ['7 de Osso, Chave e Tocha', 'Venenosos para quem levar a vaza: serpente, escorpião e aranha.'],
      ['5 e 7 de Erva', 'Antídotos: cobrem um 7 venenoso.'],
    ])];
  },
  encantados: async () => {
    const { CARTAS } = await import('../../games/encantados/game');
    return [deNomeadas('Poderes (ficam com você)', Object.values(CARTAS).filter((c) => c.fica)), deNomeadas('Efeito na hora', Object.values(CARTAS).filter((c) => !c.fica))];
  },
  imobiliaria: async () => {
    const { CARTAS } = await import('../../games/imobiliaria/casas');
    return [g('Sorte ou Azar', CARTAS.map((c, i) => [`Carta ${i + 1}`, c.txt]))];
  },
  skyteam: async () => {
    const { HABILIDADES } = await import('../../games/skyteam/habilidades');
    return [deNomeadas('Cartas de habilidade', HABILIDADES)];
  },
  barracao: async () => {
    const { CARTAS } = await import('../../games/barracao/cartas');
    return [deNomeadas('Cartas', CARTAS)];
  },
  quitutes: async () => {
    const { TIPOS, NOMES, REGRAS } = await import('../../games/quitutes/cartas');
    return [g('Quitutes', TIPOS.map((t) => [NOMES[t], REGRAS[t]]))];
  },
  quintal: async () => {
    const { DUPLAS, NOMES, EFEITOS } = await import('../../games/quintal/cartas');
    return [g('Duplas', DUPLAS.map((t) => [NOMES[t], `Baixando a dupla: ${EFEITOS[t]}.`]))];
  },
  harmonies: async () => {
    const { ESPIRITOS } = await import('../../games/harmonies/cartas');
    return [deNomeadas('Espíritos', ESPIRITOS)];
  },
  olimpiada: async () => {
    const { CORREDORES, REVIRAVOLTAS } = await import('../../games/olimpiada/dados');
    return [g('Corredores', CORREDORES.map((c) => [`${c.nome}: ${c.poder}`, c.texto])), deNomeadas('Reviravoltas', REVIRAVOLTAS)];
  },
  wildventure: async () => {
    const { APRENDIZES, HABITANTES, EQUIPS, PREDIOS, textoEfs, textoGatilho } = await import('../../games/wildventure/cartas');
    return [
      g('Habitantes', [...APRENDIZES, ...HABITANTES].map((c) => [c.nome, `${textoEfs(c.ef)}.`])),
      g('Equipamentos', EQUIPS.map((c) => [c.nome, `${textoGatilho(c.gatilho)}: ganha suporte. Como relíquia: ${textoEfs(c.reliquia)}.`])),
      g('Prédios', PREDIOS.map((c) => [c.nome, `${textoGatilho(c.gatilho)}: ${textoEfs(c.ef)}. Encantado: ${textoEfs(c.encanto.ef)}.`])),
    ];
  },
  bombbusters: async () => {
    const { EQUIPAMENTOS, TURMA } = await import('../../games/bombbusters/equipamentos');
    return [deNomeadas('Equipamentos', Object.values(EQUIPAMENTOS)), g('Habilidade de cada personagem', TURMA.map((t) => [t.nome, `${EQUIPAMENTOS[t.poder].nome}: ${EQUIPAMENTOS[t.poder].texto}`]))];
  },
  mochilao: async () => {
    const { POSTAIS } = await import('../../games/mochilao/tabuleiro');
    return [g('Cartões-postais', POSTAIS.map((p, i) => [`Postal ${i + 1}`, p.ganha ? `${p.t} ${p.ganha > 0 ? 'Ganha' : 'Paga'} ${Math.abs(p.ganha)}.` : p.t]))];
  },
};
