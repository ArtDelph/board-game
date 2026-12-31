// Marcos (Lei L e cartas do Pacote de Marcos). Ninguém é dono deles e eles não saem do mapa.
// A Cidade Perdida (vale os três naipes) ainda não foi feita.
import type { Item } from './cartas';
import { comprar, mapaDe, temPecas, vizinhas, type Estado, type J } from './estado';
import { IDS } from './tabuleiro';

export type Marco = 'mercado' | 'copa' | 'balsa' | 'forja' | 'torre';
export const MARCOS: Record<Marco, { nome: string; icone: string; onde: string; efeito: string }> = {
  mercado: { nome: 'Mercado Negro', icone: '🎭', onde: 'Clareira com uma só vaga e sem ruína, sem marco nem vizinha de marco.',
    efeito: 'Uma vez por turno, com peça sua ali, troque uma carta da mão por uma das 3 viradas do mercado.' },
  copa: { nome: 'Copa Anciã', icone: '🌳', onde: 'Clareira de canto, sem marco nem vizinha de marco.',
    efeito: 'Uma vaga de construção a mais. Remover a construção inimiga dessa vaga vale 1 PV a mais.' },
  balsa: { nome: 'Balsa', icone: '⛵', onde: 'Clareira de rio (no lago, costeira), sem marco nem vizinha de marco.',
    efeito: 'Uma vez por turno, ao mover dali, vá a outra clareira de rio ignorando caminhos; a balsa vai junto e quem moveu compra 1 carta.' },
  forja: { nome: 'Forja Lendária', icone: '⚒️', onde: 'Qualquer clareira sem marco nem vizinha de marco.',
    efeito: 'Os itens do naipe dela ficam na Forja: para fabricá-los é preciso peça sua ali; você compra 1 carta e marca 1 PV a mais.' },
  torre: { nome: 'Torre', icone: '♜', onde: 'Clareira com ruína e sem marco.',
    efeito: 'No fim do seu Anoitecer, se você governa a clareira, marque 1 PV.' },
};
const ITENS_DA_FORJA: Record<string, Item[]> = { raposa: ['espada', 'besta', 'martelo'], rato: ['bolsa', 'bule'], coelho: ['bota', 'moedas'] };

/** Clareiras tocadas pelo rio (no lago, as da margem). */
export const ribeirinhas = (G: Estado) => [...new Set(mapaDe(G).rios.flat())];

export function podeMarco(G: Estado, marco: Marco, i: number) {
  const c = G.clareiras[i];
  const ocupada = (x: number) => Object.values(G.marcos).includes(x);
  if (!c || ocupada(i)) return false;
  if (marco === 'torre') return mapaDe(G).ruinas.includes(i);
  if (vizinhas(G, i).some(ocupada)) return false;
  if (marco === 'mercado') return c.vagas === 1 && !mapaDe(G).ruinas.includes(i);
  if (marco === 'copa') return mapaDe(G).cantos.includes(i);
  if (marco === 'balsa') return ribeirinhas(G).includes(i);
  return true;
}
export const ondeMarco = (G: Estado, marco: Marco) => IDS.filter((i) => podeMarco(G, marco, i));

export function porMarco(j: J, marco: Marco, i: number) {
  const { G } = j;
  if (!podeMarco(G, marco, i)) return false;
  G.marcos[marco] = i;
  if (marco === 'copa') G.clareiras[i].vagas++;
  if (marco === 'mercado') G.mercado = comprar(j, null, 3);
  if (marco === 'forja') {
    for (const item of ITENS_DA_FORJA[G.clareiras[i].naipe]) {
      for (let n = G.suprimento[item] ?? 0; n > 0; n--) G.forja.push(item);
      G.suprimento[item] = 0;
    }
  }
  return true;
}

/** Mercado Negro: troca uma carta da mão pela virada `n`, sem ver antes. */
export function trocarNoMercado(G: Estado, pid: string, carta: number, n: number) {
  const i = G.marcos.mercado;
  const p = G.jogadores[pid];
  const k = p.mao.indexOf(carta);
  if (i === undefined || G.turno.negociou || k < 0 || G.mercado[n] === undefined || !temPecas(G, i, p.faccao)) return false;
  [p.mao[k], G.mercado[n]] = [G.mercado[n], carta];
  G.turno.negociou = true;
  return true;
}
