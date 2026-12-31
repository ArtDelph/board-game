// Arte: usa os webp de assets/catan quando existem; senao, cor e simbolo simples.
const urls = import.meta.glob('../../../assets/catan/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const arte = (nome: string): string | undefined => urls[`../../../assets/catan/${nome}.webp`];

export const COR_TERRENO: Record<string, string> = {
  mata: '#3f7a45', barreiro: '#c0603a', pasto: '#a9cf6a', roca: '#e9bd45', serra: '#8a8f9c', sertao: '#e4d2a2', mar: '#7fb4d6', ouro: '#d4a21c', nevoa: '#d9d4c5', lago: '#5d9fc4', pantano: '#7d8a5a', oasis: '#4fb3a2', cardume: '#5d9fc4', fazenda: '#5f9a5a', conselho: '#c9a66b',
};
export const NOME_TERRENO: Record<string, string> = {
  mata: 'mata', barreiro: 'barreiro', pasto: 'pasto', roca: 'roça', serra: 'serra', sertao: 'sertão', mar: 'mar', ouro: 'garimpo', nevoa: 'terra desconhecida', lago: 'lagoa', pantano: 'brejo', oasis: 'olho-d’água', cardume: 'cardume', fazenda: 'aldeia de especiarias', conselho: 'ilha do Conselho',
};
export const COR_JOGADOR = ['#d8432a', '#1d6fb8', '#f28c28', '#fffdf7', '#2a7d4f', '#7a4fa3'];
export const corDe = (p: string) => COR_JOGADOR[Number(p) % COR_JOGADOR.length];

export const RECURSO_INFO: Record<string, { nome: string; cor: string; letra: string }> = {
  madeira: { nome: 'madeira', cor: '#3f7a45', letra: '🪵' },
  barro: { nome: 'barro', cor: '#c0603a', letra: '🧱' },
  la: { nome: 'lã', cor: '#a9cf6a', letra: '🐑' },
  trigo: { nome: 'trigo', cor: '#e9bd45', letra: '🌾' },
  ferro: { nome: 'ferro', cor: '#8a8f9c', letra: '⛏' },
  ouro: { nome: 'ouro', cor: '#f2b632', letra: '🪙' },
  papel: { nome: 'papel', cor: '#e8dfc4', letra: '📜' },
  pano: { nome: 'pano', cor: '#b98ac9', letra: '🧵' },
  moeda: { nome: 'moeda', cor: '#f2b632', letra: '🪙' },
};

export function Icone({ r, s = 22 }: { r: string; s?: number }) {
  const url = arte(r);
  const info = RECURSO_INFO[r];
  if (url) return <img src={url} alt={info?.nome ?? r} width={s} height={s} />;
  return <span role="img" aria-label={info?.nome ?? r} style={{ fontSize: s * 0.8, lineHeight: 1 }}>{info?.letra ?? r}</span>;
}

export const Custo = ({ c }: { c: Partial<Record<string, number>> }) => (
  <span className="ct-custo">{Object.entries(c).map(([r, n]) => <span key={r}>{n! > 1 && n}<Icone r={r} s={15} /></span>)}</span>
);

export const CARTA_INFO: Record<string, { nome: string; texto: string }> = {
  vaqueiro: { nome: 'Vaqueiro', texto: 'Toque a onça para outro lugar e tome 1 carta de quem mora ali. 3 vaqueiros disputam a Maior Comitiva.' },
  estradas: { nome: 'Estradas Novas', texto: 'Construa 2 estradas de graça.' },
  fartura: { nome: 'Fartura', texto: 'Pegue 2 recursos quaisquer da reserva.' },
  atravessador: { nome: 'Atravessador', texto: 'Escolha um recurso: todos entregam a você o que tiverem dele.' },
  marco: { nome: 'Marco', texto: 'Vale 1 ponto. Fica escondido até a vitória.' },
};
