import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { erroDica, membros, outro, RODADAS, TIMES, type GrampoState, type Registro, type Time } from '../../../games/grampo/game';
import { chave } from '../../../games/festa';
import { Mesa, nomeDe, useRelogio, useSomAoMudar } from '../festa/Mesa';
import capa from '../../../assets/capas/grampo.webp';
import '../festa/novos.css';
import './grampo.css';

const NOME: Record<Time, string> = { vermelha: 'Linha Vermelha', azul: 'Linha Azul' };
const NUMEROS = [1, 2, 3, 4];
const codigoTexto = (c: number[]) => (c.length ? c.join(' · ') : 'sem palpite');

function Dicas({ palavras, codigo, onEnviar }: { palavras: string[]; codigo: number[]; onEnviar: (d: string[]) => void }) {
  const [d, setD] = useState(['', '', '']);
  const repetida = d.some((x, i) => x.trim() && d.findIndex((y) => chave(y) === chave(x)) !== i);
  const erro = d.map((x) => (x.trim() ? erroDica(palavras, x) : null)).find(Boolean) ?? (repetida ? 'Use três dicas diferentes' : null);
  const pronto = d.every((x) => x.trim()) && !erro;
  return (
    <form className="fs-cartao gp-form" onSubmit={(e) => { e.preventDefault(); if (pronto) onEnviar(d.map((x) => x.trim())); }}>
      <h3>Seu código secreto: <b className="gp-codigo">{codigo.join(' · ')}</b></h3>
      {codigo.map((n, i) => (
        <label key={i}>
          <span><b>{n}</b> {palavras[n - 1]}</span>
          <input value={d[i]} maxLength={30} autoComplete="off" placeholder={`${i + 1}ª dica`} onChange={(e) => setD(d.map((x, k) => (k === i ? e.target.value : x)))} />
        </label>
      ))}
      {erro && <p className="fs-erro" role="alert">{erro}</p>}
      <button type="submit" className="ft-btn" disabled={!pronto}>Transmitir</button>
    </form>
  );
}

/** As 3 dicas de uma linha; com `onEnviar`, cada uma ganha os botões 1 a 4. */
function Transmissao({ time, titulo, dicas, botao, onEnviar, aviso }: { time: Time; titulo: string; dicas: string[]; botao?: string; onEnviar?: (c: number[]) => void; aviso?: string }) {
  const [c, setC] = useState([0, 0, 0]);
  return (
    <section className="gp-trans" data-time={time} aria-label={titulo}>
      <h3>{titulo}</h3>
      <ol>
        {dicas.map((d, i) => (
          <li key={i}>
            <b>{d || 'sem dica'}</b>
            {onEnviar && (
              <span className="gp-nums" role="group" aria-label={`Número da ${i + 1}ª dica`}>
                {NUMEROS.map((n) => <button key={n} type="button" aria-pressed={c[i] === n} onClick={() => setC(c.map((x, k) => (k === i ? n : x === n ? 0 : x)))}>{n}</button>)}
              </span>
            )}
          </li>
        ))}
      </ol>
      {onEnviar && <button type="button" className="ft-btn" disabled={c.includes(0)} onClick={() => onEnviar(c)}>{botao}</button>}
      {aviso && <p className="fs-mudo">{aviso}</p>}
    </section>
  );
}

/** Dicas já reveladas, agrupadas pelo número: é o que serve para grampear. */
function Arquivo({ time, registros, palavras }: { time: Time; registros: Registro[]; palavras: string[] }) {
  return (
    <section className="gp-arquivo" data-time={time}>
      <h3>Arquivo da {NOME[time]}</h3>
      <div>
        {NUMEROS.map((n) => (
          <ul key={n} aria-label={`Número ${n}`}>
            <li className="gp-cab">{n}{palavras[n - 1] ? ` · ${palavras[n - 1]}` : ''}</li>
            {registros.filter((r) => r.time === time).map((r) => { const d = r.dicas[r.codigo.indexOf(n)]; return d ? <li key={r.rodada}>{d}</li> : null; })}
          </ul>
        ))}
      </div>
    </section>
  );
}

export function GrampoBoard({ G, moves, playerID: eu, matchData }: BoardProps<GrampoState>) {
  const nome = nomeDe(matchData);
  const seg = useRelogio(G, eu, () => moves.tempo());
  useSomAoMudar(`${G.fase}-${G.rodada}`, G.fase === 'fim' ? 'skVitoria' : G.fase === 'dicas' ? 'distribuir' : 'virar');

  const meu: Time | null = eu != null ? G.times[eu] : null;
  const espera = G.fase === 'espera';
  const fim = G.fase === 'fim';
  const souCod = !!meu && G.codificador[meu] === eu;
  const meuCodigo = meu && souCod ? G.codigo[meu] : null;
  const faltam = matchData?.filter((m) => !m.name).length ?? 0;
  const impede = faltam ? `Falta entrar: ${faltam}` : TIMES.some((t) => membros(G, t).length < 2) ? 'Cada equipe precisa de pelo menos 2 pessoas' : null;

  const status =
    espera ? 'Montem as equipes'
    : fim ? (G.venceu === 'empate' ? 'Empate!' : `A ${NOME[G.venceu!]} venceu!`)
    : G.fase === 'dicas' ? (meuCodigo && !G.dicas[meu!] ? 'Escreva as 3 dicas do seu código' : 'Aguardando as transmissões')
    : 'Decifrem e interceptem';

  // A sua linha aparece primeiro.
  const ordem: Time[] = meu === 'azul' ? ['azul', 'vermelha'] : TIMES;
  const ultima = G.historico.filter((r) => r.rodada === G.historico[G.historico.length - 1]?.rodada);

  const equipe = (t: Time) => (
    <section key={t} className="gp-time" data-time={t}>
      <h3>{NOME[t]}</h3>
      {!espera && (
        <p className="gp-placar">
          <span>Interceptou <b>{G.interceptacoes[t]}/2</b></span>
          <span>Errou <b>{G.erros[t]}/2</b></span>
        </p>
      )}
      <ul>
        {membros(G, t).map((p) => <li key={p} data-assento={p} data-eu={p === eu || undefined} data-cod={G.codificador[t] === p || undefined}><strong>{nome(p)}</strong>{!espera && !fim && G.codificador[t] === p && <em>codifica</em>}</li>)}
      </ul>
    </section>
  );

  const transmissao = (t: Time) => {
    const dicas = G.dicas[t];
    if (!dicas?.length) return null;
    const minha = t === meu;
    let onEnviar: ((c: number[]) => void) | undefined;
    let aviso: string | undefined;
    if (meu) {
      const dado = minha ? G.proprio[meu] : G.intercepta[meu];
      if (dado) aviso = `Palpite da sua equipe: ${codigoTexto(dado)}`;
      else if (!minha && G.rodada === 1) aviso = 'Na 1ª rodada não há interceptação.';
      else if (minha && souCod) aviso = `Seu código é ${G.codigo[t]?.join(' · ')}. Sua equipe está decifrando: fique em silêncio.`;
      else onEnviar = (c) => (minha ? moves.decifrar(c) : moves.interceptar(c));
    }
    return <Transmissao key={`${t}-${G.rodada}`} time={t} titulo={minha ? 'Sua linha: decifrem' : meu ? 'Linha rival: interceptem' : NOME[t]} dicas={dicas} botao={minha ? 'Decifrar' : 'Interceptar'} onEnviar={onEnviar} aviso={aviso} />;
  };

  return (
    <Mesa titulo="Decrypto" status={status} seg={seg} extra={espera || fim ? undefined : `Rodada ${G.rodada} de ${RODADAS}`}>
      <div className="gp-times" data-jogando={(!espera && !fim) || undefined}>{ordem.map(equipe)}</div>

      {espera && (
        <section className="fs-cartao fs-comecar">
          <img className="gp-capa" src={capa} alt="" />
          <p>Transmita códigos para a sua equipe sem deixar a outra escutar. Duas interceptações vencem, dois erros derrubam a linha.</p>
          {eu != null && (
            <div className="fs-btns">
              <button type="button" className="ft-btn ft-btn--sec" disabled={membros(G, meu!).length <= 1} onClick={() => moves.trocarTime()}>Ir para a {NOME[outro(meu!)]}</button>
              <button type="button" className="ft-btn" disabled={!!impede} onClick={() => moves.comecar()}>Começar</button>
            </div>
          )}
          {impede && <p className="fs-mudo">{impede}</p>}
        </section>
      )}

      {!espera && (
        <>
          {(fim ? TIMES : meu ? [meu] : []).map((t) => (
            <section key={t} className="gp-palavras" data-time={t} aria-label={`Palavras da ${NOME[t]}`}>
              <h3>{fim ? `Palavras da ${NOME[t]}` : 'Palavras secretas da sua equipe'}</h3>
              <ol>{G.palavras[t].map((w, i) => <li key={w}><i>{i + 1}</i><b>{w}</b></li>)}</ol>
            </section>
          ))}

          {G.fase === 'dicas' && meuCodigo && !G.dicas[meu!] && <Dicas key={G.rodada} palavras={G.palavras[meu!]} codigo={meuCodigo} onEnviar={(d) => moves.dicas(d)} />}
          {G.fase === 'dicas' && (
            <p className="fs-mudo">{TIMES.map((t) => `${NOME[t]}: ${G.dicas[t] ? 'transmitiu' : `${nome(G.codificador[t])} está escrevendo`}`).join(' · ')}</p>
          )}
          {G.fase === 'palpite' && <div className="gp-duas">{ordem.map(transmissao)}</div>}

          {ultima.length > 0 && (
            <motion.section key={ultima[0].rodada} className="fs-cartao gp-resultado" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} aria-label="Resultado da última rodada">
              <h3>Resultado da rodada {ultima[0].rodada}</h3>
              {ultima.map((r) => (
                <p key={r.time}>
                  <strong>{NOME[r.time]}</strong>: código <b className="gp-codigo">{r.codigo.join(' · ')}</b>. {r.proprio.join() === r.codigo.join() ? 'Decifrado.' : `Erro (${codigoTexto(r.proprio)}).`}
                  {r.intercepta && ` ${r.intercepta.join() === r.codigo.join() ? 'INTERCEPTADO!' : `Rival não pegou (${codigoTexto(r.intercepta)}).`}`}
                </p>
              ))}
            </motion.section>
          )}
          {G.historico.length > 0 && ordem.map((t) => <Arquivo key={t} time={t} registros={G.historico} palavras={t === meu || fim ? G.palavras[t] : []} />)}
        </>
      )}
    </Mesa>
  );
}
