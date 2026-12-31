import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import {
  LIMITE_EIXO, PILOTO, RODADAS, RODADAS_COM_ROLAGEM, aeroporto, altitude, cabeNo, espacos, modVento,
  proximaFicha, semJogada, tem, temQuerosene, temVento, type Espaco, type Grupo, type SkyState,
  cabeExtra, com, podeEscolher, quantasHabilidades,
} from '../../../games/skyteam/game';
import { cenario, rotulo } from '../../../games/skyteam/cenarios';
import { HABILIDADES } from '../../../games/skyteam/habilidades';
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
import { Velocimetro } from './Velocimetro';
import './skyteam.css';

const PAINEL: [Grupo, string, string, string][] = [
  ['eixo', 'Eixo', aviao, 'Obrigatório · inclina para o dado maior'],
  ['motor', 'Motores', motorImg, 'Obrigatório · a soma faz avançar'],
  ['radio', 'Rádio', radioImg, 'Valor = casa do avião a tirar'],
  ['trem', 'Trem de pouso', tremImg, 'Sobe a marca azul'],
  ['flape', 'Flapes', flapeImg, 'Em ordem · sobe a marca laranja'],
  ['freio', 'Freios', freioImg, 'Em ordem · seguram o pouso'],
  ['conc', 'Concentração', concImg, 'Qualquer dado vira 1 café'],
  ['kero', 'Querosene', motorImg, 'Gasta o valor do dado. Vazio gasta 6'],
  ['est', 'Estagiário', radioImg, 'Dado diferente da ficha dele'],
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
  const minha = jogando && !G.rolando.length && !G.troca && G.extra === null && (G.ficha ? G.ficha === eu : G.vez === eu);
  const extra = jogando && G.extra !== null && eu === '1';
  const [cafeExtra, setCafeExtra] = useState(0);
  const ajusteExtra = G.extra === null ? 0 : Math.max(-G.cafe, 1 - G.extra, Math.min(cafeExtra, G.cafe, 6 - G.extra));
  const trocando = jogando && G.troca !== null && G.troca.p !== eu;
  const max = quantasHabilidades(G), faltam = max - G.habilidades.length;
  const dado = sel != null && meus[sel] && !meus[sel].usado ? meus[sel] : null;
  const ajuste = dado && !dado.ficha ? Math.max(-G.cafe, 1 - dado.v, Math.min(cafe, G.cafe, 6 - dado.v)) : 0;
  useSomAoMudar(Object.keys(G.postos).length, 'virar');
  const cen = cenario(G.cenario), painel = espacos(G), codigo = cen.nome.split(' ')[0];
  const [agora, setAgora] = useState(() => Date.now());
  const resta = G.prazo && G.fase === 'dados' && !G.fim ? Math.max(0, Math.ceil((G.prazo - agora) / 1000)) : null;
  useEffect(() => {
    if (resta === null) return;
    const t = setInterval(() => {
      setAgora(Date.now());
      // Repete enquanto o servidor não fechar a rodada (relógios podem divergir um pouco).
      if (playerID != null && Date.now() >= G.prazo) moves.tempo();
    }, 500);
    return () => clearInterval(t);
  }, [resta === null, G.prazo, playerID, moves]);
  const ficha = G.ficha === eu ? meus.findIndex((d) => d.ficha && !d.usado) : -1;
  useEffect(() => { if (ficha >= 0) { setSel(ficha); setCafe(0); } }, [ficha]);
  const status = G.fim ? G.fim.motivo
    : G.fase === 'conversa' ? (faltam > 0 ? `Escolham ${faltam} carta(s) de habilidade` : 'Conversem sobre o plano e confirmem')
      : G.troca ? (trocando ? 'Trabalho em equipe: escolha seu dado e troque' : 'Esperando o dado do parceiro')
      : G.extra !== null ? (extra ? `Ponha o dado de tráfego (${G.extra + ajusteExtra})` : 'Copiloto coloca o dado de tráfego')
      : G.rolando.length ? 'Nova rolagem: escolham os dados'
        : minha ? 'Sua vez: ponha um dado' : `Vez de ${nome(G.vez)}`;

  const escolher = (i: number) => {
    if (escolhendo) return setRerol((r) => (r.includes(i) ? r.filter((x) => x !== i) : [...r, i]));
    setSel(sel === i ? null : i);
    setCafe(0);
  };
  const colocar = (e: Espaco) => {
    if (extra) { moves.colocarExtra(e.id, ajusteExtra); setCafeExtra(0); return; }
    if (sel == null) return;
    moves.colocar(sel, e.id, ajuste);
    setSel(null);
    setCafe(0);
  };
  const papel = (p: string) => (p === PILOTO ? 'Piloto' : 'Copiloto');

  return (
    <Mesa titulo="Sky Team" status={status} extra={`Rodada ${G.rodada}/${RODADAS} · ${altitude(G.rodada)} pés${resta === null ? '' : ` · ${resta}s`}`}>
      <div className="sk-mesa">
        <section className="sk-cartao sk-assento" data-assento={outro}>
          <img src={outro === PILOTO ? pilotoImg : copilotoImg} alt="" />
          <span><strong>{nome(outro)}</strong><small>{papel(outro)}</small></span>
          <span className="sk-dados" aria-label="Dados do parceiro ainda escondidos">
            {(G.dados[outro] ?? []).filter((d) => !d.usado).map((_, i) => <i key={i} className="sk-dado" data-cor={outro}>?</i>)}
          </span>
        </section>

        {G.fase === 'dados' && !G.fim && <p className="sk-silencio" role="status">Silêncio na cabine: sem falar de dados, nem por voz. O chat fica travado.</p>}

        <section className="sk-cartao sk-rota" style={{ backgroundImage: `linear-gradient(#f7f0dfcc, #f7f0dfee), url(${ceu})` }} aria-label={`Trilha até ${cen.nome}`}>
          <strong>{rotulo(cen)}</strong>
          <ol className="sk-trilha" style={{ gridTemplateColumns: `repeat(${G.trafego.length}, minmax(0, 1fr))` }}>
            {G.trafego.map((n, i) => {
              const c = cen.casas[i];
              return (
                <li key={i} data-atual={i === G.pos || undefined} data-passou={i < G.pos || undefined}>
                  <small>{i === aeroporto(G) ? codigo : i - G.pos + 1 > 0 ? i - G.pos + 1 : '·'}</small>
                  <span>{i === G.pos && <motion.img layoutId="sk-aviao" src={aviao} alt="Seu avião" />}</span>
                  <span className="sk-avioes" aria-label={`${n} aviões no caminho`}>{Array.from({ length: n }, (_, k) => <img key={k} src={trafegoImg} alt="" />)}</span>
                  {c.trafego > 0 && <span className="sk-d6" title="Dados de tráfego no começo da rodada">{'🎲'.repeat(c.trafego)}</span>}
                  {c.eixo && (
                    <span className="sk-curva" role="img" aria-label={`Curva: eixo de ${c.eixo[0]} a ${c.eixo[1]}`} title="Para sair desta casa o eixo precisa estar numa posição verde (esquerda = piloto)">
                      {[-2, -1, 0, 1, 2].map((v) => <i key={v} data-ok={(v >= c.eixo![0] && v <= c.eixo![1]) || undefined} />)}
                    </span>
                  )}
                </li>
              );
            })}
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

        {max > 0 && !G.fim && (
          <section className="sk-cartao sk-habs" aria-label="Cartas de habilidade">
            <h3>Habilidades ({G.habilidades.length}/{max})</h3>
            <ul>
              {HABILIDADES.filter((h) => podeEscolher(G) || com(G, h.id)).map((h) => (
                <li key={h.id}>
                  {podeEscolher(G) && playerID != null
                    ? <button type="button" aria-pressed={com(G, h.id)} disabled={!com(G, h.id) && faltam < 1} onClick={() => moves.escolher(h.id)}>{com(G, h.id) ? '✓ ' : ''}{h.nome}</button>
                    : <strong>{h.nome}</strong>}
                  <small>{h.texto}</small>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="sk-cartao sk-fichas">
          <img src={cafeImg} alt="Café" />{G.cafe}<img src={rolagemImg} alt="Rolagens" />{G.rolagens}
          {temQuerosene(G) && <span>⛽ {G.querosene}{tem(G, 'vazamento') && ' · vaza diferença dos motores + 1'}</span>}
          {temVento(G) && <span>🌬️ Vento {modVento(G) > 0 ? '+' : ''}{modVento(G)} na velocidade</span>}
          {tem(G, 'estagiario') && <span>🎓 {G.estagio.length ? `Fichas: ${G.estagio.join(' ')} (você pega ${proximaFicha(G, eu)})` : 'Treino completo'}</span>}
          {tem(G, 'tempo') && <span>⏱️ 60 s por rodada</span>}
          {tem(G, 'semMotor') && <span>Sem motores: 3 dados cada, avança 1 por rodada</span>}
        </p>

        <section className="sk-painel" aria-label="Painel de controle">
          {!tem(G, 'semMotor') && <Velocimetro G={G} />}
          {PAINEL.filter(([grupo]) => painel.some((x) => x.grupo === grupo)).map(([grupo, titulo, img, dica]) => (
            <div key={grupo} className="sk-cartao sk-grupo" data-grupo={grupo} data-gelo={(grupo === 'freio' && tem(G, 'gelo')) || undefined} title={dica}>
              <h3><img src={img} alt="" />{grupo === 'freio' && tem(G, 'gelo') ? 'Freios de gelo' : titulo}</h3>
              <div>
                {painel.filter((e) => e.grupo === grupo).map((e) => {
                  const posto = G.postos[e.id];
                  const pode = extra ? cabeExtra(G, e, G.extra! + ajusteExtra) : minha && !!dado && cabeNo(G, eu, e, dado.v + ajuste);
                  return (
                    <button key={e.id} type="button" className="sk-espaco" data-cor={e.dono ?? 'ambos'} data-ligado={ligado(G, e) || undefined} data-pode={pode || undefined}
                      disabled={!pode} onClick={() => colocar(e)} aria-label={`${titulo}${e.valores ? ` ${e.valores.join(' ou ')}` : ''}${posto ? `: ${posto.v}` : ''}`}>
                      {posto ? <motion.i className="sk-dado" data-cor={posto.p} initial={{ scale: 1.6 }} animate={{ scale: 1 }}>{posto.v}</motion.i> : <span>{e.valores?.join('/') ?? (ligado(G, e) ? '✓' : '•')}</span>}
                    </button>
                  );
                })}
              </div>
              {grupo === 'eixo' && (
                <>
                  <motion.img className="sk-horizonte" src={aviao} alt={`Inclinação ${G.eixo}`} animate={{ rotate: G.eixo * 20 }} />
                  <strong>{G.eixo === 0 ? 'Nivelado' : `${Math.abs(G.eixo)} para o ${G.eixo < 0 ? 'piloto' : 'copiloto'}`} (cai em {LIMITE_EIXO})</strong>
                </>
              )}
              <small>{grupo === 'freio' && tem(G, 'gelo') ? 'Par de valores iguais (um em cima, um embaixo) na mesma rodada · seguram 5 com os quatro' : dica}</small>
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
                  disabled={(!minha && !escolhendo && !trocando && !(jogando && (com(G, 'adaptacao') || com(G, 'equipe')))) || (ficha >= 0 && i !== ficha) || (escolhendo && d.ficha)} onClick={() => escolher(i)} aria-label={`Dado ${d.v}`}>{sel === i ? d.v + ajuste : d.v}</button>
              ))}
            </span>
          </section>
        )}

        {playerID != null && !G.fim && (
          <section className="sk-acoes">
            {extra && G.cafe > 0 && (
              <>
                <button type="button" disabled={ajusteExtra <= Math.max(-G.cafe, 1 - G.extra!)} onClick={() => setCafeExtra(ajusteExtra - 1)}>Café −1</button>
                <button type="button" disabled={ajusteExtra >= Math.min(G.cafe, 6 - G.extra!)} onClick={() => setCafeExtra(ajusteExtra + 1)}>Café +1</button>
              </>
            )}
            {jogando && dado && !dado.ficha && !G.rolando.length && !G.ficha && G.extra === null && (
              <>
                {com(G, 'antecipacao') && minha && !G.antecipou && !Object.keys(G.postos).length && <button type="button" onClick={() => moves.antecipar(sel)}>Rerrolar (Antecipação)</button>}
                {com(G, 'adaptacao') && !G.troca && !G.adaptou.includes(eu) && <button type="button" onClick={() => moves.virar(sel)}>Virar para {7 - dado.v} (Adaptação)</button>}
                {com(G, 'equipe') && (trocando || (!G.troca && !G.trocou)) && <button type="button" onClick={() => { moves.trocar(sel); setSel(null); }}>Trocar este dado (Equipe)</button>}
              </>
            )}
            {G.fase === 'conversa' && <button type="button" disabled={G.prontos.includes(eu) || faltam > 0} onClick={() => moves.pronto()}>{G.prontos.includes(eu) ? 'Esperando o parceiro…' : 'Pronto, rolar os dados'}</button>}
            {minha && dado && !dado.ficha && G.cafe > 0 && (
              <>
                <button type="button" disabled={ajuste <= Math.max(-G.cafe, 1 - dado.v)} onClick={() => setCafe(ajuste - 1)}>Café −1</button>
                <button type="button" disabled={ajuste >= Math.min(G.cafe, 6 - dado.v)} onClick={() => setCafe(ajuste + 1)}>Café +1</button>
              </>
            )}
            {minha && sel != null && semJogada(G, eu) && <button type="button" onClick={() => { moves.descartar(sel); setSel(null); }}>Descartar dado sem lugar</button>}
            {jogando && !G.rolando.length && G.rolagens > 0 && !G.ficha && <button type="button" onClick={() => { setSel(null); setRerol([]); moves.pedirRolagem(); }}>Usar nova rolagem</button>}
            {escolhendo && <button type="button" onClick={() => { moves.rerolar(rerol); setRerol([]); }}>Rerolar {rerol.length} dado(s)</button>}
          </section>
        )}

        {G.log.length > 0 && <ul className="sk-log">{G.log.slice(-3).map((t, i) => <li key={i}>{t}</li>)}</ul>}
      </div>
    </Mesa>
  );
}
