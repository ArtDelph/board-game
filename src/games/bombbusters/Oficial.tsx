import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { Fio, FioState, Ponto } from '../../../games/bombbusters/game';
import { CARTAS, RESTRICOES } from '../../../games/bombbusters/oficial/dados';
import {
  apontavel, ausentes, cortados, liberado, meus, pares, podeFichaInicial, podeJuntos, podePular, podeRevelar, podeTriplo, podeUsarEquip,
  regra, restricoes, rotulo, solos, solosVirado, temAcao, temDetector, valor, type Val,
} from '../../../games/bombbusters/oficial/motor';
import { TURMA } from '../../../games/bombbusters/equipamentos';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { arte } from './arte';
import './bombbusters.css';

type Modo = { tipo: 'equip'; id: number } | { tipo: 'juntos' | 'vermelhos' | 'armadilha' } | null;
const igual = (a: Ponto, b: Ponto) => a.r === b.r && a.i === b.i;
const seq = (n: number) => Array.from({ length: n }, (_, k) => k + 1);

/** Contagem do relógio da missão 10; avisa o servidor quando zera. */
function useTempo(prazo: number | null, acabou: () => void) {
  const [agora, setAgora] = useState(() => Date.now());
  const resta = prazo === null ? null : Math.max(0, Math.ceil((prazo - agora) / 1000));
  useEffect(() => {
    if (prazo === null) return;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [prazo]);
  useEffect(() => { if (resta === 0) acabou(); }, [resta === 0, agora]); // eslint-disable-line react-hooks/exhaustive-deps
  return resta;
}

export function OficialBoard({ G, ctx, moves, playerID, matchData }: BoardProps<FioState>) {
  const eu = playerID ?? '';
  const nome = nomeDe(matchData);
  const of = G.of!, o = regra(G), pend = of.pend[0];
  const [mios, setMios] = useState<Ponto[]>([]);
  const [alvos, setAlvos] = useState<Ponto[]>([]);
  const [det, setDet] = useState<'duplo' | 3 | 5 | null>(null);
  const [modo, setModo] = useState<Modo>(null);
  const [falsa, setFalsa] = useState(1);
  const [colega, setColega] = useState('');
  const [letra, setLetra] = useState('A');
  useSomAoMudar(G.log.length, 'virar');
  const resta = useTempo(G.fim || playerID == null ? null : of.prazo, () => moves.of('tempo'));

  const limpar = () => { setMios([]); setAlvos([]); setDet(null); setModo(null); };
  // Nada escolhido sobrevive à vez.
  useEffect(limpar, [of.vez, pend?.tipo]);
  const jogando = !G.fim && playerID != null;
  const minha = jogando && of.vez === eu;
  const agindo = minha && G.fase === 'jogo' && !pend;
  const resolvendo = jogando && pend?.quem === eu ? pend : null;
  const fio = (p: Ponto): Fio | undefined => G.reguas[p.r]?.fios[p.i];
  const xy = agindo && of.bancada.some((e) => e.id === 10 && !e.usado && liberado(G, e)) && podeUsarEquip(G, eu);
  const marcavel = (r: number, i: number) => pares(G, eu).some((x) => x.r === r && x.i === i);

  const linha = (l: { p: string; txt: string }) => l.txt.replace(/\{(\w)\}/g, (_, k) => nome(k === 'p' ? l.p : k));

  /** O que um toque num fio faz agora (null = nada). */
  const toque = (r: number, i: number): (() => void) | null => {
    const f = G.reguas[r].fios[i], meuS = G.reguas[r].dono === eu, p = { r, i };
    const alterna = (l: Ponto[], max: number) => (l.some((x) => igual(x, p)) ? l.filter((x) => !igual(x, p)) : [...l, p].slice(-max));
    if (!jogando) return null;
    if (resolvendo) {
      if (resolvendo.tipo === 'alvo') return r === resolvendo.r && resolvendo.opcoes.includes(i) ? () => moves.of('escolher', i) : null;
      if (resolvendo.tipo === 'troca') return meuS && !f.c && !f.x && !f.vir ? () => moves.of('escolher', p) : null;
      return null;
    }
    if (G.fase === 'dica') {
      if (!minha || !meuS || o.negativas || (o.restricao === 'propria' && !of.restr[eu]) || !podeFichaInicial(G, r, i)) return null;
      return () => moves.of('dica', p, falsa);
    }
    if (pend) return null;
    if (modo?.tipo === 'equip') {
      const marca = [1, 4, 12].includes(modo.id) && meuS && (!f.c || modo.id !== 4 || o.ficha === 'contagem');
      if (marca) return () => { moves.of('usar', modo.id, p); setModo(null); };
      if (modo.id === 2 && meuS && !f.c && colega) return () => { moves.of('usar', 2, p, colega); setModo(null); };
      return null;
    }
    if (f.c || !minha) return null;
    if (modo?.tipo === 'juntos') return () => setAlvos((a) => alterna(a, 4));
    if (modo?.tipo === 'vermelhos') return () => setAlvos((a) => alterna(a, 3));
    if (modo?.tipo === 'armadilha') return meuS ? null : () => { moves.of('armadilha', p); limpar(); };
    if (meuS) {
      if (o.virado && f.vir) return () => setAlvos((a) => alterna(a, 1));
      return marcavel(r, i) ? () => setMios((a) => alterna(a, xy ? 2 : 1)) : null;
    }
    if (!apontavel(G, eu, r, i, det !== null)) return null;
    // Detector: vários fios, sempre do mesmo suporte.
    const max = det === 'duplo' ? 2 : det === 3 ? 3 : det === 5 ? 99 : 1;
    return () => setAlvos((a) => alterna(a.filter((x) => x.r === r), max));
  };

  const suporte = (r: number) => {
    const fora = G.dicas.filter((d) => d.r === r && d.i < 0);
    return (
      <div className="fa-suporte" key={r}>
        {G.reguas[r].fios.map((f, i) => {
          const dicas = G.dicas.filter((d) => d.r === r && d.i === i);
          const marcado = [...mios, ...alvos].some((a) => a.r === r && a.i === i);
          const face = f.t === 'd' ? '⚡' : f.t === 'e' ? '∿' : f.t === 'n' ? String(f.v) : '?';
          const desc = f.t === 'd' ? 'desencapado' : f.t === 'e' ? 'enrolado' : f.t === 'n' ? `fio ${f.v}` : 'fio escondido';
          const acao = toque(r, i);
          return (
            <div className="fa-coluna" key={i}>
              <button type="button" className="fa-fio" data-t={f.t} data-cortado={f.c || undefined} data-sel={(marcado && !f.c) || undefined}
                disabled={!acao} onClick={() => acao?.()} aria-pressed={marcado}
                aria-label={`${desc}${f.c ? ', cortado' : ''}${f.x ? ', marcado com X' : ''}${f.vir ? ', virado' : ''}, posição ${i + 1} de ${nome(G.reguas[r].dono)}`}>
                <b>{face}</b>
                {f.c ? <small>✂</small> : f.x ? <small>X</small> : f.vir ? <small>virado</small> : null}
              </button>
              {dicas.map((d) => <span className="fa-dica" key={d.txt}>{d.txt}</span>)}
            </div>
          );
        })}
        {fora.length > 0 && <p className="fa-fora">Ao lado: {fora.map((d, k) => <span className="fa-dica" key={k}>{d.txt}</span>)}</p>}
      </div>
    );
  };

  const assento = (p: string, meuLugar: boolean) => {
    const bicho = TURMA[Number(p)];
    const restr = restricoes(G, p)[0] ?? (o.restricao === 'secreta' && !of.revelado ? of.restr[p] : undefined);
    return (
      <section key={p} className="fa-cartao fa-assento" data-assento={p} data-vez={(!G.fim && of.vez === p) || undefined}>
        <header>
          {arte(bicho.id) && <img src={arte(bicho.id)} alt="" />}
          <span>
            <strong>{nome(p)}{p === G.capitao && ' ★'}{meuLugar && ' (você)'}</strong>
            <small>{o.semDetector ? 'Sem detector' : G.poderUsado[p] ? 'Detector usado' : 'Detector duplo'}
              {o.restricao === 'propria' && !of.restr[p] ? ' · sem restrição' : ''}{o.restricao === 'propria' && of.restr[p] ? ` · ${of.restr[p]}: ${RESTRICOES[of.restr[p]].texto}` : ''}
              {o.restricao === 'secreta' && restr ? ` · sua carta: ${RESTRICOES[restr].texto}${of.fraco === p ? ' Você é o elo fraco!' : ''}` : ''}
            </small>
          </span>
        </header>
        {G.reguas.map((g, r) => (g.dono === p ? suporte(r) : null))}
      </section>
    );
  };

  const outros = ctx.playOrder.filter((p) => p !== eu);
  const quemFalta = pend ? pend.quem : of.vez;
  const status = G.fim ? G.fim.motivo
    : resolvendo ? ({ alvo: resolvendo.tipo === 'alvo' && resolvendo.acao === 'cortar' ? 'Escolha qual fio seu será cortado' : 'Escolha o fio que recebe a ficha', troca: 'Escolha o fio que vai na troca', seta: 'Escolha a ponta da seta', presente: 'Escolha a ficha para quem está à sua esquerda', leilao: 'Escolha uma das fichas sorteadas', carta: 'Escolha o número do palpite', designar: 'Escolha quem vai cortar' })[resolvendo.tipo]
      : pend ? `Esperando ${nome(pend.quem)}`
        : G.fase === 'dica' ? (minha ? 'Prepare sua ficha' : `${nome(of.vez)} está preparando a ficha`)
          : of.vez === '' ? 'Quem vai? Grite "Corto!"'
            : minha ? 'Sua vez: um fio seu e um fio de colega' : `Vez de ${nome(quemFalta)}`;

  const relogio = resta === null ? '' : ` · ⏱ ${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`;
  const extra = `Oficial ${o.n} · ${o.nome} · Erros até explodir: ${G.limite - G.curto}${relogio}`;
  const marcas = (lista: number[], reais: number, texto: string, cls: string) => lista.length > 0 && (
    <p className={`fa-marcas ${cls}`}><strong>{texto}{lista.length > reais ? ` (${reais} de ${lista.length})` : ''}:</strong> {lista.map((k) => `${k}–${k + 1}`).join(' · ')}</p>
  );
  const nDesencapados = (ctx.numPlayers === 2 && o.vermelho2 ? o.vermelho2 : o.vermelho)[0];

  const equip = (id: number) => {
    if ([6, 9, 13].includes(id)) { moves.of('usar', id); return; }
    if (id === 3 || id === 5) { setDet(det === id ? null : id); setAlvos([]); return; }
    setColega('');
    setModo(modo?.tipo === 'equip' && modo.id === id ? null : { tipo: 'equip', id });
  };
  const podeEquip = (id: number) => {
    if (!jogando || G.fase !== 'jogo' || pend || !podeUsarEquip(G, eu) || id === 10) return false;
    return [3, 5, 9, 11].includes(id) ? agindo : true;
  };

  const cortar = () => {
    moves.of('cortar', { alvos, meus: mios, detector: det });
    limpar();
  };
  const especial = (t: 'juntos' | 'vermelhos' | 'armadilha', texto: string) => (
    <button type="button" className="hp-btn" data-sel={modo?.tipo === t || undefined} onClick={() => { const liga = modo?.tipo !== t; limpar(); if (liga) setModo({ tipo: t }); }}>{texto}</button>
  );
  const soloBtn = (v: number | 'a', virado: boolean) => (
    <button type="button" className="hp-btn" key={`${v}${virado}`} onClick={() => { moves.of('sozinho', v); limpar(); }}>
      Cortar sozinho: {rotulo(v as Val)}{virado ? ' (apostando no virado)' : ''}
    </button>
  );
  const opcoes = (lista: (string | number)[], texto: (x: any) => string) => lista.map((x, k) => (
    <button type="button" className="hp-btn" key={k} onClick={() => moves.of('escolher', x)}>{texto(x)}</button>
  ));
  const selectColega = (lista: string[]) => (
    <select aria-label="Colega" value={colega} onChange={(e) => setColega(e.target.value)}>
      <option value="">Colega…</option>
      {lista.map((p) => <option key={p} value={p}>{nome(p)}</option>)}
    </select>
  );
  const eq = modo?.tipo === 'equip' ? modo.id : null;
  const alvoProprio = alvos.length === 1 && G.reguas[alvos[0].r].dono === eu;
  const prontoCortar = mios.length > 0 && alvos.length > 0 && mios.every((m) => fio(m) && !fio(m)!.c) && (!alvoProprio || det === null);

  return (
    <Mesa titulo="Bomb Busters" status={status} extra={extra}>
      <div className="fa-mesa">
        <div className="fa-outros">{outros.map((p) => assento(p, false))}</div>

        <section className="fa-cartao fa-painel">
          <p><strong>Oficial {o.n}:</strong> {o.texto}</p>
          {marcas(G.marcas.e, of.amarelos, '∿ Enrolados entre', 'fa-e')}
          {marcas(G.marcas.d, nDesencapados, '⚡ Desencapados entre', 'fa-d')}
          {of.linha.length > 0 && (
            <p>Ordem: <strong>{of.linha.join(' → ')}</strong>{o.seta && of.seta ? ` · seta na ponta ${of.seta === 'ini' ? 'esquerda (segue →)' : 'direita (segue ←)'}` : ''}</p>
          )}
          {o.mortal && <p>O <strong>{of.aberto}</strong> azul explode: só se revela quando for tudo o que sobrar.</p>}
          {o.juntos && !of.juntosFeito && <p>Os quatro <strong>{of.aberto}</strong> saem juntos{o.juntos === 'equipamento' ? ` · ${of.monte.length} equipamentos ainda por vir` : ` · ${of.numeros.length} cartas no monte`}</p>}
          {o.caixaFechada && <p>Número aberto: <strong>{of.aberto ?? '—'}</strong> · {of.monte.length} equipamentos virados</p>}
          {o.radarGuia && G.fase === 'jogo' && <p>Número da vez: <strong>{of.aberto}</strong></p>}
          {o.grade && <p>Números abertos: <strong>{of.visiveis.join(' · ')}</strong></p>}
          {of.comum && <p>Restrição de todos ({of.comum}): <strong>{RESTRICOES[of.comum].texto}</strong></p>}
          {o.palpite && of.maos[eu] && <p>Seus palpites: <strong>{of.maos[eu].join(' · ')}</strong>{of.naMesa ? ' · há um palpite na mesa' : ''}</p>}
          <ul className="fa-placar" aria-label="Fios cortados por número">
            {seq(o.azul).map((v) => <li key={v} data-pronto={cortados(G, v) === 4 || undefined}>{v}<small>{cortados(G, v)}/4</small></li>)}
          </ul>
          {of.bancada.length > 0 && (
            <ul className="fa-bancada" aria-label="Equipamentos">
              {of.bancada.map((e) => (
                <li key={e.id}>
                  <button type="button" disabled={e.usado || !liberado(G, e) || (e.id !== 10 && !podeEquip(e.id))} data-sel={eq === e.id || det === e.id || undefined} onClick={() => equip(e.id)}>
                    <span><strong>{e.id}. {CARTAS[e.id].nome}</strong><small>{CARTAS[e.id].texto}</small>
                      <em>{e.usado ? 'Usado' : liberado(G, e) ? (e.id === 10 ? 'Liberado: escolha 2 fios seus' : 'Liberado') : e.id === 13 ? 'Abre com 2 enrolados' : `Abre com 2 fios ${e.id}${e.trava ? ` e 2 fios ${e.trava}` : ''}`}</em></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {playerID != null && assento(eu, true)}

        {jogando && (
          <section className="fa-acoes">
            {resolvendo?.tipo === 'seta' && <p>{opcoes(['ini', 'fim'], (x) => (x === 'ini' ? 'Ponta esquerda' : 'Ponta direita'))}</p>}
            {resolvendo?.tipo === 'presente' && <p>{opcoes(seq(o.azul), String)}</p>}
            {resolvendo?.tipo === 'leilao' && <p>{opcoes(of.fichasMesa.map((_, k) => k), (k: number) => `Ficha ${of.fichasMesa[k]}`)}</p>}
            {resolvendo?.tipo === 'carta' && <p>{opcoes(of.maos[eu], String)}</p>}
            {resolvendo?.tipo === 'designar' && <p>{opcoes(ctx.playOrder.filter((p) => meus(G, p).length), (p: string) => (p === eu ? 'Eu corto' : nome(p)))}</p>}

            {G.fase === 'dica' && minha && o.restricao === 'propria' && !of.restr[eu] && (
              <p>{['A', 'B', 'C', 'D', 'E'].filter((l) => !Object.values(of.restr).includes(l)).map((l) => (
                <button type="button" className="hp-btn" key={l} onClick={() => moves.of('restricao', l)}>{l}: {RESTRICOES[l].texto}</button>
              ))}</p>
            )}
            {G.fase === 'dica' && minha && o.negativas && <p>Um número que você NÃO tem: {ausentes(G, eu).map((v) => <button type="button" className="hp-btn" key={v} onClick={() => moves.of('negar', v)}>{rotulo(v)}</button>)}</p>}
            {G.fase === 'dica' && minha && o.mentiroso && eu === G.capitao && (
              <p>Sua ficha mente. Valor falso:
                <select aria-label="Valor falso" value={falsa} onChange={(e) => setFalsa(Number(e.target.value))}>{seq(o.azul).map((v) => <option key={v} value={v}>{v}</option>)}</select>
                depois toque no fio.
              </p>
            )}

            {G.fase === 'jogo' && !pend && (
              <>
                {eq === 2 && <p>{selectColega(outros.filter((p) => meus(G, p).length))} depois toque no seu fio.</p>}
                {eq === 8 && <p>Radar: {seq(12).map((v) => <button type="button" className="hp-btn" key={v} onClick={() => { moves.of('usar', 8, v); setModo(null); }}>{v}</button>)}</p>}
                {eq === 7 && <p>{ctx.playOrder.filter((p) => G.poderUsado[p]).map((p) => (
                  <button type="button" className="hp-btn" key={p} onClick={() => { moves.of('usar', 7, [p]); setModo(null); }}>Recarregar {nome(p)}</button>
                ))}{!ctx.playOrder.some((p) => G.poderUsado[p]) && 'Ninguém gastou o detector.'}</p>}
                {eq === 11 && <p>{outros.filter((p) => meus(G, p).length).map((p) => <button type="button" className="hp-btn" key={p} onClick={() => { moves.of('usar', 11, p); limpar(); }}>Passar a {nome(p)}</button>)}</p>}
                {(eq === 1 || eq === 12) && <p>Toque no primeiro dos dois fios seus vizinhos (o da esquerda).</p>}
                {eq === 4 && <p>Toque num fio azul seu.</p>}
                <p>
                  {of.vez === '' && temAcao(G, eu) && <button type="button" className="hp-btn hp-btn--azul" disabled={of.anterior === eu && ctx.numPlayers > 2 && outros.some((p) => meus(G, p).length)} onClick={() => moves.of('vez')}>Corto!</button>}
                  {minha && (
                    <>
                      <button type="button" className="hp-btn hp-btn--azul" disabled={!prontoCortar} onClick={cortar}>✂ Cortar em dupla</button>
                      {temDetector(G, eu) && <button type="button" className="hp-btn" data-sel={det === 'duplo' || undefined} onClick={() => { setDet(det === 'duplo' ? null : 'duplo'); setAlvos([]); }}>Detector duplo</button>}
                      {solos(G, eu).map((v) => soloBtn(v, false))}
                      {o.virado && solosVirado(G, eu).map((v) => soloBtn(v, true))}
                      {podeRevelar(G, eu) && <button type="button" className="hp-btn" onClick={() => { moves.of('revelar'); limpar(); }}>Revelar fios perigosos</button>}
                      {podeTriplo(G, eu) && especial('vermelhos', 'Cortar os desencapados juntos')}
                      {podeJuntos(G) && especial('juntos', `Identificar os quatro ${of.aberto}`)}
                      {(modo?.tipo === 'juntos' || modo?.tipo === 'vermelhos') && (
                        <button type="button" className="hp-btn hp-btn--azul" disabled={!alvos.length} onClick={() => { moves.of(modo.tipo, alvos); limpar(); }}>Confirmar ({alvos.length})</button>
                      )}
                      {o.armadilhas && especial('armadilha', 'Apontar armadilha')}
                      {podePular(G, eu) && <button type="button" className="hp-btn" onClick={() => moves.of('pular')}>Passar a vez</button>}
                    </>
                  )}
                  {o.restricao === 'capitao' && eu === G.capitao && !of.trocou && of.vez !== '' && <button type="button" className="hp-btn" onClick={() => moves.of('trocar')}>Trocar a restrição</button>}
                  {o.calado && <button type="button" className="hp-btn" onClick={() => moves.of('falou')}>Falei um número!</button>}
                </p>
                {det !== null && <p>{det === 'duplo' ? 'Aponte 2 fios' : det === 3 ? 'Aponte 3 fios' : 'Aponte todos os fios'} do mesmo suporte.</p>}
                {agindo && o.restricao === 'secreta' && !of.revelado && of.fraco !== eu && !of.trocou && (
                  <p>Acusar: {selectColega(outros)}
                    <select aria-label="Carta" value={letra} onChange={(e) => setLetra(e.target.value)}>{['A', 'B', 'C', 'D', 'E'].map((l) => <option key={l} value={l}>{RESTRICOES[l].texto}</option>)}</select>
                    <button type="button" className="hp-btn" disabled={!colega} onClick={() => moves.of('acusar', colega, letra)}>É o elo fraco</button>
                  </p>
                )}
                {mios.length === 1 && alvos.length > 0 && <p>Você vai declarar: <strong>{rotulo(valor(G, fio(mios[0])!))}</strong></p>}
              </>
            )}
          </section>
        )}

        {G.fim && <section className="fa-cartao fa-fim"><p><strong>{G.fim.motivo}</strong></p><p>{G.fim.venceu ? 'Escolha a próxima missão na criação da sala.' : 'Peçam revanche para tentar de novo.'}</p></section>}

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
