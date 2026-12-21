// Catalogo OFICIAL do Unstable Unicorns (nomes e textos em ingles, fieis as cartas).
// Dados: catalogo/catalogo.json (id, nome, tipo, pacote, texto, qtd). Efeitos: tabela EFEITOS abaixo (chave = id do catalogo).
// Regras gerais: docs/manuais/estabulo-selvagem.md (§n), que espelha o oficial. Ambiguidades: docs/duvidas.md (Unstable Oficial).
import catalogo from './catalogo/catalogo.json';

/** Tipos internos: bebe=Baby, basico=Basic, magico=Magical, magia=Magic, upgrade, downgrade, instant (Neigh/Super Neigh/Instant). */
export type Tipo = 'bebe' | 'basico' | 'magico' | 'magia' | 'upgrade' | 'downgrade' | 'instant';
/** Que cartas uma acao aceita. 'criatura' = Unicorn (Baby/Basic/Magical); 'upgdown' = Upgrade ou Downgrade. */
export type Filtro = 'ultimate' | 'magico' | 'carta' | 'criatura' | 'basico' | 'bebe' | 'magia' | 'instant' | 'upgrade' | 'downgrade' | 'upgdown' | 'neigh'
  | 'permanente'; // carta que pode ficar num estabulo (Unicorn/Upgrade/Downgrade)

/** Motivo de uma carta sair do estabulo (game.ts). */
export type Motivo = 'sacrificar' | 'destruir' | 'devolver' | 'roubar' | 'mover' | 'baralho';

/** Ramo de "A. OR B." (Adventures): rotulo = texto do botao. */
export interface Ramo { rotulo: string; acoes: Acao[]; entao?: boolean }

export type Acao =
  | { f: 'confirmar' } // "may" (§6.6): pergunta antes do resto do efeito
  | { f: 'ou'; ramos: Ramo[]; pode?: boolean } // "A. OR B."; pode = "you may" (pode pular)
  | { f: 'comprar'; n: number; cada?: boolean; outros?: boolean } // cada = "each player may DRAW" (cada um confirma); outros = sem voce
  | { f: 'descartar'; n: number; quem?: 'eu' | 'alvo' | 'cada' | 'outros'; filtro?: Filtro }
  | { f: 'descartarMao' } // "DISCARD your hand"
  | { f: 'recuperarEsta' } // "Return this card to your hand" (do descarte, apos sair)
  | { f: 'clandestino'; depois?: boolean } // Stowaway: compra, revela; Unicorn/Upgrade/Downgrade entra no estabulo; depois = Rainbow Bridge (entrou -> compra mais 1)
  | { f: 'verMaos' } // Silver Tongue: outros revelam a mao para voce
  | { f: 'darCarta' } // Silver Tongue: cada outro jogador te da 1 carta (quem da escolhe)
  | { f: 'semCompra' } // Royal Hooves: no lugar da fase de compra
  | { f: 'mochila' } // interno: Extremely Small Backpack vai para outro estabulo
  | { f: 'escolherJogador'; outro?: boolean } // §6.9
  | { f: 'declararAlvo'; outro?: boolean; destino: string } // interno: Opcao 1 do livreto (declarar o jogador alvo ANTES do Neigh)
  | { f: 'destruir'; filtro: Filtro; de?: 'alvo'; cada?: boolean; extra?: boolean } // §6.3; extra = 2a destruicao do Epic Level Unicorn (nao dispara de novo)
  | { f: 'sacrificar'; filtro: Filtro; quem?: 'eu' | 'cada'; todos?: boolean; outra?: boolean } // §6.3; outra = nao pode ser a propria carta de origem (custo dos Ultimates)
  | { f: 'sacrificarOuDestruir'; filtro: Filtro; estrito?: boolean; de?: 'alvo' } // estrito (2a ed.): so Downgrade seu (sacrifica) ou Upgrade alheio (destroi)
  | { f: 'sacrificarEsta' }
  | { f: 'roubar'; filtro: Filtro; vinculo?: 'sair' | 'fim'; de?: 'alvo' } // §6.4; vinculo = devolve depois (Seductive, Lasso); de alvo = so do jogador escolhido
  | { f: 'moverEsta' } // Charming Bardicorn: move esta carta para outro estabulo (define o alvo)
  | { f: 'olharTopo'; n: number; mao?: number; dar?: boolean; volta?: boolean } // olha n do topo; mao = quantas pegar (resto descartado; dar = resto vai a outro jogador); sem mao = devolve na ordem escolhida; volta = o resto volta ao topo em ordem escolhida (Unicorn Oracle)
  | { f: 'feitico' } // Warlock Unicorn: SACRIFICE any number, then DESTROY the same number
  | { f: 'bray' } // Prismatic Bray: DISCARD up to 2, escolhe esse numero de jogadores, cada um SACRIFICA um Unicorn
  | { f: 'raio' } // Chain Lightning: o jogador atingido pode repetir em outro jogador
  | { f: 'critico'; carta: string } // Critical Hit: a Magic volta para a mao e e jogada de novo
  | { f: 'devolver'; filtro: Filtro; de: 'qualquer' | 'cada' | 'alvo'; outros?: boolean } // §6.5
  | { f: 'buscar'; de: 'baralho' | 'descarte'; filtro: Filtro; para: 'mao' | 'estabulo' | 'jogar'; topo?: number; nome?: string; exato?: boolean; noAlvo?: boolean; nomeado?: boolean } // §6.11/§6.12; jogar = Dragon Kiss; exato = nome igual (Apocalypse); noAlvo = entra no estabulo do jogador alvo (Foreboding Doom); nomeado = tipo nomeado (Nightmare Pact)
  // ---------- Rainbow Apocalypse ----------
  | { f: 'cadaJogador'; acoes: Acao[]; entao?: boolean } // "each player must X(, then Y)": um grupo por jogador, na ordem
  | { f: 'exigir'; filtro: Filtro; n: number } // falha se o dono nao tem n cartas sacrificaveis (Unicorns of the Apocalypse)
  | { f: 'passarCarta' } // The Magical Pugicorn: cada um escolhe 1 da mao e passa para a esquerda (simultaneo)
  | { f: 'jogadores'; outro?: boolean; efeito: 'princesa' | 'guerra' | 'marionete'; max?: number } // "choose any number of players" (Princess / War); marionete = ate 2 outros descartam (Puppetmaster)
  | { f: 'fofo' } // A Cute Attack: ate 3 Unicorns do alvo ao descarte sem efeitos; o mesmo numero de Babies entra
  // ---------- Christmas ----------
  | { f: 'noMaximo'; n: number } // Helper Elficorn: falha se o dono tem mais de n Unicorn cards no estabulo
  | { f: 'renovar' } // Nog Wild: DISCARD quantas quiser, depois DRAW o mesmo numero
  | { f: 'soneca' } // Unicorn Nap: o alvo pula o proximo turno
  | { f: 'semAcao' } // Special Delivery: pula a fase de Acao
  | { f: 'embaralhar'; de: 'estabulo' | 'mao'; filtro: Filtro } // "shuffle a card from your ... into the deck" (Dragon Skies/Misfortune)
  | { f: 'baixarDaMao'; filtro: Filtro }
  | { f: 'trocarMaos' }
  | { f: 'puxar'; ver?: boolean } // carta da mao do alvo (ver = escolhe olhando)
  | { f: 'bebe' } // Baby do Bercario para o proprio estabulo
  | { f: 'embaralharDescarte' }
  | { f: 'sacudir' } // mao + descarte no baralho, compra 5
  | { f: 'turnoExtra' }
  | { f: 'acaoExtra' }
  | { f: 'encerrarTurno' }
  | { f: 'irParaFim' } // Zombie Unicorn: pula direto para a fase de Fim do turno
  | { f: 'passarEsquerda' } // Puppicorn: vai para o estabulo do jogador a esquerda
  | { f: 'compartilhar' } // Sharing is Caring: 1 Unicorn de cada estabulo, embaralha e redistribui
  | { f: 'mover'; filtro: Filtro; meu?: boolean } // meu = so do proprio estabulo (Pillaging Pirate)
  | { f: 'trocarCriatura' } // Unicorn Swap
  | { f: 'encolher' } // Unicorn Shrinkray
  | { f: 'cavaleiro'; vitima: string; bk: string; por?: string } // interno: Black Knight (§6.10); por = quem destroi (Wall of Horns)
  | { f: 'fenix'; vitima: string; motivo: 'sacrificar' | 'destruir'; n?: number; troca?: 'upgdown' } // interno: Phoenix (n=1) / Survival Kit (n=2) / Archangel / Rad Scientist; troca = sacrifica Upgrade/Downgrade no lugar (Conniving Artistry, Unicorn Bribe)
  // ---------- Chaos & Control ----------
  | { f: 'nomear' } // Nightmare Pact: nomeia um tipo de carta
  | { f: 'anular'; grupo: number } // interno: Hypnocorn cancela o efeito (grupo) que ia disparar
  | { f: 'traicao'; vitima: string; de: string } // interno: Unicorn of Betrayal (quem ia destruir pode ROUBAR)
  | { f: 'redirecionar'; por: string } // interno: Redirect escolhe o novo alvo da destruicao
  | { f: 'destinar'; carta: string; jogador: string } // interno: Destabilize escolhe o estabulo da Upgrade/Downgrade (jogador = quem a jogou)
  | { f: 'sombra'; vitima: string; motivo: Motivo; quem: string; destino?: string; por?: string } // interno: Shadow Unicorn
  | { f: 'sombraFim'; vitima: string; n: number } // interno: depois dos descartes do Shadow Unicorn
  | { f: 'jogarCarta'; carta: string } // interno: Absorb and Reflect / Frankencorn jogam a carta capturada
  | { f: 'pequeno' } // interno: Tiny Stable (sacrifica ate ficar com 5 Unicorns)
  | { f: 'interromper'; tipo: 'roubar' | 'morte'; vitima: string; de: string; motivo: 'roubar' | 'sacrificar' | 'destruir'; destino?: string; por?: string }; // interno: janela de Fishing Rod/Unicorn Net

/** entrar/inicio/fim/sair: cartas no estabulo (§5.3, §4); jogar: Magic (§5.4). sair = sacrificada/destruida. */
/** deixar = sai do estabulo por qualquer motivo ("If this card leaves your Stable", Dragon Unicorn). */
/** destruida = "If this card is destroyed" (Berserkercorn); neigh = Neigh que resolveu, executado pelo jogador cuja carta parou. */
/** neighEu = Neigh que resolveu, executado por quem jogou o Neigh (Neigh, Thank You). */
export type Gatilho = 'entrar' | 'inicio' | 'fim' | 'sair' | 'jogar' | 'deixar' | 'destruida' | 'neigh' | 'neighEu';
/** entao: "if you do"/"then" (§6.7) -- se um passo falhar, o resto do efeito nao acontece. */
export interface Efeito { quando: Gatilho; opcional?: boolean; entao?: boolean; acoes: Acao[] }

/** Efeitos continuos (lidos por game.ts, §6.10). */
export type Passivo =
  | 'valeDois' // conta como 2 Unicorns
  | 'semInstant' // dono nao joga Instant
  | 'semNeigh' // 2a ed.: dono nao joga cartas Neigh (Ginormous, Slowdown)
  | 'cegoTotal' // 2a ed. Blinding Light: Unicorns do dono sao Basics sem efeitos (nem passivos)
  | 'protegido' // cartas que o dono joga nao podem ser Neigh'd (§7.5)
  | 'aura' // Unicorns do dono nao podem ser destruidos
  | 'indestrutivel' | 'antiMagia'
  | 'semDestruirMagia' // nao pode ser destruida por Magic (Magical Kittencorn)
  | 'intocavel' | 'errante'
  | 'maoAberta'
  | 'semUpgrade' // dono nao joga Upgrade
  | 'cego' // efeitos dos Unicorns do dono nao ativam (§6.1)
  | 'rainha' // Basic Unicorns nao entram nos outros estabulos
  | 'rainhaJogar' // outros jogadores nao podem JOGAR Basic Unicorns (Queen Bee)
  | 'arame' // Unicorn entra/sai do estabulo: dono descarta 1
  | 'voltaMao' // se sacrificada/destruida, volta a mao
  | 'fenix' // se sacrificada/destruida e o dono tiver carta na mao, fica no estabulo
  | 'fenixDescarta' // se fosse sacrificada/destruida, o dono pode DESCARTAR 1 no lugar (Unicorn Phoenix)
  | 'cavaleiro' // pode ser sacrificada no lugar de outro Unicorn destruido
  | 'precisaBasico' // so entra em estabulo com Basic Unicorn
  | 'duasAcoes'
  | 'irrevogavel' // Instant que nao pode ser respondida (Super Neigh, §7.4)
  | 'limite2' | 'limite3' | 'limiteMais2' | 'limiteMais3' // limite de mao (§4.4)
  | 'semBasico'
  | 'panda' // Pandamonium: Unicorns do dono viram Pandas (nao contam e nao sao afetados por cartas de Unicorn)
  | 'estabuloPequeno' // Tiny Stable: no maximo 5 Unicorns no estabulo do dono
  | 'bencao' // Dragon's Blessing: Downgrades no estabulo do dono nao tem efeito
  | 'antiDragao' // Dragon Slayer: Unicorns do dono imunes a cartas com "Dragon" no nome
  | 'protecaoDragao' // Dragon Protection: Unicorns do dono imunes a efeitos disparados de cartas de outros jogadores
  | 'kit' // Unicorn Survival Kit: Unicorn do dono sacrificado/destruido -> pode DESCARTAR 2 no lugar
  | 'semInicio' // Broken Sundial: dono pula a fase de Inicio de Turno
  | 'mochila' // Extremely Small Backpack: a cada compra, descarta 1; mao vazia -> vai a outro estabulo
  | 'manchaNegra' // The Black Spot: nao vence com Basic Unicorn no estabulo
  | 'aoMar' // Unicorn Overboard: Unicorn do dono sacrificado/destruido -> DESCARTA 1
  | 'semRoubo' // Paladin Unicorn: dono nao ROUBA cartas de outros estabulos
  | 'sanidade' // Medieval Sanitation: efeitos disparados dos Unicorns do dono nao ativam
  | 'paz' // Divine Peace: efeitos das cartas do dono nao DESTROEM
  | 'hex' // Hex: dono pula a compra; mao vazia -> vai a outro estabulo
  | 'critico' // Critical Hit: ao jogar Magic, pode sacrificar e jogar a Magic de novo
  | 'muralha' // Wall of Horns: quem destruir um Unicorn do dono -> dono pode puxar 1 da mao dele
  | 'interRoubo' // Fishing Rod: Instant jogada quando outro jogador tenta ROUBAR (janela de evento)
  | 'interMorte' // Unicorn Net: Instant jogada quando alguem tenta SACRIFICAR/DESTRUIR (janela de evento)
  | 'interInicio' // Flare Gun: Instant jogada no inicio do turno de outro jogador (janela de evento)
  | 'semDestruirGatilho' // The Tiniest Unicorn: nao pode ser destruida por efeitos disparados (nao-Magic)
  | 'cupcakes' // Cupcakes for Everyone: Upgrades do dono afetam o estabulo de cada jogador
  | 'boneco' // Friendly Snowmancorn: se o dono ROUBAR ou DESTRUIR outra carta, sacrifica esta
  | 'quebraNozes' // Nutcrackercorn: Babies do dono nao podem ser sacrificados, destruidos nem roubados
  | 'carolero' // Unicorn Caroler: quem der Neigh numa carta do dono da 1 carta da mao para ele
  | 'inverno' // Winter Wondercorn: Upgrade entra no estabulo do dono -> DRAW 1
  | 'gengibre' // Gingerbread Stable: Unicorn entra no estabulo do dono -> pode DRAW 1
  | 'sueter' // Ugly Holiday Sweater: Unicorns do dono nao podem ser roubados
  | 'humbug' // Humbug: Magical Unicorns nao entram no estabulo do dono
  | 'travessa' // Naughty List: cada vez que o dono ROUBA ou DESTROI, DESCARTA 1
  | 'bolo' // Uneaten Fruitcake: dono nao vence
  // ---------- Chaos & Control (Instants de resposta e Ultimates) ----------
  | 'respAbsorver' // Absorb and Reflect: Instant em resposta a uma Magic de outro jogador
  | 'respTopo' // Unwind and Rewind: Instant em resposta a uma carta de outro jogador (vai ao topo do baralho)
  | 'respDestino' // Destabilize: Instant em resposta a Upgrade/Downgrade de outro jogador
  | 'respImitar' // Imitation: Instant em resposta a Unicorn de outro jogador
  | 'respCrono' // Chronocorn: pode ser jogado como Instant
  | 'respFrank' // Frankencorn (no estabulo): pode ser sacrificado em resposta a uma carta de outro jogador
  | 'interDestruir' // Redirect: Instant de evento (efeito que DESTRUIRIA um Unicorn)
  | 'interSacrificio' // Intervention: Instant de evento (outro jogador tenta SACRIFICAR)
  | 'interColete' // Bulletproof Vest: Instant de evento (outro jogador tenta DESTRUIR carta do seu estabulo)
  | 'semNeighOutros' // Elusive Oceloticorn: nenhum outro jogador joga Neigh
  | 'semNeighEsta' // Elusive Oceloticorn: esta carta nao leva Neigh
  | 'pedagio' // Toll Booth: ao jogar Unicorn da mao, DESCARTA 1
  | 'imposto' // Unicorn Tax: ao COMPRAR, DESCARTA 1
  | 'anjo' // Archangel Unicorn: carta do estabulo sacrificada/destruida -> pode DESCARTAR 1 no lugar
  | 'cientista' // Rad Scientist: carta destruida -> pode DESCARTAR 2 no lugar
  | 'artista' // Conniving Artistry: Unicorn destruido -> pode SACRIFICAR Upgrade/Downgrade no lugar
  | 'suborno' // Unicorn Bribe: Unicorn sacrificado -> pode SACRIFICAR Upgrade/Downgrade no lugar
  | 'traicao' // Unicorn of Betrayal: se destruido por carta de outro, ele pode ROUBAR
  | 'epico' // Epic Level Unicorn: cada DESTROY seu -> pode DESTRUIR uma 2a carta
  | 'profecia' // Foreboding Doom: Upgrade jogada no proprio estabulo -> DESCARTA 1 e busca Downgrade para ele
  | 'gloria' // Unicorn of Glory: Downgrade jogada por outro no seu estabulo -> busca Upgrade
  | 'sombra' // Shadow Unicorn: Unicorn de outro sacrificado/devolvido -> DESCARTA ate 2
  | 'hipno' // Hypnocorn: efeito de Unicorn de outro jogador -> DESCARTA 1 para impedir
  | 'marionete'; // Puppetmaster: cada DISCARD seu -> ate 2 outros tambem descartam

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

export type Edicao = '1' | '2';
/** Carta vale na edicao do Base escolhida (setupData.edicao; padrao 2). */
export const naEdicao = (d: { ed?: Edicao }, e: Edicao = '2') => !d.ed || d.ed === e;
/** Valida setupData.edicao (Lobby e setup). */
export function validarEdicao(x: unknown): Edicao {
  if (x === undefined || x === null) return '2';
  if (x !== '1' && x !== '2') throw new Error('edicao deve ser 1 ou 2');
  return x;
}

export interface CartaDef {
  /** id do catalogo (unico) */
  id: string;
  nome: string;
  tipo: Tipo;
  qtd: number;
  /** texto oficial (ingles) */
  texto: string;
  pacote: Pacote;
  /** edicao do livreto do Base: so entra na sala dessa edicao (sem ed = as duas) */
  ed?: Edicao;
  arquivo?: string;
  efeitos?: Efeito[];
  passivos?: Passivo[];
  /** false = carta sem efeito implementado (fica fora do baralho no setup) */
  implementada: boolean;
  /** Ultimate Unicorn (catalogo tipo 'outro', Chaos & Control): conta como Unicorn (tipo magico), com custo ao entrar */
  ultimate?: boolean;
}

/** ed2 = variante da 2a edicao do Base (texto novo; efeitos/passivos substituem os da 1a se informados). Vira a carta `id~2` (ed '2'); a original fica ed '1'. */
type Extra = { efeitos?: Efeito[]; passivos?: Passivo[]; ed2?: { texto: string; efeitos?: Efeito[]; passivos?: Passivo[] } };
const ent = (acoes: Acao[], opcional = false, entao = false): Efeito => ({ quando: 'entrar', acoes, opcional, entao });
const ini = (acoes: Acao[], opcional = true, entao = false): Efeito => ({ quando: 'inicio', acoes, opcional, entao });
const jog = (acoes: Acao[], entao = false): Efeito => ({ quando: 'jogar', acoes, entao });
const VOLTA: Passivo[] = ['voltaMao']; // "If this card is sacrificed or destroyed, return it to your hand."

/** Pacote Dragons (textos oficiais por id em catalogo.json). Basic e Baby Dragoncorn nao precisam de entrada: Babies ja
 *  voltam ao Bercario ao sair (§5.1), que e o texto do Baby Dragoncorn. "Dragon" no nome = substring (docs/duvidas.md). */
const DRAGONS: Record<string, Extra> = {
  'UU-Drag-011-03': { passivos: ['bencao'] }, // Dragon's Blessing
  'UU-Drag-007-02': { efeitos: [jog([{ f: 'destruir', filtro: 'criatura' }])] }, // Dragon's Breath
  'UU-Drag-012-02': { efeitos: [ini([{ f: 'descartar', n: 1 }], false)] }, // Dragon's Curse
  'UU-Drag-008-03': { efeitos: [jog([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }])] }, // Dragon's Fire
  'UU-Drag-003-03': { passivos: ['antiDragao'] }, // Dragon Slayer Unicorn
  'UU-Drag-004-03': { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'carta', para: 'mao', nome: 'Dragon' }], true)] }, // Dragon Tamer
  'UU-Drag-005-03': { efeitos: [ent([{ f: 'mover', filtro: 'upgdown' }], true)] }, // Dragon Rider
  'UU-Drag-006-03': { efeitos: [{ quando: 'deixar', opcional: true, acoes: [{ f: 'destruir', filtro: 'criatura' }] }] }, // Dragon Unicorn
  'UU-Drag-009-02': { efeitos: [jog([{ f: 'sacrificar', filtro: 'upgdown', quem: 'cada', todos: true }])] }, // Dragon-Scorched Stables
  'UU-Drag-010-03': { efeitos: [jog([{ f: 'buscar', de: 'baralho', filtro: 'magia', para: 'jogar' }])] }, // Dragon Kiss
  'UU-Drag-013-03': { efeitos: [ini([{ f: 'embaralhar', de: 'estabulo', filtro: 'criatura' }, { f: 'comprar', n: 1 }], false, true)] }, // Dragon Skies
  'UU-Drag-014-03': {}, // Neigh, Foul Beast = Neigh (§7.2)
  'UU-Drag-015-03': { efeitos: [ent([{ f: 'descartar', n: 1, quem: 'cada' }])] }, // Angry Dragoncorn
  'UU-Drag-017-03': { passivos: ['protecaoDragao'] }, // Dragon Protection
  'UU-Drag-018-03': { efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao', nome: 'Dragon' }], true)] }, // Dragon Summoner
  'UU-Drag-019-03': { efeitos: [ent([{ f: 'comprar', n: 1 }])] }, // Dragon Turtle
  'UU-Drag-020-03': { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'turnoExtra' }], true, true)] }, // Dragon's Fortune
  'UU-Drag-021': { efeitos: [ini([{ f: 'embaralhar', de: 'mao', filtro: 'carta' }], false)] }, // Dragon's Misfortune
  'UU-Drag-022-03': { efeitos: [ent([{ f: 'comprar', n: 1, cada: true }])] }, // Friendly Dragoncorn: each player MAY draw
  'UU-Drag-024-03': { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'magia', para: 'mao' }], true)] }, // Mage Unicorn
  'UU-Drag-025-03': { passivos: VOLTA, efeitos: [ent([{ f: 'sacrificar', filtro: 'carta', quem: 'cada' }])] }, // Scaled Flying Unicorn
};

const sai = (acoes: Acao[], opcional = false): Efeito => ({ quando: 'sair', acoes, opcional });
const ou = (pode: boolean, ...ramos: Ramo[]): Acao => ({ f: 'ou', pode, ramos });

/** Pacote Adventures (textos oficiais por id em catalogo.json; interpretacoes em docs/duvidas.md 18+). Baby e Basic nao
 *  precisam de entrada (Baby ja volta ao Bercario ao sair/voltar a mao, §5.1). Fishing Rod, Flare Gun e Unicorn Net
 *  interrompem eventos (roubo/sacrificio/destruicao/inicio de turno): janela de evento em game.ts (docs/duvidas.md 20, 37+). */
const ADVENTURES: Record<string, Extra> = {
  'UU-Adv-035': { passivos: ['interRoubo'] }, // Fishing Rod: "when another player tries to STEAL a card ... into your Stable instead"
  'UU-Adv-036': { passivos: ['interInicio'] }, // Flare Gun: "beginning of another player's turn ... skip Beginning of Turn and Draw"
  'UU-Adv-038': { passivos: ['interMorte'] }, // Unicorn Net: "any player tries to SACRIFICE or DESTROY a card. Add that card to your hand"
  'UU-Adv-009': { efeitos: [sai([ou(true, // Bungee Jumping: sacrificed/destroyed -> may SACRIFICE a Downgrade OR return to hand
    { rotulo: 'SACRIFICAR um Downgrade', acoes: [{ f: 'sacrificar', filtro: 'downgrade' }] },
    { rotulo: 'Voltar esta carta para a mão', acoes: [{ f: 'recuperarEsta' }] })])] },
  'UU-Adv-010': { efeitos: [ent([ou(true, // Cutthroat Captain: STEAL a Baby OR Basic do descarte para o estabulo
    { rotulo: 'ROUBAR um Baby Unicorn', acoes: [{ f: 'roubar', filtro: 'bebe' }] },
    { rotulo: 'Basic Unicorn do descarte para o estábulo', acoes: [{ f: 'buscar', de: 'descarte', filtro: 'basico', para: 'estabulo' }] })])] },
  'UU-Adv-011': { passivos: ['semBasico'], efeitos: [ini([{ f: 'comprar', n: 1 }])] }, // Extreme Adventurer
  'UU-Adv-012': { efeitos: [sai([{ f: 'buscar', de: 'descarte', filtro: 'instant', para: 'mao' }], true)] }, // Fearless
  'UU-Adv-013': { efeitos: [sai([ou(true, // First Mer-Mate
    { rotulo: 'COMPRAR 2 cartas', acoes: [{ f: 'comprar', n: 2 }] },
    { rotulo: 'Basic Unicorn da mão para o estábulo', acoes: [{ f: 'baixarDaMao', filtro: 'basico' }] })])] },
  'UU-Adv-014': { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar', ver: true }], true)] }, // Fisherman
  'UU-Adv-015': { efeitos: [ent([ou(true, // Hornswoggler
    { rotulo: 'DESCARTAR a mão e COMPRAR 3', acoes: [{ f: 'descartarMao' }, { f: 'comprar', n: 3 }], entao: true },
    { rotulo: 'Trocar de mão com outro jogador', acoes: [{ f: 'escolherJogador', outro: true }, { f: 'trocarMaos' }] })])] },
  'UU-Adv-016': { efeitos: [ent([ou(true, // Pillaging Pirate
    { rotulo: 'ROUBAR um Upgrade', acoes: [{ f: 'roubar', filtro: 'upgrade' }] },
    { rotulo: 'Mover um Downgrade seu para outro estábulo', acoes: [{ f: 'mover', filtro: 'downgrade', meu: true }] })])] },
  'UU-Adv-017': { efeitos: [ent([ou(true, // Salty Seadogicorn
    { rotulo: 'Cada outro jogador DESCARTA 1', acoes: [{ f: 'descartar', n: 1, quem: 'outros' }] },
    { rotulo: 'COMPRAR 1 carta', acoes: [{ f: 'comprar', n: 1 }] })])] },
  'UU-Adv-018': { efeitos: [ent([{ f: 'clandestino' }], true)] }, // Stowaway
  'UU-Adv-019': { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'escolherJogador', outro: true }, { f: 'puxar' }], true, true)] }, // Vagabond
  'UU-Adv-020': { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'sacrificar', filtro: 'downgrade' }], true, true)] }, // Survivalist
  'UU-Adv-021': { efeitos: [jog([ou(false, // Glowing Horn
    { rotulo: 'SACRIFICAR e depois DESTRUIR uma carta', acoes: [{ f: 'sacrificar', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }], entao: true },
    { rotulo: 'Carta do descarte para o estábulo', acoes: [{ f: 'buscar', de: 'descarte', filtro: 'permanente', para: 'estabulo' }] })])] },
  'UU-Adv-022': { efeitos: [jog([ou(false, // Metal Detector
    { rotulo: 'COMPRAR 3 e DESCARTAR 1', acoes: [{ f: 'comprar', n: 3 }, { f: 'descartar', n: 1 }] },
    { rotulo: 'Carta do descarte para a mão', acoes: [{ f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao' }] })])] },
  'UU-Adv-023': { efeitos: [jog([ou(false, // Mysterious Compass
    { rotulo: 'DESCARTAR 3 e jogar outro turno', acoes: [{ f: 'descartar', n: 3 }, { f: 'turnoExtra' }], entao: true },
    { rotulo: 'Dar um Unicorn e ROUBAR um do mesmo jogador', acoes: [{ f: 'trocarCriatura' }] })])] },
  'UU-Adv-024': { efeitos: [jog([ou(false, // Silver Tongue
    { rotulo: 'Ver as mãos dos outros jogadores', acoes: [{ f: 'verMaos' }] },
    { rotulo: 'Cada outro jogador te dá 1 carta', acoes: [{ f: 'darCarta' }] })])] },
  'UU-Adv-025': { efeitos: [jog([{ f: 'descartar', n: 2 }, { f: 'bebe' }, { f: 'bebe' }], true)] }, // The Great Baby Heist
  'UU-Adv-026': { efeitos: [jog([ou(false, // Unicorn Shovel
    { rotulo: 'Unicorn do descarte para o estábulo', acoes: [{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }] },
    { rotulo: '2 Unicorns do descarte para a mão', acoes: [{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'mao' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'mao' }] })])] },
  'UU-Adv-027': { efeitos: [ini([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'comprar', n: 3 }], true, true)] }, // Ancient Ritual
  'UU-Adv-028': { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'roubar', filtro: 'criatura' }], true, true)] }, // Pit Covered in Leaves
  'UU-Adv-029': { efeitos: [ini([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }, { f: 'semCompra' }], true, true)] }, // Royal Hooves
  'UU-Adv-030': { passivos: ['kit'] }, // Unicorn Survival Kit
  'UU-Adv-031': { passivos: ['semInicio'] }, // Broken Sundial
  'UU-Adv-032': { passivos: ['mochila'] }, // Extremely Small Backpack
  'UU-Adv-033': { passivos: ['manchaNegra'] }, // The Black Spot
  'UU-Adv-034': { passivos: ['aoMar'] }, // Unicorn Overboard
  'UU-Adv-037': {}, // Neigh, Mate! = Neigh (§7.2)
};

/** Pacote Legends (textos oficiais por id em catalogo.json; interpretacoes em docs/duvidas.md 26+). Babies (001/002/004):
 *  "return it to the Nursery instead" ja e a regra de todo Baby (§5.1); Basics sem efeito. */
const LEGENDS: Record<string, Extra> = {
  'UU-Lgnd-009': { efeitos: [ent([{ f: 'destruir', filtro: 'criatura' }]), // Berserkercorn: enters -> DESTROY a Unicorn
    { quando: 'destruida', acoes: [{ f: 'sacrificar', filtro: 'criatura' }] }] }, // destroyed -> SACRIFICE a Unicorn
  'UU-Lgnd-010': { efeitos: [ini([{ f: 'moverEsta' }, { f: 'roubar', filtro: 'criatura', de: 'alvo' }, { f: 'comprar', n: 1 }], true, true)] }, // Charming Bardicorn
  'UU-Lgnd-011': { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'olharTopo', n: 4, mao: 2 }], true, true)] }, // Divine Unicorn
  'UU-Lgnd-012': { efeitos: [ent([{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'estabulo' }], true, true)] }, // Dwarficorn Artificer
  'UU-Lgnd-013': { efeitos: [ent([{ f: 'feitico' }])] }, // Warlock Unicorn ("may": escolher 0)
  'UU-Lgnd-014': { efeitos: [ent([{ f: 'olharTopo', n: 3 }], true)] }, // Elficorn Scout
  'UU-Lgnd-015': { efeitos: [ent([{ f: 'descartar', n: 2 }, { f: 'roubar', filtro: 'carta' }], true, true)] }, // Rogue Unicorn
  'UU-Lgnd-016': { passivos: ['semRoubo'], efeitos: [ent([{ f: 'destruir', filtro: 'carta' }], true)] }, // Paladin Unicorn
  'UU-Lgnd-017': { efeitos: [ent([{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'baralho', filtro: 'magia', para: 'jogar' }], true, true)] }, // Wizard Unicorn
  'UU-Lgnd-018': { efeitos: [ent([{ f: 'mover', filtro: 'upgdown', meu: true }, { f: 'roubar', filtro: 'upgdown', de: 'alvo' }], true, true)] }, // Orcicorn Raider
  'UU-Lgnd-019': { efeitos: [ini([{ f: 'semCompra' }, { f: 'bebe' }], true, true)] }, // Beast Master Unicorn
  'UU-Lgnd-020': { efeitos: [jog([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }])] }, // Raze the Stables
  'UU-Lgnd-021': { efeitos: [jog([{ f: 'descartar', n: 2 }, { f: 'roubar', filtro: 'criatura' }], true)] }, // Alignment Change
  'UU-Lgnd-022': { efeitos: [jog([{ f: 'bray' }])] }, // Prismatic Bray
  'UU-Lgnd-023': { efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura', quem: 'cada' }])] }, // Fireball
  'UU-Lgnd-024': { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'destruir', filtro: 'criatura', de: 'alvo' }, { f: 'raio' }])] }, // Chain Lightning
  'UU-Lgnd-025': { efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true)] }, // Necromancy
  'UU-Lgnd-026': { passivos: ['sanidade'] }, // Medieval Sanitation
  'UU-Lgnd-027': { passivos: ['paz'] }, // Divine Peace
  'UU-Lgnd-028': { passivos: ['hex'] }, // Hex
  'UU-Lgnd-029': { passivos: ['critico'] }, // Critical Hit
  'UU-Lgnd-030': { passivos: ['limiteMais3'] }, // Extradimensional Saddlebag
  'UU-Lgnd-031': { passivos: ['muralha'] }, // Wall of Horns
  'UU-Lgnd-032': { efeitos: [{ quando: 'neigh', opcional: true, acoes: [{ f: 'comprar', n: 1 }] }] }, // Neigh, M'Lord: that player may DRAW
  'UU-Lgnd-033': { efeitos: [{ quando: 'neigh', acoes: [{ f: 'descartar', n: 1 }] }] }, // Neigh, Peasant: that player must DISCARD
  'UU-Lgnd-034': {}, // Neigh, Scoundrel = Neigh (§7.2)
};

/** Pacote Rainbow Apocalypse (textos oficiais por id em catalogo.json; interpretacoes em docs/duvidas.md 42+). Babies
 *  (001/002) = regra de todo Baby (§5.1); Basics (003/004) sem efeito. */
const RAINBOW: Record<string, Extra> = {
  'UU-Rain-005-02': { efeitos: [ent([{ f: 'passarCarta' }])] }, // The Magical Pugicorn: each player passes a card to the left
  'UU-Rain-006-02': { passivos: ['semDestruirGatilho'] }, // The Tiniest Unicorn: cannot be destroyed by triggered card effects
  'UU-Rain-007-02': { efeitos: [ent([{ f: 'cadaJogador', entao: true, // Cotton Candy Llamacorn: each player SACRIFICE a Unicorn, then DRAW
    acoes: [{ f: 'sacrificar', filtro: 'criatura' }, { f: 'comprar', n: 1 }] }])] },
  'UU-Rain-008-02': { efeitos: [ent([{ f: 'jogadores', efeito: 'princesa' }])] }, // Unicorn Rainbow Princess
  'UU-Rain-009-02': { efeitos: [ent([{ f: 'baixarDaMao', filtro: 'upgrade' }], true)] }, // Glitter Unicorn: may bring an Upgrade from hand
  'UU-Rain-010-02': { passivos: VOLTA, efeitos: [ent([{ f: 'sacrificar', filtro: 'carta', quem: 'cada' }])] }, // Adorable Flying Unicorn
  'UU-Rain-011-02': { efeitos: [jog([{ f: 'escolherJogador' }, { f: 'fofo' }])] }, // A Cute Attack
  'UU-Rain-013-02': { efeitos: [jog([{ f: 'escolherJogador' }, { f: 'soneca' }])] }, // Unicorn Nap: that player skips their next turn
  'UU-Rain-014-02': { efeitos: [ini([{ f: 'bebe' }, { f: 'semAcao' }], true, true)] }, // Special Delivery: Baby; if you do, skip Action
  'UU-Rain-015-02': { efeitos: [ini([{ f: 'comprar', n: 3 }, { f: 'irParaFim' }], true, true)] }, // Rainbow Sprinkles: DRAW 3, skip to End
  'UU-Rain-016-02': { passivos: ['cupcakes'] }, // Cupcakes for Everyone
  'UU-Rain-017-02': { passivos: ['limite3'] }, // Tiny Hooves: your hand limit is 3
  'UU-Rain-018-02': { efeitos: [ // Neigh, Thank You: "Both you and that player may draw a card."
    { quando: 'neighEu', opcional: true, acoes: [{ f: 'comprar', n: 1 }] }, { quando: 'neigh', opcional: true, acoes: [{ f: 'comprar', n: 1 }] }] },
};

/** Apocalypse: "SACRIFICE all of your Unicorn cards, then DESTROY a Unicorn card in each other player's Stable. Search the deck
 *  for a "<nome>" card and bring it directly into your Stable." (nome exato; docs/duvidas.md 46) */
const fimDoMundo = (nome: string): Extra => ({ efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura', todos: true },
  { f: 'destruir', filtro: 'criatura', cada: true }, { f: 'buscar', de: 'baralho', filtro: 'criatura', para: 'estabulo', nome, exato: true }], true)] });
/** Unicorns of the Apocalypse: SACRIFICE 4 Unicorns, then search the deck for 4 Unicorns into your Stable (docs/duvidas.md 47). */
const QUATRO: Extra = { efeitos: [jog([{ f: 'exigir', filtro: 'criatura', n: 4 },
  ...Array(4).fill({ f: 'sacrificar', filtro: 'criatura' }), ...Array(4).fill({ f: 'buscar', de: 'baralho', filtro: 'criatura', para: 'estabulo' })], true)] };

/** Pacote Apocalypse (textos oficiais por id em catalogo.json). */
const APOCALYPSE: Record<string, Extra> = {
  'UU-Apoc-008-02': { efeitos: [ini([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'destruir', filtro: 'criatura' }], true, true)] }, // Unicorn of Death
  'UU-Apoc-009-02': { efeitos: [ent([{ f: 'cadaJogador', acoes: [{ f: 'descartarMao' }] }])] }, // Unicorn of Pestilence: each player DISCARDS their hand
  'UU-Apoc-010-02': { efeitos: [ent([{ f: 'jogadores', outro: true, efeito: 'guerra' }])] }, // Unicorn of War
  'UU-Apoc-011-02': { passivos: ['limite2'] }, // Unicorn of Famine: each player has a hand limit of 2
  'UU-Apoc-012-02': QUATRO, // Unicorns of the Apocalypse
  'UU-Apoc-013-02': fimDoMundo('Angel Unicorn'), // Heavenly Smite
  'UU-Apoc-014-02': fimDoMundo('Extremely Fertile Unicorn'), // Overpopulation
  'UU-Apoc-015-02': { efeitos: [jog([{ f: 'feitico' }])] }, // Plague of Death: SACRIFICE any number, then DESTROY the same number
  'UU-Apoc-016-02': fimDoMundo('Magical Kittencorn'), // Storm of Cuteness ("Kittencorn" = Magical Kittencorn, docs/duvidas.md 46)
  'UU-Apoc-017-02': fimDoMundo('Unicorn Phoenix'), // Fire and Brimstone
  'UU-Apoc-018-02': fimDoMundo('Zombie Unicorn'), // Zombie Apocalypse
  'UU-Apoc-019-02': fimDoMundo('Llamacorn'), // Llamapocalypse
  'UU-Apoc-020-02': fimDoMundo('Extremely Destructive Unicorn'), // Ultimate Destruction
};

/** Pacote Christmas (textos oficiais por id em catalogo.json; interpretacoes em docs/duvidas.md 50+). Babies (001-003) =
 *  regra de todo Baby (§5.1); Basics (004-007) sem efeito. Nenhuma duplicata de nome/texto em outros pacotes. */
const XMAS: Record<string, Extra> = {
  'UU-Xmas-008': { passivos: VOLTA, efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }], true)] }, // Festive Flying: pull at random
  'UU-Xmas-009': { passivos: VOLTA, efeitos: [ent([{ f: 'roubar', filtro: 'bebe' }], true)] }, // Flying Krampuscorn: may STEAL a Baby
  'UU-Xmas-010': { passivos: ['boneco'], efeitos: [ini([{ f: 'comprar', n: 1 }])] }, // Friendly Snowmancorn
  'UU-Xmas-011': { efeitos: [ini([{ f: 'noMaximo', n: 4 }, { f: 'comprar', n: 1 }], true, true)] }, // Helper Elficorn: 4 or fewer Unicorns
  'UU-Xmas-012': { efeitos: [ent([{ f: 'olharTopo', n: 2, mao: 1, dar: true }], true)] }, // Not-So-Secret Santacorn
  'UU-Xmas-013': { passivos: ['quebraNozes'] }, // Nutcrackercorn
  'UU-Xmas-014': { efeitos: [ent([{ f: 'descartar', n: 1 }, { f: 'olharTopo', n: 3, mao: 1 }], true, true)] }, // Procrastinating Shoppercorn
  'UU-Xmas-015': { passivos: ['carolero'] }, // Unicorn Caroler
  'UU-Xmas-016': { efeitos: [ent([{ f: 'mover', filtro: 'downgrade', meu: true }], true)] }, // White Elephantcorn
  'UU-Xmas-017': { passivos: ['inverno'] }, // Winter Wondercorn
  'UU-Xmas-018': { efeitos: [jog([{ f: 'mover', filtro: 'carta', meu: true }, { f: 'puxar' }], true)] }, // Gift Receipt
  'UU-Xmas-019': { efeitos: [jog([{ f: 'renovar' }, { f: 'turnoExtra' }])] }, // Nog Wild
  'UU-Xmas-020': { efeitos: [jog([{ f: 'sacrificar', filtro: 'carta' }, { f: 'buscar', de: 'descarte', filtro: 'upgrade', para: 'estabulo' }], true)] }, // Silver Lining
  'UU-Xmas-021': { efeitos: [{ quando: 'neighEu', opcional: true, acoes: [{ f: 'comprar', n: 1 }] }] }, // Jingle All the Neigh: You may DRAW
  'UU-Xmas-022': { efeitos: [ini([{ f: 'olharTopo', n: 2 }])] }, // Gift Inspector: look at top 2, return in any order
  'UU-Xmas-023': { passivos: ['gengibre'] }, // Gingerbread Stable
  'UU-Xmas-024': { passivos: ['sueter'] }, // Ugly Holiday Sweater
  'UU-Xmas-025': { passivos: ['humbug'] }, // Humbug
  'UU-Xmas-026': { passivos: ['travessa'] }, // Naughty List
  'UU-Xmas-027': { passivos: ['panda'] }, // Oh, Deer: mesmo texto de Pandamonium com Reindeer (docs/duvidas.md 50)
  'UU-Xmas-028': { passivos: ['bolo'] }, // Uneaten Fruitcake
};

/** Custo de entrada dos Ultimates: "SACRIFICE n ..." de OUTRAS cartas (a propria nao conta, docs/duvidas.md 57+). */
const sac = (n: number, filtro: Filtro): Acao[] => Array.from({ length: n }, () => ({ f: 'sacrificar', filtro, outra: true }));
const BUSCA_U: Acao = { f: 'buscar', de: 'baralho', filtro: 'criatura', para: 'estabulo' };

/** Pacote Chaos (catalogo.json; interpretacoes em docs/duvidas.md 57+). Trapped Chest (UU-Chao-004: janela de DRAW) fica fora. */
const CHAOS: Record<string, Extra> = {
  'UU-Chao-003': { passivos: ['respAbsorver'] }, // Absorb and Reflect
  'UU-Chao-005': { passivos: ['interDestruir'] }, // Redirect
  'UU-Chao-006': { passivos: ['interSacrificio'] }, // Intervention
  'UU-Chao-017': { efeitos: [ent(sac(1, 'criatura')), // Valkyrie Unicorn
    ini([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] },
  'UU-Chao-018': { efeitos: [ent(sac(3, 'carta')), ini([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }])] }, // Nightmare Unicorn
  'UU-Chao-019': { efeitos: [ent(sac(1, 'criatura')), // The Reaper Unicorn
    ini([{ f: 'sacrificar', filtro: 'upgrade' }, { f: 'destruir', filtro: 'criatura' }, { f: 'destruir', filtro: 'criatura' }], true, true)] },
  'UU-Chao-020': { passivos: ['respFrank'], efeitos: [ent([{ f: 'descartar', n: 1 }])] }, // Frankencorn
  'UU-Chao-021': { passivos: ['marionete'], efeitos: [ent([{ f: 'descartar', n: 1 }])] }, // Puppetmaster Unicorn
  'UU-Chao-022': { passivos: ['sombra'], efeitos: [ent(sac(1, 'criatura'))] }, // Shadow Unicorn
  'UU-Chao-024': { efeitos: [ent([{ f: 'descartar', n: 2 }]), ini([{ f: 'descartar', n: 1, quem: 'outros' }], false)] }, // Unicorn of Misfortune
  'UU-Chao-025': { passivos: ['epico'], efeitos: [ent(sac(2, 'criatura'))] }, // Epic Level Unicorn
  'UU-Chao-026': { passivos: ['profecia'], efeitos: [ent(sac(1, 'criatura'))] }, // Unicorn of Foreboding Doom
  'UU-Chao-027': { passivos: ['pedagio'] }, // Toll Booth
  'UU-Chao-043': { efeitos: [jog([{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'descarte', filtro: 'permanente', para: 'estabulo' }], true)] }, // Nightmare's Conjuring
  'UU-Chao-044': { efeitos: [jog([{ f: 'descartar', n: 1 }, { f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao' }, { f: 'buscar', de: 'descarte', filtro: 'carta', para: 'mao' }], true)] }, // Kittencorn Burglar
  'UU-Chao-061': { efeitos: [ini([{ f: 'destruir', filtro: 'criatura' }, { f: 'semAcao' }], true, true)] }, // Sniper Unicorn
  'UU-Chao-062': { passivos: ['traicao'], efeitos: [ent([{ f: 'destruir', filtro: 'criatura' }], true)] }, // Unicorn of Betrayal
  'UU-Chao-090': { efeitos: [ent([{ f: 'nomear' }]), // Nightmare Pact
    ini([{ f: 'buscar', de: 'descarte', filtro: 'carta', para: 'estabulo', nomeado: true }, { f: 'irParaFim' }], true, true)] },
};

/** Pacote Control (catalogo.json; interpretacoes em docs/duvidas.md 57+). */
const CONTROL: Record<string, Extra> = {
  'UU-Cntl-003': { passivos: ['respTopo'] }, // Unwind and Rewind
  'UU-Cntl-004': { passivos: ['interColete'] }, // Bulletproof Vest
  'UU-Cntl-005': { passivos: ['respDestino'] }, // Destabilize
  'UU-Cntl-006': { passivos: ['respImitar'] }, // Imitation
  'UU-Cntl-017': { passivos: ['anjo'], efeitos: [ent(sac(3, 'carta')), ini([{ f: 'comprar', n: 1 }], true)] }, // Archangel Unicorn
  'UU-Cntl-018': { passivos: ['gloria'], efeitos: [ent([{ f: 'descartar', n: 1 }])] }, // Unicorn of Glory
  'UU-Cntl-019': { efeitos: [ent([...sac(1, 'criatura'), BUSCA_U])] }, // The Ancestor Unicorn
  'UU-Cntl-020': { efeitos: [ent([...sac(2, 'criatura'), BUSCA_U]), sai([BUSCA_U], true)] }, // Nine-Tailed Foxicorn
  'UU-Cntl-021': { passivos: ['artista'], efeitos: [ent(sac(1, 'criatura'))] }, // Unicorn of Conniving Artistry
  'UU-Cntl-022': { passivos: ['cientista'], efeitos: [ent(sac(1, 'carta'))] }, // The Rad Scientist Unicorn
  'UU-Cntl-023': { passivos: ['limiteMais3'], efeitos: [ent([{ f: 'descartarMao' }]), ini([{ f: 'comprar', n: 1 }], true)] }, // Game Master Unicorn
  'UU-Cntl-025': { passivos: ['respCrono'], efeitos: [ent([{ f: 'descartar', n: 1 }])] }, // Chronocorn
  'UU-Cntl-026': { passivos: ['semNeighOutros', 'semNeighEsta'], efeitos: [ent(sac(2, 'criatura'))] }, // Elusive Oceloticorn
  'UU-Cntl-027': { passivos: ['imposto'] }, // Unicorn Tax
  'UU-Cntl-043': { efeitos: [jog([{ f: 'clandestino', depois: true }])] }, // Rainbow Bridge
  'UU-Cntl-044': { efeitos: [jog([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'sacrificar', filtro: 'upgrade' }, { f: 'sacrificar', filtro: 'downgrade' }, // Archangel's Blessing
    BUSCA_U, { f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'estabulo' }])] },
  'UU-Cntl-061': { passivos: ['hipno'] }, // Hypnocorn
  'UU-Cntl-062': { efeitos: [ini([{ f: 'comprar', n: 1 }, { f: 'comprar', n: 1, cada: true, outros: true }], true, true)] }, // Unicorn of Charity
  'UU-Cntl-090': { passivos: ['suborno'] }, // Unicorn Bribe
};

/** Efeitos das cartas do pacote base, seguindo o texto oficial de cada id (catalogo.json). */
export const EFEITOS: Record<string, Extra> = {
  // --- Magical Unicorns ---
  'UU-Base-023-V': { passivos: ['semDestruirMagia'] }, // Magical Kittencorn: cannot be destroyed by Magic cards
  'UU-Base-027-02': { efeitos: [ini([ // Zombie Unicorn
    { f: 'descartar', n: 1, filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }, { f: 'irParaFim' }], true, true)] },
  'UU-Base-028-SE': { efeitos: [ent([{ f: 'sacrificar', filtro: 'criatura', quem: 'cada' }])] }, // Extremely Destructive Unicorn
  'UU-Base-030-SE': { efeitos: [ent([{ f: 'descartar', n: 1, quem: 'cada' }])] }, // Llamacorn
  'UU-Base-034-02': { efeitos: [ini([{ f: 'sacrificarEsta' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] }, // Angel Unicorn
  'UU-Base-041-SE': { passivos: ['fenixDescarta'] }, // Unicorn Phoenix
  'UU-Base-084-02': { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'bebe' }], true, true)] }, // Extremely Fertile Unicorn
  alluring: { efeitos: [ent([{ f: 'roubar', filtro: 'upgrade' }], true)] }, // move an Upgrade from any Stable to yours
  americorn: { efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'puxar' }], true)], ed2: { texto: 'When this card enters your Stable, you may pull a card at random from ANOTHER player\'s hand.' } },
  annoying: { passivos: VOLTA, efeitos: [ent([{ f: 'escolherJogador' }, { f: 'descartar', n: 1, quem: 'alvo' }], true)], ed2: { texto: 'When this card enters your Stable, you may force ANOTHER player to DISCARD a card. If this card is sacrificed or destroyed, return it to your hand.', efeitos: [ent([{ f: 'escolherJogador', outro: true }, { f: 'descartar', n: 1, quem: 'alvo' }], true)] } },
  blackknight: { passivos: ['cavaleiro'] },
  chainsaw: { efeitos: [ent([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }], true)], ed2: { texto: 'When this card enters your Stable, you may DESTROY an Upgrade card or SACRIFICE a Downgrade card.', efeitos: [ent([{ f: 'sacrificarOuDestruir', filtro: 'upgdown', estrito: true }], true)] } },
  classynarwhal: { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'upgrade', para: 'mao' }], true)] },
  ginormous: { passivos: ['valeDois', 'semInstant'], ed2: { texto: 'This card counts for 2 Unicorns. You cannot play any NEIGH cards.', passivos: ['valeDois', 'semNeigh'] } },
  greedyflying: { passivos: VOLTA, efeitos: [ent([{ f: 'comprar', n: 1 }])] },
  magicalflying: { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'magia', para: 'mao' }], true)] },
  majesticflying: { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'mao' }], true)] },
  mermaid: { efeitos: [ent([{ f: 'devolver', filtro: 'carta', de: 'qualquer' }], true)], ed2: { texto: 'When this card enters your Stable, return a card in ANOTHER player\'s Stable to their hand.', efeitos: [ent([{ f: 'devolver', filtro: 'carta', de: 'qualquer', outros: true }])] } },
  narwhaltorpedo: { efeitos: [ent([{ f: 'sacrificar', filtro: 'downgrade', todos: true }])] },
  puppicorn: { passivos: ['intocavel'], efeitos: [{ quando: 'fim', acoes: [{ f: 'passarEsquerda' }] }] },
  queenbee: { passivos: ['rainhaJogar'], ed2: { texto: 'Basic Unicorn cards cannot enter any player\'s Stable except yours.', passivos: ['rainha', 'rainhaJogar'] } },
  rainbow: { efeitos: [ent([{ f: 'baixarDaMao', filtro: 'basico' }], true)] },
  rhinocorn: { efeitos: [ini([{ f: 'destruir', filtro: 'criatura' }, { f: 'encerrarTurno' }], true, true)] },
  seductive: { efeitos: [ent([{ f: 'roubar', filtro: 'criatura', vinculo: 'sair' }], true)], ed2: { texto: 'When this card enters your Stable, you may DISCARD a card, then STEAL a Unicorn card.', efeitos: [ent([{ f: 'descartar', n: 1 }, { f: 'roubar', filtro: 'criatura' }], true, true)] } },
  shabby: { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'downgrade', para: 'mao' }], true)] },
  sharkwithahorn: { efeitos: [ent([{ f: 'destruir', filtro: 'criatura' }, { f: 'sacrificarEsta' }], true, true)], ed2: { texto: 'When this card enters your Stable, you may SACRIFICE this card, then DESTROY a Unicorn card.', efeitos: [ent([{ f: 'sacrificarEsta' }, { f: 'destruir', filtro: 'criatura' }], true, true)] } },
  stabby: { efeitos: [{ quando: 'sair', opcional: true, acoes: [{ f: 'destruir', filtro: 'criatura' }] }] },
  swiftflying: { passivos: VOLTA, efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'instant', para: 'mao' }], true)], ed2: { texto: 'When this card enters your Stable, you may add a NEIGH card from the discard pile to your hand. If this card is sacrificed or destroyed, return it to your hand.', efeitos: [ent([{ f: 'buscar', de: 'descarte', filtro: 'neigh', para: 'mao' }], true)] } },
  thegreatnarwhal: { efeitos: [ent([{ f: 'buscar', de: 'baralho', filtro: 'carta', para: 'mao', nome: 'Narwhal' }], true)] },
  unicornonthecob: { efeitos: [ent([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 1 }])] },
  // --- Magic ---
  backkick: { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'qualquer' }, { f: 'descartar', n: 1, quem: 'alvo' }], true)], ed2: { texto: 'Return a card in ANOTHER player\'s Stable to their hand. That player must DISCARD a card.', efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'qualquer', outros: true }, { f: 'descartar', n: 1, quem: 'alvo' }], true)] } },
  blatantthievery: { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'puxar', ver: true }])], ed2: { texto: 'Look at ANOTHER player\'s hand. Choose a card and add it to your hand.' } },
  changeofluck: { efeitos: [jog([{ f: 'comprar', n: 2 }, { f: 'descartar', n: 3 }, { f: 'turnoExtra' }])] },
  glittertornado: { efeitos: [jog([{ f: 'devolver', filtro: 'carta', de: 'cada' }])] },
  gooddeal: { efeitos: [jog([{ f: 'comprar', n: 3 }, { f: 'descartar', n: 1 }])] },
  mysticalvortex: { efeitos: [jog([{ f: 'descartar', n: 1, quem: 'cada' }, { f: 'embaralharDescarte' }])] },
  resetbutton: { efeitos: [jog([{ f: 'sacrificar', filtro: 'upgdown', quem: 'cada', todos: true }, { f: 'embaralharDescarte' }])] },
  retarget: { efeitos: [jog([{ f: 'mover', filtro: 'upgdown' }])] },
  shakeup: { efeitos: [jog([{ f: 'sacudir' }])] },
  sharingiscaring: { efeitos: [jog([{ f: 'compartilhar' }])] },
  targeteddestruction: { efeitos: [jog([{ f: 'sacrificarOuDestruir', filtro: 'upgdown' }])], ed2: { texto: 'DESTROY an Upgrade card or SACRIFICE a Downgrade card.', efeitos: [jog([{ f: 'sacrificarOuDestruir', filtro: 'upgdown', estrito: true }])] } },
  twoforone: { efeitos: [jog([{ f: 'sacrificar', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }], true)] },
  unfairbargain: { efeitos: [jog([{ f: 'escolherJogador', outro: true }, { f: 'trocarMaos' }])] },
  unicornpoison: { efeitos: [jog([{ f: 'destruir', filtro: 'criatura' }])] },
  unicornshrinkray: { efeitos: [jog([{ f: 'escolherJogador' }, { f: 'encolher' }])] },
  unicornswap: { efeitos: [jog([{ f: 'trocarCriatura' }])], ed2: { texto: 'Move a Unicorn card in your Stable to any other player\'s Stable, then STEAL a Unicorn card from that player\'s Stable.' } },
  // --- Upgrades ---
  doubledutch: { passivos: ['duasAcoes'] },
  extratail: { passivos: ['precisaBasico'], efeitos: [ini([{ f: 'comprar', n: 1 }])] },
  glitterbomb: { efeitos: [ini([{ f: 'sacrificar', filtro: 'carta' }, { f: 'destruir', filtro: 'carta' }], true, true)] },
  rainbowaura: { passivos: ['aura'] },
  rainbowmane: { passivos: ['precisaBasico'], efeitos: [ini([{ f: 'baixarDaMao', filtro: 'basico' }])] },
  summoningritual: { efeitos: [ini([{ f: 'descartar', n: 2, filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] },
  unicornlasso: { efeitos: [ini([{ f: 'roubar', filtro: 'criatura', vinculo: 'fim' }])] },
  yay: { passivos: ['protegido'] },
  // --- Downgrades ---
  barbedwire: { passivos: ['arame'] },
  blindinglight: { passivos: ['cego'], ed2: { texto: 'All of your Unicorn cards are considered Basic Unicorns with no effects.', passivos: ['cegoTotal'] } },
  brokenstable: { passivos: ['semUpgrade'] },
  nannycam: { passivos: ['maoAberta'] },
  pandamonium: { passivos: ['panda'] },
  sadisticritual: { efeitos: [ini([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'comprar', n: 1 }], false, true)], ed2: { texto: 'If this card is in your Stable at the beginning of your turn, SACRIFICE a Unicorn card, then DRAW a card.' } },
  slowdown: { passivos: ['semInstant'], ed2: { texto: 'You cannot play Neigh cards.', passivos: ['semNeigh'] } },
  tinystable: { passivos: ['estabuloPequeno'] },
  // --- Instant: Neigh (cancelamento embutido em game.ts, §7.2) ---
  neigh: {},
  super_neigh: {}, // irrevogavel (passivo no carregar)
  // --- 2a edicao do Base (ed 2; docs/duvidas.md) ---
  mother_goose_unicorn: { efeitos: [ent([{ f: 'bebe' }], true)] },
  unicorn_oracle: { efeitos: [ent([{ f: 'olharTopo', n: 3, mao: 1, volta: true }])] },
  necromancer_unicorn: { efeitos: [ent([{ f: 'descartar', n: 2, filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] },
  dark_angel_unicorn: { efeitos: [ent([{ f: 'sacrificar', filtro: 'criatura' }, { f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }], true, true)] },
  kiss_of_life: { efeitos: [jog([{ f: 'buscar', de: 'descarte', filtro: 'criatura', para: 'estabulo' }])] },
  claw_machine: { efeitos: [ini([{ f: 'descartar', n: 1 }, { f: 'comprar', n: 1 }], true, true)] },
  stable_artillery: { efeitos: [ini([{ f: 'descartar', n: 2 }, { f: 'destruir', filtro: 'criatura' }], true, true)] },
  caffeine_overload: { efeitos: [ini([{ f: 'sacrificar', filtro: 'carta' }, { f: 'comprar', n: 2 }], true, true)] },
  rainbow_lasso: { efeitos: [ini([{ f: 'descartar', n: 3 }, { f: 'roubar', filtro: 'criatura' }], true, true)] },
  ...DRAGONS,
  ...ADVENTURES,
  ...LEGENDS,
  ...RAINBOW,
  ...APOCALYPSE,
  ...XMAS,
  ...CHAOS,
  ...CONTROL,
};

const TIPOS: Record<string, Tipo | undefined> = {
  baby: 'bebe', basic: 'basico', magical: 'magico', magic: 'magia', upgrade: 'upgrade', downgrade: 'downgrade',
  instant: 'instant', neigh: 'instant', 'super-neigh': 'instant', // 'outro' = Ultimate Unicorn (tipo magico + ultimate), tratado em carregar()
};

interface Bruta { id: string; nome: string; tipo: string; pacote: string; texto: string; qtd: number; arquivo?: string; ed?: Edicao }
function carregar(): CartaDef[] {
  const out: CartaDef[] = [];
  for (const c of catalogo as Bruta[]) {
    const ultimate = c.tipo === 'outro'; // Ultimate Unicorn (Chaos & Control): Unicorn tipo magico com custo ao entrar
    const tipo = ultimate ? 'magico' : TIPOS[c.tipo];
    if (!tipo) continue;
    const x = EFEITOS[c.id];
    const v2 = x?.ed2 && !c.ed ? x.ed2 : undefined; // variante da 2a ed.: a original vira ed '1' e entra `id~2` (ed '2')
    if (v2) {
      const p2 = [...(v2.passivos ?? x.passivos ?? [])];
      const e2 = v2.efeitos ?? x.efeitos;
      out.push({ id: `${c.id}~2`, nome: c.nome, tipo, qtd: c.qtd || 1, texto: v2.texto, pacote: c.pacote as Pacote, arquivo: c.arquivo, ed: '2',
        ...(e2 ? { efeitos: e2 } : {}), ...(p2.length ? { passivos: p2 } : {}), implementada: true });
    }
    const passivos: Passivo[] = [...(x?.passivos ?? []), ...(c.tipo === 'super-neigh' ? ['irrevogavel' as const] : [])];
    const puro = tipo === 'bebe' || tipo === 'basico';
    out.push({
      id: c.id, nome: c.nome, tipo, qtd: c.qtd || 1, texto: c.texto, pacote: c.pacote as Pacote, arquivo: c.arquivo, ...(c.ed ? { ed: c.ed } : v2 ? { ed: '1' as const } : {}), ...(ultimate ? { ultimate: true } : {}),
      ...(x?.efeitos ? { efeitos: x.efeitos } : {}), ...(passivos.length ? { passivos } : {}),
      implementada: puro || !!x,
    });
  }
  return out;
}

export const CARTAS: CartaDef[] = carregar();

export const POR_ID: Record<string, CartaDef> = Object.fromEntries(CARTAS.map((d) => [d.id, d]));
/** Instancias no estado sao "id#n". */
export const idDe = (inst: string) => inst.split('#')[0];
export const def = (inst: string): CartaDef => POR_ID[idDe(inst)];
export const ehCriatura = (t: Tipo) => t === 'bebe' || t === 'basico' || t === 'magico';

/** §2.5 (adaptado): removidas com 2 jogadores (alem de todos os Basic Unicorns). Equivalentes oficiais das cartas do multi;
 *  Pata Cuidadora/Corvo Sombrio nao tem equivalente no base. Ver docs/duvidas.md. */
export const REMOVIDAS_2J = ['queenbee', 'seductive', 'rainbow', 'nannycam', 'sadisticritual', 'slowdown', 'yay', 'mother_goose_unicorn', 'necromancer_unicorn'];
/** 1a edicao (lista da UnstableGames Wiki, comunitaria; o livreto oficial so traz a da 2a): Extremely Fertile no lugar de Rainbow Unicorn/Mother Goose/Necromancer. */
export const REMOVIDAS_2J_1A = ['queenbee', 'seductive', 'nannycam', 'sadisticritual', 'slowdown', 'yay', 'UU-Base-084-02'];
/** §2.5: Instant dada a cada jogador na partida de 2. */
export const INSTANT_2J = 'neigh';
