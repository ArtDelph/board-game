import { useMemo, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { analisar, anexo, podePegarLixo, temSaida, equipe, tipoCanastra, ehCoringa, type BuracoState, type Carta as C, type Jogo } from '../../../games/buraco/game';
import { curta, nomeCarta, type Face, type Naipe, type Valor } from '../baralho/Carta';
import { Mini } from '../baralho/CartaMesa';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, Ordenar, Pilha, nomeDe } from '../baralho/Mesa';
import { assento } from '../baralho/voo';
import './buraco.css';

const FIGURA: Record<number, Valor> = { 11: 'jack', 12: 'queen', 13: 'king' };
const ORD_N = { club: 0, heart: 1, spade: 2, diamond: 3, '': 4 } as const;
const ROTULO = { real: 'Real', limpa: 'Limpa', suja: 'Suja' };
const faceB = (c: C): Face => (c.v < 0 ? { verso: true } : c.v === 0 ? { valor: 'joker_red' } : { naipe: c.n as Naipe, valor: FIGURA[c.v] ?? (String(c.v) as Valor) });

/** Jogo baixado. Vira botão quando a seleção encaixa nele. */
function JogoBaixado({ j, juntar }: { j: Jogo; juntar?: () => void }) {
  const k = tipoCanastra(j);
  const dentro = (
    <>
      <span className="bu-jogo__cartas">{j.cartas.map((c) => <Mini key={c.id} face={faceB(c)} marca={c.v === 0 || (!j.limpo && ehCoringa(c)) ? 'ouro' : undefined} />)}</span>
      {(k || juntar) && <span className="bu-jogo__rot">{juntar ? 'Juntar aqui' : `Canastra ${ROTULO[k!].toLowerCase()}`}</span>}
    </>
  );
  return juntar
    ? <button type="button" className="bu-jogo" data-ok onClick={juntar}>{dentro}</button>
    : <div className="bu-jogo" data-canastra={k || undefined}>{dentro}</div>;
}

export function BuracoBoard({ G, ctx, moves, playerID, matchData, isActive }: BoardProps<BuracoState>) {
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const [porValor, setPorValor] = useState(false);
  const nome = nomeDe(matchData);
  const eu = playerID ?? null;
  const minhaVez = !!eu && isActive && ctx.currentPlayer === eu;
  const t = eu ? equipe(eu) : 0;
  const bruta = eu ? G.maos[eu] ?? [] : [];
  const mao = useMemo(() => bruta.filter((c) => c.v >= 0).sort((a, b) => (porValor ? a.v - b.v || ORD_N[a.n] - ORD_N[b.n] : ORD_N[a.n] - ORD_N[b.n] || a.v - b.v)), [bruta.map((c) => c.id).join(), porValor]); // eslint-disable-line react-hooks/exhaustive-deps
  const selCartas = marcadas.map((i) => mao.find((c) => c.id === i)).filter((c): c is C => !!c);
  const sel = selCartas.map((c) => c.id);
  const fimMao = G.etapa === 'fimMao';
  const comprando = minhaVez && G.etapa === 'comprar', jogando = minhaVez && G.etapa === 'jogar';
  const lixoTopo = G.lixo[G.lixo.length - 1];
  const obrigada = jogando && G.obrigada !== null ? mao.find((c) => c.id === G.obrigada) : undefined;

  /** O lixo só pode ser pego se a carta de cima entrar num jogo já e ainda der para terminar a vez. */
  const podeLixo = useMemo(() => {
    return comprando && !!eu && podePegarLixo(G, eu);
  }, [comprando, eu, G]);

  /** Sem canastra (e com o morto já pego), não dá para ficar com 1 carta ou menos. */
  const trava = (jogosDepois: { cartas: C[] }[], resta: number) => G.mortoTomado[t] && resta <= 1 && !jogosDepois.some((j) => j.cartas.length >= 7);
  const analise = selCartas.length >= 3 ? analisar(selCartas) : null;
  const valida = !!analise?.ok;
  const travaBaixar = valida && trava([...G.jogos[t], { cartas: selCartas }], mao.length - sel.length);
  /** Baixar isto deixaria a carta do lixo, que é obrigatória, sem jogo possível. */
  const prendeLixo = valida && !!obrigada && !sel.includes(obrigada.id) && !travaBaixar
    && !temSaida([...G.jogos[t], { cartas: analise!.ordem!, tipo: analise!.tipo!, limpo: !!analise!.limpo, naipe: analise!.naipe }], mao.filter((c) => !sel.includes(c.id)), obrigada.id, G.mortoTomado[t]);
  const encaixa = (j: Jogo) => jogando && sel.length > 0 && !!anexo(j, selCartas) && !trava(G.jogos[t].map((x) => (x === j ? { cartas: [...x.cartas, ...selCartas] } : x)), mao.length - sel.length);
  const travaDescarte = sel.length === 1 && mao.length === 1 && trava(G.jogos[t], 0);

  const alternar = (id: number) => setMarcadas(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const jogar = (f: () => void) => { f(); setMarcadas([]); };
  const i = eu ? ctx.playOrder.indexOf(eu) : 0;
  const outros = ctx.playOrder.map((_, k) => ctx.playOrder[(i + k) % ctx.playOrder.length]).filter((p) => p !== eu);
  const duplas = ctx.playOrder.length === 4;
  const rotuloEq = (e: number) => (!duplas ? (eu && e === t ? 'Você' : nome(String(e))) : eu ? (e === t ? 'Nós' : 'Eles') : `Equipe ${e + 1}`);
  const fez = (e: number, um: string, nos: string, eles: string) => `${rotuloEq(e)} ${!duplas || !eu ? um : e === t ? nos : eles}`;

  const status = ctx.gameover ? `Fim de jogo: ${fez(equipe(ctx.gameover.winner), 'venceu', 'vencemos', 'venceram')}!`
    : fimMao ? (G.bateu === null ? 'O monte acabou' : fez(G.bateu, 'bateu', 'batemos', 'bateram'))
    : minhaVez ? (comprando ? 'Compre do monte ou pegue o lixo' : 'Baixe jogos e descarte 1 carta') : `Vez de ${nome(ctx.currentPlayer)}`;
  const dica = obrigada ? `Use ${curta(faceB(obrigada))} do lixo num jogo antes de descartar.`
    : comprando ? (G.lixo.length && !podeLixo ? 'O lixo não serve: a carta de cima não entra em jogo.' : 'Toque no monte ou no lixo.')
    : !jogando ? (sel.length ? `${sel.length} marcada${sel.length > 1 ? 's' : ''}` : '')
    : prendeLixo ? 'Assim a carta do lixo fica sem jogo: use ela primeiro.'
    : travaBaixar || travaDescarte ? 'Falta uma canastra para ficar sem cartas.'
    : sel.length === 0 ? 'Marque as cartas na mão.'
    : G.jogos[t].some(encaixa) ? 'Toque no jogo realçado para juntar.'
    : sel.length === 1 ? 'Descartar encerra a sua vez.' : valida ? 'Jogo válido: pode baixar.' : 'Essas cartas não formam jogo.';
  const ultimo = G.log[G.log.length - 1];
  const antes = ctx.playOrder[(ctx.playOrder.indexOf(ctx.currentPlayer) - 1 + ctx.playOrder.length) % ctx.playOrder.length];

  const jogosDe = (e: number) => (
    <section key={e} className="mb-papel bu-jogos">
      <h3>{e === t && eu ? (!duplas ? 'Seus jogos' : 'Jogos da sua dupla') : eu ? 'Jogos dos adversários' : `Jogos da equipe ${e + 1}`} <span>morto {G.mortoTomado[e] ? 'pego' : 'disponível'}</span></h3>
      <div className="bu-fila">
        {G.jogos[e].length === 0 && <span>Nenhum jogo ainda.</span>}
        {G.jogos[e].map((j, k) => <JogoBaixado key={k} j={j} juntar={eu && e === t && encaixa(j) ? () => jogar(() => moves.anexar(k, sel)) : undefined} />)}
      </div>
    </section>
  );

  return (
    <Mesa classe="bu-mesa" titulo="Buraco" status={status} minha={minhaVez}
      info={<>{[t, 1 - t].map((e) => <span key={e}>{rotuloEq(e)} <b className="bu-pontos">{G.pontos[e]}</b></span>)}<span>Meta {G.meta}</span><span>Rodada {G.mao}</span></>}
      nAdv={outros.length}
      adv={outros.map((p) => <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={!fimMao && ctx.currentPlayer === p} parceiro={!!eu && equipe(p) === t} />)}
      centro={fimMao && G.resumo ? (
        <div className="mb-papel mb-fim">
          <table className="mb-tabela mb-tabela--total">
            <thead><tr><th /><th>{rotuloEq(0)}</th><th>{rotuloEq(1)}</th></tr></thead>
            <tbody>
              {([['baixado', 'Cartas baixadas', 1], ['canastras', 'Canastras', 1], ['bate', 'Bater', 1], ['mao', 'Cartas na mão', -1], ['morto', 'Morto não pego', -1], ['total', 'Total da rodada', 1]] as const).map(([k, rot, s]) => (
                <tr key={k}><td>{rot}</td>{G.resumo!.map((r, e) => <td key={e}>{r[k] ? s * r[k] : 0}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="mb-pilhas bu-pilhas">
            <Pilha tipo="monte" n={Math.max(1, G.monte.length)} rotulo={comprando ? 'Comprar' : `Monte: ${G.monte.length}`} pode={comprando} acao="Comprar 1 carta do monte" onClick={() => jogar(() => moves.comprar())} />
            <Pilha tipo="descarte" n={G.lixo.length} topo={lixoTopo ? { id: `b${lixoTopo.id}`, face: faceB(lixoTopo) } : null} de={assento(antes)} rotulo={podeLixo ? `Pegar ${G.lixo.length}` : `Lixo: ${G.lixo.length}`}
              pode={podeLixo} acao={`Pegar todo o lixo (${G.lixo.length} cartas)`} onClick={() => jogar(() => moves.pegarLixo())} />
          </div>
          {jogosDe(t)}{jogosDe(1 - t)}
        </>
      )}
      mao={eu && (
        <Mao de='[data-pilha="monte"]' sel={sel.map(String)} dica={dica} vazia="Sem cartas na mão." eu={<Eu p={eu} nome={nome(eu)} vez={minhaVez && !fimMao}>{mao.length}</Eu>}
          extra={<Ordenar porValor={porValor} trocar={() => setPorValor(!porValor)} />}
          itens={mao.map((c) => ({ id: String(c.id), voo: `b${c.id}`, face: faceB(c), marca: c.id === G.obrigada && jogando ? 'ouro' : undefined, titulo: ehCoringa(c) ? `${nomeCarta(faceB(c))}, curinga` : undefined }))}
          onToque={fimMao ? undefined : (id) => alternar(Number(id))} />
      )}
      base={fimMao ? (!ctx.gameover && (minhaVez
        ? <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.proximaMao()}>Próxima rodada</button>
        : <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} começar a próxima rodada.</span>)
      ) : jogando ? (
        <>
          <button type="button" className="mb-btn mb-btn--ouro" disabled={!valida || travaBaixar || prendeLixo} title="Baixar as cartas selecionadas como jogo novo (mín. 3)" onClick={() => jogar(() => moves.baixar(sel))}>Baixar jogo</button>
          <button type="button" className="mb-btn mb-btn--jogar" disabled={sel.length !== 1 || !!obrigada || travaDescarte} title="Descartar a carta selecionada e passar a vez" onClick={() => jogar(() => moves.descartar(sel[0]))}>{sel.length === 1 ? `Descartar ${curta(faceB(selCartas[0]))}` : 'Descartar'}</button>
          {sel.length > 0 && <button type="button" className="mb-btn mb-btn--papel" onClick={() => setMarcadas([])}>Limpar</button>}
        </>
      ) : <span className="mb-lance" aria-live="polite">{ultimo ? `${ultimo.p === eu ? 'Você' : nome(ultimo.p)} ${ultimo.txt}` : ''}</span>} />
  );
}
