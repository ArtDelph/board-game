// Pacotes da sala, separados do catálogo para o Lobby não carregar as cartas.
export type Pacote = 'base' | 'dragons' | 'adventures' | 'xmas' | 'legends' | 'rainbow' | 'apocalypse' | 'chaos' | 'control'
  | 'chaos-control' | 'nsfw' | 'extras';
export interface PacoteInfo { id: Pacote; nome: string; sub: string; pronto: boolean; padrao?: boolean }
/** Pacotes da sala (setupData.pacotes). base sempre ligado. So pacotes com pronto:true podem ser escolhidos. */
export const PACOTES: PacoteInfo[] = [
  { id: 'base', nome: 'Base', sub: 'Jogo base (sempre incluído)', pronto: true },
  { id: 'dragons', nome: 'Dragons', sub: 'Dragões e filhotes de dragão', pronto: true },
  { id: 'adventures', nome: 'Adventures', sub: 'Aventuras e masmorras', pronto: true },
  { id: 'xmas', nome: 'Christmas', sub: 'Unicórnios natalinos', pronto: true },
  { id: 'legends', nome: 'Legends', sub: 'Lendas e mitos', pronto: true },
  { id: 'rainbow', nome: 'Rainbow Apocalypse', sub: 'Arco-íris do fim do mundo', pronto: true },
  { id: 'apocalypse', nome: 'Unicorns of the Apocalypse', sub: 'Cavaleiros do apocalipse', pronto: true },
  { id: 'chaos', nome: 'Chaos', sub: 'Mais caos na mesa', pronto: true },
  { id: 'control', nome: 'Control', sub: 'Mais controle na mesa', pronto: true },
  { id: 'chaos-control', nome: 'Chaos & Control', sub: 'Cartas mistas de caos e controle', pronto: false },
  // Decisao do usuario: NSFW ligado por padrao quando ficar pronto (pacotesPadrao le `padrao`).
  { id: 'nsfw', nome: 'NSFW', sub: 'Conteúdo adulto', pronto: false, padrao: true },
  { id: 'extras', nome: 'Extras', sub: 'Promos e cartas avulsas', pronto: false },
];

/** Valida setupData.pacotes (Lobby e setup). base sempre incluido; desconhecido ou nao pronto lanca erro. */
export function validarPacotes(x: unknown): Pacote[] {
  if (x === undefined || x === null) return ['base'];
  if (!Array.isArray(x)) throw new Error('pacotes deve ser uma lista');
  for (const p of x) {
    const info = PACOTES.find((d) => d.id === p);
    if (typeof p !== 'string' || !info) throw new Error(`Pacote desconhecido: ${String(p)}`);
    if (!info.pronto) throw new Error(`Pacote ainda não disponível: ${info.nome}`);
  }
  return PACOTES.map((p) => p.id).filter((id) => id === 'base' || x.includes(id));
}
/** Pacotes ligados por padrao numa sala nova (base + os marcados `padrao` que ja estejam prontos). */
export const pacotesPadrao = (): Pacote[] => PACOTES.filter((p) => p.pronto && (p.id === 'base' || p.padrao)).map((p) => p.id);
