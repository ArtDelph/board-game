import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import {
  AEROPORTO, ESPACOS, LIMITE_EIXO, PILOTO, RODADAS, RODADAS_COM_ROLAGEM, altitude, cabeNo, freioMax,
  marcaAzul, marcaLaranja, semJogada, type Espaco, type Grupo, type SkyState,
} from '../../../games/skyteam/game';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import aviao from '../../../assets/skyteam/aviao.webp';
import cafeImg from '../../../assets/skyteam/cafe.webp';
import ceu from '../../../assets/skyteam/ceu.webp';
import concImg from '../../../assets/skyteam/concentracao.webp';
import copilotoImg from '../../../assets/skyteam/copiloto.webp';
import flapeImg from '../../../assets/skyteam/flape.webp';
import freioImg from '../../../assets/skyteam/freio.webp';
import motorImg from '../../../assets/skyteam/motor.webp';
import pilotoImg from '../../../assets/skyteam/piloto.webp';
import radioImg from '../../../assets/skyteam/radio.webp';
import rolagemImg from '../../../assets/skyteam/rolagem.webp';
import trafegoImg from '../../../assets/skyteam/trafego.webp';
import tremImg from '../../../assets/skyteam/trem.webp';
import './skyteam.css';

const PAINEL: [Grupo, string, string, string][] = [
  ['eixo', 'Eixo', aviao, 'Obrigatório · inclina para o dado maior'],
  ['motor', 'Motores', motorImg, 'Obrigatório · a soma faz avançar'],
  ['radio', 'Rádio', radioImg, 'Valor = casa do avião a tirar'],
  ['trem', 'Trem de pouso', tremImg, 'Sobe a marca azul'],
  ['flape', 'Flapes', flapeImg, 'Em ordem · sobe a marca laranja'],
  ['freio', 'Freios', freioImg, 'Em ordem · seguram o pouso'],
  ['conc', 'Concentração', concImg, 'Qualquer dado vira 1 café'],
];
const ligado = (G: SkyState, e: Espaco) =>
  (e.grupo === 'trem' && G.trem[e.indice]) || (e.grupo === 'flape' && e.indice < G.flapes) || (e.grupo === 'freio' && e.indice < G.freios);

export function SkyTeamBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SkyState>) {
  const eu = playerID ?? PILOTO, outro = eu === PILOTO ? '1' : '0';
  const nome = nomeDe(matchData);
  const [sel, setSel] = useState<number | null>(null);
  const [cafe, setCafe] = useState(0);
  const [rerol, setRerol] = useState<number[]>([]);
  const meus = G.dados[eu] ?? [];
  const jogando = !ctx.gameover && playerID != null && G.fase === 'dados';
  const escolhendo = jogando && G.rolando.includes(eu);
  const minha = jogando && !G.rolando.length && G.vez === eu;
  const dado = sel != null && meus[sel] && !meus[sel].usado ? meus[sel] : null;
  const ajuste = dado ? Math.max(-G.cafe, 1 - dado.v, Math.min(cafe, G.cafe, 6 - dado.v)) : 0;
  useSomAoMudar(Object.keys(G.postos).length, 'virar');
  const status = G.fim ? G.fim.motivo
    : G.fase === 'conversa' ? 'Conversem sobre o plano e confirmem'
      : G.rolando.length ? 'Nova rolagem: escolham os dados'
        : minha ? 'Sua vez: ponha um dado' : `Vez de ${nome(G.vez)}`;

  const escolher = (i: number) => {
    if (escolhendo) return setRerol((r) => (r.includes(i) ? r.filter((x) => x !== i) : [...r, i]));
    setSel(sel === i ? null : i);
    setCafe(0);
  };
  const colocar = (e: Espaco) => {
    if (sel == null) return;
    moves.colocar(sel, e.id, ajuste);
    setSel(null);
    setCafe(0);
  };
  const papel = (p: string) => (p === PILOTO ? 'Piloto' : 'Copiloto');

  return (
    <Mesa titulo="Sky Team" status={status} extra={`Rodada ${G.rodada}/${RODADAS} · ${altitude(G.rodada)} pés`}>
      <div className="sk-mesa">
        <section className="sk-cartao sk-assento" data-assento={outro}>
          <img src={outro === PILOTO ? pilotoImg : copilotoImg} alt="" />
          <span><strong>{nome(outro)}</strong><small>{papel(outro)}</small></span>
          <span className="sk-dados" aria-label="Dados do parceiro ainda escondidos">
            {(G.dados[outro] ?? []).filter((d) => !d.usado).map((_, i) => <i key={i} className="sk-dado" data-cor={outro}>?</i>)}
          </span>
        </section>

        {G.fase === 'dados' && !G.fim && <p className="sk-silencio" role="status">Silêncio na cabine: sem falar de dados, nem por voz. O chat fica travado.</p>}

        <section className="sk-cartao sk-rota" style={{ backgroundImage: `linear-gradient(#f7f0dfcc, #f7f0dfee), url(${ceu})` }} aria-label="Trilha até Montreal">
          <ol className="sk-trilha">
            {G.trafego.map((n, i) => (
              <li key={i} data-atual={i === G.pos || undefined} data-passou={i < G.pos || undefined}>
                <small>{i === AEROPORTO ? 'YUL' : i - G.pos + 1 > 0 ? i - G.pos + 1 : '·'}</small>
                <span>{i === G.pos && <motion.img layoutId="sk-aviao" src={aviao} alt="Seu avião" />}</span>
                <span aria-label={`${n} aviões no caminho`}>{Array.from({ length: n }, (_, k) => <img key={k} src={trafegoImg} alt="" />)}</span>
              </li>
            ))}
          </ol>
          <ol className="sk-altura" aria-label="Altitude por rodada">
            {Array.from({ length: RODADAS }, (_, i) => i + 1).map((r) => (
              <li key={r} data-atual={r === G.rodada || undefined}>
                {altitude(r)}
                {RODADAS_COM_ROLAGEM.includes(r) && r > G.rodada && <img src={rolagemImg} alt="ganha rolagem" />}
              </li>
            ))}
          </ol>
        </section>

        <section className="sk-marcadores">
          <div className="sk-cartao">
            <b>Eixo</b>
            <motion.img className="sk-horizonte" src={aviao} alt={`Inclinação ${G.eixo}`} animate={{ rotate: G.eixo * 20 }} />
            <small>{G.eixo === 0 ? 'nivelado' : `${Math.abs(G.eixo)} para o ${G.eixo < 0 ? 'piloto' : 'copiloto'} (cai em ${LIMITE_EIXO})`}</small>
          </div>
          <div className="sk-cartao">
            <b>Velocidade</b>
            {G.rodada === RODADAS
              ? <small>Pouso: soma até <strong>{freioMax(G)}</strong></small>
              : <small>0 casas até {marcaAzul(G)} · 1 até {marcaLaranja(G)} · 2 a partir de {marcaLaranja(G) + 1}</small>}
          </div>
          <div className="sk-cartao">
            <b>Cabine</b>
            <span className="sk-fichas"><img src={cafeImg} alt="Café" />{G.cafe}<img src={rolagemImg} alt="Rolagens" />{G.rolagens}</span>
          </div>
        </section>

        <section className="sk-painel" aria-label="Painel de controle">
          {PAINEL.map(([grupo, titulo, img, dica]) => (
            <div key={grupo} className="sk-cartao sk-grupo" title={dica}>
              <h3><img src={img} alt="" />{titulo}</h3>
              <div>
                {ESPACOS.filter((e) => e.grupo === grupo).map((e) => {
                  const posto = G.postos[e.id];
                  const pode = minha && !!dado && cabeNo(G, eu, e, dado.v + ajuste);
                  return (
                    <button key={e.id} type="button" className="sk-espaco" data-cor={e.dono ?? 'ambos'} data-ligado={ligado(G, e) || undefined} data-pode={pode || undefined}
                      disabled={!pode} onClick={() => colocar(e)} aria-label={`${titulo}${e.valores ? ` ${e.valores.join(' ou ')}` : ''}${posto ? `: ${posto.v}` : ''}`}>
                      {posto ? <motion.i className="sk-dado" data-cor={posto.p} initial={{ scale: 1.6 }} animate={{ scale: 1 }}>{posto.v}</motion.i> : <span>{e.valores?.join('/') ?? (ligado(G, e) ? '✓' : '•')}</span>}
                    </button>
                  );
                })}
              </div>
              <small>{dica}</small>
            </div>
          ))}
        </section>

        {playerID != null && (
          <section className="sk-cartao sk-assento sk-eu" data-assento={eu}>
            <img src={eu === PILOTO ? pilotoImg : copilotoImg} alt="" />
            <span><strong>{nome(eu)}</strong><small>{papel(eu)}</small></span>
            <span className="sk-dados">
              {meus.map((d, i) => !d.usado && G.fase === 'dados' && (
                <button key={i} type="button" className="sk-dado" data-cor={eu} data-sel={(escolhendo ? rerol.includes(i) : sel === i) || undefined}
                  disabled={!minha && !escolhendo} onClick={() => escolher(i)} aria-label={`Dado ${d.v}`}>{sel === i ? d.v + ajuste : d.v}</button>
              ))}
            </span>
          </section>
        )}

        {playerID != null && !G.fim && (
          <section className="sk-acoes">
            {G.fase === 'conversa' && <button type="button" disabled={G.prontos.includes(eu)} onClick={() => moves.pronto()}>{G.prontos.includes(eu) ? 'Esperando o parceiro…' : 'Pronto, rolar os dados'}</button>}
            {minha && dado && G.cafe > 0 && (
              <>
                <button type="button" disabled={ajuste <= Math.max(-G.cafe, 1 - dado.v)} onClick={() => setCafe(ajuste - 1)}>Café −1</button>
                <button type="button" disabled={ajuste >= Math.min(G.cafe, 6 - dado.v)} onClick={() => setCafe(ajuste + 1)}>Café +1</button>
              </>
            )}
            {minha && sel != null && semJogada(G, eu) && <button type="button" onClick={() => { moves.descartar(sel); setSel(null); }}>Descartar dado sem lugar</button>}
            {jogando && !G.rolando.length && G.rolagens > 0 && <button type="button" onClick={() => { setSel(null); setRerol([]); moves.pedirRolagem(); }}>Usar nova rolagem</button>}
            {escolhendo && <button type="button" onClick={() => { moves.rerolar(rerol); setRerol([]); }}>Rerolar {rerol.length} dado(s)</button>}
          </section>
        )}

        {G.log.length > 0 && <ul className="sk-log">{G.log.slice(-3).map((t, i) => <li key={i}>{t}</li>)}</ul>}
      </div>
    </Mesa>
  );
}
