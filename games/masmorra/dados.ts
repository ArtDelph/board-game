// Cartas, heróis e chefes. Fontes e supostos em docs/masmorra.md.

export type Simbolo = 'e' | 'f' | 's' | 'd' | 'p';
export const SIMBOLOS: Record<Simbolo, string> = { e: 'Espada', f: 'Flecha', s: 'Salto', d: 'Escudo', p: 'Pergaminho' };
export type Cor = 'vermelho' | 'amarelo' | 'verde' | 'azul' | 'roxo';
export const CORES: Cor[] = ['vermelho', 'amarelo', 'verde', 'azul', 'roxo'];
export type TipoPorta = 'monstro' | 'obstaculo' | 'pessoa';

export type Habilidade = 'parar' | 'monstro' | 'obstaculo' | 'pessoa' | 'dar4' | 'recuperar3' | 'todos1';
export const HABILIDADES: Record<Habilidade, string> = {
  parar: 'Para o relógio até alguém jogar uma carta.',
  monstro: 'Derrota um Monstro.',
  obstaculo: 'Derrota um Obstáculo.',
  pessoa: 'Derrota uma Pessoa.',
  dar4: 'Outro jogador compra 4 cartas.',
  recuperar3: 'Um jogador recupera 3 cartas do descarte.',
  todos1: 'Todos compram 1 carta.',
};
export interface Heroi { id: string; nome: string; cor: Cor; hab: Habilidade }
export const HEROIS: Heroi[] = [
  { id: 'barbaro', nome: 'Bárbaro', cor: 'vermelho', hab: 'monstro' },
  { id: 'gladiadora', nome: 'Gladiadora', cor: 'vermelho', hab: 'obstaculo' },
  { id: 'paladino', nome: 'Paladino', cor: 'amarelo', hab: 'recuperar3' },
  { id: 'valquiria', nome: 'Valquíria', cor: 'amarelo', hab: 'todos1' },
  { id: 'arqueiro', nome: 'Arqueiro', cor: 'verde', hab: 'pessoa' },
  { id: 'cacadora', nome: 'Caçadora', cor: 'verde', hab: 'dar4' },
  { id: 'mago', nome: 'Mago', cor: 'azul', hab: 'parar' },
  { id: 'feiticeira', nome: 'Feiticeira', cor: 'azul', hab: 'monstro' },
  { id: 'ladino', nome: 'Ladino', cor: 'roxo', hab: 'obstaculo' },
  { id: 'ninja', nome: 'Ninja', cor: 'roxo', hab: 'pessoa' },
];
export const heroi = (id: string | null | undefined) => HEROIS.find((h) => h.id === id);

/** Quem a carta de ação precisa apontar: um jogador, outro jogador ou dois (pode ser você). */
export type Alvo = 'um' | 'outro' | 'dois';
export const ACOES: Record<string, { nome: string; texto: string; alvo?: Alvo; derrota?: TipoPorta }> = {
  'bola-de-fogo': { nome: 'Bola de Fogo', texto: 'Derrota um Monstro.', derrota: 'monstro' },
  'salto-estrondoso': { nome: 'Salto Estrondoso', texto: 'Derrota um Obstáculo.', derrota: 'obstaculo' },
  'golpe-traicoeiro': { nome: 'Golpe Traiçoeiro', texto: 'Derrota uma Pessoa.', derrota: 'pessoa' },
  'tiro-certeiro': { nome: 'Tiro Certeiro', texto: 'Derrota uma Pessoa.', derrota: 'pessoa' },
  bomba: { nome: 'Bomba Mágica', texto: 'Vale um símbolo de cada.' },
  curinga: { nome: 'Curinga', texto: 'Vale um símbolo à sua escolha.' },
  cancelar: { nome: 'Cancelar', texto: 'Impede um Evento antes que aconteça.' },
  granada: { nome: 'Granada Sagrada', texto: 'Derrota qualquer carta, até o Chefe.' },
  'escudo-divino': { nome: 'Escudo Divino', texto: 'Para o relógio e todos compram 1.' },
  cura: { nome: 'Cura', texto: 'Um jogador devolve o descarte ao monte.', alvo: 'um' },
  pocao: { nome: 'Poção', texto: 'Todos recuperam 3 cartas do descarte.' },
  furia: { nome: 'Fúria', texto: 'Dois jogadores compram 3 cartas.', alvo: 'dois' },
  doar: { nome: 'Doar', texto: 'Dê sua mão a outro e compre uma nova.', alvo: 'outro' },
  roubar: { nome: 'Roubar', texto: 'Pegue a mão de outro jogador.', alvo: 'outro' },
  ervas: { nome: 'Ervas', texto: 'Um jogador recupera 4 cartas do descarte.', alvo: 'um' },
};
/** Recurso = só letras de símbolos ("e", "ee", "ef"); o resto é ação. */
export const ehRecurso = (k: string) => /^[efsdp]{1,2}$/.test(k);

/** 40 cartas por cor: tipo -> quantidade. */
export const BARALHOS: Record<Cor, Record<string, number>> = {
  vermelho: { d: 7, e: 5, f: 5, s: 6, p: 3, ed: 3, ef: 3, es: 2, ep: 2, furia: 2, 'salto-estrondoso': 2 },
  amarelo: { d: 12, e: 6, f: 4, s: 4, p: 5, dd: 2, 'escudo-divino': 2, granada: 1, cura: 1, pocao: 1, 'golpe-traicoeiro': 2 },
  verde: { f: 16, e: 5, d: 4, s: 5, p: 3, curinga: 3, 'tiro-certeiro': 2, ervas: 2 },
  azul: { p: 12, e: 3, d: 4, f: 4, s: 4, pp: 2, 'bola-de-fogo': 6, bomba: 3, cancelar: 2 },
  roxo: { s: 13, e: 5, f: 4, d: 3, p: 3, ss: 2, 'golpe-traicoeiro': 3, 'salto-estrondoso': 3, doar: 2, roubar: 2 },
};

export interface Porta { nome: string; tipo: TipoPorta; simbolos: string }
export const PORTAS: Record<string, Porta> = {
  gosma: { nome: 'Gosma Grudenta', tipo: 'monstro', simbolos: 'ep' },
  morcego: { nome: 'Morcego Insone', tipo: 'monstro', simbolos: 'ff' },
  esqueleto: { nome: 'Esqueleto Desmontável', tipo: 'monstro', simbolos: 'eed' },
  aranha: { nome: 'Aranha de Oito Sapatos', tipo: 'monstro', simbolos: 'ffs' },
  mimico: { nome: 'Baú Mordedor', tipo: 'monstro', simbolos: 'edp' },
  lobisomem: { nome: 'Lobisomem Sem Tosa', tipo: 'monstro', simbolos: 'eefs' },
  golem: { nome: 'Golem de Tijolo', tipo: 'monstro', simbolos: 'ddee' },
  olho: { nome: 'Olho Fofoqueiro', tipo: 'monstro', simbolos: 'ffp' },
  espinhos: { nome: 'Chão de Espinhos', tipo: 'obstaculo', simbolos: 'ss' },
  'pedra-rolante': { nome: 'Pedra Rolante', tipo: 'obstaculo', simbolos: 'ssd' },
  'ponte-podre': { nome: 'Ponte Podre', tipo: 'obstaculo', simbolos: 'sf' },
  'porta-trancada': { nome: 'Porta Emperrada', tipo: 'obstaculo', simbolos: 'ep' },
  lava: { nome: 'Rio de Lava', tipo: 'obstaculo', simbolos: 'sssd' },
  teia: { nome: 'Teia Gigante', tipo: 'obstaculo', simbolos: 'eep' },
  fosso: { nome: 'Fosso Sem Fundo', tipo: 'obstaculo', simbolos: 'sss' },
  nevoa: { nome: 'Névoa Confusa', tipo: 'obstaculo', simbolos: 'ppd' },
  guarda: { nome: 'Guarda Dorminhoco', tipo: 'pessoa', simbolos: 'ed' },
  bruxa: { nome: 'Bruxa Rabugenta', tipo: 'pessoa', simbolos: 'ppf' },
  cultista: { nome: 'Cultista Empolgado', tipo: 'pessoa', simbolos: 'dp' },
  mercenario: { nome: 'Mercenário Caro', tipo: 'pessoa', simbolos: 'eed' },
  bardo: { nome: 'Bardo Desafinado', tipo: 'pessoa', simbolos: 'dd' },
  cobrador: { nome: 'Cobrador Insistente', tipo: 'pessoa', simbolos: 'sfd' },
  necromante: { nome: 'Necromante Estagiário', tipo: 'pessoa', simbolos: 'pppe' },
  cozinheiro: { nome: 'Cozinheiro Furioso', tipo: 'pessoa', simbolos: 'efs' },
};
/** 40 cartas de porta: as 24 e mais uma cópia das 16 primeiras de cada sorteio fixo. */
export const BARALHO_PORTAS: string[] = [...Object.keys(PORTAS), ...Object.keys(PORTAS).filter((_, i) => i % 3 !== 2)];

export const MINIS: Record<string, { nome: string; simbolos: string }> = {
  minotauro: { nome: 'Minotauro Perdido', simbolos: 'eeddss' },
  hidra: { nome: 'Hidra Indecisa', simbolos: 'eeffpps' },
  ogro: { nome: 'Ogro de Ressaca', simbolos: 'eeeddd' },
  'cavaleiro-negro': { nome: 'Cavaleiro de Preto', simbolos: 'eeddffs' },
};
export const EVENTOS: Record<string, { nome: string; texto: string }> = {
  doenca: { nome: 'Doença Súbita', texto: 'Todos descartam a mão.' },
  desabamento: { nome: 'Desabamento', texto: 'Cada um descarta 3 cartas.' },
  ladroes: { nome: 'Ladrõezinhos', texto: 'Cada um descarta 1 carta.' },
  maldicao: { nome: 'Maldição da Ganância', texto: 'Quem tem mais cartas descarta a mão.' },
};
export const DESAFIOS: string[] = [...Object.keys(MINIS), ...Object.keys(EVENTOS), 'doenca', 'desabamento'];

export const CHEFES = [
  { nome: 'Bebê Brutamontes', portas: 20, simbolos: 'eeeddss' },
  { nome: 'Dona Morte de Pantufas', portas: 25, simbolos: 'eefffppd' },
  { nome: 'Rainha das Medusas Míope', portas: 30, simbolos: 'eefffddppss' },
  { nome: 'Um Baita Dragão', portas: 35, simbolos: 'eeeefffdddsss' },
  { nome: 'O Dono da Masmorra', portas: 40, simbolos: 'eeefffsssdddppp' },
];
export const TAMANHO_MAO: Record<number, number> = { 2: 5, 3: 4, 4: 3, 5: 3 };
