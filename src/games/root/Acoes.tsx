// Ações de quem está na vez. Cada ação lista os campos que pede; o mapa e a mão preenchem parte deles.
import { useEffect, useState } from 'react';
import type { Acao, Args } from '../../../games/root/game';
import { CARTA, COLUNAS, naipeDe, serve, contar, reserva, temPecas, TIPOS_DE_TRAMA, type Estado, type Local, mapaDe, alcancaveis, fechados } from '../../../games/root/estado';
import { IDS, type Faccao } from '../../../games/root/tabuleiro';
import { opcoesDeNovoPoleiro } from '../../../games/root/aguias';
import { custoDeSimpatia } from '../../../games/root/alianca';
import { serrarias as serrariasAtivas, recrutadores as recrutadoresAtivos } from '../../../games/root/marquesa';
import { quantosRenova, TIPOS_DE_ITEM } from '../../../games/root/malandro';
import { FACCAO, Icone, NAIPE, nomeCarta, nomeDaPeca, nomeMissao } from './arte';
import { Copias, Sel, Varios, type Opcao } from './Campos';
import { vale } from './regras';

type Campo = 'clareira' | 'de' | 'para' | 'n' | 'alvo' | 'atacante' | 'aliado' | 'coluna' | 'tipo' | 'mao' | 'pendente' | 'apoiadores2' | 'apoiadores'
  | 'trama' | 'naipe' | 'onde' | 'local' | 'item' | 'tomar' | 'itens' | 'renovar' | 'premio' | 'peca' | 'missao' | 'dominio' | 'descarte' | 'coringa' | 'virada' | 'coagido' | 'trapaca' | 'madeira' | 'recrutas';

interface Def { id: string; acao: Acao; rotulo: string; desc: string; campos: Campo[]; fixo?: Args }
const D = (acao: Acao, rotulo: string, desc: string, campos: Campo[] = [], fixo?: Args, id: string = acao): Def => ({ id, acao, rotulo, desc, campos, fixo });
/** Ícone de cada ação (peças e itens do jogo). */
const ICONE: Partial<Record<Acao, string>> = {
  mover: 'bota', marchar: 'bota', deslizar: 'bota', sapateiro: 'bota', batalhar: 'espada', comando: 'espada', golpe: 'besta',
  fabricar: 'martelo', consertar: 'martelo', construir: 'oficina', sobretrabalho: 'madeira', acaoExtra: 'bule', recrutar: 'recrutador',
  decretar: 'poleiro', cumprir: 'poleiro', revoltar: 'base', espalhar: 'simpatia', organizar: 'simpatia', mobilizar: 'bolsa', treinar: 'base',
  renovar: 'bule', mercado: 'moedas', desobstruir: 'martelo', explorar: 'ruina', ajudar: 'bolsa', missao: 'moedas', especial: 'tocha', ativarDominio: 'fortaleza', pegarDominio: 'fortaleza',
  melhoria: 'moedas', virar: 'trama', tramar: 'trama', trapacear: 'trama', expor: 'trama',
};
const COLUNA = { recrutar: 'Recrutar', mover: 'Mover', batalhar: 'Batalhar', construir: 'Construir' } as const;
const FASE = { preparo: 'Preparo', alvorada: 'Amanhecer', dia: 'Dia', noite: 'Anoitecer' } as const;

/** O que dá para tentar nesta fase. */
function lista(G: Estado, pid: string): Def[] {
  const p = G.jogadores[pid];
  const f = p.faccao;
  const t = G.turno;
  const r: Def[] = [];
  for (const c of p.area) {
    const id = CARTA[c].id;
    const precisaAlvo = id === 'banco-toca' || id === 'maos-ao-alto' || id === 'decodificadores';
    if (precisaAlvo || id === 'reivindicacao-real' || id === 'coletor-impostos') {
      r.push(D('melhoria', CARTA[c].nome, CARTA[c].efeito, precisaAlvo ? ['alvo'] : id === 'coletor-impostos' ? ['clareira'] : [], { carta: c }, `melhoria-${c}`));
    }
    if (id === 'comando' && G.fase === 'dia') r.push(D('comando', 'Comando', CARTA[c].efeito, ['clareira', 'alvo']));
    if (id === 'sapateiro' && G.fase === 'noite') r.push(D('sapateiro', 'Sapateiro', CARTA[c].efeito, f === 'malandro' ? ['para'] : ['de', 'para', 'n']));
  }
  const mover: Campo[] = ['de', 'para', 'n'];
  if (G.marcos.mercado !== undefined && !G.turno.negociou && temPecas(G, G.marcos.mercado, f)) {
    r.push(D('mercado', 'Mercado Negro', 'Troque uma carta da mão por uma das viradas (sem ver antes).', ['mao', 'virada']));
  }
  if (G.fase === 'dia' && !G.turno.desobstruiu && fechados(G).length) {
    r.push(D('desobstruir', 'Liberar caminho', 'Gaste uma carta para abrir um caminho fechado com peça sua numa ponta: 1 PV (uma vez por turno).', ['de', 'para', 'mao']));
  }
  // Exposição: qualquer inimigo dos Corvos, no seu turno, se houver trama fechada onde tem peças.
  if (f !== 'corvos' && IDS.some((i) => G.clareiras[i].trama && !G.clareiras[i].trama!.aberta && temPecas(G, i, f))) {
    r.push(D('expor', 'Expor trama', 'Mostre uma carta do naipe e adivinhe a trama. Errando, a carta vai para os Corvos.', ['clareira', 'mao', 'trama']));
  }
  if (f === 'corvos') {
    if (G.fase === 'alvorada') {
      r.push(D('fabricar', 'Fabricar', 'Antes de revelar e recrutar; cada trama no mapa é uma peça de fabricação.', ['mao']),
        D('virar', 'Revelar trama', 'Onde houver um corvo: 1 PV por trama revelada no mapa.', ['clareira']),
        D('recrutar', 'Recrutar', 'Gaste uma carta: um corvo em cada clareira do naipe (uma vez).', ['mao', 'naipe', 'onde']));
    }
    if ((G.fase === 'dia' && t.acoes > 0) || (G.fase === 'noite' && !t.exerceu)) {
      const aviso = G.fase === 'noite' ? ' No lugar de comprar cartas.' : '';
      r.push(D('mover', 'Mover', `Sem precisar governar.${aviso}`, mover), D('batalhar', 'Batalhar', `Escolha a clareira e o alvo.${aviso}`, ['clareira', 'alvo']),
        D('tramar', 'Tramar', `Tira 1 corvo, mais 1 por trama já posta no turno.${aviso}`, ['clareira', 'trama']),
        D('trapacear', 'Trapacear', `Troca duas tramas (ambas abertas ou fechadas).${aviso}`, ['de', 'para']));
    }
    return r;
  }
  if (G.fase === 'dia') {
    r.push(D('fabricar', 'Fabricar', 'Toque numa carta da mão e fabrique com suas peças de fabricação.', ['mao']));
    if (p.dominio === null && p.mao.some((c) => CARTA[c]?.tipo === 'dominio')) r.push(D('ativarDominio', 'Ativar Domínio', 'Com 10+ PV: troca a pontuação por uma condição de vitória (o Malandro faz coalizão).', f === 'malandro' ? ['mao', 'alvo'] : ['mao']));
    if (G.disponiveis.length) r.push(D('pegarDominio', 'Pegar Domínio', 'Gaste uma carta do mesmo naipe (toque nela na mão).', ['dominio', 'mao']));
    if (f === 'marquesa') {
      if (t.marcha) r.push(D('mover', '2º movimento da Marcha', 'Não gasta outra ação.', mover));
      r.push(D('marchar', 'Marchar', 'Até dois movimentos por uma ação.', mover), D('batalhar', 'Batalhar', 'Escolha a clareira e o alvo.', ['clareira', 'alvo']),
        D('recrutar', 'Recrutar', 'Um guerreiro em cada recrutador (uma vez por turno).', ['recrutas']), D('construir', 'Construir', 'Paga com madeira ligada por clareiras que você governa.', ['clareira', 'tipo']),
        D('sobretrabalho', 'Sobretrabalho', 'Gaste uma carta do naipe da serraria para pôr 1 madeira.', ['mao', 'clareira']), D('acaoExtra', 'Ação extra', 'Gaste uma carta de pássaro para ter mais uma ação.', ['mao']));
    }
    if (f === 'aguias') r.push(D('cumprir', 'Cumprir o Decreto', 'Resolva as cartas da coluna atual.', ['pendente', ...(t.coluna === 1 ? mover : t.coluna === 2 ? ['clareira', 'alvo'] as Campo[] : ['clareira'] as Campo[])]));
    if (f === 'alianca') r.push(D('mobilizar', 'Mobilizar', 'Uma carta da mão vira apoiador.', ['mao']), D('treinar', 'Treinar', 'Gaste uma carta do naipe de uma base para ganhar 1 oficial.', ['mao', 'clareira']));
    if (f === 'malandro') {
      r.push(D('mover', 'Mover', 'Gasta 1 bota (+1 em clareira hostil). Aliados podem ir junto.', ['para', 'aliado']),
        D('batalhar', 'Batalhar', 'Gasta 1 espada.', ['alvo', 'aliado']),
        D('explorar', 'Explorar ruína', 'Gasta 1 tocha e pega o item.'),
        D('ajudar', 'Ajudar', 'Vire 1 item e dê uma carta do naipe da clareira.', ['alvo', 'item', 'mao', 'tomar']),
        D('missao', 'Cumprir missão', 'Gaste os dois itens na clareira do naipe.', ['missao', 'premio', ...(G.personagem === 'aventureiro' ? ['coringa'] as Campo[] : []), ...(G.personagem === 'trapaceiro' && !G.turno.trapaceou ? ['trapaca'] as Campo[] : [])]),
        D('golpe', 'Golpe', 'Gasta a besta: remove 1 guerreiro (ou construção/ficha se não houver).', ['alvo', 'peca']),
        D('consertar', 'Consertar', 'Gasta 1 martelo.', ['item']));
      const especiais: Partial<Record<string, [string, string, Campo[]]>> = {
        ladrao: ['Roubo', '1 tocha: pegue uma carta aleatória de quem está na sua clareira.', ['alvo']],
        funileiro: ['Dia de Trabalho', '1 tocha: pegue do descarte uma carta do naipe da clareira.', ['descarte']],
        andarilho: ['Esconderijo', '1 tocha: conserte até 3 itens e encerre o Dia.', ['itens']],
        patife: ['Terra Arrasada', 'Deixe 1 tocha: remove as peças inimigas e fecha a clareira.', []],
        vagante: ['Instigar', '1 tocha: force uma batalha na sua clareira.', ['atacante', 'alvo']],
        gaviao: ['Planar', '1 tocha: vá para qualquer clareira.', ['local']],
        gladiador: ['Duelo', 'Gaste e danifique um item: remova 1 guerreiro daqui e compre 1 carta.', ['item', 'alvo']],
        carcereiro: ['Coagir', 'Gaste uma carta do naipe da clareira no lugar de um item (perde 1 PV depois da ação).', ['mao', 'coagido']],
      };
      const e = especiais[G.personagem!];
      if (e) r.push(D('especial', e[0], e[1], e[2]));
    }
  }
  if (f === 'aguias' && G.fase === 'alvorada') r.push(D('decretar', 'Pôr no Decreto', 'Até 2 cartas (só 1 de pássaro). Obrigatório pôr ao menos 1.', ['mao', 'coluna']));
  if (f === 'alianca') {
    if (G.fase === 'alvorada') r.push(D('revoltar', 'Revolta', '2 apoiadores do naipe: limpa a clareira simpática e põe uma base.', ['clareira', 'apoiadores2']), D('espalhar', 'Espalhar simpatia', 'Gaste apoiadores do naipe da clareira.', ['clareira', 'apoiadores']));
    if (G.fase === 'noite') r.push(D('mover', 'Mover (operação)', 'Usa 1 oficial.', mover), D('batalhar', 'Batalhar (operação)', 'Usa 1 oficial.', ['clareira', 'alvo']), D('recrutar', 'Recrutar (operação)', '1 guerreiro numa base.', ['clareira']), D('organizar', 'Organizar (operação)', 'Troca 1 guerreiro por simpatia.', ['clareira']));
  }
  if (f === 'malandro' && G.fase === 'alvorada') r.push(D('renovar', 'Renovar itens', 'Desvire 3 itens (+2 por chá na trilha).', ['renovar']), D('deslizar', 'Deslizar', 'Vá para uma clareira ou floresta vizinha, sem gastar.', ['local']));
  return r;
}

export interface Sel_ { carta?: number; clareira?: number; para?: number; floresta?: number }
interface Props { G: Estado; pid: string; nome: (p: string) => string; mapa: Sel_; setMapa: (s: Sel_) => void; aoAbrir: (doisToques: boolean) => void; agir: (acao: Acao, args: Args) => void }

export function Acoes({ G, pid, nome, mapa, setMapa, aoAbrir, agir }: Props) {
  const [aberta, setAberta] = useState<string | null>(null);
  const [v, setV] = useState<Record<string, string | undefined>>({});
  const [varios, setVarios] = useState<number[]>([]);
  const p = G.jogadores[pid];
  const f = p.faccao;
  const t = G.turno;
  const defs = lista(G, pid);
  const def = defs.find((d) => d.id === aberta);
  const tem = (c: Campo) => !!def?.campos.includes(c);
  const origemEDestino = tem('de');
  useEffect(() => { aoAbrir(origemEDestino); return () => aoAbrir(false); }, [origemEDestino, aoAbrir]);
  const abrir = (id: string) => { setAberta(aberta === id ? null : id); setV({}); setVarios([]); };
  const set = (k: string) => (x: string | undefined) => setV({ ...v, [k]: x });
  const numero = (x: string | undefined) => (x === undefined ? undefined : Number(x));

  const clareira = mapa.clareira;
  const origem = f === 'malandro' && G.local && 'clareira' in G.local ? G.local.clareira : clareira;
  const clareiras: Opcao[] = IDS.map((i) => [i, `${i} (${NAIPE[naipeDe(G, i)].nome})`]);
  const outros: Opcao[] = G.ordem.filter((x) => x !== pid || tem('atacante')).map((x) => [x, `${nome(x)} · ${FACCAO[G.jogadores[x].faccao].nome}`]);
  const itensMochila = G.mochila.map((i) => `${nomeDaPeca(i.tipo)}${i.virado ? ' (virado)' : ''}${i.danificado ? ' (quebrado)' : ''}`);
  const nRenova = quantosRenova(G);

  // Alvorada/anoitecer: o "avançar" às vezes pede escolhas.
  const vagasMadeira = 8 - contar(G, 'madeira');
  const serrarias = serrariasAtivas(G);
  const recrutas = recrutadoresAtivos(G);
  const pedeMadeira = f === 'marquesa' && G.fase === 'alvorada' && serrarias.length > vagasMadeira && vagasMadeira > 0;
  const novoPoleiro = f === 'aguias' && G.fase === 'alvorada' ? opcoesDeNovoPoleiro(G) : [];
  const [onde, setOnde] = useState<number[]>([]);
  const avancarArgs: Args = pedeMadeira ? { clareiras: onde.map((k) => serrarias[k]) } : novoPoleiro.length ? { clareira } : {};
  const podeAvancar = vale(G, pid, { acao: 'avancar', args: avancarArgs });
  const rotuloAvancar = G.fase === 'alvorada' ? 'Ir para o Dia' : G.fase === 'dia' ? (f === 'aguias' && t.coluna < 0 ? 'Cumprir o Decreto' : 'Ir para o Anoitecer') : 'Encerrar a vez';

  const destino = v.destino ? (v.destino.startsWith('f') ? { floresta: Number(v.destino.slice(1)) } : { clareira: Number(v.destino.slice(1)) }) as Local : undefined;
  const aliado = v.aliado as Faccao | undefined;
  const args: Args = def ? {
    carta: def.fixo?.carta ?? (tem('pendente') ? numero(v.pendente) : tem('descarte') ? numero(v.descarte) : mapa.carta),
    clareira, // no Decreto, a origem do movimento também vem daqui
    de: clareira, para: f === 'malandro' || tem('de') ? mapa.para ?? (tem('de') ? undefined : clareira) : undefined,
    n: tem('virada') ? numero(v.virada) ?? 0 : aliado ? numero(v.n) ?? 1 : numero(v.n) ?? (tem('n') ? 1 : undefined),
    alvo: v.alvo, atacante: v.atacante, aliado,
    coluna: v.coluna as Args['coluna'], tipo: v.tipo as Args['tipo'],
    cartas: tem('apoiadores') || tem('apoiadores2') ? varios.map((k) => G.apoiadores[k]) : undefined,
    local: tem('local') ? destino ?? (mapa.floresta !== undefined ? { floresta: mapa.floresta } : clareira ? { clareira } : undefined) : undefined,
    item: numero(v.item), tomar: (tem('coagido') ? v.coagido : v.tomar) as Args['tomar'], coringa: numero(v.coringa),
    itens: tem('renovar') || tem('itens') || (tem('trapaca') && varios.length) ? varios : undefined,
    premio: v.premio as Args['premio'], peca: v.peca, missao: numero(v.missao), dominio: numero(v.dominio),
    clareiras: (tem('recrutas') && recrutas.length > reserva(G, f)) ? varios.map((k) => recrutas[k]) : tem('onde') && varios.length ? varios : undefined,
    trama: v.trama as Args['trama'], naipe: v.naipe as Args['naipe'],
    ...def.fixo,
  } : {};
  const ok = !!def && vale(G, pid, { acao: def.acao, args });
  const confirmar = () => { if (!def) return; agir(def.acao, args); setV({}); setVarios([]); setMapa({}); };

  return (
    <section className="rt-acoes" aria-label="Ações">
      <header><strong>{FASE[G.fase]}</strong>{f === 'marquesa' && G.fase === 'dia' && <span>Ações: {t.acoes}</span>}{f === 'alianca' && G.fase === 'noite' && <span>Operações: {G.oficiais - t.operacoes}</span>}{f === 'corvos' && G.fase === 'dia' && <span>Ações: {t.acoes}</span>}{f === 'aguias' && G.fase === 'dia' && t.coluna >= 0 && t.coluna < 4 && <span>Coluna: {COLUNA[COLUNAS[t.coluna]]}</span>}</header>
      <div className="rt-botoes">
        {defs.map((d) => <button type="button" key={d.id} title={d.desc} data-ativa={aberta === d.id || undefined} onClick={() => abrir(d.id)}><Icone peca={ICONE[d.acao] ?? 'tocha'} s={18} />{d.rotulo}</button>)}
      </div>
      {def && (
        <div className="rt-form">
          <p>{def.desc} {(tem('clareira') || tem('de') || tem('para') || tem('local')) && <em>Toque no mapa para escolher.</em>}</p>
          {tem('mao') && <p>Carta: <strong>{mapa.carta ? nomeCarta(mapa.carta) : 'toque numa carta da sua mão'}</strong></p>}
          {tem('pendente') && <Sel rotulo="Carta do Decreto" valor={v.pendente} onChange={set('pendente')} opcoes={t.pendentes.map((c, k) => [c, `${nomeCarta(c)}${k ? ` #${k + 1}` : ''}`])} />}
          {tem('de') && <Sel rotulo="De" valor={clareira} opcoes={clareiras} onChange={(x) => setMapa({ ...mapa, clareira: numero(x), para: undefined })} />}
          {tem('clareira') && <Sel rotulo="Clareira" valor={clareira} opcoes={clareiras} onChange={(x) => setMapa({ ...mapa, clareira: numero(x) })} />}
          {tem('para') && <Sel rotulo="Para" valor={f === 'malandro' ? mapa.para ?? clareira : mapa.para} opcoes={clareiras.filter(([i]) => def.acao === 'trapacear' || !origem || (def.acao === 'desobstruir' ? fechados(G).some((c) => c.includes(origem) && c.includes(Number(i))) : alcancaveis(G, f, origem).includes(Number(i))))} onChange={(x) => setMapa({ ...mapa, para: numero(x) })} />}
          {tem('local') && <Sel rotulo="Destino" valor={v.destino} onChange={set('destino')} opcoes={[...clareiras.map(([i, n]) => [`c${i}`, `Clareira ${n}`] as Opcao), ...mapaDe(G).florestas.map((x, i) => [`f${i}`, `Floresta ${i + 1} (${x.join(', ')})`] as Opcao)]} />}
          {tem('n') && <Sel rotulo="Guerreiros" valor={v.n ?? 1} onChange={set('n')} opcoes={Array.from({ length: Math.max(1, (clareira && G.clareiras[clareira].guerreiros[f]) || 1) }, (_, i) => [i + 1, String(i + 1)])} />}
          {tem('atacante') && <Sel rotulo="Quem ataca" valor={v.atacante} onChange={set('atacante')} opcoes={outros} />}
          {tem('alvo') && <Sel rotulo={tem('atacante') ? 'Quem defende' : 'Jogador'} valor={v.alvo} onChange={set('alvo')}
            opcoes={outros.filter(([x]) => !((def.acao === 'batalhar' || def.acao === 'comando') && origem) || temPecas(G, origem, G.jogadores[x].faccao))} />}
          {tem('aliado') && <><Sel rotulo="Aliado junto" valor={v.aliado} onChange={set('aliado')} opcoes={(Object.entries(G.relacoes)).filter(([, n]) => n === 3).map(([x]) => [x, FACCAO[x as Faccao].nome])} />
            {v.aliado && def.acao === 'mover' && <Sel rotulo="Quantos" valor={v.n ?? 1} onChange={set('n')} opcoes={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, String(n)])} />}</>}
          {tem('coluna') && <Sel rotulo="Coluna" valor={v.coluna} onChange={set('coluna')} opcoes={COLUNAS.map((c) => [c, COLUNA[c]])} />}
          {tem('tipo') && <Sel rotulo="Construção" valor={v.tipo} onChange={set('tipo')} opcoes={['serraria', 'oficina', 'recrutador'].map((x) => [x, nomeDaPeca(x)])} />}
          {(tem('apoiadores') || tem('apoiadores2')) && <Copias rotulo="Apoiadores" itens={G.apoiadores} max={tem('apoiadores2') ? 2 : clareira ? custoDeSimpatia(G, clareira) : 4} valor={varios} onChange={setVarios}
            mostrar={(c) => <span style={{ opacity: clareira && !serve(c, naipeDe(G, clareira)) ? 0.45 : 1 }}>{nomeCarta(c)}</span>} />}
          {tem('recrutas') && recrutas.length > reserva(G, f) && <Copias rotulo="Onde recrutar" itens={recrutas} max={reserva(G, f)} valor={varios} onChange={setVarios} mostrar={(i) => `Clareira ${i}`} />}
          {tem('trama') && <Sel rotulo="Trama" valor={v.trama} onChange={set('trama')} opcoes={TIPOS_DE_TRAMA.map((x) => [x, nomeDaPeca(x)])} />}
          {tem('naipe') && mapa.carta && CARTA[mapa.carta]?.naipe === 'passaro' && <Sel rotulo="Naipe" valor={v.naipe} onChange={set('naipe')} opcoes={['raposa', 'coelho', 'rato'].map((x) => [x, x])} />}
          {tem('onde') && reserva(G, f) < 4 && <Varios rotulo="Onde (se faltarem corvos)" max={reserva(G, f)} valor={varios} onChange={setVarios} opcoes={IDS.map((i) => [i, `${i} (${NAIPE[naipeDe(G, i)].nome})`])} />}
          {tem('item') && <Sel rotulo="Item" valor={v.item} onChange={set('item')} opcoes={itensMochila.map((n, i) => [i, n])} />}
          {tem('coringa') && <Sel rotulo="Improviso (opcional)" valor={v.coringa} onChange={set('coringa')} opcoes={itensMochila.map((n, i) => [i, n])} />}
          {tem('tomar') && v.alvo && G.jogadores[v.alvo].itens.length > 0 && <Sel rotulo="Pegar item dele(a)" valor={v.tomar} onChange={set('tomar')} opcoes={[...new Set(G.jogadores[v.alvo].itens)].map((x) => [x, nomeDaPeca(x)])} />}
          {tem('renovar') && <Varios rotulo="Itens virados" max={nRenova} valor={varios} onChange={setVarios} opcoes={G.mochila.flatMap((i, k) => (i.virado ? [[k, itensMochila[k]] as [number, string]] : []))} />}
          {tem('virada') && <Sel rotulo="Carta virada" valor={v.virada ?? 0} onChange={set('virada')} opcoes={G.mercado.map((_, k) => [k, `Virada ${k + 1}`])} />}
          {tem('coagido') && <Sel rotulo="Fazer de qual item" valor={v.coagido} onChange={set('coagido')} opcoes={TIPOS_DE_ITEM.map((x) => [x, nomeDaPeca(x)])} />}
          {tem('trapaca') && <Varios rotulo="Trapaça (opcional): 2 itens quaisquer" max={2} valor={varios} onChange={setVarios} opcoes={G.mochila.flatMap((i, k) => (!i.virado && !i.danificado ? [[k, itensMochila[k]] as [number, string]] : []))} />}
          {tem('itens') && <Varios rotulo="Consertar" max={3} valor={varios} onChange={setVarios} opcoes={G.mochila.flatMap((i, k) => (i.danificado ? [[k, itensMochila[k]] as [number, string]] : []))} />}
          {tem('missao') && <Sel rotulo="Missão" valor={v.missao} onChange={set('missao')} opcoes={G.missoes.map((m) => [m, nomeMissao(m)])} />}
          {tem('premio') && <Sel rotulo="Prêmio" valor={v.premio} onChange={set('premio')} opcoes={[['pontos', 'Pontos'], ['cartas', '2 cartas']]} />}
          {tem('peca') && <Sel rotulo="Peça (se não houver guerreiro)" valor={v.peca} onChange={set('peca')} opcoes={['serraria', 'oficina', 'recrutador', 'poleiro', 'base', 'fortaleza', 'madeira', 'simpatia', 'trama'].map((x) => [x, nomeDaPeca(x)])} />}
          {tem('dominio') && <Sel rotulo="Domínio" valor={v.dominio} onChange={set('dominio')} opcoes={G.disponiveis.map((c) => [c, nomeCarta(c)])} />}
          {tem('descarte') && <Sel rotulo="Carta do descarte" valor={v.descarte} onChange={set('descarte')} opcoes={G.descarte.filter((c) => CARTA[c].tipo !== 'dominio' && (!origem || serve(c, naipeDe(G, origem)))).map((c) => [c, nomeCarta(c)])} />}
          <button type="button" className="rt-ok" disabled={!ok} onClick={confirmar}>Confirmar {def.rotulo.toLowerCase()}</button>
        </div>
      )}
      <div className="rt-avancar">
        {pedeMadeira && <Copias rotulo="Onde pôr madeira" itens={serrarias} max={vagasMadeira} valor={onde} onChange={setOnde} mostrar={(i) => `Clareira ${i}`} />}
        {novoPoleiro.length > 0 && <Sel rotulo={`Novo poleiro (${novoPoleiro.join(', ')})`} valor={clareira} opcoes={novoPoleiro.map((i) => [i, String(i)])} onChange={(x) => setMapa({ ...mapa, clareira: numero(x) })} />}
        <button type="button" className="rt-ok" disabled={!podeAvancar} onClick={() => { agir('avancar', avancarArgs); setAberta(null); setOnde([]); setMapa({}); }}>{rotuloAvancar}</button>
        {!podeAvancar && <span>{f === 'aguias' && G.fase === 'alvorada' ? 'Ponha uma carta no Decreto (e escolha o poleiro, se preciso).' : f === 'malandro' && G.fase === 'alvorada' ? 'Renove os itens primeiro.' : f === 'aguias' && G.fase === 'dia' ? 'Termine o Decreto.' : 'Faça a escolha pedida.'}</span>}
      </div>
    </section>
  );
}
