import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { condessaObrigatoria, exigencia, obrigatorio, type Id, type LoveState } from '../../../games/loveletter/game';
import { CARTAS, cartasDoBaralho, copias, fichasParaVencer, numeros, type CartaId } from '../../../games/loveletter/cartas';
import { arte, verso } from './arte';
import { Ampliar } from '../../Ampliar';
import { useSomLoveLetter } from './useSomLoveLetter';
import { Voa, useMontou } from '../duasfaces/Anim';
import './loveletter.css';

const mola = { type: 'spring', bounce: 0, duration: 0.4 } as const;

export function LoveLetterBoard({ G, ctx, moves, playerID, matchData }: BoardProps<LoveState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const grande = ctx.numPlayers > 4;
  const meta = fichasParaVencer(ctx.numPlayers);
  const minhaVez = !!eu && G.vez === eu && G.etapa === 'jogar' && !ctx.gameover;
  useSomLoveLetter(G, eu);
  const montou = useMontou();
  const escolha = useRef<HTMLDivElement>(null);

  const [sel, setSel] = useState<number | null>(null);
  const [alvos, setAlvos] = useState<string[]>([]);
  const [numero, setNumero] = useState<number | null>(null);
  const [ver, setVer] = useState<string | null>(null);
  const [zoom, setZoom] = useState<CartaId | null>(null);
  const [lista, setLista] = useState(false);
  const limpar = () => { setSel(null); setAlvos([]); setNumero(null); setVer(null); };
  useEffect(limpar, [G.seq]);

  const minhaMao = eu ? G.mao[eu] ?? [] : [];
  const carta = sel !== null ? (minhaMao[sel] as CartaId | undefined) : undefined;
  const ex = carta && minhaVez ? exigencia(G, ctx, eu!, carta) : null;
  const obr = ex ? obrigatorio(G, ex) : null;
  // Alvo unico possivel ja vem marcado.
  const marcados = ex && ex.min > 0 && ex.alvos.length === ex.min ? ex.alvos : alvos;
  const verId = ver && marcados.includes(ver) ? ver : null;
  const pronto = !!ex && marcados.length >= ex.min && marcados.length <= ex.max && (!obr || marcados.includes(obr))
    && (!ex.numero || numero !== null) && (carta !== 'cardeal' || !marcados.length || !!verId);
  const alternar = (p: string) => {
    if (!ex) return;
    if (marcados.includes(p)) setAlvos(marcados.filter((x) => x !== p));
    else setAlvos(ex.max === 1 ? [p] : [...marcados, p].slice(-ex.max));
  };
  const jogar = () => {
    if (!pronto || !carta) return;
    moves.jogar(carta, { alvos: marcados, numero: numero ?? undefined, ver: verId ?? undefined });
    limpar();
  };

  // No celular o painel de escolha nasce abaixo da mao: traz para a tela.
  useEffect(() => {
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (carta || G.etapa === 'bispo') escolha.current?.scrollIntoView({ block: 'nearest', behavior: calmo ? 'auto' : 'smooth' });
  }, [carta, G.etapa]);

  const status = ctx.gameover ? `${nome(G.vencedor!)} conquistou a Princesa!`
    : G.etapa === 'fim' ? `${G.ganhadores.map(nome).join(' e ')} ${G.ganhadores.length > 1 ? 'venceram' : 'venceu'} a rodada`
    : G.etapa === 'bispo' ? (G.bispoAlvo === eu ? 'O Bispo acertou sua carta: quer trocá-la?' : `${nome(G.bispoAlvo!)} decide se troca a carta…`)
    : minhaVez ? (carta ? `${CARTAS[carta].nome}: ${ex?.max ? 'escolha e confirme' : 'confirme a jogada'}` : 'Sua vez: escolha uma das cartas')
    : `Vez de ${nome(G.vez)}…`;

  const figura = (c: Id, cls: string, rotulo?: string) => c === 'x'
    ? <img className={cls} src={verso} alt={rotulo ?? 'Carta virada'} />
    : (
      <button type="button" className={`ll-fig ${cls}`} onClick={() => setZoom(c)} aria-label={`Ampliar ${CARTAS[c].nome}`} title={`${CARTAS[c].valor} · ${CARTAS[c].nome}: ${CARTAS[c].texto}`}>
        <img src={arte(c, grande)} alt="" />
      </button>
    );

  const assento = (p: string) => (
    <article key={p} data-assento={p} className="ll-assento" data-eu={p === eu || undefined} data-vez={(G.vez === p && G.etapa !== 'fim') || undefined} data-fora={G.fora[p] || undefined} data-vence={(G.etapa === 'fim' && G.ganhadores.includes(p)) || undefined}>
      <header>
        <strong>{p === eu ? 'Você' : nome(p)}</strong>
        <span className="ll-fichas" title={`${G.fichas[p]} de ${meta} fichas de afeto`}>♥ {G.fichas[p]}<small>/{meta}</small></span>
      </header>
      <div className="ll-selos">
        {G.fora[p] && <span className="ll-selo">Fora</span>}
        {G.protegido[p] && <span className="ll-selo ll-selo--ouro">Protegido</span>}
        {G.bajulado === p && <span className="ll-selo ll-selo--verm">Bajulado</span>}
        {G.bufao?.alvo === p && <span className="ll-selo ll-selo--verm" title={`Ficha dada por ${nome(G.bufao.de)}`}>Bufão</span>}
      </div>
      {p !== eu && (
        <div className="ll-maozinha">
          {(G.mao[p] ?? []).map((c, i) => <span key={i}>{figura(c, 'll-mini', `Carta de ${nome(p)}`)}</span>)}
        </div>
      )}
      <div className="ll-descarte" aria-label="Descarte">
        <AnimatePresence initial={false}>
          {(G.descarte[p] ?? []).map((c, i) => (
            <motion.span key={`${G.rodada}-${i}`} initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={mola}>{figura(c, 'll-mini')}</motion.span>
          ))}
        </AnimatePresence>
      </div>
    </article>
  );

  const ordem = ctx.playOrder;
  const base = eu ? ordem.indexOf(eu) : 0;
  const outros = [...ordem.slice(base), ...ordem.slice(0, base)].filter((p) => p !== eu);
  const segredos = eu ? G.segredos[eu] ?? [] : [];
  const forcada = minhaVez && condessaObrigatoria(minhaMao);

  return (
    <MotionConfig reducedMotion="user">
      <div className="ll-mesa" data-jogadores={ctx.numPlayers}>
        <header className="ll-topo">
          <h2>Love Letter</h2>
          <p className="ll-status" role="status" aria-live="polite" data-minha={minhaVez || G.bispoAlvo === eu || undefined}>{status}</p>
        </header>

        <section className="ll-adv" aria-label="Adversários">{outros.map(assento)}</section>

        <section className="ll-centro" aria-label="Mesa">
          <div className="ll-cartao">
            <div className="ll-pilhas">
              <figure>
                {G.baralho.length ? <img className="ll-carta" src={verso} alt="Baralho" /> : <span className="ll-carta ll-vazio" />}
                <figcaption>Baralho: {G.baralho.length}</figcaption>
              </figure>
              {G.queimada && <figure><img className="ll-carta ll-carta--fora" src={verso} alt="Carta removida" /><figcaption>Removida</figcaption></figure>}
              {G.ultima && (
                <figure>
                  <Voa key={G.ultima.n} parado={!montou.current} de={G.ultima.de === eu ? '.ll-mao' : `.ll-adv [data-assento="${G.ultima.de}"]`}>{figura(G.ultima.carta, 'll-carta')}</Voa>
                  <figcaption>{G.ultima.de === eu ? 'Você jogou' : `${nome(G.ultima.de)} jogou`}</figcaption>
                </figure>
              )}
            </div>
            {G.abertas.length > 0 && (
              <div className="ll-abertas"><small>Fora da rodada:</small>{G.abertas.map((c, i) => <span key={i}>{figura(c, 'll-mini')}</span>)}</div>
            )}
            <ul className="ll-log" aria-label="Histórico">
              {G.log.slice(-4).map((l) => <li key={l.n}>{frase(l.t)}</li>)}
            </ul>
            <button type="button" className="ll-btn ll-btn--sec" onClick={() => setLista(true)}>Ver cartas</button>
            {G.etapa === 'fim' && !ctx.gameover && (eu === G.vez
              ? <button type="button" className="ll-btn" onClick={() => moves.continuar()}>Próxima rodada</button>
              : <p className="ll-dica">Aguardando {nome(G.vez)} começar a próxima rodada…</p>)}
          </div>
        </section>

        {eu && (
          <section className="ll-eu" aria-label="Você">
            {assento(eu)}
            <div className="ll-minha">
              <div className="ll-mao">
                {minhaMao.map((c, i) => c !== 'x' && (
                  <motion.div key={`${G.rodada}-${c}-${minhaMao.slice(0, i).filter((x) => x === c).length}`} layout="position" className="ll-slot" initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: sel === i ? -10 : 0 }} transition={mola}>
                    <button type="button" className="ll-fig ll-grande" data-sel={sel === i || undefined}
                      disabled={minhaVez && forcada && c !== 'condessa'}
                      onClick={() => { if (!minhaVez) { setZoom(c); return; } setSel(sel === i ? null : i); setAlvos([]); setNumero(null); setVer(null); }}
                      title={CARTAS[c].texto}>
                      <img src={arte(c, grande)} alt={`${CARTAS[c].valor} ${CARTAS[c].nome}`} />
                    </button>
                    <Ampliar titulo={`${CARTAS[c].valor} · ${CARTAS[c].nome}`} descricao={<p>{CARTAS[c].texto}</p>}>
                      <img className="ll-zoom" src={arte(c, grande)} alt={CARTAS[c].nome} />
                    </Ampliar>
                  </motion.div>
                ))}
                {!minhaMao.length && <p className="ll-dica">Você está fora desta rodada.</p>}
              </div>
              {forcada && <p className="ll-dica">Com Rei ou Príncipe na mão, a Condessa é obrigatória.</p>}
              {carta && ex && (
                <div className="ll-escolha" ref={escolha}>
                  <p>{CARTAS[carta].texto}</p>
                  {ex.max > 0 && (
                    <div role="group" aria-label="Alvo">
                      <small>{ex.max > 1 ? (ex.min > 1 ? 'Escolha 2' : 'Escolha 1 ou 2') : 'Alvo'}{obr ? ` (obrigatório: ${obr === eu ? 'você' : nome(obr)})` : ''}:</small>
                      {ex.alvos.map((p) => <button key={p} type="button" className="ll-chip" aria-pressed={marcados.includes(p)} onClick={() => alternar(p)}>{p === eu ? 'Você' : nome(p)}</button>)}
                    </div>
                  )}
                  {ex.numero && (
                    <div role="group" aria-label="Número">
                      <small>Número:</small>
                      {numeros(ctx.numPlayers).map((v) => {
                        const nomes = cartasDoBaralho(ctx.numPlayers).filter((id) => CARTAS[id].valor === v).map((id) => CARTAS[id].nome).join(', ');
                        return <button key={v} type="button" className="ll-chip" aria-pressed={numero === v} onClick={() => setNumero(v)} title={nomes}><b>{v}</b> {nomes}</button>;
                      })}
                    </div>
                  )}
                  {carta === 'cardeal' && marcados.length === 2 && (
                    <div role="group" aria-label="Olhar">
                      <small>Olhar a mão de:</small>
                      {marcados.map((p) => <button key={p} type="button" className="ll-chip" aria-pressed={verId === p} onClick={() => setVer(p)}>{p === eu ? 'Você' : nome(p)}</button>)}
                    </div>
                  )}
                  {ex.max === 0 && carta !== 'princesa' && !['aia', 'condessa', 'comandante', 'conde', 'assassino'].includes(carta) && <small>Ninguém pode ser escolhido: a carta não terá efeito.</small>}
                  {carta === 'princesa' && <small className="ll-alerta">Descartar a Princesa tira você da rodada!</small>}
                  <button type="button" className="ll-btn" disabled={!pronto} onClick={jogar}>Jogar {CARTAS[carta].nome}</button>
                </div>
              )}
              {G.etapa === 'bispo' && G.bispoAlvo === eu && (
                <div className="ll-escolha" ref={escolha}>
                  {minhaMao[0] === 'princesa' && <small className="ll-alerta">Sua carta é a Princesa: descartá-la tira você da rodada!</small>}
                  <div role="group" aria-label="Bispo">
                    <button type="button" className="ll-btn" onClick={() => moves.responderBispo(true)}>Descartar e comprar outra</button>
                    <button type="button" className="ll-btn ll-btn--sec" onClick={() => moves.responderBispo(false)}>Ficar com ela</button>
                  </div>
                </div>
              )}
              {segredos.length > 0 && (
                <div className="ll-segredos" aria-live="polite">
                  <small>Só você viu:</small>
                  {segredos.map((s) => s.carta !== 'x' && <span key={s.n}>{nome(s.alvo)} tinha <b>{CARTAS[s.carta].valor} {CARTAS[s.carta].nome}</b> ({CARTAS[s.motivo].nome})</span>)}
                </div>
              )}
            </div>
          </section>
        )}

        <Janela aberta={!!zoom} fechar={() => setZoom(null)} rotulo="Carta ampliada">
          {zoom && <><img className="ll-zoom" src={arte(zoom, grande)} alt={CARTAS[zoom].nome} /><p><b>{CARTAS[zoom].valor} · {CARTAS[zoom].nome}</b><br />{CARTAS[zoom].texto}</p></>}
        </Janela>
        <Janela aberta={lista} fechar={() => setLista(false)} rotulo="Cartas do baralho">
          <ul className="ll-lista">
            {cartasDoBaralho(ctx.numPlayers).map((id) => (
              <li key={id}><img src={arte(id, grande)} alt="" /><span><b>{CARTAS[id].valor} · {CARTAS[id].nome}</b> ×{copias(id, ctx.numPlayers)}<br />{CARTAS[id].texto}</span></li>
            ))}
          </ul>
        </Janela>

        {ctx.gameover && (
          <motion.div className="ll-final" role="alertdialog" aria-label="Fim de jogo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
            <div className="ll-cartao">
              <img className="ll-carta" src={arte('princesa')} alt="" />
              <h2>{nome(G.vencedor!)} venceu!</h2>
              <ul className="ll-placar">{ordem.map((p) => <li key={p}><span>{nome(p)}</span><b>♥ {G.fichas[p]}</b></li>)}</ul>
              <a className="ll-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </motion.div>
        )}
      </div>
    </MotionConfig>
  );
}

function Janela({ aberta, fechar, rotulo, children }: { aberta: boolean; fechar: () => void; rotulo: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);
  return (
    <dialog ref={ref} className="ll-janela" aria-label={rotulo} onClose={fechar} onClick={(e) => e.target === ref.current && fechar()}>
      {children}
      <button type="button" className="ll-btn" onClick={fechar}>Fechar</button>
    </dialog>
  );
}
