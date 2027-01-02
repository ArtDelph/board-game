import { MISSOES } from '../../games/bombbusters/missoes';
import { useEffect, useRef, useState } from 'react';
import { ASSUNTOS } from '../../games/impostor/temas';
import type { GameMeta } from '../../games/types';
import { cabe, faixa } from '../../games/types';
import { PACOTES, validarPacotes } from '../../games/unstable/pacotes';
import { MODOS, validarModo, type Modo } from '../../games/unstable/modos';
import { PACOTES as PACOTES_UO, validarPacotes as validarPacotesUo, pacotesPadrao as pacotesPadraoUo } from '../../games/unstable-oficial/pacotes';
import { BARALHOS, EXPANSOES, validarSetup as validarEk, limiteJog } from '../../games/exploding-kittens/cartas';
import { MIN_TEMAS } from '../../games/stop/categorias';
import { ComoJogar } from '../ComoJogar';
import { CartasTurma, setupTurma, type Turma } from '../CartasTurma';
import { CoupOpcoes, rotuloCoup, setupCoup, type Duq, type Emb, type Vars } from '../CoupOpcoes';
import { lobby } from '../assento';
import { comRetry, msgErro } from '../conexao';
import { atualizarGrupo, chamar } from '../grupoApi';
import { precarregar } from '../games/clientes';
import { navegar } from '../nav';
import { Ajuda } from '../salaUi';
import { CAPAS, SOBRE } from './dados';
import { TemasStop, lerTemas } from './TemasStop';
import { OpcoesLobisomem } from '../games/lobisomem/Opcoes';
import { erroLob, lerLob, setupLob } from '../games/lobisomem/composicao';
import { guardarOpcoes, lerOpcoes } from './opcoes';
import { OpcoesBang } from '../games/bang/Opcoes';
import { EXPANSOES as EXP_BANG } from '../../games/bang/game';
import { CENARIOS, rotulo } from '../../games/skyteam/cenarios';

type OpcBar = { k: string; nome: string; padrao: string | number | boolean; sel?: [string, string][]; num?: [number, number, number] };
/** Opções de sala dos jogos de baralho (repassadas como setupData; cada jogo valida no setup). */
const OPC_BARALHO: Record<string, OpcBar[]> = {
  olimpiada: [{ k: 'caixa', nome: 'Corredores', padrao: '1', sel: [['1', 'Caixa 1 (36)'], ['2', 'Caixa 2: Segundo Fôlego (36)'], ['ambas', 'As duas misturadas (72)']] }, { k: 'draft', nome: 'Times', padrao: 'serpente', sel: [['serpente', 'Escolher em serpentina'], ['sorteio', 'Sortear (rápido)']] }],
  'catan': [{ k: 'mapa', nome: 'Mapa', padrao: 'sorteado', sel: [['sorteado', 'Sorteado'], ['primeira', 'Primeira partida (fixo)']] }, { k: 'expansao', nome: 'Expansão', padrao: 'base', sel: [['base', 'Só o jogo base'], ['mar', 'Navegadores'], ['cidades', 'Cidades e Cavaleiros'], ['mercadores', 'Mercadores e Bárbaros (3-4)'], ['exploradores', 'Exploradores e Piratas (3-4)']] }, { k: 'cenario', nome: 'Cenário (Navegadores, Mercadores ou Exploradores)', padrao: 'ilhas', sel: [['ilhas', 'Navegadores: Ilhas'], ['arquipelago', 'Navegadores: Arquipélago'], ['neblina', 'Navegadores: Serração'], ['pesca', 'Mercadores: Pescaria'], ['rios', 'Mercadores: Os Rios'], ['caravanas', 'Mercadores: Caravanas'], ['terra', 'Exploradores: Terra à Vista'], ['especiarias', 'Exploradores: Especiarias']] }, { k: 'amigavel', nome: 'Onça amiga', padrao: false }, { k: 'portosFortes', nome: 'Capitão dos Portos (meta +1)', padrao: false }],
  'wingspan': [{ k: 'europa', nome: 'Pacote Europa', padrao: false }, { k: 'oceania', nome: 'Pacote Oceania (tabuleiro, néctar e fim de jogo)', padrao: false }, { k: 'asia', nome: 'Pacote Ásia (cartas)', padrao: false }, { k: 'americas', nome: 'Pacote Américas (beija-flores, 2+)', padrao: false }, { k: 'duet', nome: 'Modo em dupla (só 2 jogadores)', padrao: false }, { k: 'metaAzul', nome: 'Metas: 1 ponto por item (sem disputa)', padrao: false }, { k: 'dificuldade', nome: 'Rival no solo', padrao: '1', sel: [['0', 'Fácil'], ['1', 'Normal'], ['2', 'Difícil']] }],
  'flamecraft': [{ k: 'baralho', nome: 'Encantamentos', padrao: 'roxo', sel: [['roxo', 'Roxos (primeira partida)'], ['dourado', 'Dourados']] }, { k: 'companheiros', nome: 'Companheiros (2+)', padrao: 'nao', sel: [['nao', 'Sem'], ['base', 'Do jogo base'], ['dd', 'Base + expansão']] }, { k: 'parques', nome: 'Parque das Artes', padrao: false }, { k: 'duplas', nome: 'Casa das Duplas (2+)', padrao: false }, { k: 'ancioes', nome: 'Escamas Anciãs', padrao: false }, { k: 'hidras', nome: 'Dragões híbridos', padrao: false }, { k: 'extra', nome: 'Partida mais longa (+1 conjunto de dragões, 2+)', padrao: false }],
  'bombbusters': [{ k: 'missao', nome: 'Missão', padrao: '1', sel: MISSOES.map((m) => [String(m.id), m.id > 100 ? `${m.area}: ${m.nome}` : `${m.id}. ${m.area}: ${m.nome}`] as [string, string]) }],
  'root': [{ k: 'mesa', nome: 'Facções (os lugares são sorteados)', padrao: 'padrao', sel: [['padrao', 'Base: Marquesa, Águias, + Aliança (3), + Malandro (4)'], ['marquesa,aguias,malandro', '3: Marquesa, Águias, Malandro'], ['marquesa,alianca,malandro', '3: Marquesa, Aliança, Malandro'], ['marquesa,aguias,corvos', '3: Marquesa, Águias, Corvos'], ['marquesa,aguias,alianca,corvos', '4: Marquesa, Águias, Aliança, Corvos'], ['marquesa,aguias,malandro,corvos', '4: Marquesa, Águias, Malandro, Corvos']] }, { k: 'marcos', nome: 'Marcos (sorteados)', padrao: 'nenhum', sel: [['nenhum', 'Nenhum'], ['um', 'Um'], ['dois', 'Dois']] }, { k: 'mapa', nome: 'Mapa', padrao: 'outono', sel: [['outono', 'Outono'], ['inverno', 'Inverno'], ['lago', 'Lago'], ['montanha', 'Montanha']] }],
  'flamecraftduals': [{ k: 'chafariz', nome: 'Chafariz', padrao: false }, { k: 'mimos', nome: 'Mimos (modo avançado)', padrao: false }],
  resistance: [{ k: 'modo', nome: 'Versão', padrao: 'base', sel: [['base', 'The Resistance'], ['avalon', 'Avalon (Merlin e Assassino)']] }, { k: 'percival', nome: 'Percival (Avalon)', padrao: false }, { k: 'morgana', nome: 'Morgana (Avalon)', padrao: false }, { k: 'mordred', nome: 'Mordred (Avalon)', padrao: false }, { k: 'oberon', nome: 'Oberon (Avalon)', padrao: false }, { k: 'trama', nome: 'Cartas de Trama', padrao: false }],
  skyteam: [{ k: 'cenario', nome: 'Cenário', padrao: 'yul', sel: CENARIOS.map((c) => [c.id, rotulo(c)] as [string, string]) }],
  harmonies: [{ k: 'lado', nome: 'Terreno', padrao: 'A', sel: [['A', 'Lado A (rios)'], ['B', 'Lado B (ilhas)']] }, { k: 'espiritos', nome: 'Espíritos', padrao: false }],
  truco: [{ k: 'manilha', nome: 'Manilha', padrao: 'virada', sel: [['virada', 'Virada (vira + 1)'], ['fixa', 'Fixa (paulista)']] }, { k: 'onze', nome: 'Mão de onze', padrao: true }],
  buraco: [{ k: 'meta', nome: 'Meta de pontos', padrao: 3000, num: [500, 10000, 500] }],
  sueca: [{ k: 'vitorias', nome: 'Vitórias para ganhar', padrao: 4, num: [1, 10, 1] }],
  cacheta: [{ k: 'curinga', nome: 'Curinga', padrao: 'nenhum', sel: [['nenhum', 'Sem curinga'], ['joker', 'Coringas (2 por baralho)'], ['vira', 'Vira (valor seguinte)']] }],
  poquer: [{ k: 'fichas', nome: 'Fichas iniciais', padrao: 1000, num: [200, 100000, 100] }, { k: 'maosPorNivel', nome: 'Mãos por nível de blind', padrao: 5, num: [1, 20, 1] }],
  copas: [{ k: 'pontos', nome: 'Pontos para acabar', padrao: 100, num: [20, 200, 10] }],
  blackjack: [{ k: 'fichas', nome: 'Fichas iniciais', padrao: 1000, num: [100, 100000, 100] }, { k: 'minAposta', nome: 'Aposta mínima', padrao: 10, num: [1, 1000, 1] }, { k: 'rodadas', nome: 'Rodadas (0 = sem limite)', padrao: 0, num: [0, 100, 1] }],
  escopa: [{ k: 'alvo', nome: 'Pontos para ganhar', padrao: 11, num: [1, 21, 1] }],
  fodinha: [{ k: 'vidas', nome: 'Vidas', padrao: 5, num: [1, 20, 1] }],
  pife: [{ k: 'curinga', nome: 'Curinga', padrao: 'joker', sel: [['nenhum', 'Sem curinga'], ['joker', 'Coringas'], ['joker2', 'Coringas e 2']] }, { k: 'alvo', nome: 'Limite de pontos', padrao: 100, num: [20, 500, 10] }],
  trucomineiro: [{ k: 'dez', nome: 'Mão de dez', padrao: true }],
  mochilao: [{ k: 'rodadas', nome: 'Rodadas', padrao: 20, num: [5, 60, 5] }],
  impostor: [{ k: 'modo', nome: 'O impostor recebe', padrao: 'dica', sel: [['dica', 'Só uma dica (a categoria)'], ['palavra', 'Outra palavra parecida'], ['pergunta', 'Perguntas (responde outra sem saber)'], ['desenho', 'Desenho (só as primeiras letras)'], ['extremo', 'Desenho extremo (cena maluca, ignora o tema)'], ['traco', 'Um traço por vez (só a categoria)']] }, { k: 'assunto', nome: 'Tema', padrao: 'todos', sel: ASSUNTOS.map(([k, n]) => [k, n] as [string, string]) }, { k: 'rodadas', nome: 'Rodadas', padrao: 5, num: [1, 20, 1] }, { k: 'voltas', nome: 'Dicas ou traços por pessoa', padrao: 2, num: [1, 3, 1] }, { k: 'impostores', nome: 'Impostores (sempre minoria)', padrao: 1, num: [1, 3, 1] }],
  ziquizira: [{ k: 'limite', nome: 'Limite de pontos', padrao: 50, num: [20, 200, 5] }],
  ultima: [{ k: 'modo', nome: 'Modo', padrao: 'normal', sel: [['normal', 'Normal'], ['semdo', 'Sem dó']] }, { k: 'acumular', nome: 'Acumular +2 (modo normal)', padrao: 'nao', sel: [['nao', 'Não'], ['sim', 'Sim']] }, { k: 'maos', nome: 'Mãos', padrao: 1, num: [1, 10, 1] }],
  fileira: [{ k: 'times', nome: 'Times (6 ou 12 pessoas)', padrao: '2', sel: [['2', '2 times'], ['3', '3 times']] }],
  quintal: [{ k: 'meta', nome: 'Pontos para vencer (0 = pelo número de jogadores)', padrao: 0, num: [0, 80, 5] }],
  duvido: [{ k: 'patos', nome: 'Patos para acabar', padrao: 3, num: [2, 10, 1] }, { k: 'segundos', nome: 'Segundos por vez (0 = sem limite)', padrao: 0, num: [0, 120, 5] }],
  nimmt: [{ k: 'limite', nome: 'Fim ao passar de (bois)', padrao: 66, num: [20, 200, 1] }],
  flip7: [{ k: 'meta', nome: 'Meta de pontos', padrao: 200, num: [50, 500, 10] }],
  balaio: [{ k: 'meta', nome: 'Meta de frutas', padrao: 40, num: [20, 100, 5] }],
  grampo: [{ k: 'segundos', nome: 'Segundos por etapa (0 = sem limite)', padrao: 180, num: [0, 600, 30] }],
  termometro: [{ k: 'segundos', nome: 'Segundos por etapa (0 = sem limite)', padrao: 120, num: [0, 600, 30] }, { k: 'meta', nome: 'Pontos para vencer (4 ou mais)', padrao: 15, num: [5, 50, 5] }, { k: 'rodadas', nome: 'Rodadas (2 ou 3 pessoas)', padrao: 8, num: [3, 24, 1] }],
  namedida: [{ k: 'modo', nome: 'Modo', padrao: 'juntos', sel: [['juntos', 'Em equipe (todos opinam)'], ['duelo', 'Duelo (quem chega mais perto)']] }, { k: 'rodadas', nome: 'Rodadas', padrao: 8, num: [3, 20, 1] }, { k: 'segundos', nome: 'Segundos por rodada (0 = sem limite)', padrao: 60, num: [0, 300, 15] }],
  igarape: [{ k: 'fase', nome: 'Começar na fase', padrao: 1, num: [1, 10, 1] }],
  pistaunica: [{ k: 'segundos', nome: 'Segundos por etapa (0 = sem limite)', padrao: 90, num: [0, 600, 30] }, { k: 'cartas', nome: 'Cartas na partida', padrao: 13, num: [5, 30, 1] }],
  pavio: [{ k: 'pavio', nome: 'Pavio mínimo (segundos)', padrao: 8, num: [5, 30, 1] }, { k: 'vidas', nome: 'Vidas', padrao: 3, num: [1, 5, 1] }],
  tierup: [{ k: 'rodadas', nome: 'Rodadas', padrao: 5, num: [1, 10, 1] }],
  cruzamento: [{ k: 'grade', nome: 'Tamanho da grade', padrao: 4, num: [3, 5, 1] }, { k: 'segundos', nome: 'Segundos da partida (0 = sem limite)', padrao: 0, num: [0, 1800, 60] }],
  dizai: [{ k: 'segundos', nome: 'Segundos por vez (0 = sem limite)', padrao: 30, num: [0, 120, 5] }, { k: 'mao', nome: 'Cartas na mão', padrao: 3, num: [1, 5, 1] }, { k: 'centro', nome: 'Categorias no centro', padrao: 2, num: [1, 4, 1] }, { k: 'tres', nome: 'Categoria própria (uma por pessoa)', padrao: false }, { k: 'casual', nome: 'Casual (sem juiz nem pontos)', padrao: false }, { k: 'letra', nome: 'Letra obrigatória', padrao: false }],
  stop: [{ k: 'rodadas', nome: 'Rodadas', padrao: 5, num: [1, 15, 1] }, { k: 'segundos', nome: 'Segundos por rodada', padrao: 90, num: [30, 300, 15] }],
  elo: [{ k: 'segundos', nome: 'Segundos por vez (0 = sem limite)', padrao: 120, num: [0, 300, 30] }],
  rabisco: [{ k: 'voltas', nome: 'Desenhos por pessoa', padrao: 2, num: [1, 5, 1] }, { k: 'segundos', nome: 'Segundos por desenho', padrao: 90, num: [40, 180, 10] }],
  livre: [{ k: 'curingas', nome: 'Incluir 2 curingas no baralho', padrao: false }],
  maumau: [{ k: 'maumau', nome: 'Exigir "Mau-Mau!" na penúltima carta', padrao: true }],
  imobiliaria: [{ k: 'rodadas', nome: 'Rodadas (0 = até só sobrar um)', padrao: 30, num: [0, 100, 5] }, { k: 'leilao', nome: 'Leilão quando alguém não compra', padrao: true }],
};
const TEMAS = [
  { id: 'funbox', nome: 'Funbox', sub: 'Fotos da edição brasileira' },
  { id: 'classico', nome: 'Clássico', sub: 'Ilustração vetorial' },
];

/** Campo vazio ou inválido vale o padrão; 0 é uma escolha ("sem limite"). */
const numero = (v: unknown, padrao: number) => (String(v).trim() === '' || !Number.isFinite(Number(v)) ? padrao : Math.round(Number(v)));

/** Jogar com um grupo: as cadeiras já têm dono, na ordem de `pids`. */
type ParaGrupo = { id: string; token: string; pids: number[] };
/** Ficha do jogo escolhido: opções da sala e o botão de criar. Painel lateral no computador, folha de baixo no celular. */
/** `aoTestar` (só a página de teste) recebe as opções no lugar de criar uma sala. */
export function Ficha({ meta, pessoas, grupo, aoFechar, aoTestar }: { meta: GameMeta; pessoas: number; grupo?: ParaGrupo; aoFechar: () => void; aoTestar?: (n: number, setup: unknown, tema: string) => void }) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => { dlg.current?.showModal(); precarregar(meta.id); }, [meta.id]);

  const id = meta.id;
  const [nLivre, setN] = useState(cabe(meta, pessoas) ? pessoas : meta.recommended[0]);
  const n = grupo ? grupo.pids.length : nLivre;
  // Começa com as opções da última sala deste jogo; o que não existe mais cai no padrão.
  const [ult] = useState(() => lerOpcoes(id));
  const [temUltima, setTemUltima] = useState(() => Object.keys(ult).length > 0);
  const um = <T,>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
  const varios = <T,>(v: unknown, lista: readonly T[]) => (Array.isArray(v) ? lista.filter((x) => v.includes(x)) : []);
  const ekPadrao = () => (BARALHOS.find((b) => b.jog[0] <= n && b.jog[1] >= n) ?? BARALHOS[0]).id;
  const obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const [turma, setTurma] = useState<Turma>(() => ({ temas: obj(ult.turma).temas === true, fotos: obj(ult.turma).fotos === true }));
  const [tema, setTema] = useState(() => um(ult.tema, TEMAS.map((t) => t.id), 'funbox'));
  const [emb, setEmb] = useState<Emb>(() => um<Emb>(ult.emb, ['', 'inquisidor', 'bufao', 'benfeitor'], ''));
  const [duq, setDuq] = useState<Duq>(() => um<Duq>(ult.duq, ['', 'burocrata', 'burgues'], ''));
  const [vars, setVars] = useState<Vars>(() => Object.fromEntries((['reforma', 'inquisicao', 'desordemIneficaz', 'setup2p'] as const).filter((k) => obj(ult.vars)[k] === true).map((k) => [k, true])));
  const [s2, setS2] = useState(id === 'saboteur' && (n > 10 || ult.s2 === true));
  const [exps, setExps] = useState<string[]>(() => varios<string>(ult.exps, PACOTES.map((p) => p.id)));
  const [exps2, setExps2] = useState<string[]>(() => (Array.isArray(ult.exps2) ? varios<string>(ult.exps2, PACOTES_UO.filter((p) => p.pronto).map((p) => p.id)) : pacotesPadraoUo()));
  const [edicaoUo, setEdicaoUo] = useState<'2' | '1'>(() => um(ult.edicaoUo, ['2', '1'] as const, '2')); // edicao do Base: 2a (padrao) ou 1a
  const [alvoUo, setAlvoUo] = useState<'depois' | 'antes'>(() => um(ult.alvoUo, ['depois', 'antes'] as const, 'depois')); // livreto: Opcao 2 (padrao) ou 1 (declarar alvo antes do Neigh)
  const [unModo, setUnModo] = useState<Modo>(() => um<Modo>(ult.unModo, MODOS.map((m) => m.id), 'classico'));
  // Grupo grande já abre no baralho que comporta todo mundo.
  const [ekBar, setEkBar] = useState<(typeof BARALHOS)[number]['id']>(() => BARALHOS.find((b) => b.id === ult.ekBar && b.jog[0] <= n && b.jog[1] >= n)?.id ?? ekPadrao());
  const [ekExp, setEkExp] = useState<string[]>(() => varios<string>(ult.ekExp, EXPANSOES.map((p) => p.id)));
  const [opc, setOpc] = useState<Record<string, string | number | boolean>>(() => Object.fromEntries((OPC_BARALHO[id] ?? []).flatMap((o) => {
    const v = obj(ult.opc)[o.k];
    const serve = typeof o.padrao === 'boolean' ? typeof v === 'boolean'
      : o.sel ? o.sel.some(([x]) => x === v)
        : String(v ?? '').trim() !== '' && Number(v) >= o.num![0] && Number(v) <= o.num![1];
    return serve ? [[o.k, v as string | number | boolean]] : [];
  })));
  const [lob, setLob] = useState(() => lerLob(ult.lob));
  const [bangExp, setBangExp] = useState<string[]>(() => varios<string>(ult.bangExp, EXP_BANG.map((e) => e.id)));
  const [visualMnt, setVisualMnt] = useState<'maravilhas' | 'cidades'>(() => um(ult.visualMnt, ['maravilhas', 'cidades'] as const, 'maravilhas'));
  function voltarPadrao() {
    guardarOpcoes(id, null); setTemUltima(false);
    setTurma({ temas: false, fotos: false }); setTema('funbox'); setEmb(''); setDuq(''); setVars({});
    setS2(id === 'saboteur' && n > 10); setExps([]); setExps2(pacotesPadraoUo()); setEdicaoUo('2'); setAlvoUo('depois'); setUnModo('classico');
    setEkBar(ekPadrao()); setEkExp([]); setOpc({}); setLob(lerLob(null)); setBangExp([]); setVisualMnt('maravilhas');
  }
  const [temasStop, setTemasStop] = useState<string[]>(() => lerTemas().marcados);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const ekInfo = BARALHOS.find((b) => b.id === ekBar)!;
  const ekLim = limiteJog(ekInfo.id, ekExp);
  // Saboteur: ate 10 jogadores no jogo base; a expansao Saboteur 2 vai ate 12.
  const maxJog = id === 'saboteur' && !s2 ? 10 : id === 'exploding-kittens' ? ekLim[1] : meta.maxPlayers;
  const minJog = id === 'exploding-kittens' ? ekLim[0] : meta.minPlayers;
  const pode = (x: number) => x >= minJog && x <= maxJog && cabe(meta, x);
  const proximo = (d: 1 | -1) => { for (let x = n + d; x >= minJog && x <= maxJog; x += d) if (pode(x)) return x; return null; };
  useEffect(() => { setN((v) => Math.min(maxJog, Math.max(minJog, v))); }, [minJog, maxJog]);

  const opcoes = OPC_BARALHO[id];
  const valor = (o: OpcBar) => opc[o.k] ?? o.padrao;
  const setupData = () => {
    if (id === 'bang') return bangExp.length ? { expansoes: bangExp } : undefined;
    if (id === 'lobisomem') return setupLob(lob, n);
    if (id === 'coup') return setupCoup(emb, duq, tema, vars);
    if (id === 'monumentos') return visualMnt === 'maravilhas' ? { visual: visualMnt } : undefined;
    if (id === 'saboteur') return s2 ? { expansao: 's2' } : undefined;
    if (id === 'unstable') return exps.length || unModo !== 'classico' ? { ...(exps.length ? { pacotes: validarPacotes(exps) } : {}), ...(unModo !== 'classico' ? { modo: validarModo(unModo) } : {}) } : undefined;
    if (id === 'unstable-oficial') return { pacotes: validarPacotesUo(exps2), ...(alvoUo === 'antes' ? { alvo: 'antes' } : {}), ...(edicaoUo === '1' ? { edicao: '1' } : {}) };
    if (id === 'exploding-kittens') return validarEk({ baralho: ekBar, expansoes: ekExp }, n);
    if (opcoes) return Object.fromEntries([...(id === 'stop' ? [['categorias', temasStop] as const] : []), ...opcoes.map((o) => [o.k, o.num ? Math.min(o.num[1], Math.max(o.num[0], numero(valor(o), Number(o.padrao)))) : valor(o)] as const)]);
    return setupTurma(id, turma);
  };
  const extras = [
    id === 'monumentos' && (visualMnt === 'maravilhas' ? 'cartas das maravilhas' : 'cidades originais'),
    id === 'saboteur' && s2 && 'Saboteur 2',
    id === 'unstable' && unModo !== 'classico' && `modo ${MODOS.find((m) => m.id === unModo)!.nome}`,
    id === 'unstable' && PACOTES.filter((p) => exps.includes(p.id)).map((p) => p.nome).join(', '),
    id === 'unstable-oficial' && `${exps2.length > 1 ? `${exps2.length} pacotes` : 'só o Base'}, ${edicaoUo}ª edição`,
    id === 'exploding-kittens' && [ekInfo.nome, ...EXPANSOES.filter((p) => ekExp.includes(p.id)).map((p) => p.nome)].join(' + '),
    id === 'stop' && `${temasStop.length} temas`,
    id === 'lobisomem' && `combinação ${lob.preset.toLowerCase()}`,
    id === 'bang' && bangExp.length > 0 && `${bangExp.length} ${bangExp.length > 1 ? 'expansões' : 'expansão'}`,
    id === 'coup' && `tema ${TEMAS.find((t) => t.id === tema)!.nome}`,
    id === 'coup' && rotuloCoup(emb, duq, tema, vars),
  ].filter(Boolean).join(' · ');

  /** TV é sempre modo grupo: o primeiro a escanear o QR vira líder e escolhe o jogo no celular. */
  async function abrirNaTv() {
    if (busy) return;
    setBusy(true); setMsg('');
    try {
      const { id: sala } = await comRetry(() => chamar<{ id: string }>('/grupo/criar', { tv: '1' }));
      navegar(`?grupo=${sala}&tv=1`);
    } catch (e) { setMsg(msgErro(e)); setBusy(false); }
  }

  async function criar() {
    if (busy) return;
    if (!pode(n)) { setMsg(`${meta.nome} aceita ${faixa(meta)} com estas opções.`); return; }
    if (id === 'stop' && temasStop.length < MIN_TEMAS) { setMsg(`Marque pelo menos ${MIN_TEMAS} temas.`); return; }
    if (id === 'lobisomem' && erroLob(lob, n)) { setMsg(erroLob(lob, n)!); return; }
    if (aoTestar) { guardarOpcoes(id, { turma, tema, emb, duq, vars, s2, exps, exps2, edicaoUo, alvoUo, unModo, ekBar, ekExp, opc, lob, bangExp, visualMnt }); aoTestar(n, setupData(), tema); return; }
    setBusy(true); setMsg('');
    try {
      const { matchID } = await comRetry(() => lobby.createMatch(id, { numPlayers: n, unlisted: true, setupData: setupData() }));
      guardarOpcoes(id, { turma, tema, emb, duq, vars, s2, exps, exps2, edicaoUo, alvoUo, unModo, ekBar, ekExp, opc, lob, bangExp, visualMnt });
      if (grupo) {
        await chamar(`/grupo/${grupo.id}/jogo`, { token: grupo.token, game: id, match: matchID, tema, pids: grupo.pids.join() });
        await atualizarGrupo(grupo.id); // a barra ou a página do grupo leva todos para a mesa
        dlg.current?.close();
        return;
      }
      navegar(`?${new URLSearchParams({ game: id, match: matchID, tema })}`);
    } catch (e) { setMsg(msgErro(e)); setBusy(false); }
  }

  const alternar = (l: string[], x: string, sim: boolean) => (sim ? [...l, x] : l.filter((y) => y !== x));
  return (
    <dialog ref={dlg} className="ficha" aria-labelledby="ficha-tit" onClose={(e) => { if (e.target === dlg.current) aoFechar(); }} onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}>
      <form className="ficha-in" onSubmit={(e) => { e.preventDefault(); criar(); }}>
        <header className="ficha-topo">
          {CAPAS[id] && <img src={CAPAS[id]} alt="" />}
          <div><h2 id="ficha-tit">{meta.nome}</h2><p>{SOBRE[id]?.[1]}</p></div>
          <button type="button" className="ficha-x" aria-label="Fechar" onClick={() => dlg.current?.close()}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </header>
        <div className="ficha-corpo">
          {!grupo && <fieldset>
            <legend>Jogadores <Ajuda dica="Quantas pessoas vão jogar. Cada uma entra pelo link da sala." /></legend>
            <div className="hp-linha">
              <div className="hp-passo" role="group" aria-label="Número de jogadores">
                <button type="button" aria-label="Menos jogadores" disabled={proximo(-1) === null} onClick={() => setN(proximo(-1)!)}>−</button>
                <output aria-live="polite">{n}</output>
                <button type="button" aria-label="Mais jogadores" disabled={proximo(1) === null} onClick={() => setN(proximo(1)!)}>+</button>
              </div>
              <span className="hp-dica">{meta.numeros ? faixa(meta) : minJog === maxJog ? `sempre ${minJog}` : `de ${minJog} a ${maxJog}, melhor com ${meta.recommended[0] === meta.recommended[1] ? meta.recommended[0] : meta.recommended.join(' a ')}`}</span>
            </div>
          </fieldset>}
          {id === 'coup' && <fieldset>
            <legend>Tema das cartas <Ajuda dica="Só muda o visual das cartas; as regras são as mesmas." /></legend>
            <div className="hp-opcoes">
              {TEMAS.map((t) => (
                <label key={t.id} className={tema === t.id ? 'is-sel' : ''}>
                  <input type="radio" name="tema" value={t.id} checked={tema === t.id} onChange={() => setTema(t.id)} />
                  <strong>{t.nome}</strong><span>{t.sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {id === 'saboteur' && <fieldset>
            <legend>Expansão <Ajuda dica="Sem a expansão o limite é 10 jogadores." /></legend>
            <div className="hp-opcoes">
              <label className={s2 ? 'is-sel' : ''}>
                <input type="checkbox" checked={s2} onChange={(e) => { setS2(e.target.checked); }} />
                <strong>Saboteur 2</strong><span>Equipes azul e verde, Chefe, Especulador, Geólogo, portas, escadas, cristais, Preso! e Roubo (3 a 12 jogadores)</span>
              </label>
            </div>
          </fieldset>}

          {id === 'unstable' && <fieldset>
            <legend>Modo <Ajuda dica="Muda a condição de vitória e o ritmo da partida." /></legend>
            <div className="hp-opcoes">
              {MODOS.map((m) => (
                <label key={m.id} className={unModo === m.id ? 'is-sel' : ''}>
                  <input type="radio" name="un-modo" checked={unModo === m.id} onChange={() => setUnModo(m.id)} />
                  <strong>{m.nome}</strong><span>{m.sub}</span>
                </label>
              ))}
            </div>
            <legend>Pacotes (opcional) <Ajuda dica="Cartas extras embaralhadas junto com o jogo base." /></legend>
            <div className="hp-opcoes">
              {PACOTES.map((p) => (
                <label key={p.id} className={exps.includes(p.id) ? 'is-sel' : ''}>
                  <input type="checkbox" checked={exps.includes(p.id)} onChange={(e) => setExps((v) => alternar(v, p.id, e.target.checked))} />
                  <strong>{p.nome}</strong><span>{p.sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {id === 'unstable-oficial' && <fieldset>
            <legend>Expansões <Ajuda dica="Pacotes oficiais embaralhados com o jogo base. O Base sempre entra." /></legend>
            <div className="hp-opcoes">
              {PACOTES_UO.map((p) => {
                const fixo = p.id === 'base';
                const marcado = fixo || exps2.includes(p.id);
                return (
                  <label key={p.id} className={marcado ? 'is-sel' : ''} aria-disabled={fixo || !p.pronto || undefined}>
                    <input type="checkbox" checked={marcado} disabled={fixo || !p.pronto}
                      onChange={(e) => setExps2((v) => alternar(v, p.id, e.target.checked))} />
                    <strong>{p.nome}{!p.pronto && ' (em breve)'}</strong><span>{p.sub}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>}

          {id === 'unstable-oficial' && <fieldset>
            <legend>Alvo e Neigh <Ajuda dica="Regra oficial (livreto): as duas opções valem, mas a mesa deve usar sempre a mesma." /></legend>
            <div className="hp-opcoes">
              {([['depois', 'Opção 2 (avançada)', 'O Neigh vem antes de escolher o alvo.'], ['antes', 'Opção 1 (fácil)', 'Declara o jogador alvo antes do Neigh.']] as const).map(([v, nome, sub]) => (
                <label key={v} className={alvoUo === v ? 'is-sel' : ''}>
                  <input type="radio" name="alvo-uo" checked={alvoUo === v} onChange={() => setAlvoUo(v)} />
                  <strong>{nome}</strong><span>{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {id === 'unstable-oficial' && <fieldset>
            <legend>Edição do Base <Ajuda dica="Muda só 9 cartas do baralho Base; as expansões são as mesmas." /></legend>
            <div className="hp-opcoes">
              {([['2', '2ª edição (padrão)', 'Mother Goose, Oracle, Necromancer, Claw Machine...'], ['1', '1ª edição', 'Extra Tail, Rainbow Mane, Puppicorn, Lasso...']] as const).map(([v, nome, sub]) => (
                <label key={v} className={edicaoUo === v ? 'is-sel' : ''}>
                  <input type="radio" name="edicao-uo" checked={edicaoUo === v} onChange={() => setEdicaoUo(v)} />
                  <strong>{nome}</strong><span>{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {id === 'monumentos' && <fieldset>
            <legend>Cartas das cidades <Ajuda dica="Muda só o nome e a arte das cidades; as regras são as mesmas." /></legend>
            <div className="hp-opcoes">
              {([['maravilhas', 'Maravilhas (padrão)', 'Gizé, Babilônia, Rodes, Petra...'], ['cidades', 'Cidades originais', 'Porto Âmbar, Serra do Sino...']] as const).map(([v, nome, sub]) => (
                <label key={v} className={visualMnt === v ? 'is-sel' : ''}>
                  <input type="radio" name="visual-mnt" checked={visualMnt === v} onChange={() => setVisualMnt(v)} />
                  <strong>{nome}</strong><span>{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {opcoes && <fieldset>
            <legend>Opções da sala</legend>
            <div className="hp-campos">
              {opcoes.map((o) => typeof o.padrao === 'boolean'
                ? <label key={o.k} className="hp-liga"><input type="checkbox" checked={Boolean(valor(o))} onChange={(e) => setOpc((x) => ({ ...x, [o.k]: e.target.checked }))} /><span>{o.nome}</span></label>
                : <label key={o.k} className="hp-campo"><span>{o.nome}</span>
                  {o.sel ? <select value={String(valor(o))} onChange={(e) => setOpc((x) => ({ ...x, [o.k]: e.target.value }))}>{o.sel.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}</select>
                    : <input type="number" inputMode="numeric" min={o.num![0]} max={o.num![1]} step={o.num![2]} value={String(valor(o))} onChange={(e) => setOpc((x) => ({ ...x, [o.k]: e.target.value }))} />}
                </label>)}
            </div>
          </fieldset>}

          {id === 'exploding-kittens' && <fieldset>
            <legend>Baralho <Ajuda dica="Cada baralho tem um limite próprio de jogadores." /></legend>
            <div className="hp-opcoes">
              {BARALHOS.map((b) => (
                <label key={b.id} className={ekBar === b.id ? 'is-sel' : ''}>
                  <input type="radio" name="ek-baralho" checked={ekBar === b.id} onChange={() => { setEkBar(b.id); }} />
                  <strong>{b.nome}</strong><span>{b.sub}</span>
                </label>
              ))}
            </div>
            <legend>Expansões (opcional) <Ajuda dica="Somam cartas ao baralho escolhido." /></legend>
            <div className="hp-opcoes">
              {EXPANSOES.map((p) => (
                <label key={p.id} className={ekExp.includes(p.id) ? 'is-sel' : ''}>
                  <input type="checkbox" checked={ekExp.includes(p.id)} onChange={(e) => setEkExp((v) => alternar(v, p.id, e.target.checked))} />
                  <strong>{p.nome}</strong><span>{p.sub}</span>
                </label>
              ))}
            </div>
          </fieldset>}

          {id === 'lobisomem' && <OpcoesLobisomem n={n} valor={lob} mudar={setLob} />}
          {id === 'bang' && <OpcoesBang n={n} valor={bangExp} mudar={setBangExp} />}

          {id === 'stop' && <TemasStop marcados={temasStop} setMarcados={setTemasStop} />}

          <CartasTurma jogo={id} turma={turma} setTurma={setTurma} />

          {id === 'coup' && <CoupOpcoes emb={emb} setEmb={setEmb} duq={duq} setDuq={setDuq} tema={tema} vars={vars} setVars={setVars} />}

          {temUltima && <button type="button" className="hp-btn" onClick={voltarPadrao}>Voltar ao padrão</button>}
        </div>
        <footer className="ficha-pe">
          <p className="ficha-resumo">{n === 1 ? '1 jogador' : `${n} jogadores`}{extras && ` · ${extras}`}</p>
          <p className={`hp-msg${msg ? ' is-erro' : ''}`} role="status" aria-live="polite">{msg}</p>
          <div className="ficha-acoes">
            <ComoJogar jogo={id} nome={meta.nome} className="hp-btn">Como jogar</ComoJogar>
            {!grupo && !aoTestar && meta.maxPlayers > 1 && <button type="button" className="hp-btn" disabled={busy} title="Modo festa: esta tela mostra o QR code; quem entrar primeiro é o líder e escolhe o jogo no celular" onClick={() => void abrirNaTv()}>Abrir na TV</button>}
            <button type="submit" className="hp-btn hp-btn--vermelho" disabled={busy}>{busy ? 'Criando sala…' : grupo ? 'Jogar com o grupo' : 'Criar sala'}</button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
