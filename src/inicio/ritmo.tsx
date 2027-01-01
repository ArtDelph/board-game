/** Duração (em minutos, até) e se dá para ensinar em um minuto. São estimativas; jogo fora da lista fica sem selo. */
const RITMO: Record<string, [10 | 30 | 60, boolean]> = {
  'bang': [30, false],
  'catan': [60, false],
  'wingspan': [60, false],
  'flamecraft': [60, false],
  'bombbusters': [30, false],
  'root': [60, false],
  'flamecraftduals': [30, false],
  masmorra: [30, false], duelo: [30, false], novecaudas: [30, true], ladrilheiro: [30, false], azulduelo: [30, false], dracula: [30, false], jaipur: [30, false], bangduel: [30, false], cripta: [30, false], skyteam: [30, false], harmonies: [30, false], aceiro: [30, false],
  abissal: [30, true],
  barracao: [30, true],
  encantados: [30, true],
  quitutes: [30, true],
  arraial: [60, false],
  viacao: [60, false],
  igarape: [30, false],
  coup: [10, false], resistance: [30, true], skull: [30, true], loveletter: [30, true], saboteur: [30, false], detetive: [60, false], lobisomem: [60, false],
  dixit: [30, true], ito: [30, true], impostor: [10, true], duvido: [30, true], quatro: [10, true], balaio: [30, true], flip7: [30, true], nimmt: [30, true],
  grampo: [30, false], termometro: [30, true], pavio: [10, true], cruzamento: [30, true], tierup: [30, true], dizai: [30, true],
  letreiro: [60, true], namedida: [10, true], stop: [30, true], elo: [30, true], rabisco: [30, true],
  fileira: [30, true], passo: [30, true], ziquizira: [30, false], meio: [60, false], ultima: [30, true], quintal: [30, false],
  truco: [30, false], trucomineiro: [30, false], buraco: [60, false], sueca: [30, false], cacheta: [30, false],
  poquer: [60, false], copas: [30, false], maumau: [10, true], blackjack: [10, true], escopa: [30, false], fodinha: [30, false], pife: [10, true],
  'exploding-kittens': [30, true], unstable: [30, false], 'unstable-oficial': [60, false], 'unstable-solo': [30, false], vitrine: [30, false], viravira: [30, true],
  xadrez: [60, false], dama: [30, true], monumentos: [30, false], imobiliaria: [60, false], mochilao: [60, false], quemsera: [10, true],
  coroasal: [30, false], wildventure: [30, false], pistaunica: [30, true], varal: [30, false], xepa: [30, false], beirario: [30, false],
};

export interface Filtro { tempo: 0 | 10 | 30; facil: boolean }
export const SEM_FILTRO: Filtro = { tempo: 0, facil: false };

export const noRitmo = (id: string, f: Filtro) => {
  const r = RITMO[id];
  return (!f.tempo || (!!r && r[0] <= f.tempo)) && (!f.facil || !!r?.[1]);
};
/** "até 10 min · fácil" */
export const selo = (id: string) => {
  const r = RITMO[id];
  return r ? `${r[0] > 30 ? 'mais de 30' : `até ${r[0]}`} min · ${r[1] ? 'fácil' : 'exige explicar'}` : '';
};

export function FiltroRitmo({ f, mudar, className = '' }: { f: Filtro; mudar: (f: Filtro) => void; className?: string }) {
  return (
    <div className={`hp-chips ${className}`} role="group" aria-label="Duração e dificuldade">
      {([10, 30] as const).map((t) => <button key={t} type="button" aria-pressed={f.tempo === t} onClick={() => mudar({ ...f, tempo: f.tempo === t ? 0 : t })}>Até {t} min</button>)}
      <button type="button" aria-pressed={f.facil} onClick={() => mudar({ ...f, facil: !f.facil })}>Fácil de ensinar</button>
    </div>
  );
}
