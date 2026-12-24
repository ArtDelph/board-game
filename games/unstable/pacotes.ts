// Pacotes da sala, separados das cartas para o Lobby não carregar o baralho.
export type Pacote = 'eclipse' | 'dragoes' | 'oficios' | 'festa-proibida';
/** §9: pacotes opcionais da sala (setupData.pacotes). Todos desligados por padrão. */
export const PACOTES: { id: Pacote; nome: string; sub: string }[] = [
  { id: 'eclipse', nome: 'Eclipse', sub: 'Catástrofes e os Cavaleiros do Fim' },
  { id: 'dragoes', nome: 'Dragões', sub: 'Criaturas Dragão e filhotes extras no Berçário' },
  { id: 'oficios', nome: 'Ofícios', sub: 'Profissões do bosque medieval' },
  { id: 'festa-proibida', nome: 'Festa Proibida', sub: 'Humor adulto de bar: ressaca, fofoca e más decisões' },
];
/** Valida setupData.pacotes (Lobby e setup, §9). Lança erro se vier algo desconhecido. */
export function validarPacotes(x: unknown): Pacote[] {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) throw new Error('pacotes deve ser uma lista');
  const ok: string[] = PACOTES.map((p) => p.id);
  for (const p of x) if (typeof p !== 'string' || !ok.includes(p)) throw new Error(`Pacote desconhecido: ${String(p)}`);
  return PACOTES.map((p) => p.id).filter((id) => x.includes(id));
}
