import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { motion } from 'motion/react';
import {
  CLAS, NOME_FICHA, RODADAS_PARA_VENCER, alvosKatana, apurar, claDe,
  fichaDe, fichaServe, fichasLivres, jogaveis, parceiroDe, porVaza,
  type Cla, type Extras, type Ficha, type NoveCaudasState,
} from '../../../games/novecaudas/game';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import {
  CLAES, DESCRICAO_FICHA, CartaDaVaza, CartaIlustrada, Emblema,
  IconeFicha, SeloCla, Trilha, nomeCarta,
} from './Pecas';
import './novecaudas.css';

interface Escolha {
  etapa: string;
  carta?: number;
  usarFicha?: boolean;
  lado?: Cla;
  alvo?: number;
  pegar?: number;
  ficha?: Ficha;
  dono?: string;
}

function Assento({
  p, nome, G, eu, ocupado, ativo,
}: {
  p: string;
  nome: string;
  G: NoveCaudasState;
  eu: boolean;
  ocupado: boolean;
  ativo: boolean;
}) {
  const cla = claDe(p);
  const ficha = fichaDe(G, p);
  const cartas = G.maos[p]?.length ?? 0;

  return (
    <li className="nc-assento" data-assento={p} data-cla={cla} data-vez={ativo || undefined}>
      <header><strong>{ocupado ? nome : 'Lugar vago'}</strong>{eu && <span>Você</span>}</header>
      <div className="nc-assento-dados">
        <SeloCla cla={cla} />
        {ocupado && <span>{cartas} {cartas === 1 ? 'carta' : 'cartas'}</span>}
      </div>
      {ocupado && ficha !== null && (
        <span className="nc-ficha-menor" title={DESCRICAO_FICHA[ficha]}>
          <IconeFicha ficha={ficha} />{NOME_FICHA[ficha]}
        </span>
      )}
      {ocupado && (
        <div className="nc-marcas">
          {ativo && <span data-destaque="true">É a vez</span>}
          {G.lider === p && <span>Líder da vaza</span>}
          {G.fase === 'troca' && G.troca[p] && <span>Troca pronta</span>}
        </div>
      )}
    </li>
  );
}

export function NoveCaudasBoard({
  G, ctx, moves, playerID: eu, matchData, matchID, isConnected,
}: BoardProps<NoveCaudasState>) {
  const nome = nomeDe(matchData);
  const ocupados = new Set(matchData?.filter((m) => m.name?.trim()).map((m) => String(m.id)));
  const faltam = ctx.playOrder.filter((p) => !ocupados.has(p)).length;
  const sentado = eu != null && ctx.playOrder.includes(eu);
  const fim = ctx.gameover as { vencedores: string[]; time: Cla } | undefined;
  const vencedor = fim?.time ?? G.fim?.cla;
  const acabou = vencedor !== undefined;
  const podeAgir = !acabou && faltam === 0 && isConnected !== false && sentado;
  const troca = podeAgir && eu != null && G.fase === 'troca' && !G.troca[eu];
  const joga = podeAgir && G.fase === 'jogo' && G.vez === eu;
  const escolheFicha = podeAgir && eu != null && G.fase === 'ficha' && G.pendente === claDe(eu);

  const etapa = `${matchID}:${eu}:${G.rodada}:${G.vazas}:${G.fase}:${G.vez}:${G.mesa.length}`;
  const [rascunho, setRascunho] = useState<Escolha | null>(null);
  const escolha: Escolha = rascunho?.etapa === etapa ? rascunho : { etapa };
  const atualizar = (mudanca: Partial<Escolha>) => setRascunho({ ...escolha, ...mudanca });

  const mao = eu == null ? [] : G.maos[eu] ?? [];
  const permitidas = joga && eu != null ? jogaveis(G, eu) : troca ? mao : [];
  const carta = permitidas.find((c) => c.id === escolha.carta);
  const ficha = eu == null ? null : fichaDe(G, eu);
  const podeUsarFicha = carta !== undefined && ficha !== null && fichaServe(G, ficha, carta);
  const emUso = escolha.usarFicha && podeUsarFicha ? ficha : null;
  const alvos = carta?.tipo === 'katana' && joga && eu != null ? alvosKatana(G, eu) : [];
  const alvoValido = escolha.alvo !== undefined && alvos.includes(escolha.alvo);
  const pegaValida = G.recuperaveis.some((c) => c.id === escolha.pegar);
  const confirmaCarta = carta !== undefined && (
    troca || (joga &&
      (alvos.length === 0 || alvoValido) &&
      (emUso !== 'mais3' || escolha.lado !== undefined) &&
      (emUso !== 'olhar' || pegaValida))
  );

  const livres = escolheFicha ? fichasLivres(G) : [];
  const destinatarios = escolheFicha ? ctx.playOrder.filter((p) => claDe(p) === G.pendente) : [];
  const confirmaFicha = escolha.ficha !== undefined && livres.includes(escolha.ficha) &&
    escolha.dono !== undefined && destinatarios.includes(escolha.dono);

  const ultima = G.mesa.length === 0 ? G.ultima : null;
  const naMesa = ultima?.cartas ?? G.mesa;
  const numeroVaza = ultima ? G.vazas : G.vazas + 1;
  const limiteVaza = ctx.playOrder.length * porVaza(ctx.playOrder.length);
  const { totais, invertida } = ultima ?? apurar(
    G.mesa.map((m) => m.oculta ? { ...m, carta: null } : m),
  );
  const temOculta = !ultima && naMesa.some((m) => m.oculta);
  const obrigado = G.fase === 'jogo' ? G.obrigado : null;
  const temCorObrigatoria = mao.some((c) => c.tipo === 'num' && c.cor === obrigado);

  useSomAoMudar(acabou ? `fim-${vencedor}` : `${G.vazas}-${G.mesa.length}`, acabou ? 'skVitoria' : 'virar');

  let status = '';
  if (vencedor !== undefined) {
    status = eu != null && fim?.vencedores.includes(eu) ? 'Seu clã venceu!' : `O clã ${CLAS[vencedor]} venceu!`;
  } else if (faltam > 0) {
    status = faltam === 1 ? 'Esperando mais uma pessoa' : `Esperando mais ${faltam} pessoas`;
  } else if (G.fase === 'troca') {
    status = eu != null && G.troca[eu] ? 'Carta enviada. Aguardando as outras trocas.' : 'Troca de cartas entre parceiros';
  } else if (G.fase === 'ficha' && G.pendente !== null) {
    status = escolheFicha ? 'Seu clã pode escolher uma ficha' : `O clã ${CLAS[G.pendente]} está escolhendo uma ficha`;
  } else {
    status = eu === G.vez ? 'Sua vez de jogar' : `Vez de ${nome(G.vez)}`;
  }

  const enviarCarta = () => {
    if (!confirmaCarta || !carta) return;
    if (troca) {
      moves.trocar(carta.id);
    } else {
      const extras: Extras = { ficha: emUso !== null };
      if (emUso === 'mais3') extras.lado = escolha.lado;
      if (emUso === 'olhar') extras.pegar = escolha.pegar;
      if (alvoValido) extras.alvo = escolha.alvo;
      moves.jogar(carta.id, extras);
    }
    setRascunho(null);
  };

  const enviarFicha = () => {
    if (!confirmaFicha || escolha.ficha === undefined || escolha.dono === undefined) return;
    moves.escolherFicha(escolha.ficha, escolha.dono);
    setRascunho(null);
  };

  const assento = (p: string) => (
    <Assento key={p} p={p} nome={nome(p)} G={G} eu={p === eu}
      ocupado={ocupados.has(p)}
      ativo={!acabou && faltam === 0 && G.fase === 'jogo' && G.vez === p} />
  );

  return (
    <Mesa titulo="Nove Caudas" status={status} extra={`Rodada ${G.rodada}`}>
      <div className="nc-mesa">
        <section className="nc-papel nc-tabuleiro" aria-label="Placar e trilha">
          <div className="nc-cabecalho">
            <h3>Rodadas vencidas</h3>
            <span>Vitória com {RODADAS_PARA_VENCER}</span>
          </div>
          <div className="nc-placar">
            {CLAES.map((cla) => (
              <div key={cla} className="nc-placar-cla" data-cla={cla}>
                <SeloCla cla={cla} />
                <motion.strong key={G.rodadas[cla]} initial={{ opacity: 0.55 }} animate={{ opacity: 1 }}>
                  {G.rodadas[cla]} / {RODADAS_PARA_VENCER}
                </motion.strong>
              </div>
            ))}
          </div>
          <h3>Trilha da Sabedoria</h3>
          <Trilha key={G.rodada} posicoes={G.trilha} />
        </section>

        <ul className="nc-assentos" aria-label={sentado ? 'Outros jogadores' : 'Jogadores'}>
          {ctx.playOrder.filter((p) => p !== eu).map(assento)}
        </ul>

        <section className="nc-papel nc-vaza" aria-label={ultima ? 'Última vaza' : 'Vaza atual'}>
          <div className="nc-cabecalho">
            <h3>{ultima ? 'Última vaza' : 'Vaza atual'}</h3>
            <span>{ultima ? `Vaza ${numeroVaza}` : `${naMesa.length} de ${limiteVaza} cartas`}</span>
          </div>
          <div className="nc-totais" aria-label={ultima ? 'Totais finais' : 'Totais visíveis'}>
            {CLAES.map((cla) => (
              <div key={cla} className="nc-total" data-cla={cla}>
                <SeloCla cla={cla} /><strong>{totais[cla]}</strong>
              </div>
            ))}
          </div>
          {(invertida || temOculta) && (
            <p className="nc-nota">
              {invertida && 'Cores invertidas.'}{invertida && temOculta && ' '}
              {temOculta && 'Os totais ainda não incluem as cartas ocultas.'}
            </p>
          )}
          {naMesa.length > 0 ? (
            <ol className="nc-cartas-mesa" aria-label="Cartas em ordem de jogo">
              {naMesa.map((m, i) => (
                <motion.li key={`${G.rodada}-${numeroVaza}-${i}`} initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22 }}
                  className="nc-lance" data-alvo={alvoValido && escolha.alvo === i || undefined}>
                  <span className="nc-lance-autor" data-cla={claDe(m.p)}>
                    <Emblema cla={claDe(m.p)} />{nome(m.p)}
                  </span>
                  <CartaDaVaza carta={m.carta} destruida={m.destruida} oculta={m.oculta} />
                  {m.ficha !== null && (
                    <span className="nc-ficha-menor" title={DESCRICAO_FICHA[m.ficha]}>
                      <IconeFicha ficha={m.ficha} />
                      {m.ficha === 'mais3' && m.lado !== null ? `+3 para ${CLAS[m.lado]}` : NOME_FICHA[m.ficha]}
                    </span>
                  )}
                </motion.li>
              ))}
            </ol>
          ) : <p className="nc-vazia">{G.fase === 'troca' ? 'A vaza começa depois da troca.' : 'Nenhuma carta na mesa ainda.'}</p>}

          {ultima && (
            <p className="nc-resultado" role="status">
              {ultima.vencedor === null
                ? 'Empate. As raposas ficam onde estão.'
                : ultima.passos === 0
                  ? `${CLAS[ultima.vencedor]} ganhou a vaza. A ficha Ninguém anda anulou o avanço.`
                  : `${CLAS[ultima.vencedor]} ganhou a vaza com ${ultima.passos} ${ultima.passos === 1 ? 'casa' : 'casas'} de avanço até o limite da trilha.`}
            </p>
          )}
        </section>

        {sentado && eu != null && (
          <section className="nc-papel nc-jogador" aria-label="Sua mão">
            <ul className="nc-assentos nc-assentos-proprio" aria-label="Seu assento">{assento(eu)}</ul>
            <div className="nc-cabecalho"><h3>Sua mão</h3></div>
            {troca && <p>Escolha uma carta para passar fechada a {nome(parceiroDe(eu, ctx.playOrder.length))}.</p>}
            {joga && obrigado !== null && (
              <p className="nc-aviso">
                A Raposa Preta pediu um número do clã {CLAS[obrigado]}.
                {temCorObrigatoria ? ' Jogue um número dessa cor.' : ' Sua mão está livre para esta jogada.'}
              </p>
            )}
            {joga && obrigado === null && <p>Escolha uma carta para jogar.</p>}
            {mao.length > 0 ? (
              <div className="nc-mao" role="group" aria-label="Cartas da sua mão">
                {mao.map((c) => (
                  <button key={c.id} className="nc-carta-botao" type="button"
                    aria-label={nomeCarta(c)} aria-pressed={carta?.id === c.id}
                    disabled={!permitidas.some((valida) => valida.id === c.id)}
                    onClick={() => setRascunho({ etapa, carta: carta?.id === c.id ? undefined : c.id })}>
                    <CartaIlustrada carta={c} />
                  </button>
                ))}
              </div>
            ) : <p className="nc-nota">Sua mão está vazia.</p>}
          </section>
        )}

        {(troca || joga || escolheFicha) && (
          <section className="nc-papel nc-acoes" aria-label="Ações">
            <h3>{escolheFicha ? 'Ficha de poder' : troca ? 'Confirmar troca' : 'Sua jogada'}</h3>
            {escolheFicha ? (
              <>
                <fieldset>
                  <legend>Escolha uma ficha</legend>
                  <div className="nc-opcoes nc-fichas">
                    {livres.map((tipo) => (
                      <button key={tipo} type="button" className="nc-opcao" aria-pressed={escolha.ficha === tipo}
                        onClick={() => atualizar({ ficha: tipo })}>
                        <span><IconeFicha ficha={tipo} />{NOME_FICHA[tipo]}</span>
                        <small>{DESCRICAO_FICHA[tipo]}</small>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend>Quem vai receber?</legend>
                  <div className="nc-opcoes">
                    {destinatarios.map((p) => (
                      <button key={p} type="button" className="nc-opcao" aria-pressed={escolha.dono === p}
                        onClick={() => atualizar({ dono: p })}>
                        {nome(p)}{p === eu && ' (você)'}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <button type="button" className="ft-btn nc-confirmar" disabled={!confirmaFicha} onClick={enviarFicha}>
                  Entregar ficha
                </button>
              </>
            ) : (
              <>
                <p>{carta ? `Carta escolhida: ${nomeCarta(carta)}.` : 'Escolha uma carta da sua mão.'}</p>
                {joga && ficha !== null && (
                  <div className="nc-uso-ficha">
                    <button className="nc-opcao" type="button" disabled={!podeUsarFicha} aria-pressed={emUso !== null}
                      onClick={() => atualizar({ usarFicha: emUso === null, lado: undefined, pegar: undefined })}>
                      <span><IconeFicha ficha={ficha} />Usar {NOME_FICHA[ficha]}</span>
                    </button>
                    <p className="nc-nota">{DESCRICAO_FICHA[ficha]}</p>
                    {carta && !podeUsarFicha && (
                      <p className="nc-nota">{ficha === 'olhar' ? 'Nenhuma carta disponível para recuperar.' : 'Esta carta não pode ser jogada escondida.'}</p>
                    )}
                  </div>
                )}
                {emUso === 'mais3' && (
                  <fieldset>
                    <legend>Qual clã recebe +3?</legend>
                    <div className="nc-opcoes">
                      {CLAES.map((cla) => (
                        <button key={cla} type="button" className="nc-opcao" aria-pressed={escolha.lado === cla}
                          onClick={() => atualizar({ lado: cla })}><SeloCla cla={cla} /></button>
                      ))}
                    </div>
                  </fieldset>
                )}
                {emUso === 'olhar' && (
                  <fieldset>
                    <legend>Qual carta volta para a sua mão?</legend>
                    <div className="nc-mao nc-recuperaveis">
                      {G.recuperaveis.map((c) => (
                        <button key={c.id} type="button" className="nc-carta-botao"
                          aria-label={`Recuperar ${nomeCarta(c)}`} aria-pressed={escolha.pegar === c.id}
                          onClick={() => atualizar({ pegar: c.id })}><CartaIlustrada carta={c} /></button>
                      ))}
                    </div>
                  </fieldset>
                )}
                {alvos.length > 0 && (
                  <fieldset>
                    <legend>Qual carta a Katana destrói?</legend>
                    <div className="nc-opcoes">
                      {alvos.map((i) => {
                        const m = G.mesa[i];
                        return (
                          <button key={i} type="button" className="nc-opcao" aria-pressed={escolha.alvo === i}
                            onClick={() => atualizar({ alvo: i })}>
                            {i + 1}ª carta · {nomeCarta(m.carta)} · {nome(m.p)}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
                <button type="button" className="ft-btn nc-confirmar" disabled={!confirmaCarta} onClick={enviarCarta}>
                  {troca ? 'Enviar carta fechada' : 'Jogar carta'}
                </button>
              </>
            )}
          </section>
        )}

        {vencedor !== undefined && (
          <section className="nc-papel nc-fim" aria-label="Resultado da partida" data-cla={vencedor}>
            <Emblema cla={vencedor} />
            <div>
              <h3>Clã {CLAS[vencedor]} venceu</h3>
              {fim && fim.vencedores.length > 0 && <p>{fim.vencedores.map(nome).join(' · ')}</p>}
            </div>
          </section>
        )}
      </div>
    </Mesa>
  );
}
