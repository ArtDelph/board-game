import { useState, type ReactNode } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { MAX_CARTAS, NOMES, alvos, cabe, cartaDe, emUso, pontuar, type Ativa, type HarmoniesState } from '../../../games/harmonies/game';
import { ESPIRITOS, type Carta } from '../../../games/harmonies/cartas';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Ficha, Padrao, Tabuleiro } from './Pecas';
import { arte } from './arte';
import './harmonies.css';

function Cartao({ c, postos, texto, children }: { c: Carta; postos?: number; texto?: string; children?: ReactNode }) {
  return (
    <article className="hm-carta">
      {arte(c.id) && <img src={arte(c.id)} alt="" loading="lazy" />}
      <strong>{c.nome}</strong>
      <Padrao padrao={c.padrao} />
      {texto ? <small>{texto}</small> : (
        <ol className="hm-pontos" aria-label="Pontos por animal colocado">
          {c.pontos.map((v, i) => <li key={i} data-feito={i < (postos ?? 0) || undefined}>{v}</li>)}
        </ol>
      )}
      {children}
    </article>
  );
}

const LINHAS = [['arvores', 'Árvores'], ['montanhas', 'Montanhas'], ['campos', 'Campos'], ['predios', 'Prédios'], ['agua', 'Água'], ['animais', 'Animais'], ['espirito', 'Espírito'], ['total', 'Total']] as const;

export function HarmoniesBoard({ G, ctx, moves, playerID, matchData }: BoardProps<HarmoniesState>) {
  const eu = playerID ?? '0';
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState(0);
  const [animal, setAnimal] = useState<string | null>(null);
  const meu = G.jogadores[eu];
  const solo = ctx.numPlayers === 1;
  const minha = playerID === ctx.currentPlayer && !ctx.gameover && !G.fim;
  const livre = minha && !meu.opcoes.length;
  useSomAoMudar(Object.values(G.jogadores).reduce((s, j) => s + j.tab.reduce((t, c) => t + c.pilha.length + (c.cubo ? 1 : 0), 0), 0), 'virar');

  const cor = G.mao[Math.min(sel, G.mao.length - 1)];
  const k = Math.min(sel, G.mao.length - 1);
  const marcado = livre && animal ? animal : null;
  const podem = new Set(!livre ? [] : marcado ? alvos(G.lado, meu.tab, cartaDe(marcado)) : cor ? meu.tab.flatMap((c, i) => (cabe(c, cor) ? [i] : [])) : []);
  const naCasa = (i: number) => {
    if (marcado) { moves.porAnimal(marcado, i); setAnimal(null); } else moves.colocar(k, i);
  };
  const sobrou = G.mao.some((c) => meu.tab.some((cel) => cabe(cel, c)));
  const status = G.fim ? (solo ? 'Fim de jogo' : `${G.fim.vencedores.map(nome).join(' e ')} venceu`)
    : !minha ? `Vez de ${nome(ctx.currentPlayer)}`
      : meu.opcoes.length ? 'Escolha seu espírito'
        : marcado ? `Toque numa casa marcada: ${cartaDe(marcado).nome}`
          : !G.pegouPecas ? 'Pegue 3 peças do centro'
            : G.mao.length ? 'Coloque as peças no seu terreno' : 'Encerre o turno';
  const parcial = pontuar(G.lado, meu);

  const botaoAnimal = (a: Ativa) => {
    const tem = livre && alvos(G.lado, meu.tab, cartaDe(a.id)).length > 0;
    return tem ? <button type="button" className="ft-btn" aria-pressed={marcado === a.id} onClick={() => setAnimal(marcado === a.id ? null : a.id)}>{marcado === a.id ? 'Cancelar' : 'Colocar'}</button> : null;
  };

  return (
    <Mesa titulo="Harmonies" status={status} extra={G.ultima && !G.fim ? 'Última rodada!' : `Lado ${G.lado} · ${G.saco.length} peças no saco`}>
      {!solo && <Assentos ids={ctx.playOrder} nome={nome} eu={playerID} vez={G.fim ? null : ctx.currentPlayer} />}

      {G.fim && (
        <section className="fs-cartao hm-placar" aria-label="Placar final">
          <table>
            <thead><tr><th />{ctx.playOrder.map((p) => <th key={p} data-assento={p}>{nome(p)}</th>)}</tr></thead>
            <tbody>{LINHAS.map(([campo, rotulo]) => <tr key={campo}><th>{rotulo}</th>{ctx.playOrder.map((p) => <td key={p}>{G.fim!.pontos[p][campo]}</td>)}</tr>)}</tbody>
          </table>
        </section>
      )}

      {ctx.numPlayers > 1 && (
        <div className="hm-outros">
          {ctx.playOrder.filter((p) => p !== playerID).map((p) => (
            <details key={p} className="hm-outro" data-assento={p} open={p === ctx.currentPlayer}>
              <summary>{nome(p)} · {pontuar(G.lado, G.jogadores[p]).total} pts</summary>
              <Tabuleiro lado={G.lado} tab={G.jogadores[p].tab} rotulo={`Terreno de ${nome(p)}`} />
              <p>{G.jogadores[p].cartas.map((a) => `${cartaDe(a.id).nome} ${a.postos}/${cartaDe(a.id).pontos.length}`).join(' · ') || 'Sem cartas'}</p>
            </details>
          ))}
        </div>
      )}

      <section className="hm-centro" aria-label="Peças do centro">
        {G.central.map((g, i) => (
          <button key={i} type="button" className="hm-monte" disabled={!livre || G.pegouPecas || !g.length} aria-label={g.length ? `Pegar ${g.map((c) => NOMES[c]).join(', ')}` : 'Espaço vazio'} onClick={() => { setSel(0); moves.pegarPecas(i); }}>
            {g.map((c, j) => <Ficha key={j} cor={c} />)}
          </button>
        ))}
      </section>

      <section className="hm-fileira" aria-label="Animais disponíveis">
        {G.fileira.map((id) => (
          <Cartao key={id} c={cartaDe(id)}>
            <button type="button" className="ft-btn ft-btn--sec" disabled={!livre || G.pegouCarta || emUso(meu) >= MAX_CARTAS} onClick={() => moves.pegarCarta(id)}>Pegar</button>
            {solo && !G.pegouCarta && <button type="button" className="ft-btn ft-btn--sec" disabled={!livre} aria-pressed={G.descarte === id} onClick={() => moves.descartarCarta(id)}>Trocar</button>}
          </Cartao>
        ))}
      </section>

      {minha && meu.opcoes.length > 0 && (
        <section className="hm-fileira" aria-label="Escolha um espírito">
          {meu.opcoes.map((id) => {
            const e = ESPIRITOS.find((x) => x.id === id)!;
            return <Cartao key={id} c={e} texto={e.texto}><button type="button" className="ft-btn" onClick={() => moves.escolherEspirito(id)}>Escolher</button></Cartao>;
          })}
        </section>
      )}

      {playerID != null && !G.fim && (
        <div className="hm-acoes">
          <div className="hm-mao" role="group" aria-label="Peças na mão">
            {minha && G.mao.map((c, i) => <button key={i} type="button" aria-pressed={i === k && !marcado} aria-label={NOMES[c]} title={NOMES[c]} onClick={() => { setSel(i); setAnimal(null); }}><Ficha cor={c} tam={40} /></button>)}
          </div>
          <button type="button" className="ft-btn ft-btn--sec" disabled={!minha || !G.antes.length} onClick={() => moves.desfazer()}>Desfazer</button>
          <button type="button" className="ft-btn ft-btn--verm" disabled={!livre || !G.pegouPecas || sobrou} onClick={() => { setAnimal(null); moves.encerrar(); }}>Encerrar turno</button>
        </div>
      )}

      {/* Espectador (TV): todos já estão em "outros", não há área própria. */}
      {(playerID != null || ctx.numPlayers === 1) && <>
        <section className="hm-eu fs-cartao" data-assento={eu} aria-label="Seu terreno">
          <Tabuleiro lado={G.lado} tab={meu.tab} podem={podem} onCasa={naCasa} rotulo="Seu terreno" />
          <p>{parcial.total} pontos até agora</p>
        </section>

        <section className="hm-fileira" aria-label="Suas cartas">
          {meu.cartas.map((a) => <Cartao key={a.id} c={cartaDe(a.id)} postos={a.postos}>{botaoAnimal(a)}</Cartao>)}
          {meu.espirito && (() => {
            const e = ESPIRITOS.find((x) => x.id === meu.espirito)!;
            return <Cartao c={e} texto={meu.espiritoPosto ? `Ativo: ${e.texto}` : e.texto}>{!meu.espiritoPosto && botaoAnimal({ id: e.id, postos: 0 })}</Cartao>;
          })()}
          {meu.feitas.map((a) => <Cartao key={a.id} c={cartaDe(a.id)} postos={a.postos}><small>Completa</small></Cartao>)}
        </section>
      </>}
    </Mesa>
  );
}
