import { useState } from 'react';
import { Ampliar } from '../../Ampliar';
import type { BoardProps } from 'boardgame.io/react';
import {
  alcancavel, cortadosDe, liberado, meus, podeDica, podeIsolar, podeNumero, rotuloNum, solos,
  type Fio, type FioState, type Ponto,
} from '../../../games/bombbusters/game';
import { EQUIPAMENTOS, TURMA, type EquipId } from '../../../games/bombbusters/equipamentos';
import { PROPRIAS, missao } from '../../../games/bombbusters/missoes';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { arte } from './arte';
import { OficialBoard } from './Oficial';
import './bombbusters.css';

const igual = (a: Ponto | null, r: number, i: number) => !!a && a.r === r && a.i === i;
const Img = ({ n, className }: { n: string; className?: string }) => (arte(n) ? <img src={arte(n)} alt="" className={className} /> : null);

/** A missão escolhida na sala diz qual das duas campanhas está na mesa. */
export function BombbustersBoard(props: BoardProps<FioState>) {
  return props.G.of ? <OficialBoard {...props} /> : <PropriaBoard {...props} />;
}

function PropriaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<FioState>) {
  const eu = playerID ?? '0';
  const nome = nomeDe(matchData);
  const m = missao(G.missao);
  const [meu, setMeu] = useState<Ponto | null>(null);
  const [alvos, setAlvos] = useState<Ponto[]>([]);
  /** Equipamento ou habilidade esperando alvo. */
  const [usando, setUsando] = useState<{ fonte: string; id: EquipId } | null>(null);
  const [quem, setQuem] = useState('');
  const [num, setNum] = useState(1);
  useSomAoMudar(G.log.length, 'virar');

  const minha = !ctx.gameover && playerID != null && ctx.currentPlayer === eu;
  const jogando = minha && G.fase === 'jogo';
  const limpar = () => { setMeu(null); setAlvos([]); setUsando(null); };
  const fio = (p: Ponto | null) => (p ? G.reguas[p.r]?.fios[p.i] : undefined);
  const meuFio = jogando || minha ? fio(meu) : undefined;
  const meuVale = !!meuFio && !meuFio.c && meuFio.t !== 'd' && podeNumero(G, eu, meuFio.t === 'e' ? 0 : meuFio.v);
  const alvosVivos = alvos.filter((a) => fio(a) && !fio(a)!.c);

  // {p} = quem fez; {0}, {1}… = outro assento citado.
  const linha = (l: { p: string; txt: string }) => l.txt.replace(/\{(\w)\}/g, (_, k) => nome(k === 'p' ? l.p : k));

  const status = G.fim ? G.fim.motivo
    : G.fase === 'dica' ? (minha ? 'Escolha um fio seu para dar a dica' : `${nome(ctx.currentPlayer)} está dando a dica`)
      : usando ? `${EQUIPAMENTOS[usando.id].nome}: ${usando.id === 'contador' || usando.id === 'pilha' ? 'escolha abaixo' : 'toque num fio'}`
        : minha ? 'Sua vez: um fio seu e um fio de colega' : `Vez de ${nome(ctx.currentPlayer)}`;

  const usar = (fonte: string, id: EquipId) => {
    if (EQUIPAMENTOS[id].alvo === 'nada') { moves.usar(fonte); return; }
    setUsando(usando?.fonte === fonte ? null : { fonte, id });
    setQuem('');
    setAlvos([]);
  };

  const tocar = (r: number, i: number) => {
    const meuSuporte = G.reguas[r].dono === eu;
    if (G.fase === 'dica') { if (minha && meuSuporte && podeDica(G, r, i)) moves.dica(r, i); return; }
    if (usando) {
      const tipo = EQUIPAMENTOS[usando.id].alvo;
      if (tipo === 'fioQualquer' || (tipo === 'fioAlheio' && !meuSuporte)) { moves.usar(usando.fonte, r, i); setUsando(null); }
      return;
    }
    if (meuSuporte) return setMeu(igual(meu, r, i) ? null : { r, i });
    if (!alcancavel(G, r, i)) return;
    setAlvos((a) => {
      if (a.some((x) => x.r === r && x.i === i)) return a.filter((x) => !(x.r === r && x.i === i));
      // Com a ponta dupla, os dois alvos são do mesmo suporte.
      return G.duplo && a[0]?.r === r ? [a[0], { r, i }] : [{ r, i }];
    });
  };

  const cortar = () => {
    if (!meu || !alvosVivos.length) return;
    const [a, b] = alvosVivos;
    moves.cortar(a.r, a.i, meu.r, meu.i, ...(G.duplo && b ? [b.i] : []));
    limpar();
  };

  const tocavel = (r: number, i: number, f: Fio) => {
    if (!minha || f.c) return false;
    const meuSuporte = G.reguas[r].dono === eu;
    if (G.fase === 'dica') return meuSuporte && podeDica(G, r, i);
    if (usando) {
      const tipo = EQUIPAMENTOS[usando.id].alvo;
      return tipo === 'fioQualquer' || (tipo === 'fioAlheio' && !meuSuporte);
    }
    return meuSuporte ? f.t !== 'd' : alcancavel(G, r, i);
  };

  const suporte = (r: number) => (
    <div className="fa-suporte" key={r}>
      {G.reguas[r].fios.map((f, i) => {
        const dicas = G.dicas.filter((d) => d.r === r && d.i === i);
        const marcado = igual(meu, r, i) || alvos.some((a) => a.r === r && a.i === i);
        const face = f.t === 'd' ? '⚡' : f.t === 'e' ? '∿' : f.t === 'n' ? String(f.v) : '?';
        const desc = f.t === 'd' ? 'desencapado' : f.t === 'e' ? 'enrolado' : f.t === 'n' ? `fio ${f.v}` : 'fio escondido';
        return (
          <div className="fa-coluna" key={i}>
            <button type="button" className="fa-fio" data-t={f.t} data-cortado={f.c || undefined} data-sel={(marcado && !f.c) || undefined}
              disabled={!tocavel(r, i, f)} onClick={() => tocar(r, i)} aria-pressed={marcado}
              aria-label={`${desc}${f.c ? ', cortado' : ''}${f.solto ? ', fora de ordem' : ''}, posição ${i + 1} de ${nome(G.reguas[r].dono)}`}>
              <b>{face}</b>
              {f.c ? <small>✂</small> : f.solto ? <small>solto</small> : null}
            </button>
            {dicas.map((d) => <span className="fa-dica" key={d.txt}>{d.txt}</span>)}
          </div>
        );
      })}
    </div>
  );

  const assento = (p: string, meuLugar: boolean) => {
    const bicho = TURMA[Number(p)];
    return (
      <section key={p} className="fa-cartao fa-assento" data-assento={p} data-vez={(!G.fim && ctx.currentPlayer === p) || undefined}>
        <header>
          <Img n={bicho.id} />
          <span>
            <strong>{nome(p)}{p === G.capitao && ' ★'}{meuLugar && ' (você)'}</strong>
            <small>{bicho.nome} · <Ampliar titulo={EQUIPAMENTOS[bicho.poder].nome} descricao={<p>{EQUIPAMENTOS[bicho.poder].texto}</p>} miniatura={<u>{EQUIPAMENTOS[bicho.poder].nome}{G.poderUsado[p] ? ' (usada)' : ''}</u>} /></small>
          </span>
        </header>
        {G.reguas.map((g, r) => (g.dono === p ? suporte(r) : null))}
      </section>
    );
  };

  const outros = ctx.playOrder.filter((p) => p !== playerID); // espectador (TV) vê todos
  const marcas = (lista: number[], real: number, rotulo: string, cls: string) => lista.length > 0 && (
    <p className={`fa-marcas ${cls}`}>
      <strong>{rotulo}{lista.length > real ? ` (${real} de ${lista.length})` : ''}:</strong> {lista.map((k) => `${k}–${k + 1}`).join(' · ')}
    </p>
  );
  const poder = TURMA[Number(eu)].poder;
  const extra = `Missão ${m.id} · ${m.nome} · Curtos ${G.curto}/${G.limite}${G.turnos === null ? '' : ` · ${G.turnos} turnos até amanhecer`}`;

  return (
    <Mesa titulo="Bomb Busters" status={status} extra={extra}>
      <div className="fa-mesa">
        <div className="fa-outros">{outros.map((p) => assento(p, false))}</div>

        <section className="fa-cartao fa-painel">
          <p><strong>{m.area}:</strong> {m.texto}</p>
          {marcas(G.marcas.e, m.enrolados[0], '∿ Enrolados entre', 'fa-e')}
          {marcas(G.marcas.d, m.desencapados[0], '⚡ Desencapados entre', 'fa-d')}
          {G.mestre !== null && <p><strong>Disjuntor-mestre:</strong> {G.mestre} ({cortadosDe(G, G.mestre)}/4)</p>}
          {m.alterna && G.ultimo !== null && <p>Jogada anterior: <strong>{rotuloNum(G.ultimo)}</strong></p>}
          <ul className="fa-placar" aria-label="Fios cortados por número">
            {Array.from({ length: m.max }, (_, k) => k + 1).map((v) => <li key={v} data-pronto={cortadosDe(G, v) === 4 || undefined}>{v}<small>{cortadosDe(G, v)}/4</small></li>)}
          </ul>
          {G.equipamentos.length > 0 && (
            <ul className="fa-bancada" aria-label="Equipamentos">
              {G.equipamentos.map((e) => (
                <li key={e.id}>
                  <button type="button" disabled={!jogando || e.usado || !liberado(G, e)} data-sel={usando?.fonte === e.id || undefined} onClick={() => usar(e.id, e.id)}>
                    <Img n={e.id} />
                    <span><strong>{EQUIPAMENTOS[e.id].nome}</strong><small>{EQUIPAMENTOS[e.id].texto}</small>
                      <em>{e.usado ? 'Usado' : liberado(G, e) ? 'Liberado' : `Libera com 2 fios ${e.num} cortados`}</em></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {playerID != null && assento(eu, true)}

        {jogando && (
          <section className="fa-acoes">
            {usando?.id === 'contador' && (
              <p>
                <select aria-label="Colega" value={quem} onChange={(e) => setQuem(e.target.value)}>
                  <option value="">Colega…</option>
                  {outros.map((p) => <option key={p} value={p}>{nome(p)}</option>)}
                </select>
                <select aria-label="Número" value={num} onChange={(e) => setNum(Number(e.target.value))}>
                  {Array.from({ length: m.max }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
                </select>
                <button type="button" className="hp-btn" disabled={!quem} onClick={() => { moves.usar(usando.fonte, quem, num); setUsando(null); }}>Perguntar</button>
              </p>
            )}
            {usando?.id === 'pilha' && (
              <p>{ctx.playOrder.filter((p) => G.poderUsado[p]).map((p) => (
                <button type="button" className="hp-btn" key={p} onClick={() => { moves.usar(usando.fonte, p); setUsando(null); }}>Recarregar {nome(p)}</button>
              ))}{!ctx.playOrder.some((p) => G.poderUsado[p]) && 'Ninguém gastou a habilidade ainda.'}</p>
            )}
            <p>
              <button type="button" className="hp-btn hp-btn--azul" disabled={!meuVale || !alvosVivos.length} onClick={cortar}>✂ Cortar em dupla</button>
              {solos(G, eu).map((k) => <button type="button" className="hp-btn" key={k} onClick={() => { moves.sozinho(k); limpar(); }}>Cortar sozinho: {rotuloNum(k)}</button>)}
              {podeIsolar(G, eu) && <button type="button" className="hp-btn" onClick={() => { moves.isolar(); limpar(); }}>Isolar desencapados</button>}
              {!G.poderUsado[eu] && <button type="button" className="hp-btn" data-sel={usando?.fonte === 'poder' || undefined} title={EQUIPAMENTOS[poder].texto} onClick={() => usar('poder', poder)}>Habilidade: {EQUIPAMENTOS[poder].nome}</button>}
            </p>
            {G.duplo && <p>Ponta dupla ligada: aponte até dois fios do mesmo suporte.</p>}
            {G.luva && <p>Luva calçada: neste turno o desencapado só dá curto.</p>}
            {meu && !meuVale && <p>Este número não pode ser cortado agora.</p>}
          </section>
        )}

        {G.fim && (
          <section className="fa-cartao fa-fim">
            <p><strong>{G.fim.motivo}</strong></p>
            <p>{G.fim.venceu ? (m.id < PROPRIAS.length ? `Próxima: missão ${m.id + 1}, escolha na criação da sala.` : 'Campanha completa!') : 'Peçam revanche para tentar de novo.'}</p>
          </section>
        )}

        {G.log.length > 0 && (
          <section className="fa-cartao fa-log">
            <ul>{[...G.log].reverse().slice(0, 8).map((l, k) => <li key={G.log.length - k}>{linha(l)}</li>)}</ul>
          </section>
        )}
        {playerID != null && meus(G, eu).length === 0 && !G.fim && <p>Seus fios acabaram. Agora é torcer.</p>}
      </div>
    </Mesa>
  );
}
