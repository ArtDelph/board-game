import { useLayoutEffect, useRef, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { opcoes, naipeDe, valorDe, time, type EscopaState } from '../../../games/escopa/game';
import { curta, faceDe, nomeCarta } from '../baralho/Carta';
import { CartaMesa } from '../baralho/CartaMesa';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa, nomeDe } from '../baralho/Mesa';
import { assento, capturar } from '../baralho/voo';
import './escopa.css';

const ordNaipe = ['diamond', 'club', 'heart', 'spade'];

export function EscopaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<EscopaState>) {
  const [sel, setSel] = useState<string | null>(null);
  const [esc, setEsc] = useState<string[]>([]);
  const nome = nomeDe(matchData);
  const eu = playerID ?? ctx.playOrder[0];
  const n = ctx.numPlayers;
  const rivais = Array.from({ length: n - 1 }, (_, i) => String((Number(eu) + i + 1) % n));
  const minha = !!playerID && ctx.currentPlayer === playerID && G.etapa === 'jogando';
  const mao = [...(G.maos[eu] ?? [])].filter((c) => c !== 'x').sort((a, b) => ordNaipe.indexOf(naipeDe(a)) - ordNaipe.indexOf(naipeDe(b)) || valorDe(a) - valorDe(b));
  const meuTime = time(eu);
  const carta = minha && sel && mao.includes(sel) ? sel : null;
  const ops = carta ? opcoes(G.mesa, carta) : [];
  const alvos = new Set(ops.flat());
  const marcadas = esc.filter((m) => alvos.has(m));
  const captura = new Set(minha ? mao.filter((c) => opcoes(G.mesa, c).length > 0) : []);
  const u = G.ultima;
  const r = G.resumo;

  // Captura nova: leva as cartas da mesa até quem jogou.
  const vista = useRef(u ? `${u.p}${u.c}` : '');
  useLayoutEffect(() => {
    const chave = u ? `${u.p}${u.c}` : '';
    if (chave === vista.current) return;
    vista.current = chave;
    if (u?.captura.length) capturar(u.c, u.captura, u.p);
  });

  const limpar = () => { setSel(null); setEsc([]); };
  const jogar = (c: string, cap: string[]) => { limpar(); moves.jogar(c, cap); };
  /** Uma opção só: joga. Várias: a mesa mostra quais cartas podem ser levadas. */
  const usar = (c: string) => {
    const o = opcoes(G.mesa, c);
    if (o.length <= 1) jogar(c, o[0] ?? []);
    else { setSel(c); setEsc([]); }
  };
  const tocarMao = (c: string, direto: boolean) => {
    if (direto || sel === c) { if (sel === c && ops.length > 1) limpar(); else usar(c); }
    else { setSel(c); setEsc([]); }
  };
  const tocarMesa = (m: string) => {
    if (!carta) return;
    const nova = marcadas.includes(m) ? marcadas.filter((x) => x !== m) : [...marcadas, m];
    if (ops.some((o) => o.length === nova.length && o.every((x) => nova.includes(x)))) return jogar(carta, nova);
    setEsc(nova);
  };
  /** Ainda cabe em alguma captura junto com as já marcadas? */
  const cabe = (m: string) => ops.some((o) => o.includes(m) && marcadas.every((x) => o.includes(x)));

  const rotulo = (t: number) => (n === 2 ? nome(String(t)) : `${nome(String(t))} e ${nome(String(t + 2))}`);
  const quem = (w: number) => (w < 0 ? 'ninguém' : rotulo(w));
  const status = ctx.gameover ? `Fim de jogo: ${rotulo(Number(ctx.gameover.winner))} venceu!`
    : G.etapa === 'fim' ? 'Fim da mão' : minha ? (ops.length > 1 ? 'Escolha as cartas da mesa a capturar' : captura.size ? 'Sua vez: as cartas destacadas capturam' : 'Sua vez: nada captura, deixe uma carta na mesa') : `Vez de ${nome(ctx.currentPlayer)}`;
  const dica = !minha ? '' : !carta ? 'Toque numa carta para ver o que ela captura.'
    : ops.length > 1 ? `${curta(faceDe(carta))} vale ${valorDe(carta)}: marque as cartas que somam ${valorDe(carta)}.`
    : ops.length === 1 ? `Captura ${ops[0].map((m) => curta(faceDe(m))).join(' + ')}. Toque de novo.` : 'Não captura nada: fica na mesa. Toque de novo.';
  const times = [meuTime, 1 - meuTime];

  return (
    <Mesa classe="escopa" titulo="Escopa" status={status} minha={minha}
      info={<><span>Baralho: {G.monte.length} cartas</span><span>Até {G.alvo} pontos</span></>}
      nAdv={rivais.length}
      adv={rivais.map((p) => <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={G.etapa === 'jogando' && ctx.currentPlayer === p} parceiro={n === 4 && time(p) === meuTime} />)}
      centro={(
        <>
          {G.etapa === 'jogando' && (
            <div className="mb-papel escopa-mesa">
              {G.mesa.length === 0 && <span>Mesa vazia</span>}
              {G.mesa.map((m) => {
                const alvo = ops.length === 1 ? alvos.has(m) : cabe(m) || marcadas.includes(m);
                return (
                  <CartaMesa key={m} id={m} face={faceDe(m)} de={u?.c === m ? assento(u.p) : undefined} marca={marcadas.includes(m) ? 'verm' : alvo || (!carta && u?.c === m) ? 'ouro' : undefined} apagada={!!carta && ops.length > 0 && !alvo}
                    pressionada={marcadas.includes(m)} titulo={nomeCarta(faceDe(m))} onClick={carta && ops.length > 1 && alvo ? () => tocarMesa(m) : undefined} />
                );
              })}
            </div>
          )}
          {G.etapa === 'fim' && r && (
            <div className="mb-papel mb-fim">
              <table className="mb-tabela mb-tabela--total">
                <thead><tr><th>Mão</th><th>{rotulo(0)}</th><th>{rotulo(1)}</th></tr></thead>
                <tbody>
                  <tr><td>Escopas</td><td>{r.escopas[0]}</td><td>{r.escopas[1]}</td></tr>
                  <tr title={`Ponto para ${quem(r.vencCartas)}`}><td>Mais cartas</td>{r.cartas.map((x, t) => <td key={t} data-v={r.vencCartas === t || undefined}>{x}</td>)}</tr>
                  <tr title={`Ponto para ${quem(r.vencOuros)}`}><td>Mais ouros</td>{r.ouros.map((x, t) => <td key={t} data-v={r.vencOuros === t || undefined}>{x}</td>)}</tr>
                  <tr><td>7 de ouros</td>{[0, 1].map((t) => <td key={t} data-v={r.setebello === t || undefined}>{r.setebello === t ? 'sim' : 'não'}</td>)}</tr>
                  <tr title={`Ponto para ${quem(r.vencPrim)}`}><td>Primiera</td>{r.primiera.map((x, t) => <td key={t} data-v={r.vencPrim === t || undefined}>{x}</td>)}</tr>
                  <tr><td>Pontos da mão</td><td>{G.ganho[0]}</td><td>{G.ganho[1]}</td></tr>
                </tbody>
              </table>
            </div>
          )}
          <table className="mb-papel mb-tabela escopa-placar">
            <thead><tr><th /><th>Pontos</th><th>Escopas</th><th>Cartas</th></tr></thead>
            <tbody>{times.map((t) => <tr key={t}><td>{rotulo(t)}</td><td><b>{G.placar[t]}</b></td><td>{G.escopas[t]}</td><td>{G.capt[t].length}</td></tr>)}</tbody>
          </table>
        </>
      )}
      mao={(
        <Mao grande sel={carta ? [carta] : []} dica={dica} vazia={G.etapa === 'fim' ? 'Mão encerrada.' : 'Esperando novas cartas.'}
          eu={<Eu p={eu} nome={nome(eu)} vez={minha} />} itens={mao.map((c) => ({ id: c, face: faceDe(c), marca: captura.has(c) ? 'ouro' : undefined }))} onToque={minha ? tocarMao : undefined} />
      )}
      base={(
        <>
          {carta && ops.length <= 1 && <button type="button" className="mb-btn mb-btn--jogar" onClick={() => usar(carta)}>{ops.length ? 'Capturar' : 'Deixar na mesa'}</button>}
          {carta && <button type="button" className="mb-btn mb-btn--papel" onClick={limpar}>Cancelar</button>}
          {!carta && u && G.etapa === 'jogando' && <span className="mb-lance">{nome(u.p)} {u.captura.length ? `capturou ${u.captura.map((c) => curta(faceDe(c))).join(' ')} com ${curta(faceDe(u.c))}` : `deixou ${curta(faceDe(u.c))} na mesa`}{u.escopa && <b className="escopa-grito" key={u.c}>Escopa!</b>}</span>}
          {G.etapa === 'fim' && !ctx.gameover && (ctx.currentPlayer === playerID
            ? <button type="button" className="mb-btn mb-btn--jogar" onClick={() => moves.continuar()}>Próxima mão</button>
            : <span className="mb-lance">Aguardando {nome(ctx.currentPlayer)} começar a próxima mão.</span>)}
        </>
      )} />
  );
}
