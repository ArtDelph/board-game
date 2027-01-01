import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import {
  CORES, GRANDE, PERDA_MARCA, PLACAS, QUEBRA, RODADAS, VALOR_FILEIRA, VAZIA,
  cabe, fichasBastam, fichasCobrem, girar, placaDaCasa, vagas, type AzulDueloState, type Jogador,
} from '../../../games/azulduelo/game';
import { Mesa, Placar, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Ficha, Marca, Peca, Vaga } from './Pecas';
import './azulduelo.css';

/** Placa 2x2 solta (vitrine, compradas). `id` negativo = virada. */
function Placa({ id, giro }: { id: number; giro: number }) {
  if (id < 0) return <span className="ad-verso">{id === -1 ? '◇' : '✦'}</span>;
  return <span className="ad-placa">{girar(PLACAS[id], giro).map((t, k) => <span key={k}><Vaga tipo={t} /></span>)}</span>;
}

interface Acoes {
  linhas?: number[];
  aoLinha?: (l: number) => void;
  /** Posições livres para a placa escolhida. */
  aoPlaca?: (pos: number) => void;
  /** Casas do domo que aceitam o ladrilho da linha em resolução. */
  casas?: number[];
  aoCasa?: (col: number) => void;
}

function Quadro({ j, acoes = {}, mini }: { j: Jogador; acoes?: Acoes; mini?: boolean }) {
  const linhaDe = (l: number) => {
    const f = j.linhas[l];
    return f.cor === null ? `Linha ${l + 1}, vazia` : `Linha ${l + 1}, ${f.n} de ${l + 1} ${CORES[f.cor]}`;
  };
  const Linha = mini ? 'div' : 'button';
  const botao = (l: number, rotulo: string) => (mini ? {} : { type: 'button' as const, disabled: !acoes.linhas?.includes(l), onClick: () => acoes.aoLinha?.(l), 'aria-label': rotulo, 'data-alvo': acoes.linhas?.includes(l) || undefined });
  return (
    <div className="ad-quadro" data-mini={mini || undefined}>
      <div className="ad-tabuleiro">
        <div className="ad-linhas">
          {[0, 1, 2, 3, 4, 5].map((l) => (
            <Linha key={l} className="ad-linha" {...botao(l, linhaDe(l))}>
              {Array.from({ length: l + 1 }, (_, i) => {
                const cheia = i >= l + 1 - j.linhas[l].n;
                return <span key={i} className="ad-casa">{cheia && <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }}><Peca cor={j.linhas[l].cor!} /></motion.span>}</span>;
              })}
            </Linha>
          ))}
        </div>
        <div className="ad-domo">
          {Array.from({ length: 36 }, (_, i) => {
            const s = placaDaCasa(i), placa = j.domo[s], l = Math.floor(i / 6), c = i % 6;
            const posto = j.postos[i] !== VAZIA;
            const tipo = placa ? placa[(l % 2) * 2 + (c % 2)] : null;
            const ehCasa = !!acoes.casas?.includes(i), ehPlaca = !placa && !!acoes.aoPlaca;
            const conteudo = posto ? <motion.span initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Peca cor={j.postos[i]} /></motion.span> : tipo !== null ? <Vaga tipo={tipo} /> : null;
            const props = { className: 'ad-casa', style: { gridRow: l + 1, gridColumn: c + 1 }, 'data-borda-dir': c % 2 === 1 || undefined, 'data-borda-baixo': l % 2 === 1 || undefined, 'data-livre': !placa || undefined };
            if (mini || (!ehCasa && !ehPlaca)) return <span key={i} {...props}>{conteudo}</span>;
            return (
              <button key={i} type="button" {...props} data-alvo aria-label={ehCasa ? `Assentar na fileira ${l + 1}, coluna ${c + 1}` : `Pôr a placa na posição ${s + 1}`}
                onClick={() => (ehCasa ? acoes.aoCasa?.(c) : acoes.aoPlaca?.(s))}>{conteudo}</button>
            );
          })}
        </div>
        <div className="ad-valores" aria-hidden="true">{VALOR_FILEIRA.map((v) => <span key={v}>{v}</span>)}</div>
      </div>
      <Linha className="ad-quebrados" {...botao(-1, `Quebrados, ${j.quebrados.length} de 4`)}>
        {[0, 1, 2, 3].map((i) => <span key={i} className="ad-casa">{j.quebrados[i] === undefined ? <small>-{QUEBRA[i + 1] - QUEBRA[i]}</small> : <Peca cor={j.quebrados[i]} />}</span>)}
      </Linha>
    </div>
  );
}

type Sel =
  | { tipo: 'sol'; fab: number; cor: number; ordem: number[] }
  | { tipo: 'lua'; cor: number }
  | { tipo: 'vitrine' | 'comprada'; i: number; giro: number };

export function AzulDueloBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<AzulDueloState>) {
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<Sel | null>(null);
  const [usadas, setUsadas] = useState<number[]>([]);
  useEffect(() => { setSel(null); setUsadas([]); }, [G.turnos]);
  const fim = ctx.gameover as { vencedores?: string[] } | undefined;
  const faltam = !!matchData?.some((m) => !m.name);
  const minha = !fim && !faltam && eu === ctx.currentPlayer;
  const j = eu != null ? G.jog[eu] : undefined;
  const compradas = G.compradas;
  useSomAoMudar(G.turnos, fim ? 'skVitoria' : 'virar');

  const noDomo = G.fase === 'domo';
  const fileira = minha && noDomo && j ? j.linhas[G.linha] : null;
  const falta = fileira && fileira.cor !== null ? G.linha + 1 - fileira.n : 0;
  const pagaOk = !!fileira && fileira.cor !== null && (falta === 0 || fichasCobrem(usadas, fileira.cor, falta));
  const podeColocarPlaca = minha && !!j && (G.fase === 'inicio' || (G.fase === 'compra' && j.marcadores > 0 && G.rodada < RODADAS && j.domo.some((p) => !p)));
  const podePegar = minha && G.fase === 'compra' && !compradas;

  const status = fim
    ? eu != null && fim.vencedores?.includes(eu) ? (fim.vencedores.length > 1 ? 'Vitória dividida!' : 'Você venceu!') : `Venceu ${fim.vencedores?.map(nome).join(' e ')}`
    : faltam ? 'Esperando o outro jogador'
    : !minha ? `Vez de ${nome(ctx.currentPlayer)}`
    : noDomo ? `Fileira ${G.linha + 1}: ${falta ? 'complete com fichas ou guarde' : 'escolha a casa'}`
    : G.fase === 'inicio' ? 'Escolha sua primeira placa'
    : sel?.tipo === 'vitrine' || sel?.tipo === 'comprada' ? 'Toque num espaço vazio do domo'
    : sel ? 'Escolha a linha (ou quebrados)'
    : compradas ? (compradas.olhando ? 'Escolha uma das placas' : 'Compre mais ou olhe as placas')
    : 'Sua vez: ladrilhos, placa ou ficha';

  let acoes: Acoes = {};
  if (minha && j && sel && (sel.tipo === 'sol' || sel.tipo === 'lua')) {
    acoes = {
      linhas: [-1, 0, 1, 2, 3, 4, 5].filter((l) => cabe(j, l, sel.cor)),
      aoLinha: (l) => { if (sel.tipo === 'sol') moves.sol(sel.fab, sel.cor, l, sel.ordem); else moves.lua(sel.cor, l); setSel(null); },
    };
  } else if (minha && sel && (sel.tipo === 'vitrine' || sel.tipo === 'comprada')) {
    acoes = { aoPlaca: (pos) => { (sel.tipo === 'vitrine' ? moves.pegarPlaca : moves.ficarCom)(sel.i, pos, sel.giro); setSel(null); } };
  } else if (fileira && fileira.cor !== null && j && pagaOk) {
    acoes = { casas: vagas(j, G.linha, fileira.cor).map((c) => G.linha * 6 + c), aoCasa: (c) => { moves.assentar(c, usadas); setUsadas([]); } };
  }

  const escolherPlaca = (tipo: 'vitrine' | 'comprada', i: number, id: number) => (
    <button key={`${tipo}-${i}-${id}`} type="button" className="ad-escolha" data-sel={(sel?.tipo === tipo && sel.i === i) || undefined} aria-pressed={sel?.tipo === tipo && sel.i === i}
      aria-label={`Placa ${i + 1}${sel?.tipo === tipo && sel.i === i ? ', toque para girar' : ''}`}
      disabled={!podeColocarPlaca || (tipo === 'vitrine' && !!compradas)}
      // Tocar de novo na placa escolhida gira 90°.
      onClick={() => setSel(sel?.tipo === tipo && sel.i === i ? { tipo, i, giro: (sel.giro + 1) % 4 } : { tipo, i, giro: 0 })}>
      <Placa id={id} giro={sel?.tipo === tipo && sel.i === i ? sel.giro : 0} />
    </button>
  );

  const solPecas = (fab: number) => G.fabricas[fab].sol.map((cor, k) => (
    <button key={k} type="button" className="ad-pega" disabled={!podePegar} aria-label={`${CORES[cor]} no sol`}
      data-sel={(sel?.tipo === 'sol' && sel.fab === fab && sel.cor === cor) || undefined}
      onClick={() => setSel({ tipo: 'sol', fab, cor, ordem: G.fabricas[fab].sol.filter((x) => x !== cor) })}>
      <Peca cor={cor} />
    </button>
  ));
  const luaPecas = (fab: number) => G.fabricas[fab].lua.map((s, k) => {
    const topo = s[s.length - 1];
    if (topo === undefined) return null;
    return (
      <button key={k} type="button" className="ad-pega" disabled={!podePegar} aria-label={`${CORES[topo]} na lua${s.length > 1 ? `, em cima de: ${s.slice(0, -1).reverse().map((c) => CORES[c]).join(', ')}` : ''}`} data-pilha={s.length > 1 || undefined}
        data-sel={(sel?.tipo === 'lua' && sel.cor === topo) || undefined} onClick={() => setSel({ tipo: 'lua', cor: topo })}>
        <Peca cor={topo} />
        {s.length > 1 && <span className="ad-sob">{s.slice(0, -1).reverse().map((c, i) => <i key={i}><Peca cor={c} /></i>)}</span>}
      </button>
    );
  });

  // Ordem da pilha: tocar num ladrilho o manda para o topo.
  const ordenar = sel?.tipo === 'sol' && sel.fab !== GRANDE && new Set(sel.ordem).size > 1 ? sel : null;

  const resumo = (p: string) => (
    <p>
      <strong>{nome(p)}</strong> <b>{G.jog[p].pontos} {G.jog[p].pontos === 1 ? 'ponto' : 'pontos'}</b>
      {G.marca === p && <span className="ad-mini" role="img" aria-label={`1º jogador, -${PERDA_MARCA}`}><Marca /></span>}
      <span aria-label={`${G.jog[p].marcadores} marcadores de placa`}>{'●'.repeat(G.jog[p].marcadores)}</span>
    </p>
  );

  return (
    <Mesa titulo="Azul Duelo" status={status} extra={`Rodada ${G.rodada} de ${RODADAS}`}>
      <ul className="ad-outros" aria-label="Adversário">
        {ctx.playOrder.filter((p) => p !== eu).map((p) => (
          <li key={p} data-assento={p} data-vez={(!fim && p === ctx.currentPlayer) || undefined}>
            {resumo(p)}
            <Quadro j={G.jog[p]} mini />
            {G.jog[p].fichas.length > 0 && <div className="ad-fichas" data-mini>{G.jog[p].fichas.map((f) => <span key={f}><Ficha id={f} /></span>)}</div>}
          </li>
        ))}
      </ul>
      {fim ? <Placar pontos={Object.fromEntries(ctx.playOrder.map((p) => [p, G.jog[p].pontos]))} nome={nome} /> : (
        <section className="ad-mercado" aria-label="Fábricas e placas">
          <div className="ad-fabricas">
            {G.fabricas.map((f, i) => (
              <div key={i} className="ad-fabrica" data-grande={i === GRANDE || undefined}>
                <div className="ad-sol" aria-label="Sol">{solPecas(i)}{i === GRANDE && G.marca === null && <span className="ad-marca" role="img" aria-label="Ladrilho de 1º jogador"><Marca /></span>}</div>
                <div className="ad-lua" aria-label="Lua">
                  {luaPecas(i)}
                  {f.ficha !== null && (
                    <button type="button" className="ad-pega" disabled={!podePegar || !f.aberta || (j?.pegasNaRodada ?? 2) >= 2} aria-label={f.aberta ? 'Pegar ficha' : 'Ficha virada'} onClick={() => { setSel(null); moves.ficha(i); }}>
                      <Ficha id={f.ficha} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {ordenar && (
            <div className="ad-ordem" role="group" aria-label="Ordem da pilha">
              <span>Pilha na lua (o da direita fica em cima). Toque para subir:</span>
              {ordenar.ordem.map((cor, k) => (
                <button key={k} type="button" className="ad-pega" aria-label={`Subir ${CORES[cor]}`} onClick={() => setSel({ ...ordenar, ordem: [...ordenar.ordem.filter((_, x) => x !== k), cor] })}><Peca cor={cor} /></button>
              ))}
            </div>
          )}
          <div className="ad-vitrine">
            <span>Placas</span>
            {G.vitrine.map((id, i) => escolherPlaca('vitrine', i, id))}
            {G.fase === 'compra' && (
              <button type="button" className="ft-btn" disabled={!podeColocarPlaca || !!compradas?.olhando || !j || j.pontos < 1 || !G.pilha.length} onClick={() => { setSel(null); moves.comprar(); }}>
                Comprar às cegas (1 ponto)
              </button>
            )}
          </div>
          {compradas && (
            <div className="ad-vitrine">
              <span>{compradas.olhando ? 'Compradas' : `${compradas.ids.length} comprada(s)`}</span>
              {compradas.ids.map((id, i) => (compradas.olhando && minha ? escolherPlaca('comprada', i, id) : <Placa key={i} id={id} giro={0} />))}
              {!compradas.olhando && minha && <button type="button" className="ft-btn" onClick={() => moves.olhar()}>Olhar as placas</button>}
            </div>
          )}
        </section>
      )}
      {eu != null && j && (
        <section className="ad-eu" data-assento={eu} data-vez={minha || undefined} aria-label="Seu tabuleiro">
          {resumo(eu)}
          <Quadro j={j} acoes={acoes} />
          {j.fichas.length > 0 && (
            <div className="ad-fichas" aria-label="Suas fichas">
              {j.fichas.map((f) => (
                <button key={f} type="button" disabled={!falta} aria-pressed={usadas.includes(f)} onClick={() => setUsadas(usadas.includes(f) ? usadas.filter((x) => x !== f) : [...usadas, f])}><Ficha id={f} /></button>
              ))}
            </div>
          )}
          {fileira && fileira.cor !== null && falta > 0 && (
            <div className="ad-ordem">
              <span>Faltam {falta}: cada um custa 2 fichas com {CORES[fileira.cor]} ou 3 quaisquer.{!fichasBastam(j.fichas, fileira.cor, falta) && ' Fichas insuficientes.'}</span>
              <button type="button" className="ft-btn" onClick={() => { moves.assentar(-1, []); setUsadas([]); }}>Guardar a linha</button>
            </div>
          )}
        </section>
      )}
      <div className="ad-rodape">
        {G.aviso && !fim && <p>Última jogada: {G.aviso}.</p>}
        {G.fim && <p>Bônus finais: {ctx.playOrder.map((p) => `${nome(p)} +${G.fim!.bonus[p]}`).join(' · ')}</p>}
        {!fim && minha && sel && <button type="button" className="ft-btn" onClick={() => setSel(null)}>Cancelar escolha</button>}
      </div>
    </Mesa>
  );
}
