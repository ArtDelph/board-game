import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import { CASAS, DRAGOES, LISTA_MIMOS, MIMOS, VIZINHAS, cartaDe, encaixe, nomeFicha, tiposDe, type Cor, type Mimo } from '../../../games/flamecraftduals/dados';
import { livre, pontosDe, tamanhoMao, topo, type FcState } from '../../../games/flamecraftduals/game';
import { arte } from '../../../assets/flamecraftduals';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { CENTROS, CartaLoja, Dragao, FichaSolta, hexagono, RAIO } from './Pecas';
import './fcd.css';

/** Jogada de tabuleiro em andamento (escolha de casas). */
type Modo = 'carne' | 'ferro' | 'pocao' | 'planta' | 'floreio' | null;

export function FcBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<FcState>) {
  const nome = nomeDe(matchData);
  const [modo, setModo] = useState<Modo>(null);
  const [de, setDe] = useState<number | null>(null);
  const [idx, setIdx] = useState(0);
  const [volta, setVolta] = useState<string[]>([]);
  const [destino, setDestino] = useState<number | null>(null);
  const [troca, setTroca] = useState('');
  const [olhando, setOlhando] = useState<string | null>(null);
  useSomAoMudar(G.log.length + G.turnos * 100, G.fim ? 'skVitoria' : 'virar');
  const passo = `${G.turnos}|${G.etapa}|${G.ativo?.casa}|${G.ativo?.ferro}|${G.pend?.tipo}`;
  useEffect(() => { setDe(null); setIdx(0); setVolta([]); setDestino(null); setOlhando(null); setModo(G.ativo?.ferro != null ? 'ferro' : null); }, [passo]); // eslint-disable-line react-hooks/exhaustive-deps

  const ids = ctx.playOrder;
  const sozinho = ids.length === 1;
  const meu = eu == null ? undefined : G.jog[eu];
  const vez = ctx.currentPlayer;
  const completa = !matchData?.some((m) => !m.name);
  const minha = !!meu && eu === vez && !G.fim && completa;
  const livreDePendencia = minha && !G.pend;
  const podeMoeda = livreDePendencia && !G.usouMoeda && G.etapa !== 'mimo' && meu.moedas > 0;
  const temCartas = G.baralho.length + G.abertas.length > 0;
  const moedaNeutra = G.mimos.includes('prateado');

  // Casas clicáveis no passo atual.
  const todas = CASAS.map((_, i) => i);
  const perto = G.ativo ? VIZINHAS[G.ativo.casa] : [];
  let alvos: number[] = [];
  if (minha && G.pend?.tipo === 'chafariz') alvos = todas.filter((i) => i !== G.chafariz);
  else if (livreDePendencia && G.etapa === 'colocar') alvos = todas.filter((i) => livre(G, i));
  else if (livreDePendencia && modo === 'carne') alvos = de === null ? perto.filter((i) => topo(G, i)) : todas.filter((i) => i !== de && livre(G, i));
  else if (livreDePendencia && modo === 'ferro') alvos = de === null ? perto.filter((i) => topo(G, i) && i !== G.ativo?.ferro) : VIZINHAS[de].filter((i) => livre(G, i));
  else if (livreDePendencia && modo === 'floreio') alvos = de === null ? todas.filter((i) => topo(G, i)) : VIZINHAS[de].filter((i) => livre(G, i));
  else if (livreDePendencia && modo === 'pocao') alvos = todas.filter((i) => topo(G, i) && i !== de);
  else if (livreDePendencia && modo === 'planta') alvos = perto.filter((i) => topo(G, i) && topo(G, i) !== 'chamego' && !G.ativo!.plantas.includes(i));

  const clicar = (i: number) => {
    if (!alvos.includes(i)) return;
    if (G.pend?.tipo === 'chafariz') { if (G.tab[i].length > 1) setDestino(i); else moves.moverChafariz(i, 0); return; }
    if (G.etapa === 'colocar') { moves.colocar(G.mao[idx] ? idx : 0, i); return; }
    if (modo === 'planta') { setModo(null); moves.planta(i); return; }
    if (de === null) { setDe(i); return; }
    if (modo === 'pocao') moves.pocao(de, i);
    else if (modo === 'carne') moves.carne(de, i);
    else if (modo === 'ferro') moves.ferro(de, i);
    else if (modo === 'floreio') { moves.floreio(de, i); setModo(null); }
    setDe(null);
  };

  const usar = (c: Cor) => {
    setDe(null);
    if (c === 'pao') moves.pao();
    else if (c === 'cristal') moves.cristal();
    else setModo(c);
  };

  const realce = olhando ? encaixe(G.tab, cartaDe(olhando)) ?? [] : [];
  const texto = (t: string) => t.replace(/\{(\d+)\}/g, (_, p: string) => nome(p));
  const status = G.fim
    ? sozinho ? (G.fim.solo!.venceu ? 'Todos os chafarizes completos!' : 'Fim do desafio') : G.fim.vencedores.length > 1 ? 'Vitória dividida!' : `${nome(G.fim.vencedores[0])} venceu!`
    : !completa ? 'Esperando a outra pessoa entrar' : G.etapa === 'mimo' ? (minha ? 'Escolha um mimo' : `${nome(vez)} está escolhendo um mimo`) : minha ? (G.final ? 'Última chance de pontuar' : 'Sua vez') : `Vez de ${nome(vez)}`;
  const dica = !minha || G.fim ? null
    : G.pend?.tipo === 'comprar' ? 'Vidente: escolha de onde comprar.'
    : G.pend?.tipo === 'devolver' ? `Toque em ${G.pend.n} ${G.pend.n === 1 ? 'carta' : 'cartas'} da mão para pôr no fundo do monte.`
    : G.pend?.tipo === 'chafariz' ? 'Escolha a nova casa do chafariz.'
    : G.etapa === 'colocar' ? 'Toque numa casa para colocar o dragão.'
    : G.etapa === 'ativar' ? (modo === 'planta' ? 'Toque num vizinho para ativar o poder dele.' : modo ? (de === null ? 'Toque no dragão que vai se mover.' : 'Toque no destino.') : 'Ativar o poder deste dragão?')
    : modo === 'floreio' ? (de === null ? 'Floreio: escolha o dragão.' : 'Floreio: escolha a casa vizinha.')
    : G.etapa === 'pontuar' ? 'Abra as lojas que o tabuleiro já mostra e encerre o turno.' : null;

  const assento = (p: string) => {
    const j = G.jog[p], pts = pontosDe(G, p);
    return (
      <section className="fcd-assento" data-assento={p} data-vez={p === vez && !G.fim || undefined}>
        <strong>{nome(p)}{p === eu ? ' (você)' : ''}</strong>
        <span>♥ {pts.cartas} em {j.feitas.length} {j.feitas.length === 1 ? 'carta' : 'cartas'}</span>
        <span>{j.moedas} {j.moedas === 1 ? 'moeda' : 'moedas'}</span>
        <span>{j.mao.length} na mão</span>
        {j.guardado && <span className="fcd-guardado">guardou <FichaSolta ficha={j.guardado} tam={30} /></span>}
      </section>
    );
  };

  const devolvendo = minha && G.pend?.tipo === 'devolver' ? G.pend.n : 0;

  return (
    <Mesa titulo="Flamecraft Duals" status={status} extra={`Saco ${G.saco.length}${G.reserva.length ? ` + ${G.reserva.length} de reserva` : ''} · Monte ${G.baralho.length}${G.gatilho && !G.fim ? ' · fim chegando' : ''}`}>
      <div className="fcd">
        {ids.filter((p) => p !== eu).map((p) => <div key={p} className="fcd-linha">{assento(p)}</div>)}

        {(G.mimos.length > 0 || G.fontes.length > 0 || G.abertas.length > 0) && (
          <section className="fcd-centro" aria-label="Cartas da mesa">
            {G.mimos.map((m) => <div key={m} className="fcd-mimo"><strong>{MIMOS[m].nome}</strong><small>{MIMOS[m].texto}</small></div>)}
            {G.fontes.map((id) => (
              <CartaLoja key={id} carta={cartaDe(id)}>
                <button type="button" disabled={!livreDePendencia || G.etapa !== 'pontuar' || G.fezFonte || !encaixe(G.tab, cartaDe(id))} onClick={() => moves.reivindicar(id)} onPointerEnter={() => setOlhando(id)} onPointerLeave={() => setOlhando(null)}>Completar</button>
              </CartaLoja>
            ))}
            {G.abertas.map((id, i) => (
              <CartaLoja key={id} carta={cartaDe(id)}>
                {minha && G.pend?.tipo === 'comprar' && <button type="button" onClick={() => moves.comprar(i)}>Comprar esta</button>}
              </CartaLoja>
            ))}
          </section>
        )}

        {/* O que cada dragão faz, à vista antes de colocá-lo. */}
        {G.mao.length > 0 && !G.fim && (
          <section className="fcd-poderes" aria-label="O que o dragão faz">
            {G.mao.map((f, i) => {
              const tipos = f === 'chamego' ? (['chamego'] as const) : tiposDe(f);
              const corpo = (
                <>
                  <FichaSolta ficha={f} />
                  <span>
                    {tipos.map((c) => <span key={c}><strong>{DRAGOES[c].nome} ({DRAGOES[c].oficio}):</strong> {DRAGOES[c].poder}</span>)}
                    {tipos.length > 1 && <em>Ao ativar, escolha um dos dois.</em>}
                  </span>
                </>
              );
              return minha && G.etapa === 'colocar' && !G.pend
                ? <button type="button" key={i} className="fcd-poder" aria-pressed={idx === i} aria-label={`Colocar ${nomeFicha(f)}`} onClick={() => setIdx(i)}>{corpo}</button>
                : <div key={i} className="fcd-poder">{corpo}</div>;
            })}
            {!G.podeAtivar && <p className="fcd-nota">Desta vez o dragão é colocado sem ativar o poder.</p>}
          </section>
        )}

        {G.etapa === 'mimo' && !G.fim ? (
          <section className="fcd-mimos" aria-label="Mimos">
            {LISTA_MIMOS.map((m: Mimo) => <button type="button" key={m} className="fcd-mimo" disabled={!minha || G.mimos.includes(m)} onClick={() => moves.escolherMimo(m)}><strong>{MIMOS[m].nome}</strong><em>{MIMOS[m].ativo ? 'ativo' : 'passivo'}</em><small>{MIMOS[m].texto}</small></button>)}
          </section>
        ) : (
          <svg className="fcd-tabuleiro" viewBox="-170 -180 340 360" role="group" aria-label="Tabuleiro">
            {CASAS.map((_, i) => {
              const pilha = G.tab[i], f = pilha[pilha.length - 1], pode = alvos.includes(i);
              const rotulo = `Casa ${i + 1}: ${G.chafariz === i ? 'chafariz' : f ? `${nomeFicha(f)}${pilha.length > 1 ? `, em cima de: ${pilha.slice(0, -1).reverse().map(nomeFicha).join(', ')}` : ''}` : 'vazia'}`;
              return (
                <g key={i} transform={`translate(${CENTROS[i].x} ${CENTROS[i].y})`} className="fcd-casa" data-alvo={pode || undefined} data-de={de === i || destino === i || undefined} data-ativo={G.ativo?.casa === i || undefined} data-realce={realce.includes(i) || undefined}
                  role="button" tabIndex={pode ? 0 : -1} aria-disabled={!pode} aria-label={rotulo} onClick={() => clicar(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicar(i); } }}>
                  <polygon points={hexagono(RAIO - 2)} />
                  {/* Numa pilha, a de cima encolhe e as de baixo ficam à vista (da mais alta para a mais baixa). */}
                  {f && <g transform={pilha.length > 1 ? 'translate(0 -9) scale(0.68)' : undefined}><motion.g key={`${f}-${pilha.length}`} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}><Dragao ficha={f} /></motion.g></g>}
                  {pilha.slice(0, -1).reverse().map((b, k, l) => <g key={k} transform={`translate(${(k - (l.length - 1) / 2) * 21} 22) scale(0.3)`}><Dragao ficha={b} /></g>)}
                  {G.chafariz === i && (arte('chafariz') ? <image href={arte('chafariz')} x="-32" y="-34" width="64" height="64" /> : <g><circle r="26" fill="#9fb8a8" stroke="#1b2250" strokeWidth="2" /><path d="M-14 12h28l-4-8h-6v-12q10-2 8-10-6 8-10 2-4 6-10-2-2 8 8 10v12h-10z" fill="#4f7a66" /></g>)}
                </g>
              );
            })}
          </svg>
        )}

        {meu && (
          <section className="fcd-eu">
            {assento(eu!)}
            <div className="fcd-mao" aria-label="Sua mão">
              {meu.mao.map((id) => {
                const c = cartaDe(id);
                if (!c) return null;
                const cabe = !!encaixe(G.tab, c);
                return (
                  <div key={id} onPointerEnter={() => setOlhando(id)} onPointerLeave={() => setOlhando(null)}>
                    <CartaLoja carta={c} marcada={volta.includes(id)}>
                      {devolvendo
                        ? <button type="button" aria-pressed={volta.includes(id)} onClick={() => setVolta(volta.includes(id) ? volta.filter((x) => x !== id) : volta.length < devolvendo ? [...volta, id] : volta)}>{volta.includes(id) ? 'Vai para o fundo' : 'Devolver'}</button>
                        : <button type="button" disabled={!livreDePendencia || G.etapa !== 'pontuar' || !cabe} onClick={() => moves.pontuar(id)}>{cabe ? 'Abrir loja' : 'Ainda não'}</button>}
                    </CartaLoja>
                  </div>
                );
              })}
              {!meu.mao.length && <p className="fcd-nota">Mão vazia; você compra até {tamanhoMao(G)} no fim do turno.</p>}
            </div>
          </section>
        )}

        <section className="fcd-acoes" aria-label="Ações">
          {dica && <p role="status">{dica}</p>}
          <div className="fcd-botoes">
            {livreDePendencia && G.etapa === 'puxar' && <button type="button" className="fcd-forte" onClick={() => moves.puxar()}>Puxar dragão do saco</button>}
            {livreDePendencia && G.etapa === 'ativar' && G.ativo && (
              <>
                {(G.ativo.ferro === null ? G.ativo.opcoes : ['ferro' as Cor]).map((c) => <button type="button" key={c} className="fcd-forte" aria-pressed={modo === c} title={DRAGOES[c].poder} onClick={() => usar(c)}>{DRAGOES[c].nome}<small>{DRAGOES[c].poder}</small></button>)}
                <button type="button" onClick={() => moves.pular()}>{G.ativo.ferro === null ? 'Não ativar' : 'Mover só um'}</button>
              </>
            )}
            {minha && G.pend?.tipo === 'comprar' && <button type="button" className="fcd-forte" disabled={!G.baralho.length} onClick={() => moves.comprar(-1)}>Comprar do monte</button>}
            {devolvendo > 0 && <button type="button" className="fcd-forte" disabled={volta.length !== devolvendo} onClick={() => moves.devolver(volta)}>Pôr no fundo</button>}
            {minha && G.pend?.tipo === 'chafariz' && destino !== null && (
              <span className="fcd-botoes">Guardar qual?{G.tab[destino].map((f, i) => <button type="button" key={i} className="fcd-ficha" aria-label={`Guardar ${nomeFicha(f)}`} onClick={() => moves.moverChafariz(destino, i)}><FichaSolta ficha={f} tam={40} /></button>)}</span>
            )}
            {podeMoeda && temCartas && <button type="button" onClick={() => moves.gastar()}>Gastar moeda<small>Compre 2, devolva 2</small></button>}
            {podeMoeda && temCartas && G.mimos.includes('fagulha') && <button type="button" title={MIMOS.fagulha.texto} onClick={() => moves.fagulha()}>Fagulha<small>1 moeda</small></button>}
            {podeMoeda && G.mimos.includes('floreio') && G.etapa === 'pontuar' && <button type="button" title={MIMOS.floreio.texto} aria-pressed={modo === 'floreio'} onClick={() => { setDe(null); setModo(modo === 'floreio' ? null : 'floreio'); }}>Floreio<small>1 moeda</small></button>}
            {podeMoeda && G.mimos.includes('alfaiate') && G.etapa === 'colocar' && G.saco.length + G.reserva.length > 0 && <button type="button" title={MIMOS.alfaiate.texto} onClick={() => moves.alfaiate()}>Alfaiate<small>1 moeda</small></button>}
            {podeMoeda && G.mimos.includes('joia') && G.etapa === 'colocar' && (
              <label className="fcd-joia">Joia
                <select value={troca} onChange={(e) => setTroca(e.target.value)}>
                  <option value="">trocar por…</option>
                  {[...new Set(G.saco)].sort().map((f) => <option key={f} value={f}>{nomeFicha(f)}</option>)}
                </select>
                <button type="button" disabled={!G.saco.includes(troca)} onClick={() => moves.joia(G.mao[idx] ? idx : 0, troca)}>1 moeda</button>
              </label>
            )}
            {livreDePendencia && G.etapa === 'pontuar' && (
              <button type="button" className="fcd-forte" onClick={() => moves.encerrar()}>
                {sozinho && !G.fezCarta && (G.fontes.length > 0) ? (meu.moedas ? 'Pagar 1 moeda e continuar' : 'Encerrar (fim do desafio)') : 'Encerrar turno'}
              </button>
            )}
          </div>
          {moedaNeutra && <p className="fcd-nota">Prateado: moeda gasta pode voltar (cara).</p>}
        </section>

        {G.fim && (
          <section className="fcd-fim">
            {sozinho && <h3>{G.fim.solo!.titulo}</h3>}
            {ids.map((p) => { const v = pontosDe(G, p); return <p key={p} data-assento={p}><strong>{nome(p)}: {v.total} ♥</strong> · cartas {v.cartas} · moedas {v.moedas} · {G.jog[p].feitas.length} cartas</p>; })}
          </section>
        )}

        <details className="fcd-log">
          <summary>{texto(G.log[G.log.length - 1] ?? '')}</summary>
          <ol>{G.log.slice(0, -1).reverse().map((t, i) => <li key={i}>{texto(t)}</li>)}</ol>
        </details>
      </div>
    </Mesa>
  );
}
