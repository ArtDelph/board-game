import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { MAXIMO, type DuvidoState } from '../../../games/duvido/game';
import { Assentos, Avatar, Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import { Pato } from './Pato';
import capa from '../../../assets/capas/duvido.webp';
import '../festa/novos.css';
import './duvido.css';

const num = (n: number) => n.toLocaleString('pt-BR');
const patos = (n: number) => `${n} ${n === 1 ? 'pato' : 'patos'}`;
// Anos ficam sem separador de milhar.
const fmt = (pergunta: string, n: number) => (pergunta.startsWith('Em que ano') ? String(n) : num(n));

function Palpite({ minimo, onEnviar }: { minimo: number; onEnviar: (n: number) => void }) {
  const [t, setT] = useState('');
  // Só dígitos (o ponto de milhar é aceito); vírgula e sinal são recusados.
  const limpo = t.replace(/[.\s]/g, '');
  const n = /^\d+$/.test(limpo) ? Number(limpo) : NaN;
  const erro = !t.trim() ? null : !Number.isInteger(n) ? 'Use um número inteiro.' : n < minimo ? `Precisa ser pelo menos ${num(minimo)}.` : n > MAXIMO ? 'Número grande demais.' : null;
  return (
    <form className="fs-form" onSubmit={(e) => { e.preventDefault(); if (t.trim() && !erro) { onEnviar(n); setT(''); } }}>
      <input value={t} inputMode="numeric" maxLength={14} aria-label="Seu palpite" placeholder="Seu palpite" autoComplete="off" enterKeyHint="send" onChange={(e) => setT(e.target.value)} />
      <button type="submit" className="ft-btn" disabled={!t.trim() || !!erro}>Palpitar</button>
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
    </form>
  );
}

export function DuvidoBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<DuvidoState>) {
  const nome = nomeDe(matchData);
  const quem = (p: string) => (p === eu ? 'Você' : nome(p));
  const fim = !!ctx.gameover;
  const minha = !fim && G.fase === 'palpite' && eu === G.vez;
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.rodada}-${G.fase}-${G.lance?.n}-${fim}`, fim ? 'skVitoria' : G.fase === 'revelado' ? 'contestar' : 'virar');
  const r = G.resultado;

  const status = fim
    ? `Venceu: ${(ctx.gameover.vencedores as string[]).map(nome).join(' e ')}`
    : G.fase === 'espera' ? 'Quem vai duvidar primeiro?'
      : G.fase === 'revelado' ? (r!.levou === eu ? 'O pato é seu!' : `${nome(r!.levou)} levou um pato`)
        : minha ? (G.lance ? 'Aumente ou duvide' : 'Dê o primeiro palpite') : `Vez de ${nome(G.vez)}`;

  return (
    <Mesa titulo="Nem a Pato" status={status} seg={fim ? null : seg} extra={`Quem juntar ${patos(G.alvo)} encerra a partida`}>
      <Assentos ids={Object.keys(G.patos)} nome={nome} eu={eu} vez={fim || G.fase !== 'palpite' ? null : G.vez} pontos={G.patos} />
      {G.fase === 'espera' ? (
        <section className="fs-cartao fs-comecar ic-pato">
          <img className="dv-arte" src={capa} alt="" />
          <p>Cada palpite precisa ser maior que o anterior. Não acredita? Diga Duvido!</p>
          {eu != null && <button type="button" className="ft-btn" disabled={!!faltam} onClick={() => moves.comecar()}>Começar</button>}
          {!!faltam && <p className="fs-mudo">{faltam === 1 ? 'Falta 1 pessoa entrar' : `Faltam ${faltam} pessoas entrarem`}</p>}
        </section>
      ) : (
        <section className="fs-cartao dv-centro ic-pato">
          <p className="dv-rodada">Pergunta {G.rodada}</p>
          <motion.h3 key={G.rodada} className="dv-pergunta" initial={{ rotateX: -80, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }}>{G.pergunta}</motion.h3>
          {G.fase === 'palpite' && (
            <>
              {G.lance
                ? <motion.p key={G.lance.n} className="dv-lance" initial={{ scale: 0.6 }} animate={{ scale: 1 }}><b>{fmt(G.pergunta, G.lance.n)}</b><span>palpite de {G.lance.p === eu ? 'você' : nome(G.lance.p)}</span></motion.p>
                : <p className="fs-mudo">Ainda sem palpite.</p>}
              {minha && (
                <>
                  <Palpite key={`${G.rodada}-${G.lance?.n}`} minimo={(G.lance?.n ?? 0) + 1} onEnviar={(n) => moves.palpitar(n)} />
                  {G.lance && <button type="button" className="ft-btn ft-btn--verm dv-duvido" onClick={() => moves.duvidar()}>Duvido!</button>}
                </>
              )}
            </>
          )}
          {G.fase === 'revelado' && r && (
            <div className="dv-revela" role="alert">
              <p>Resposta</p>
              <motion.b initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.4 }}>{fmt(G.pergunta, r.resposta)}</motion.b>
              <p>
                {r.duvidou == null
                  ? r.levou === eu ? 'O seu tempo acabou.' : `O tempo de ${nome(r.levou)} acabou.`
                  : `${quem(r.duvidou)} duvidou de ${fmt(G.pergunta, r.palpite!)}: ${r.palpite! > r.resposta ? 'o palpite passou da resposta' : 'o palpite não passou da resposta'}.`}
              </p>
              <motion.p className="dv-pato" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5, type: 'spring', bounce: 0.35 }}><Avatar p={r.levou} nome={nome(r.levou)} /> {quem(r.levou)} leva 1 pato <Pato /></motion.p>
              {!fim && eu != null && <button type="button" className="ft-btn" onClick={() => moves.continuar()}>Próxima pergunta</button>}
            </div>
          )}
        </section>
      )}
      {fim && (
        <section className="fs-cartao" aria-label="Placar final">
          <h3>Placar final</h3>
          <ol className="fs-placar">
            {Object.entries(G.patos).sort((a, b) => a[1] - b[1]).map(([p, v], _, l) => (
              <li key={p} data-lider={v === l[0][1] || undefined}>
                <em>{l.findIndex((x) => x[1] === v) + 1}º</em><Avatar p={p} nome={nome(p)} /><strong>{nome(p)}</strong><span>{patos(v)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </Mesa>
  );
}
