import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { CARTAS, CASAS, FIANCA, GRUPOS, HOTEL, hipotecaDe, obraDe, precoDe, resgateDe } from '../../../games/imobiliaria/casas';
import {
  LANCE_MIN, MAX_PROPOSTAS, aluguelDe, lugaresDe, patrimonio, podeConstruir, podeGerir, podeHipotecar, podePropor, podeResgatar, podeVender, reais, vivos,
  type ImobState,
} from '../../../games/imobiliaria/game';
import { Dado, Desenho, PEOES, Peao } from './Desenhos';
import { MontarTroca, VerTroca, corDaCasa } from './Trocas';
import { creditoDe, fotoDe } from './fotos';
import { useImobSom, usePosicoes } from './useImob';
import './imobiliaria.css';

/** Celular em pe: a ficha nao cabe no miolo do tabuleiro. */
const ESTREITO = '(max-width:640px) and (max-aspect-ratio:1/1)';
const useEstreito = () => useSyncExternalStore(
  (f) => { const m = window.matchMedia?.(ESTREITO); m?.addEventListener('change', f); return () => m?.removeEventListener('change', f); },
  () => !!window.matchMedia?.(ESTREITO).matches, () => false);

/** Linha e coluna da casa no anel 11x11 (Partida embaixo, a direita; sentido horario). */
const lugarNaGrade = (i: number) =>
  i <= 10 ? { gridRow: 11, gridColumn: 11 - i } : i <= 20 ? { gridRow: 21 - i, gridColumn: 1 } : i <= 30 ? { gridRow: 1, gridColumn: i - 19 } : { gridRow: i - 29, gridColumn: 11 };
const lado = (i: number) => (i % 10 === 0 ? 'canto' : ['baixo', 'esquerda', 'cima', 'direita'][Math.floor(i / 10)]);
const corDe = (p: string) => PEOES[Number(p) % PEOES.length].cor;
const mola = { type: 'spring', stiffness: 520, damping: 36 } as const;

const Obras = ({ n }: { n: number }) => <span className="im-obras" aria-hidden="true">{n === HOTEL ? <i className="im-hotel" /> : Array.from({ length: n }, (_, k) => <i key={k} />)}</span>;

export function ImobiliariaBoard({ G, ctx, moves, playerID, matchData }: BoardProps<ImobState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const acabou = !!ctx.gameover;
  const pos = usePosicoes(G);
  useImobSom(G, eu, acabou);

  const [sel, setSel] = useState<number | null>(null);
  const estreito = useEstreito();
  const [trocando, setTrocando] = useState(false);
  const [desistir, setDesistir] = useState(false);
  useEffect(() => { setSel(null); setDesistir(false); }, [G.rolagens, G.turno]);
  useEffect(() => { if (G.etapa === 'troca' || G.turno !== eu) setTrocando(false); }, [G.etapa, G.turno, eu]);

  const minha = !!eu && G.vez === eu && !acabou;
  const j = eu ? G.jog[eu] : undefined;
  const aVenda = G.leilao?.casa ?? (G.etapa === 'comprar' ? G.jog[G.turno].pos : null);
  const ficha = sel ?? aVenda;
  const gerir = !!eu && !acabou && podeGerir(G, eu);

  const status = acabou ? `${G.vencedores!.map(nome).join(' e ')} ${G.vencedores!.length > 1 ? 'venceram' : 'venceu'}!`
    : !minha ? `Vez de ${nome(G.vez)}${G.etapa === 'leilao' ? ' no leilão' : G.etapa === 'troca' ? ' responder à troca' : G.etapa === 'divida' ? ' (em dívida)' : ''}…`
    : G.etapa === 'rolar' ? (j!.preso ? `Você está na Detenção (tentativa ${j!.preso} de 3)` : G.duplas ? 'Dados iguais: jogue de novo' : 'Sua vez: role os dados')
    : G.etapa === 'comprar' ? `Comprar ${CASAS[aVenda!].nome}?`
    : G.etapa === 'leilao' ? 'Sua vez no leilão'
    : G.etapa === 'divida' ? `Você deve ${reais(G.divida!.valor)}`
    : G.etapa === 'troca' ? `${nome(G.troca!.de)} propôs uma troca`
    : 'Construa, troque ou passe a vez';

  const casa = (_: unknown, i: number) => {
    const c = CASAS[i], o = G.posse[i];
    const aqui = ctx.playOrder.filter((p) => !G.jog[p].falido && pos[p] === i);
    return (
      <button key={i} type="button" className="im-casa" data-lado={lado(i)} data-hip={o?.hip || undefined} data-sel={ficha === i || undefined} aria-pressed={sel === i}
        style={{ ...lugarNaGrade(i), '--cor': c.tipo === 'lugar' ? corDaCasa(i) : 'transparent', '--dono': o ? corDe(o.p) : 'transparent' } as React.CSSProperties}
        aria-label={`${c.nome}${precoDe(i) ? `, ${reais(precoDe(i))}` : ''}${o ? `, de ${o.p === eu ? 'você' : nome(o.p)}` : ''}${aqui.length ? `. Aqui: ${aqui.map(nome).join(', ')}` : ''}`}
        title={c.nome} onClick={() => setSel(sel === i ? null : i)}>
        <span className="im-faixa">{!!o?.obras && <Obras n={o.obras} />}</span>
        <span className="im-miolo" data-foto={!!fotoDe(i) || undefined}>{fotoDe(i) ? <img src={fotoDe(i)} alt="" decoding="async" draggable={false} /> : <Desenho casa={i} />}<span className="im-nome">{c.nome}</span></span>
        <span className="im-pecas">{aqui.map((p) => <motion.span key={p} layoutId={`im-peao-${p}`} transition={mola} className="im-pino" data-vez={G.turno === p || undefined}><Peao p={p} /></motion.span>)}</span>
      </button>
    );
  };

  const escritura = (i: number) => {
    const c = CASAS[i], o = G.posse[i], foto = fotoDe(i), cred = creditoDe(i);
    return (
      <div className="im-ficha" key={i}>
        <header style={{ background: precoDe(i) ? corDaCasa(i) : '#1b2250' }}><strong>{c.nome}{'uf' in c && ` · ${c.uf}`}</strong>{sel !== null && <button type="button" aria-label="Fechar ficha" onClick={() => setSel(null)}>×</button>}</header>
        {foto && <figure><img src={foto} alt={c.nome} />{cred && <figcaption><a href={cred.pagina} target="_blank" rel="noreferrer">Foto: {cred.autor} · {cred.licenca}</a></figcaption>}</figure>}
        {precoDe(i) > 0 && <p>{c.tipo === 'lugar' && `${GRUPOS[c.grupo].nome} · `}<b>{reais(precoDe(i))}</b>{o && <> · {o.p === eu ? 'seu' : `de ${nome(o.p)}`}{o.hip ? ', hipotecado' : c.tipo !== 'empresa' && `, cobra ${reais(aluguelDe(G, i))}`}</>}</p>}
        {c.tipo === 'lugar' && (
          <dl>{c.aluguel.map((v, k) => <div key={k} data-atual={(o && !o.hip && o.obras === k) || undefined}><dt>{k === 0 ? 'Terreno' : k === HOTEL ? 'Hotel' : `${k} casa${k > 1 ? 's' : ''}`}</dt><dd>{v}</dd></div>)}</dl>
        )}
        {c.tipo === 'lugar' && <p>Cada obra: {reais(obraDe(i))}</p>}
        {c.tipo === 'transporte' && <p>Aluguel: R$ 25, 50, 100 ou 200, conforme quantos transportes o dono tem.</p>}
        {c.tipo === 'empresa' && <p>Aluguel: 4× os dados, ou 10× se o dono tiver as duas empresas.</p>}
        {c.tipo === 'taxa' && <p>Pague {reais(c.valor)}.</p>}
        {c.tipo === 'partida' && <p>Receba R$ 200 ao passar ou parar aqui.</p>}
        {c.tipo === 'sorte' && <p>Tire uma carta e faça o que ela manda.</p>}
        {c.tipo === 'visita' && <p>Quem só para aqui está de visita. Preso sai com {reais(FIANCA)}, carta ou dados iguais.</p>}
        {c.tipo === 'parada' && <p>Água de coco e descanso: nada acontece.</p>}
        {c.tipo === 'vaPreso' && <p>Vá direto para a Detenção, sem receber na Partida.</p>}
        {gerir && o?.p === eu && (
          <div className="im-acoes">
            {c.tipo === 'lugar' && <button type="button" className="im-btn im-btn--p" title="Precisa da cor completa; construa por igual" disabled={!podeConstruir(G, eu!, i)} onClick={() => moves.construir(i)}>{o.obras === 4 ? 'Hotel' : 'Casa'} −{obraDe(i)}</button>}
            {o.obras > 0 && <button type="button" className="im-btn im-btn--p im-btn--sec" title="Recebe metade do custo" disabled={!podeVender(G, eu!, i)} onClick={() => moves.vender(i)}>Vender obra +{obraDe(i) / 2}</button>}
            {o.hip
              ? <button type="button" className="im-btn im-btn--p im-btn--sec" title="Volta a cobrar aluguel" disabled={!podeResgatar(G, eu!, i)} onClick={() => moves.resgatar(i)}>Resgatar −{resgateDe(i)}</button>
              : !o.obras && <button type="button" className="im-btn im-btn--p im-btn--sec" title="Recebe metade do preço e deixa de cobrar aluguel" disabled={!podeHipotecar(G, eu!, i)} onClick={() => moves.hipotecar(i)}>Hipotecar +{hipotecaDe(i)}</button>}
          </div>
        )}
      </div>
    );
  };

  const base = eu ? ctx.playOrder.indexOf(eu) : 0;
  const ordem = [...ctx.playOrder.slice(base), ...ctx.playOrder.slice(0, base)];
  const meus = eu ? lugaresDe(G, eu) : [];
  const outrosVivos = vivos(G, ctx).filter((p) => p !== eu);
  const btn = (txt: string, f: () => void, o: { sec?: boolean; off?: boolean; dica?: string } = {}) => (
    <button key={txt} type="button" className={`im-btn${o.sec ? ' im-btn--sec' : ''}`} title={o.dica} disabled={o.off} onClick={f}>{txt}</button>
  );
  const falencia = desistir
    ? <>{btn('Confirmar falência', () => moves.falir())}{btn('Continuar jogando', () => setDesistir(false), { sec: true })}</>
    : btn(G.etapa === 'divida' ? 'Declarar falência' : 'Desistir', () => setDesistir(true), { sec: true, dica: 'Você sai do jogo e perde todos os lugares' });

  const acoes = () => {
    if (!minha || !j) return null;
    const trocar = podePropor(G, eu!) && outrosVivos.length > 0 && btn('Trocar', () => setTrocando(true), { sec: true, dica: `Até ${MAX_PROPOSTAS} propostas por turno` });
    if (desistir) return falencia;
    switch (G.etapa) {
      case 'rolar': return <>{btn('Rolar os dados', () => moves.rolar())}
        {j.preso > 0 && btn(`Pagar ${reais(FIANCA)}`, () => moves.sairPreso('pagar'), { sec: true, off: j.din < FIANCA, dica: 'Sai da Detenção e rola normalmente' })}
        {j.preso > 0 && j.livres.length > 0 && btn('Usar carta', () => moves.sairPreso('carta'), { sec: true, dica: 'Sai da Detenção de graça' })}{trocar}{falencia}</>;
      case 'comprar': return <>{btn(`Comprar por ${reais(precoDe(aVenda!))}`, () => moves.comprar(), { off: j.din < precoDe(aVenda!) })}{btn(G.comLeilao ? 'Mandar a leilão' : 'Não comprar', () => moves.recusar(), { sec: true })}</>;
      case 'leilao': return <>{[LANCE_MIN, 50, 100].map((v) => btn(`Dar ${reais(G.leilao!.lance + v)}`, () => moves.lance(G.leilao!.lance + v), { off: j.din < G.leilao!.lance + v }))}{btn('Sair do leilão', () => moves.sairLeilao(), { sec: true })}</>;
      case 'divida': return <>{btn(`Pagar ${reais(G.divida!.valor)}`, () => moves.pagar(), { off: j.din < G.divida!.valor, dica: 'Venda obras, hipoteque ou troque para juntar o valor' })}{trocar}{falencia}</>;
      case 'troca': return <>{btn('Aceitar', () => moves.responder(true))}{btn('Recusar', () => moves.responder(false), { sec: true })}</>;
      default: return <>{btn('Passar a vez', () => moves.passar())}{trocar}{falencia}</>;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="im-mesa" layoutScroll>
        <header className="im-topo"><p className="im-status" role="status" aria-live="polite" data-minha={minha || undefined}>{status}</p>
          <small>Rodada {G.rodada}{G.limite ? ` de ${G.limite}` : ''}</small></header>

        <section className="im-jogadores" aria-label="Jogadores">
          {ordem.map((p) => (
            <article key={p} data-assento={p} className="im-assento" data-vez={(!acabou && G.vez === p) || undefined} data-falido={G.jog[p].falido || undefined} style={{ '--cor': corDe(p) } as React.CSSProperties}>
              <Peao p={p} /><strong>{p === eu ? 'Você' : nome(p)}</strong>
              <b>{G.jog[p].falido ? 'Faliu' : <motion.span key={G.jog[p].din} className="im-din" initial={{ scale: 1.18 }} animate={{ scale: 1 }}>{reais(G.jog[p].din)}</motion.span>}</b>
              <small>{lugaresDe(G, p).length} {lugaresDe(G, p).length === 1 ? 'lugar' : 'lugares'}{G.jog[p].preso ? ' · preso' : ''}{G.jog[p].livres.length ? ` · ${G.jog[p].livres.length} carta` : ''}</small>
            </article>
          ))}
        </section>

        <section className="im-tab" aria-label="Tabuleiro">
          {CASAS.map(casa)}
          <div className="im-centro">
            <div className="im-dados">
              {G.dados.map((n, k) => <motion.span key={`${G.rolagens}-${k}`} initial={G.rolagens ? { rotate: k ? 260 : -260, scale: 0.6 } : false} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}><Dado n={n} /></motion.span>)}
            </div>
            {ficha !== null && !estreito ? escritura(ficha) : (
              <AnimatePresence mode="wait" initial={false}>
                {G.carta
                  ? <motion.div key={G.carta.n} className="im-carta" initial={{ rotateY: 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ opacity: 0 }}><strong>Sorte ou Azar</strong><p>{CARTAS[G.carta.id].txt}</p></motion.div>
                  : <motion.div key="marca" className="im-marca" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><h2>Imobiliária Brasil</h2><p>Toque numa casa para ver os detalhes.</p></motion.div>}
              </AnimatePresence>
            )}
          </div>
        </section>

        <section className="im-painel" aria-label="Suas ações">
          {G.carta && ficha !== null && !estreito && <p className="im-aviso"><b>Sorte ou Azar</b><br />{CARTAS[G.carta.id].txt}</p>}
          {G.leilao && <p className="im-aviso"><b>Leilão: {CASAS[G.leilao.casa].nome}</b><br />{G.leilao.lider ? `${nome(G.leilao.lider)} lidera com ${reais(G.leilao.lance)}` : 'Sem lances ainda'}</p>}
          {G.troca && <VerTroca G={G} troca={G.troca} nome={nome} />}
          {trocando && eu && minha && podePropor(G, eu) && outrosVivos.length > 0
            ? <MontarTroca G={G} eu={eu} outros={outrosVivos} nome={nome} enviar={(o) => moves.propor(o)} fechar={() => setTrocando(false)} />
            : <div className="im-acoes">{acoes()}</div>}
          {estreito && ficha !== null && escritura(ficha)}
          {eu && meus.length > 0 && (
            <div className="im-meus"><strong>Seus lugares</strong>
              <div className="im-chips">{meus.map((i) => <button key={i} type="button" aria-pressed={sel === i} data-hip={G.posse[i].hip || undefined} onClick={() => setSel(sel === i ? null : i)}><i style={{ background: corDaCasa(i) }} />{CASAS[i].nome}{G.posse[i].obras > 0 && <Obras n={G.posse[i].obras} />}</button>)}</div>
            </div>
          )}
          <ul className="im-log" aria-label="Histórico">{G.log.slice(-6).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
        </section>

        {acabou && (
          <div className="im-final" role="alertdialog" aria-label="Fim de jogo">
            <div className="im-cartao">
              <h2>{status}</h2>
              <ul className="im-placar">{[...ctx.playOrder].sort((a, b) => patrimonio(G, b) - patrimonio(G, a)).map((p) => <li key={p}><span>{nome(p)}</span><b>{G.jog[p].falido ? 'Faliu' : reais(patrimonio(G, p))}</b></li>)}</ul>
              <a className="im-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </div>
        )}
      </motion.div>
    </MotionConfig>
  );
}
