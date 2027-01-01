// Texto das cartas e maravilhas do Duelo, que na mesa só têm símbolos. Deriva dos campos do conteúdo.
import { NOME_COR, NOME_REC, SIMBOLOS, type Carta, type Maravilha, type Rec } from '../../games/duelo/cartas';

const recs = (u: string, sep: string) => [...u].map((r) => NOME_REC[r as Rec]).join(sep);
const moedas = (n: number) => `${n} moeda${n > 1 ? 's' : ''}`;
const GUILDA = { brutos: 'carta de Matéria ou Ofício', maravilhas: 'maravilha erguida', moedas: '3 moedas' } as const;

export function descreverDuelo(x: Carta | Maravilha): string {
  const c = x as Partial<Carta> & Partial<Maravilha>;
  const r: string[] = [];
  if (c.prod) r.push(`Produz ${recs(c.prod, ' e ')}`);
  if (c.escolha) r.push(`Produz ${recs(c.escolha, ' ou ')}, um por vez`);
  if (c.barato) r.push(`Você compra ${recs(c.barato, ' e ')} por 1 moeda`);
  if (c.esc) r.push(`${c.esc} escudo${c.esc > 1 ? 's' : ''}`);
  if (c.simb) r.push(`Símbolo de ciência: ${SIMBOLOS[c.simb]}`);
  if (c.ganha) r.push(`Ganha ${moedas(c.ganha)}`);
  if (c.perdaRival) r.push(`O rival perde ${moedas(c.perdaRival)}`);
  if (c.por) r.push(`Ao construir, ganha ${moedas(c.por.n)} por ${c.por.o === 'maravilha' ? 'maravilha sua erguida' : `carta sua de ${NOME_COR[c.por.o]}`}`);
  if (c.guilda) {
    const alvo = c.guilda === 'brutos' || c.guilda === 'maravilhas' || c.guilda === 'moedas' ? GUILDA[c.guilda] : `carta de ${NOME_COR[c.guilda]}`;
    const n = c.guilda === 'maravilhas' ? 2 : 1;
    r.push(`${c.guilda === 'maravilhas' || c.guilda === 'moedas' ? '' : `Ao construir, ganha 1 moeda por ${alvo}. `}No fim, ${n} ponto${n > 1 ? 's' : ''} por ${alvo} (conta a cidade que tiver mais)`);
  }
  if (c.destroi) r.push(`Destrói uma carta de ${c.destroi === 'marrom' ? 'Matéria' : 'Ofício'} do rival`);
  if (c.reviver) r.push('Constrói de graça uma carta descartada');
  if (c.biblioteca) r.push('Escolhe uma descoberta que ficou fora da partida');
  if (c.denovo) r.push('Você joga de novo');
  if (c.pts) r.push(`${c.pts} ponto${c.pts > 1 ? 's' : ''}`);
  return `${r.join('. ')}.`;
}
