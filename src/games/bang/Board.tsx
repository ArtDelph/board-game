import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { acoes, nomeDe, type Acao } from '../../../games/bang/acoes';
import { defDe, rotulo, tipoDe, type Carta } from '../../../games/bang/cartas';
import { EVENTOS } from '../../../games/bang/eventos';
import { ESTACOES } from '../../../games/bang/trem';
import { NOME_PAPEL, type BangState, type Tarefa } from '../../../games/bang/motor';
import { EQUIPS, tipoEq } from '../../../games/bang/ouro';
import { PESSOAS } from '../../../games/bang/pessoas';
import { arteCarta, artePapel, artePessoa, verso } from './arte';
import { Formulario } from './Formulario';
import { useSomBang } from './useSomBang';
import { Palco } from '../efeitos/Palco';
import type { LanceVisual } from '../efeitos/tipos';
import './bang.css';

const mola = { type: 'spring', bounce: 0, duration: 0.35 } as const;

/** O que a mesa esta esperando de quem. */
const ESPERA: Record<string, string> = {
  sorte: 'decidir a sorte', abigail: 'decidir se ignora a carta', espolio: 'ordenar o descarte', partilha: 'escolher as cartas do eliminado',
  tiro: 'desviar do tiro', exige: 'responder com um Tiro', morrendo: 'se salvar', descartar: 'descartar o excesso', compra: 'comprar', fimCompra: 'fechar a compra',
  loja: 'escolher no armazém', gregorio: 'decidir os poderes', youl: 'entregar uma carta', inicio: 'decidir a doação', josias: 'usar o equipamento', ferraz: 'descartar uma carta azul',
  roleta: 'desviar na roleta', ricochete: 'proteger a carta', vera: 'copiar um poder', escapar: 'tentar escapar', salvo: 'decidir se salva', limonada: 'aproveitar a rodada',
  escopeta: 'descartar', bandoleiros: 'pagar os bandoleiros', ventania: 'descartar', poquer: 'apostar', poquerLevar: 'recolher o pôquer', carregar: 'carregar',
  pregador: 'decidir se compra', pederneira: 'recuperar a Pederneira', bomba: 'passar a Bomba',
  identidade: 'decidir se muda de cara', algemas: 'escolher o naipe', claus: 'distribuir as cartas',
  capolinea: 'decidir se leva um vagão', sombrio: 'trocar uma carta', mapa: 'olhar o mapa', assalto: 'entregar ou levar o tiro', circo: 'descartar uma carta', salao: 'repartir os vagões', correio: 'entregar o correio',
};

type Zoom = { titulo: string; texto: string; img?: string };

export function BangBoard({ G, ctx, moves, playerID, matchData }: BoardProps<BangState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => (id === eu ? 'você' : nome(id)));
  useSomBang(G, eu);
  const quem = (id: string) => (id === eu ? 'você' : nome(id));
  const lances = (G.lances ?? []).map(({ n, t, de, alvo, carta, v }): LanceVisual => {
    if (t === 'dano') return { n, t, alvo, texto: `-${v ?? 1}` };
    if (t !== 'carta' || !carta || carta === 'x') return { n, t, de, alvo };
    const legenda = [de, alvo !== de ? alvo : undefined].filter((p): p is string => p !== undefined).map(quem).join(' → ');
    return { n, t, de, alvo, titulo: nomeDe(carta), legenda: legenda.replace(/^você/, 'Você'), texto: defDe(carta).texto, img: arteCarta(tipoDe(carta)) };
  });
  const [sel, setSel] = useState<Carta | null>(null);
  const [poder, setPoder] = useState<string | null>(null);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  useEffect(() => { setSel(null); setPoder(null); }, [G.seq, G.pilha.length]);

  const topo: Tarefa | undefined = G.pilha[G.pilha.length - 1];
  const meu = !!eu && !ctx.gameover && topo?.espera === eu;
  const lista = eu && !ctx.gameover ? acoes(G, eu, nome) : [];
  const jogando = meu && topo!.k === 'jogar';
  const enviar = ([m, ...args]: [string, ...unknown[]]) => { (moves[m] as (...a: unknown[]) => void)(...args); setSel(null); setPoder(null); };

  const status = G.vencedor ? frase(G.vencedor.texto)
    : !topo?.espera ? `Vez de ${nome(G.vez)}…`
    : topo.espera === eu ? (topo.k === 'jogar' ? 'Sua vez: toque numa carta ou encerre' : `Sua decisão: ${ESPERA[topo.k] ?? 'escolher'}`)
    : topo.k === 'jogar' ? `Vez de ${nome(topo.espera)}…`
    : `Aguardando ${nome(topo.espera)} ${ESPERA[topo.k] ?? 'escolher'}…`;

  const ampliarCarta = (c: Carta) => setZoom({ titulo: nomeDe(c), texto: defDe(c).texto, img: arteCarta(tipoDe(c)) });

  /** Carta desenhada: arte (se houver), nome e naipe por cima. */
  const face = (c: Carta, cls = '') => {
    if (c === 'x') return <span className={`bg-carta bg-verso ${cls}`} style={verso ? { backgroundImage: `url(${verso})` } : undefined} />;
    const def = defDe(c);
    const fig = arteCarta(tipoDe(c));
    const red = 'HD'.includes(c.split('.')[1].slice(-1));
    return (
      <span className={`bg-carta bg-${def.moldura} ${cls}`}>
        {fig && <img src={fig} alt="" />}
        <b>{def.nome}</b>
        <i data-red={red || undefined}>{rotulo(c)}</i>
        {G.cubos[c] !== undefined && <u title="Cargas">{'◆'.repeat(G.cubos[c])}</u>}
      </span>
    );
  };

  const assento = (p: string) => {
    const j = G.jog[p];
    const pessoa = PESSOAS[j.pessoa];
    const retrato = artePessoa(j.pessoa);
    const papel = j.papel !== ('?' as string) ? NOME_PAPEL[j.papel] : null;
    const insignia = papel ? artePapel(j.papel) : undefined;
    const extras = [j.copia, ...(j.extras ?? [])].filter(Boolean) as string[];
    return (
      <article key={p} data-assento={p} className="bg-assento" data-vez={(G.vez === p && !G.vencedor) || undefined} data-espera={(topo?.espera === p && !G.vencedor) || undefined} data-fora={!j.vivo || undefined}>
        <header>
          <button type="button" className="bg-retrato" onClick={() => setZoom({ titulo: pessoa?.nome ?? '', texto: pessoa?.texto ?? '', img: retrato })} aria-label={`Ver personagem: ${pessoa?.nome}`}>
            {retrato ? <img src={retrato} alt="" /> : <span>{pessoa?.nome.slice(0, 1)}</span>}
          </button>
          <div>
            <strong>{p === eu ? 'Você' : nome(p)}</strong>
            <small title={pessoa?.texto}>{pessoa?.nome}</small>
          </div>
        </header>
        <p className="bg-vida" title={`${j.vida} de ${j.max} vidas`}>{'●'.repeat(Math.max(0, j.vida))}<span>{'○'.repeat(Math.max(0, j.max - j.vida))}</span></p>
        <div className="bg-selos">
          {papel ? <span className={`bg-selo bg-papel-${j.papel}`}>{insignia && <img src={insignia} alt="" />}{papel}</span> : <span className="bg-selo">Papel oculto</span>}
          {G.trio && <span className="bg-selo bg-selo--ouro">Alvo: {nome(G.trio.alvo[p])}</span>}
          {p !== eu && <span className="bg-selo" title="Cartas na mão">✋ {j.mao.length}</span>}
          {G.ouro && <span className="bg-selo bg-selo--ouro" title="Pepitas">◉ {G.ouro[p]}</span>}
          {!!j.cargas && <span className="bg-selo" title="Cargas no personagem">◆ {j.cargas}</span>}
          {j.fantasma && <span className="bg-selo">Fantasma</span>}
          {j.sombra && <span className="bg-selo">Sombra{j.lado ? ` (${j.lado === 'lei' ? 'lei' : 'fora da lei'})` : ''}</span>}
          {!j.vivo && <span className="bg-selo">Fora</span>}
          {j.reserva && <span className="bg-selo" title={PESSOAS[j.reserva]?.texto}>Reserva: {PESSOAS[j.reserva]?.nome}</span>}
          {extras.map((id) => <span key={id} className="bg-selo" title={PESSOAS[id]?.texto}>+ {PESSOAS[id]?.nome}</span>)}
        </div>
        {p !== eu && G.wws === 'cartasabertas' && <div className="bg-fileira">{j.mao.map((c) => <button key={c} type="button" className="bg-fig" onClick={() => ampliarCarta(c)}>{face(c, 'bg-mini')}</button>)}</div>}
        <div className="bg-fileira" aria-label="Cartas em jogo">
          {j.mesa.map((c) => {
            const usavel = p === eu && lista.some((a) => a.carta === c);
            return <button key={c} type="button" className="bg-fig" data-usavel={usavel || undefined} data-sel={sel === c || undefined} onClick={() => (usavel ? setSel(sel === c ? null : c) : ampliarCarta(c))} title={`${nomeDe(c)}: ${defDe(c).texto}`}>{face(c, 'bg-mini')}</button>;
          })}
          {(j.equip ?? []).map((e) => <button key={e} type="button" className="bg-equip" onClick={() => setZoom({ titulo: EQUIPS[tipoEq(e)].nome, texto: EQUIPS[tipoEq(e)].texto, img: arteCarta(tipoEq(e)) })}>{EQUIPS[tipoEq(e)].nome}</button>)}
        </div>
      </article>
    );
  };

  const ordem = ctx.playOrder;
  const base = eu ? ordem.indexOf(eu) : 0;
  const outros = [...ordem.slice(base), ...ordem.slice(0, base)].filter((p) => p !== eu);
  const minha = eu ? G.jog[eu].mao : [];
  const daCarta = sel ? lista.filter((a) => a.carta === sel) : [];
  // acoes que nao sao de uma carta especifica: poderes e respostas
  const soltas = lista.filter((a) => !a.carta && a.id !== 'encerrar');
  const respostas: Acao[] = jogando ? [] : soltas;
  const poderes: Acao[] = jogando ? soltas : [];
  const aberto = poderes.find((a) => a.id === poder);
  const eventos = [G.evento, G.wws].filter(Boolean) as string[];
  const proximo = G.eventos[G.eventos.length - 1];
  const descarte = G.descarte[G.descarte.length - 1];

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-mesa" data-jogadores={ctx.numPlayers}>
        <header className="bg-topo">
          <h2>Bang!</h2>
          <p className="bg-status" role="status" aria-live="polite" data-minha={meu || undefined}>{status}</p>
        </header>

        <section className="bg-adv" aria-label="Adversários">{outros.map(assento)}</section>

        <section className="bg-centro" aria-label="Mesa">
          <div className="bg-cartao">
            <div className="bg-pilhas">
              <figure>{face('x')}<figcaption>Baralho: {G.baralho.length}</figcaption></figure>
              <figure>
                {descarte ? <button type="button" className="bg-fig" onClick={() => ampliarCarta(descarte)}>{face(descarte)}</button> : <span className="bg-carta bg-vazio" />}
                <figcaption>Descarte</figcaption>
              </figure>
              {eventos.map((e) => <Evento key={e} id={e} rotulo="Em vigor" abrir={setZoom} />)}
              {proximo && proximo !== 'x' && <Evento id={proximo} rotulo="Próximo" abrir={setZoom} />}
            </div>
            {topo?.k === 'loja' && <div className="bg-fileira" aria-label="Armazém">{(topo.cartas as Carta[]).map((c) => <button key={c} type="button" className="bg-fig" onClick={() => ampliarCarta(c)}>{face(c, 'bg-mini')}</button>)}</div>}
            {G.trem && (
              <div className="bg-trem" aria-label="Trem">
                <ol className="bg-linha">
                  {G.trem.estacoes.map((id, i) => {
                    const e = ESTACOES[id];
                    const aqui = G.trem!.pos === i + 1;
                    return <li key={id} data-aqui={aqui || undefined}><button type="button" className="bg-equip" onClick={() => setZoom({ titulo: e.nome, texto: `Custo do vagão ao lado: ${e.custo}.` })}>{aqui ? '🚂 ' : ''}{e.nome}</button></li>;
                  })}
                </ol>
                <div className="bg-vagoes">
                  {G.trem.vagoes.map((c, i) => {
                    const est = G.trem!.estacoes[G.trem!.pos - 1 - i];
                    return (
                      <figure key={c}>
                        <button type="button" className="bg-fig" onClick={() => ampliarCarta(c)}>{face(c, 'bg-mini')}</button>
                        <figcaption>{est ? ESTACOES[est].custo : 'sem estação'}</figcaption>
                      </figure>
                    );
                  })}
                </div>
                <small>{G.trem.pos ? '' : 'O trem ainda não saiu. '}Fim da linha: {G.trem.lado === 'ferro' ? 'a locomotiva atira em todos' : 'um Armazém para todos'}.</small>
              </div>
            )}
            {G.ouro && (
              <div className="bg-mercado" aria-label="Vitrine de equipamentos">
                {G.mercado.map((e) => {
                  const d = EQUIPS[tipoEq(e)];
                  return <button key={e} type="button" className="bg-equip" data-cor={d.cor} onClick={() => setZoom({ titulo: `${d.nome} (${d.preco})`, texto: d.texto, img: arteCarta(tipoEq(e)) })}>{d.nome} ◉{d.preco}</button>;
                })}
              </div>
            )}
            <ul className="bg-log" aria-label="Histórico">{G.log.slice(-5).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
          </div>
        </section>

        {eu && (
          <section className="bg-eu" aria-label="Você">
            {assento(eu)}
            <div className="bg-minha">
              <div className="bg-mao">
                {minha.map((c) => {
                  const usavel = lista.some((a) => a.carta === c);
                  return (
                    <motion.div key={c} layout="position" className="bg-slot" initial={{ opacity: 0, y: -40 }} animate={{ opacity: 1, y: sel === c ? -8 : 0 }} transition={mola}>
                      <button type="button" className="bg-fig" data-usavel={usavel || undefined} data-sel={sel === c || undefined} onClick={() => (usavel ? setSel(sel === c ? null : c) : ampliarCarta(c))} title={defDe(c).texto}>{face(c)}</button>
                      <button type="button" className="bg-lupa" onClick={() => ampliarCarta(c)} aria-label={`Ler ${nomeDe(c)}`}>?</button>
                    </motion.div>
                  );
                })}
                {!minha.length && <p className="bg-dica">Mão vazia.</p>}
              </div>

              {sel && daCarta.length > 0 && (
                <div className="bg-painel">
                  <p>{defDe(sel).texto}</p>
                  {daCarta.map((a) => <Formulario key={a.id} acao={a} enviar={enviar} />)}
                </div>
              )}
              {respostas.length > 0 && <div className="bg-painel" data-urgente={meu || undefined}>{respostas.map((a) => <Formulario key={`${a.id}-${G.seq}`} acao={a} enviar={enviar} />)}</div>}
              {poderes.length > 0 && (
                <div className="bg-poderes" role="group" aria-label="Poderes e ações">
                  {poderes.map((a) => <button key={a.id} type="button" className="bg-chip" aria-pressed={poder === a.id} onClick={() => setPoder(poder === a.id ? null : a.id)}>{a.rotulo}</button>)}
                </div>
              )}
              {aberto && <div className="bg-painel"><Formulario key={aberto.id} acao={aberto} enviar={enviar} /></div>}
              {jogando && <button type="button" className="bg-btn bg-btn--sec" onClick={() => enviar(['encerrar'])}>Encerrar o turno</button>}
            </div>
          </section>
        )}

        <Palco lances={lances} />

        <Janela aberta={!!zoom} fechar={() => setZoom(null)} rotulo="Carta ampliada">
          {zoom && <>{zoom.img && <img className="bg-zoom" src={zoom.img} alt="" />}<p><b>{zoom.titulo}</b><br />{zoom.texto}</p></>}
        </Janela>

        {ctx.gameover && G.vencedor && <Final G={G} nome={nome} texto={frase(G.vencedor.texto)} />}
      </div>
    </MotionConfig>
  );
}

function Evento({ id, rotulo: r, abrir }: { id: string; rotulo: string; abrir: (z: Zoom) => void }) {
  const e = EVENTOS[id];
  return (
    <figure>
      <button type="button" className="bg-fig bg-carta bg-evento" onClick={() => abrir({ titulo: e.nome, texto: e.texto, img: arteCarta(id) })}><b>{e.nome}</b></button>
      <figcaption>{r}</figcaption>
    </figure>
  );
}

function Final({ G, nome, texto }: { G: BangState; nome: (p: string) => string; texto: string }) {
  const [fechado, setFechado] = useState(false);
  if (fechado) return null;
  return (
    <motion.div className="bg-final" role="alertdialog" aria-label="Fim de jogo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
      <div className="bg-cartao">
        <h2>{texto}</h2>
        <ul className="bg-placar">
          {G.ordem.map((p) => <li key={p} data-vence={G.vencedor!.ids.includes(p) || undefined}><span>{nome(p)}</span><b>{NOME_PAPEL[G.jog[p].papel]}</b></li>)}
        </ul>
        <button type="button" className="bg-btn bg-btn--sec" onClick={() => setFechado(true)}>Ver a mesa</button>
        <a className="bg-btn" href={location.pathname}>Voltar ao início</a>
      </div>
    </motion.div>
  );
}

function Janela({ aberta, fechar, rotulo: r, children }: { aberta: boolean; fechar: () => void; rotulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);
  return (
    <dialog ref={ref} className="bg-janela" aria-label={r} onClose={fechar} onClick={(e) => e.target === ref.current && fechar()}>
      {children}
      <button type="button" className="bg-btn" onClick={fechar}>Fechar</button>
    </dialog>
  );
}
