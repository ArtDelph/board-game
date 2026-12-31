// Arte do jogo. As cartas são as fornecidas (sem alteração); peças e ícones vêm de assets/root/,
// com um desenho simples de reserva quando o arquivo não existe.
import { CARTA } from '../../../games/root/estado';
import { LIDERES, MALANDROS, MISSOES, type Naipe } from '../../../games/root/cartas';
import type { Faccao } from '../../../games/root/tabuleiro';

const PECAS = import.meta.glob<string>('../../../assets/root/*.webp', { eager: true, query: '?url', import: 'default' });
const CARTAS = import.meta.glob<string>('../../../assets/originais/root/{carta,missao,lider,malandro}-*.jpg', { eager: true, query: '?url', import: 'default' });

export const arte = (nome: string): string | undefined => PECAS[`../../../assets/root/${nome}.webp`];
export const figura = (nome: string): string | undefined => CARTAS[`../../../assets/originais/root/${nome}.jpg`];
const dois = (n: number) => String(n).padStart(2, '0');

export const FACCAO: Record<Faccao, { nome: string; cor: string; letra: string }> = {
  marquesa: { nome: 'Marquesa de Gato', cor: '#d9702b', letra: 'M' },
  aguias: { nome: 'Dinastias das Águias', cor: '#2f63a8', letra: 'Á' },
  alianca: { nome: 'Aliança da Floresta', cor: '#4d8b45', letra: 'F' },
  malandro: { nome: 'Malandro', cor: '#6b6470', letra: 'V' },
  corvos: { nome: 'Conspiração dos Corvos', cor: '#4a2f6b', letra: 'C' },
};
export const NAIPE: Record<Naipe, { nome: string; cor: string }> = {
  raposa: { nome: 'raposa', cor: '#d8432a' },
  coelho: { nome: 'coelho', cor: '#e3a812' },
  rato: { nome: 'rato', cor: '#d9702b' },
  passaro: { nome: 'pássaro', cor: '#3a9db5' },
};

/** Nome curto e cor de reserva de cada peça ou item. */
export const PECA: Record<string, [string, string]> = {
  serraria: ['Serraria', '#b56a2c'], oficina: ['Oficina', '#8c4f22'], recrutador: ['Recrutador', '#d9702b'],
  poleiro: ['Poleiro', '#2f63a8'], base: ['Base', '#4d8b45'], fortaleza: ['Fortaleza', '#7a3b12'],
  trama: ['Trama', '#4a2f6b'], bomba: ['Bomba', '#d8432a'], laco: ['Laço', '#1b2250'], extorsao: ['Extorsão', '#e3a812'], incursao: ['Incursão', '#4d8b45'],
  madeira: ['Madeira', '#a5773f'], simpatia: ['Simpatia', '#7ab56f'], ruina: ['Ruína', '#8b877c'],
  bota: ['Bota', '#8c4f22'], bolsa: ['Bolsa', '#6f8a3a'], bule: ['Bule', '#3a9db5'], moedas: ['Moedas', '#e3a812'],
  espada: ['Espada', '#5c6b8a'], besta: ['Besta', '#7a5a3a'], martelo: ['Martelo', '#4d5566'], tocha: ['Tocha', '#d8432a'],
  '?': ['Item', '#8b877c'],
};
export const nomeDaPeca = (p: string) => PECA[p]?.[0] ?? p;
const arquivo = (p: string) => (p === 'ruina' ? 'ruina' : ['trama', 'bomba', 'laco', 'extorsao', 'incursao'].includes(p) ? `trama-${p}` : ['madeira', 'simpatia', 'fortaleza'].includes(p) ? `ficha-${p}`
  : ['serraria', 'oficina', 'recrutador', 'poleiro', 'base'].includes(p) ? `predio-${p}` : `item-${p}`);
export const artePeca = (p: string) => arte(arquivo(p));

export function Icone({ peca, s = 22 }: { peca: string; s?: number }) {
  const url = artePeca(peca);
  const [nome, cor] = PECA[peca] ?? [peca, '#888'];
  return url
    ? <img src={url} alt={nome} title={nome} width={s} height={s} />
    : <span className="rt-ic" title={nome} aria-label={nome} style={{ width: s, height: s, background: cor, fontSize: s * 0.5 }}>{nome.slice(0, 2)}</span>;
}

export const nomeCarta = (n: number) => (n < 0 ? 'Vizir' : CARTA[n] ? `${CARTA[n].nome} (${NAIPE[CARTA[n].naipe].nome})` : 'Carta');
export const urlCarta = (n: number) => figura(`carta-${dois(n)}`);
export const urlMissao = (n: number) => figura(`missao-${dois(n)}`);
export const urlPersonagem = (id: string) => figura(`malandro-${id}`);
export const urlLider = (id: string) => figura(`lider-${id}`);
export const nomeMissao = (n: number) => {
  const m = MISSOES.find((x) => x.imagem === n)!;
  return `${m.nome} (${NAIPE[m.naipe].nome}): ${m.itens.map(nomeDaPeca).join(' + ')}`;
};
export const lider = (id: string) => LIDERES.find((l) => l.id === id)!;
export const personagem = (id: string) => MALANDROS.find((m) => m.id === id)!;
