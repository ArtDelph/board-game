import { useEffect, useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import * as CK from '../../../games/catan/cidades';
import { useCidades } from './Cidades';
import { ExploradoresBoard } from './Exploradores';
import * as MB from '../../../games/catan/mercadores';
import { useMercadores } from './Mercadores';
import { CUSTOS, RECURSOS, geoDe, qtd, type Carta, type Estado, type Mao, type Recurso } from '../../../games/catan/estado';
import * as R from '../../../games/catan/regras';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { CARTA_INFO, Custo, Icone, RECURSO_INFO, arte, corDe } from './arte';
import { Mapa, type Alvos } from './Mapa';
import { Seletor, limpar } from './Seletor';
import { Resposta, Trocas } from './Trocas';
import './catan.css';

type Modo = 'estrada' | 'navio' | 'vila' | 'cidade' | 'mover' | null;

export const CatanBoard = (props: BoardProps<Estado>) => (props.G.ex ? <ExploradoresBoard {...props} /> : <MesaBase {...props} />);

function MesaBase({ G, ctx, moves, playerID, matchData }: BoardProps<Estado>) {
  const nome = nomeDe(matchData);
  const eu = playerID ?? null;
  const [modo, setModo] = useState<Modo>(null);
  const [alvoOnca, setAlvoOnca] = useState<number | null>(null);
  const [desc, setDesc] = useState<Mao>({});
  const [fartura, setFartura] = useState<Mao>({});
  const [troca, setTroca] = useState(false);
  const [via, setVia] = useState<R.Via>('estrada');
  const [origem, setOrigem] = useState<number | null>(null);
  const [ouro, setOuro] = useState<Mao>({});
  const mar = G.cfg.expansao === 'mar';
  const vez = ctx.currentPlayer;
  const minha = eu === vez && !G.vencedor;
  const meu = eu != null ? G.jog[eu] : undefined;
  const chaves = CK.chavesDe(G);
  const ck = CK.ehCK(G);
  const cidades = useCidades(G, eu, vez, moves, nome);
  const mb = useMercadores(G, eu, vez, moves, nome);
  const mira = cidades.mira ?? mb.mira;
  useEffect(() => { setModo(null); setAlvoOnca(null); setDesc({}); setTroca(false); setOrigem(null); setOuro({}); }, [G.turno, G.fase]);
  useSomAoMudar(G.dados ? `${G.turno}-${G.dados.join('')}` : 0, 'virar');
  useSomAoMudar(G.vencedor ?? '', 'skVitoria');

  // ---- alvos no mapa ----
  let alvos: Alvos = {};
  if (minha && meu) {
    if (G.fase === 'inicio' && G.inicio) {
      alvos = G.inicio.vila === null ? { v: R.vilasPossiveis(G, eu!, true) } : { e: geoDe(G).verts[G.inicio.vila].arestas.filter((e) => !G.pa[e] && (mar && via === 'navio' ? R.arestaDeMar(G, e) && !R.juntoAoPirata(G, e) : R.arestaDeTerra(G, e))) };
    } else if (G.fase === 'onca') {
      alvos = { h: G.tiles.map((t, h) => ({ t: t.t, h })).filter(({ t, h }) => (t === 'mar' ? mar && h !== G.pirata : (h !== G.onca || (!!G.cfg.amigavel && MB.ermo(t))) && t !== 'nevoa' && MB.hexAmigavel(G, h))).map(({ h }) => h) };
    } else if (G.gratis) alvos = { e: via === 'navio' ? R.naviosLivres(G, eu!) : R.arestasLivres(G, eu!) };
    else if (modo === 'estrada') alvos = { e: R.arestasLivres(G, eu!) };
    else if (modo === 'navio') alvos = { e: R.naviosLivres(G, eu!) };
    else if (modo === 'mover') alvos = { e: origem === null ? R.naviosMoveis(G, eu!) : R.destinosDoNavio(G, eu!, origem) };
    else if (modo === 'vila') alvos = { v: R.vilasPossiveis(G, eu!) };
    else if (modo === 'cidade') alvos = { v: Object.entries(G.pv).filter(([, c]) => c.p === eu && c.k === 'vila').map(([v]) => Number(v)) };
  }
  if (mira) alvos = mira.alvos;
  const tocar = (tipo: 'v' | 'e' | 'h', id: number) => {
    if (mira) return mira.escolher(id);
    if (G.fase === 'inicio') return tipo === 'v' ? moves.porVila(id) : moves.porEstrada(id, mar ? via : 'estrada');
    if (tipo === 'h') {
      const v = R.vitimas(G, id, eu!);
      if (v.length > 1) return setAlvoOnca(id);
      return moves.moverOnca(id, v[0]);
    }
    if (modo === 'mover' && !G.gratis) {
      if (origem === null) return setOrigem(id);
      moves.moverNavio(origem, id);
      setOrigem(null);
    } else moves.construir(G.gratis ? via : modo, id);
    setModo(null);
  };

  const status = G.vencedor
    ? `${nome(G.vencedor)} venceu!`
    : mira ? mira.titulo
    : mb.espera ? mb.espera
    : G.fase === 'escolha' ? (eu != null && G.pend.some((x) => x.p === eu) ? 'Você precisa escolher' : 'Aguardando escolhas…')
    : G.fase === 'ouro'
      ? eu != null && G.ouro[eu] ? `Garimpo: escolha ${Math.min(G.ouro[eu], qtd(G.banco))}` : 'Aguardando o garimpo…'
    : G.fase === 'descarte'
      ? eu != null && G.descartar[eu] ? `Descarte ${G.descartar[eu]} cartas` : 'Aguardando os descartes…'
      : !minha
        ? `Vez de ${nome(vez)}`
        : G.fase === 'inicio'
          ? G.inicio?.vila === null ? 'Escolha onde fundar sua vila' : 'Agora a estrada ao lado dela'
          : G.fase === 'rolar' ? 'Sua vez: role os dados'
            : G.fase === 'onca' ? (mar ? 'Mova a onça ou o navio pirata' : 'Mova a onça')
              : G.gratis ? `Coloque ${G.gratis} ${mar ? 'peça(s)' : 'estrada(s)'} de graça`
                : G.par ? 'Sua ação como segundo jogador' : 'Sua vez';

  const jogaveis = meu ? meu.dev.filter((d) => d.c !== 'marco' && d.turno < G.turno) : [];
  const podeCarta = minha && !G.jogouDev && (G.fase === 'rolar' || G.fase === 'acao');
  const acao = minha && G.fase === 'acao';

  return (
    <Mesa titulo="Sesmaria" status={status} extra={`${eu != null ? MB.metaDe(G, eu) : G.cfg.meta} pontos para vencer${G.dados ? ` · dados ${G.dados[0]} + ${G.dados[1]} = ${G.dados[0] + G.dados[1]}` : ''}`}>
      <ul className="ct-assentos">
        {ctx.playOrder.map((p) => {
          const j = G.jog[p];
          return (
            <li key={p} data-assento={p} data-vez={p === vez || undefined}>
              <i style={{ background: corDe(p) }} aria-hidden="true" />
              <strong>{nome(p)}{p === eu ? ' (você)' : ''}</strong>
              <b title="Pontos">{R.pontos(G, p, p === eu || !!G.vencedor)} PV</b>
              <span title="Recursos na mão">🂠 {j.nRes ?? qtd(j.res)}</span>
              <span title="Cartas de desenvolvimento">✦ {j.nDev ?? j.dev.length}</span>
              {ck
                ? <><span title="Cartas de progresso">📜 {j.nProg ?? j.prog.length}</span><span title="Força ativa dos cavaleiros">🛡 {CK.forca(G, p)}</span></>
                : <span title="Vaqueiros jogados">🤠 {j.vaq}</span>}
              <span title="Maior trecho">🛣 {R.caminhoDe(G, p)}</span>
              {G.moedas && <span title="Moedas">🪙 {MB.moedasDe(G, p)}</span>}
              {G.peixes && <span title="Fichas de peixe">🐟 {G.peixes.nMaos?.[p] ?? G.peixes.maos[p]?.length ?? 0}</span>}
              {G.mestre === p && <em>Capitão dos Portos</em>}
              {G.bota === p && <em>Botina velha</em>}
              {G.caminho === p && <em>Maior Caminho</em>}
              {G.comitiva === p && <em>Maior Comitiva</em>}
            </li>
          );
        })}
      </ul>

      <div className="ct-centro">
        <Mapa G={G} alvos={alvos} aoTocar={tocar} nome={nome} />
      </div>

      {mira && !mira.fixa && (
        <div className="ct-botoes">
          {mira.pronto && <button type="button" className="ft-btn" onClick={mira.pronto}>Só esse</button>}
          <button type="button" className="ft-btn ft-btn--sec" onClick={() => { cidades.cancelar(); mb.cancelar(); }}>Cancelar</button>
        </div>
      )}

      {mar && minha && ((G.fase === 'inicio' && G.inicio?.vila !== null) || G.gratis > 0) && (
        <div className="ct-botoes" role="group" aria-label="Tipo de peça">
          {(['estrada', 'navio'] as const).map((t) => <button key={t} type="button" className="ft-btn ft-btn--sec" aria-pressed={via === t} onClick={() => setVia(t)}>{t === 'estrada' ? 'Estrada' : 'Navio'}</button>)}
        </div>
      )}

      {eu != null && meu && G.fase === 'ouro' && !!G.ouro[eu] && (
        <section className="ct-caixa">
          <Seletor rotulo={ck ? 'Aqueduto: eu levo' : 'Do garimpo eu levo'} chaves={RECURSOS} valor={ouro} mudar={setOuro} max={G.banco} total={Math.min(G.ouro[eu], qtd(G.banco))} />
          <button type="button" className="ft-btn" disabled={qtd(ouro) !== Math.min(G.ouro[eu], qtd(G.banco))} onClick={() => { moves.escolherOuro(limpar(ouro)); setOuro({}); }}>Pegar</button>
        </section>
      )}

      {alvoOnca !== null && (
        <section className="ct-caixa"><p>De quem tomar uma carta?</p><div className="ct-botoes">
          {R.vitimas(G, alvoOnca, eu!).map((p) => <button key={p} type="button" className="ft-btn" onClick={() => { moves.moverOnca(alvoOnca, p); setAlvoOnca(null); }}>{nome(p)}</button>)}
        </div></section>
      )}

      {eu != null && meu && G.fase === 'descarte' && !!G.descartar[eu] && (
        <section className="ct-caixa">
          <Seletor rotulo={`Escolha ${G.descartar[eu]} cartas`} chaves={chaves} valor={desc} mudar={setDesc} max={meu.res} total={G.descartar[eu]} />
          <button type="button" className="ft-btn" disabled={qtd(desc) !== G.descartar[eu]} onClick={() => moves.descartar(limpar(desc))}>Descartar</button>
        </section>
      )}

      {eu != null && !minha && G.oferta && G.fase === 'acao' && <Resposta G={G} eu={eu} moves={moves} chaves={chaves} quem={nome(vez)} />}

      {meu && eu != null && (
        <section className="ct-eu" data-assento={eu}>
          <div className="ct-mao" aria-label="Seus recursos">
            {chaves.map((r) => <span key={r} className="ct-recurso" style={{ borderColor: RECURSO_INFO[r].cor }} data-zero={!meu.res[r] || undefined}><Icone r={r} s={28} /><b>{meu.res[r] ?? 0}</b><small>{RECURSO_INFO[r].nome}</small></span>)}
          </div>
          <div className="ct-botoes">
            {G.fase === 'rolar' && minha && <button type="button" className="ft-btn" onClick={() => moves.rolar()}>🎲 Rolar dados</button>}
            {(mar ? (['estrada', 'navio', 'vila', 'cidade'] as const) : (['estrada', 'vila', 'cidade'] as const)).map((t) => (
              <button key={t} type="button" className="ft-btn ft-btn--sec" aria-pressed={modo === t} disabled={!acao || !meu.estoque[t] || !Object.entries(CUSTOS[t]).every(([r, n]) => (meu.res[r] ?? 0) >= n!)} onClick={() => setModo(modo === t ? null : t)} title={`Restam ${meu.estoque[t]}`}>
                {{ estrada: 'Estrada', navio: 'Navio', vila: 'Vila', cidade: 'Cidade' }[t]} <Custo c={CUSTOS[t]} />
              </button>
            ))}
            {mar && <button type="button" className="ft-btn ft-btn--sec" aria-pressed={modo === 'mover'} disabled={!acao || !R.naviosMoveis(G, eu).length} onClick={() => { setModo(modo === 'mover' ? null : 'mover'); setOrigem(null); }}>{origem === null ? 'Mover navio' : 'Escolha o destino'}</button>}
            {!ck && <button type="button" className="ft-btn ft-btn--sec" disabled={!acao || !G.baralho.length} onClick={() => moves.comprarCarta()} title={`Restam ${G.baralho.length}`}>Carta <Custo c={CUSTOS.carta} /></button>}
            <button type="button" className="ft-btn ft-btn--sec" aria-pressed={troca} disabled={!acao} onClick={() => setTroca(!troca)}>Trocar</button>
            <button type="button" className="ft-btn ft-btn--verm" disabled={!(acao || (minha && G.fase === 'encerrar')) || G.gratis > 0 || meu.prog.length > 4} onClick={() => moves.passar()}>Passar a vez</button>
          </div>
          {troca && acao && <Trocas G={G} eu={eu} moves={moves} chaves={chaves} nome={nome} />}
          {meu.dev.length > 0 && (
            <ul className="ct-cartas" aria-label="Suas cartas">
              {meu.dev.map((d, i) => {
                const info = CARTA_INFO[d.c];
                const usavel = podeCarta && d.c !== 'marco' && d.turno < G.turno;
                return (
                  <li key={i}>
                    {arte(d.c) && <img src={arte(d.c)} alt="" />}
                    <strong>{info.nome}</strong><small>{info.texto}</small>
                    {d.c === 'atravessador' && usavel && <div className="ct-botoes">{RECURSOS.map((r) => <button key={r} type="button" className="ct-mini" aria-label={`Juntar ${RECURSO_INFO[r].nome}`} onClick={() => moves.jogarCarta(d.c, { r: r as Recurso })}><Icone r={r} /></button>)}</div>}
                    {d.c === 'fartura' && usavel && <><Seletor rotulo="Pegar 2" chaves={RECURSOS} valor={fartura} mudar={setFartura} max={G.banco} total={2} /><button type="button" className="ft-btn" disabled={qtd(fartura) !== Math.min(2, qtd(G.banco))} onClick={() => { moves.jogarCarta(d.c as Carta, { rs: limpar(fartura) }); setFartura({}); }}>Jogar</button></>}
                    {(d.c === 'vaqueiro' || d.c === 'estradas') && <button type="button" className="ft-btn" disabled={!usavel} onClick={() => moves.jogarCarta(d.c)}>Jogar</button>}
                  </li>
                );
              })}
            </ul>
          )}
          {!jogaveis.length && meu.dev.length > 0 && <p className="ct-mudo">Cartas compradas neste turno só podem ser jogadas depois.</p>}
        </section>
      )}

      {mb.painel}
      {cidades.painel}

      <details className="ct-log">
        <summary>Histórico</summary>
        <ol>{[...G.log].reverse().map((l, i) => <li key={i}>{l.replace(/\{(\d+)\}/g, (_, p: string) => nome(p))}</li>)}</ol>
      </details>
    </Mesa>
  );
}
