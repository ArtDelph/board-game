const CHAVE = 'bg:recentes';
/** Jogos recém-chegados ao site: levam o selo "Novo" até este aparelho abrir uma partida deles. */
const NOVOS = ['nimmt', 'masmorra', 'azulduelo', 'flip7', 'bangduel', 'bang', 'catan', 'wingspan', 'flamecraft', 'bombbusters', 'root', 'flamecraftduals', 'letreiro', 'cripta', 'namedida', 'harmonies', 'skyteam', 'dizai', 'balaio', 'quatro', 'duvido', 'quintal', 'ultima', 'grampo', 'quemsera', 'pavio', 'fileira', 'passo', 'cruzamento', 'ziquizira', 'meio', 'termometro', 'pistaunica', 'varal', 'xepa', 'beirario', 'igarape', 'viacao', 'arraial', 'quitutes', 'encantados', 'barracao', 'abissal', 'aceiro', 'lobisomem', 'ladrilheiro', 'novecaudas', 'duelo', 'tierup', 'dracula', 'jaipur'];

/** Jogos abertos neste aparelho, do mais recente ao mais antigo. */
export const lerRecentes = (): string[] => {
  try { const v: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
};
export const marcarRecente = (id: string) => {
  try { localStorage.setItem(CHAVE, JSON.stringify([id, ...lerRecentes().filter((x) => x !== id)].slice(0, 30))); } catch { /* sem espaço */ }
};
export const ehNovo = (id: string, recentes: string[]) => NOVOS.includes(id) && !recentes.includes(id);
