export interface Feito { partida: number; jogo: string; fim: number; resultado: string }
export interface Conquista { id: string; familia: string; nivel: 1 | 2 | 3; titulo: string; desc: string; tem: number; meta: number }

/** Noite de jogos vai ate as 6 h (horario de Brasilia). */
const HORA = 3_600_000;
const horaBr = (t: number) => new Date(t - 3 * HORA).getUTCHours();
const noite = (t: number) => Math.floor((t - 9 * HORA) / (24 * HORA));
const maior = (m: Map<unknown, number>) => Math.max(0, ...m.values());
const contar = <T>(l: T[], chave: (x: T) => unknown) => { const m = new Map<unknown, number>(); for (const x of l) m.set(chave(x), (m.get(chave(x)) ?? 0) + 1); return m; };

/** Tudo sai do historico, na hora: nada fica gravado. `rival` = vitorias sobre o amigo que mais perdeu. */
export function conquistasDe(feitos: Feito[], { blefes, amigos, rival }: { blefes: number; amigos: number; rival: number }): Conquista[] {
  const l = [...feitos].sort((a, b) => a.fim - b.fim);
  const v = l.filter((x) => x.resultado === 'vitoria');
  let seq = 0, melhor = 0;
  for (const x of l) { seq = x.resultado === 'vitoria' ? seq + 1 : 0; melhor = Math.max(melhor, seq); }
  const truco = v.filter((x) => x.jogo === 'truco' || x.jogo === 'trucomineiro').length;
  const f = (familia: string, tem: number, niveis: [Conquista['nivel'], number, string, string][]) =>
    niveis.map(([nivel, meta, titulo, desc]): Conquista => ({ id: `${familia}-${meta}`, familia, nivel, titulo, desc, tem: Math.min(tem, meta), meta }));
  return [
    ...f('partidas', l.length, [[1, 1, 'Estreia', 'Termine a primeira partida'], [2, 50, 'Da casa', 'Termine 50 partidas'], [3, 200, 'Mobília da sala', 'Termine 200 partidas']]),
    ...f('vitorias', v.length, [[1, 1, 'Primeira vitória', 'Vença uma partida'], [2, 25, 'Colecionador', 'Vença 25 partidas'], [3, 100, 'Lenda da mesa', 'Vença 100 partidas']]),
    ...f('sequencia', melhor, [[1, 3, 'Embalado', 'Vença 3 seguidas'], [2, 5, 'Imparável', 'Vença 5 seguidas'], [3, 10, 'Invencível', 'Vença 10 seguidas']]),
    ...f('jogos', new Set(l.map((x) => x.jogo)).size, [[1, 5, 'Curioso', 'Jogue 5 jogos diferentes'], [2, 15, 'Enciclopédia', 'Jogue 15 jogos diferentes'], [3, 22, 'Zerou a estante', 'Jogue 22 jogos diferentes']]),
    ...f('versatil', new Set(v.map((x) => x.jogo)).size, [[1, 3, 'Versátil', 'Vença em 3 jogos diferentes'], [2, 8, 'Curinga', 'Vença em 8 jogos diferentes'], [3, 15, 'Mestre de tudo', 'Vença em 15 jogos diferentes']]),
    ...f('mestre', maior(contar(v, (x) => x.jogo)), [[1, 5, 'Mão boa', 'Vença 5 vezes no mesmo jogo'], [2, 15, 'Especialista', 'Vença 15 vezes no mesmo jogo'], [3, 40, 'Dono do jogo', 'Vença 40 vezes no mesmo jogo']]),
    ...f('noitada', maior(contar(l, (x) => noite(x.fim))), [[1, 5, 'Esquenta', 'Termine 5 partidas na mesma noite'], [2, 10, 'Noitada', 'Termine 10 partidas na mesma noite']]),
    ...f('coruja', l.filter((x) => horaBr(x.fim) < 5).length, [[1, 1, 'Só mais uma', 'Termine uma partida depois da meia-noite'], [2, 20, 'Coruja', 'Termine 20 partidas depois da meia-noite']]),
    ...f('truco', truco, [[1, 3, 'Pé de boi', 'Vença 3 partidas de truco'], [2, 10, 'Ladrão de tento', 'Vença 10 partidas de truco']]),
    ...f('blefe', blefes, [[2, 10, 'Cara de paisagem', 'Coup: 10 blefes que ninguém contestou'], [3, 50, 'Mentiroso profissional', 'Coup: 50 blefes que ninguém contestou']]),
    ...f('turma', amigos, [[1, 3, 'Turma formada', 'Tenha 3 amigos'], [2, 8, 'Popular', 'Tenha 8 amigos']]),
    ...f('rival', rival, [[1, 5, 'Rivalidade', 'Vença o mesmo amigo 5 vezes'], [2, 20, 'Carrasco', 'Vença o mesmo amigo 20 vezes']]),
  ];
}

/** Placar entre duas pessoas nas partidas em que as duas estavam. */
export function confronto(meus: Feito[], dele: Feito[]) {
  const r = new Map(dele.map((x) => [x.partida, x.resultado]));
  const c = { juntas: 0, eu: 0, ele: 0, dupla: 0 };
  for (const x of meus) {
    const o = r.get(x.partida);
    if (o === undefined) continue;
    c.juntas++;
    const a = x.resultado === 'vitoria', b = o === 'vitoria';
    if (a && b) c.dupla++; else if (a) c.eu++; else if (b) c.ele++;
  }
  return c;
}
