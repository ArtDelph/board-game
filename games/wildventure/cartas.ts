// Cartas próprias (as regras seguem o manual; nomes e efeitos são nossos).

export type Especie = 'corvo' | 'sapo' | 'coelho';
export const ESPECIES: Especie[] = ['corvo', 'sapo', 'coelho'];
export const NOME_ESPECIE: Record<Especie, string> = { corvo: 'Corvo', sapo: 'Sapo', coelho: 'Coelho' };
export type Tipo = 'habitante' | 'equip' | 'predio';

export type Ef =
  | { t: 'ganha'; n: number }
  | { t: 'compra'; n: number }
  | { t: 'guarda'; n: number }
  | { t: 'descarta'; n: number }
  | { t: 'aventura'; n: number; compraNoLugar?: boolean }
  | { t: 'investe'; n: number }
  | { t: 'considera'; n: number; compra?: number; guarda?: number; descarta?: number }
  | { t: 'suprimento'; n: number }
  | { t: 'ativa' }
  | { t: 'paga'; n: number; entao: Ef[] }
  | { t: 'troca'; n: number; entao: Ef[] }
  | { t: 'inicial'; especie: Especie }
  | { t: 'escolha'; opcoes: Ef[][] }
  | { t: 'resgate' };

export type Gatilho =
  | { ev: 'joga'; tipo?: Tipo; especie?: Especie }
  | { ev: 'ativa'; alvo: Especie | 'habitante' }
  | { ev: 'aventura' | 'guarda' | 'descarta' | 'compra' | 'ganha' };

export interface Habitante { tipo: 'habitante'; id: string; nome: string; especie: Especie; custo: number; sup: number; ef: Ef[]; livre?: boolean }
export interface Equip { tipo: 'equip'; id: string; nome: string; especie: Especie; custo: number; sup: number; gatilho: Gatilho; reliquia: Ef[] }
/** `encanto`: 'unico' resolve na hora de encantar; 'muda' passa a ser o efeito do prédio. */
export interface Predio { tipo: 'predio'; id: string; nome: string; especie: Especie; custo: number; gatilho: Gatilho; ef: Ef[]; encanto: { modo: 'unico' | 'muda'; ef: Ef[] } }
export type Carta = Habitante | Equip | Predio;

const ganha = (n: number): Ef => ({ t: 'ganha', n });
const compra = (n: number): Ef => ({ t: 'compra', n });
const guarda = (n: number): Ef => ({ t: 'guarda', n });
const aventura = (n: number): Ef => ({ t: 'aventura', n });
const investe = (n: number): Ef => ({ t: 'investe', n });
const supr = (n: number): Ef => ({ t: 'suprimento', n });

const h = (id: string, nome: string, especie: Especie, custo: number, sup: number, ef: Ef[], livre?: boolean): Habitante => ({ tipo: 'habitante', id, nome, especie, custo, sup, ef, livre });
const q = (id: string, nome: string, especie: Especie, custo: number, sup: number, gatilho: Gatilho, reliquia: Ef[]): Equip => ({ tipo: 'equip', id, nome, especie, custo, sup, gatilho, reliquia });
const p = (id: string, nome: string, especie: Especie, custo: number, gatilho: Gatilho, ef: Ef[], modo: 'unico' | 'muda', enc: Ef[]): Predio => ({ tipo: 'predio', id, nome, especie, custo, gatilho, ef, encanto: { modo, ef: enc } });

/** Aprendizes: um deles começa na mesa de cada jogador. */
export const APRENDIZES: Habitante[] = [
  h('ap-corvo', 'Aprendiz Cuca', 'corvo', 0, 2, [compra(1), ganha(1)]),
  h('ap-sapo', 'Aprendiz Pingo', 'sapo', 0, 2, [ganha(2)]),
  h('ap-coelho', 'Aprendiz Fofa', 'coelho', 0, 2, [aventura(2)]),
];

export const HABITANTES: Habitante[] = [
  h('co1', 'Carteira Nina', 'corvo', 2, 2, [compra(2)]),
  h('co2', 'Vigia do Sino', 'corvo', 1, 2, [{ t: 'considera', n: 3, compra: 1 }]),
  h('co3', 'Colecionador Bento', 'corvo', 3, 2, [guarda(1), ganha(1)]),
  h('co4', 'Batedora Lia', 'corvo', 2, 2, [aventura(2)]),
  h('co5', 'Escriba Otto', 'corvo', 4, 3, [{ t: 'considera', n: 4, compra: 1, guarda: 1 }]),
  h('co6', 'Mensageiro Pio', 'corvo', 1, 1, [compra(1)], true),
  h('co7', 'Cartógrafa Vera', 'corvo', 4, 2, [aventura(3), compra(1)]),
  h('sa1', 'Feirante Juca', 'sapo', 2, 3, [ganha(3)]),
  h('sa2', 'Alquimista Dalva', 'sapo', 3, 2, [{ t: 'troca', n: 1, entao: [ganha(4)] }]),
  h('sa3', 'Barqueiro Zeca', 'sapo', 2, 2, [aventura(2), ganha(1)]),
  h('sa4', 'Cozinheira Lola', 'sapo', 3, 2, [supr(1), ganha(1)]),
  h('sa5', 'Banqueiro Tadeu', 'sapo', 4, 2, [{ t: 'paga', n: 2, entao: [guarda(2)] }]),
  h('sa6', 'Músico Caco', 'sapo', 1, 1, [ganha(2)], true),
  h('sa7', 'Mergulhadora Iva', 'sapo', 3, 2, [{ t: 'aventura', n: 3, compraNoLugar: true }]),
  h('ce1', 'Jardineira Flora', 'coelho', 2, 2, [supr(1), compra(1)]),
  h('ce2', 'Corredor Tito', 'coelho', 2, 3, [aventura(2)]),
  h('ce3', 'Exploradora Bia', 'coelho', 4, 2, [aventura(4)]),
  h('ce4', 'Padeiro Nando', 'coelho', 1, 2, [ganha(2)]),
  h('ce5', 'Marceneira Rute', 'coelho', 3, 2, [{ t: 'paga', n: 1, entao: [supr(2)] }]),
  h('ce6', 'Pastor Davi', 'coelho', 1, 1, [aventura(1)], true),
  h('ce7', 'Tecelã Mimi', 'coelho', 3, 2, [guarda(1), compra(1)]),
];

export const EQUIPS: Equip[] = [
  q('eq-co1', 'Luneta', 'corvo', 2, 3, { ev: 'compra' }, [{ t: 'considera', n: 3, compra: 1 }]),
  q('eq-co2', 'Sino de Correio', 'corvo', 1, 2, { ev: 'joga', especie: 'corvo' }, [compra(2)]),
  q('eq-co3', 'Tinteiro', 'corvo', 3, 3, { ev: 'joga', tipo: 'predio' }, [guarda(1)]),
  q('eq-sa1', 'Balança', 'sapo', 2, 3, { ev: 'ganha' }, [ganha(3)]),
  q('eq-sa2', 'Caldeirão', 'sapo', 1, 2, { ev: 'joga', especie: 'sapo' }, [ganha(2)]),
  q('eq-sa3', 'Rede de Pesca', 'sapo', 3, 3, { ev: 'descarta' }, [{ t: 'troca', n: 1, entao: [ganha(4)] }]),
  q('eq-ce1', 'Botas de Trilha', 'coelho', 2, 3, { ev: 'aventura' }, [aventura(2)]),
  q('eq-ce2', 'Cesta de Vime', 'coelho', 1, 2, { ev: 'joga', especie: 'coelho' }, [supr(1)]),
  q('eq-ce3', 'Chicote de Cipó', 'coelho', 3, 3, { ev: 'joga', tipo: 'habitante' }, [guarda(1), compra(1)]),
];

// Nenhum prédio dispara com compra ou ganho: assim os efeitos não se repetem sem fim.
export const PREDIOS: Predio[] = [
  p('pr-co1', 'Correio', 'corvo', 3, { ev: 'joga', especie: 'corvo' }, [compra(1)], 'unico', [{ t: 'considera', n: 5, compra: 2, descarta: 3 }]),
  p('pr-co2', 'Torre do Relógio', 'corvo', 4, { ev: 'ativa', alvo: 'corvo' }, [investe(1)], 'muda', [investe(2)]),
  p('pr-co3', 'Biblioteca', 'corvo', 4, { ev: 'guarda' }, [investe(1)], 'muda', [investe(1), compra(1)]),
  p('pr-co4', 'Observatório', 'corvo', 3, { ev: 'aventura' }, [compra(1)], 'unico', [guarda(2)]),
  p('pr-co5', 'Arquivo', 'corvo', 5, { ev: 'joga', tipo: 'predio' }, [investe(2)], 'muda', [investe(3)]),
  p('pr-sa1', 'Banco da Lagoa', 'sapo', 4, { ev: 'ativa', alvo: 'sapo' }, [investe(1)], 'muda', [investe(2)]),
  p('pr-sa2', 'Mercado Flutuante', 'sapo', 3, { ev: 'joga', especie: 'sapo' }, [ganha(2)], 'unico', [ganha(6)]),
  p('pr-sa3', "Moinho d'Água", 'sapo', 4, { ev: 'descarta' }, [investe(1)], 'muda', [ganha(1), investe(2)]),
  p('pr-sa4', 'Taverna', 'sapo', 3, { ev: 'joga', tipo: 'habitante' }, [ganha(1)], 'muda', [ganha(1), investe(1)]),
  p('pr-sa5', 'Alfândega', 'sapo', 5, { ev: 'joga', tipo: 'equip' }, [investe(2)], 'unico', [ganha(5)]),
  p('pr-ce1', 'Estufa', 'coelho', 4, { ev: 'ativa', alvo: 'coelho' }, [investe(1)], 'muda', [investe(2)]),
  p('pr-ce2', 'Viveiro', 'coelho', 3, { ev: 'joga', especie: 'coelho' }, [investe(1)], 'unico', [supr(2)]),
  p('pr-ce3', 'Posto de Trilha', 'coelho', 3, { ev: 'aventura' }, [ganha(1)], 'muda', [investe(1), ganha(1)]),
  p('pr-ce4', 'Oficina', 'coelho', 4, { ev: 'ativa', alvo: 'habitante' }, [investe(1)], 'muda', [investe(1), ganha(1)]),
  p('pr-ce5', 'Coreto', 'coelho', 5, { ev: 'joga', tipo: 'equip' }, [compra(1), investe(1)], 'unico', [{ t: 'ativa' }]),
];

export const CARTAS: Record<string, Carta> = Object.fromEntries([...APRENDIZES, ...HABITANTES, ...EQUIPS, ...PREDIOS].map((c) => [c.id, c]));

/** 75 cartas: 42 habitantes (2 de cada), 18 equipamentos (2 de cada) e 15 prédios. */
export const BARALHO: string[] = [...HABITANTES, ...HABITANTES, ...EQUIPS, ...EQUIPS, ...PREDIOS].map((c) => c.id);

/** Cartas iniciais: lado básico e lado melhorado. */
export const INICIAIS: Record<Especie, { nome: string; basico: Ef[]; melhorado: Ef[] }> = {
  corvo: { nome: 'Ninho', basico: [compra(1)], melhorado: [compra(2)] },
  sapo: { nome: 'Vitória-régia', basico: [ganha(2)], melhorado: [ganha(3)] },
  coelho: { nome: 'Toca', basico: [aventura(1)], melhorado: [aventura(2)] },
};

const s = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;
export function textoEf(e: Ef): string {
  switch (e.t) {
    case 'ganha': return `Ganhe ${s(e.n, 'moeda', 'moedas')}`;
    case 'compra': return `Compre ${s(e.n, 'carta', 'cartas')}`;
    case 'guarda': return `Guarde ${s(e.n, 'carta', 'cartas')} da mão`;
    case 'descarta': return `Descarte ${s(e.n, 'carta', 'cartas')}`;
    case 'aventura': return `Aventura ${e.n}${e.compraNoLugar ? ' (moedas do mapa viram cartas)' : ''}`;
    case 'investe': return `Invista até ${e.n}`;
    case 'considera': return `Espie ${e.n}: ${[e.compra && `compre ${e.compra}`, e.guarda && `guarde ${e.guarda}`, e.descarta && `descarte ${e.descarta}`].filter(Boolean).join(', ')}`;
    case 'suprimento': return `+${e.n} suprimento em habitante seu`;
    case 'ativa': return 'Ative um habitante seu';
    case 'paga': return `Pague ${s(e.n, 'moeda', 'moedas')}: ${textoEfs(e.entao)}`;
    case 'troca': return `Descarte ${s(e.n, 'carta', 'cartas')} da mão: ${textoEfs(e.entao)}`;
    case 'inicial': return `Ative ou melhore: ${INICIAIS[e.especie].nome}`;
    case 'escolha': return e.opcoes.map(textoEfs).join(' OU ');
    case 'resgate': return 'Pegue 2 do descarte: guarde 1 e jogue a outra de graça';
  }
}
export const textoEfs = (l: Ef[]) => l.map(textoEf).join('. ');

export function textoGatilho(g: Gatilho): string {
  switch (g.ev) {
    case 'joga': return `Ao jogar ${g.especie ? `carta de ${NOME_ESPECIE[g.especie]}` : g.tipo === 'predio' ? 'prédio' : g.tipo === 'equip' ? 'equipamento' : 'habitante'}`;
    case 'ativa': return `Ao ativar ${g.alvo === 'habitante' ? 'um habitante' : INICIAIS[g.alvo].nome}`;
    case 'aventura': return 'Ao se aventurar';
    case 'guarda': return 'Ao guardar carta';
    case 'descarta': return 'Ao descartar';
    case 'compra': return 'Ao comprar';
    case 'ganha': return 'Ao ganhar moedas';
  }
}
