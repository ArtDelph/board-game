import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import type { EkState } from '../../../games/exploding-kittens/game';
import { def } from '../../../games/exploding-kittens/cartas';
import { meta } from '../../../games/exploding-kittens/meta';
import { Carta, Verso, nomeCarta } from './Carta';
import { Assento, Selos } from './Assento';
import { Escolha, JanelaNope, Jogada, textoEspera } from './Painel';
import { useExplodingKittensSom } from './useExplodingKittensSom';
import './exploding-kittens.css';
import { useEkFx } from './useEkFx';

// So leitura do estado: as regras ficam em games/exploding-kittens/game.ts.
const NAO_JOGAVEL = ['defuse', 'exploding', 'implodingk', 'streaking', 'zombie', 'nope', 'devilcat', 'gato', 'feral'];
function clonavel(G: EkState): string | undefined {
  for (let i = G.descarte.length - 1; i >= 0; i--) {
    const d = def(G.descarte[i]);
    if (d.efeito === 'nope') continue;
    return d.tipo === 'acao' && !NAO_JOGAVEL.includes(d.efeito) && !['clone', 'barking', 'clairvoyance'].includes(d.efeito) ? d.id : undefined;
  }
}

export function ExplodingKittensBoard({ G, ctx, moves, playerID, matchData }: BoardProps<EkState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const nomeLog = (s: string) => s.replace(/(?<!(posição|as) )\b(\d+)\b/g, (m) => (G.ordem.includes(m) ? nome(m) : m));
  const eu = playerID ?? '';
  useExplodingKittensSom(G, ctx, playerID);
  const souJogador = eu in G.vivos;
  const vivo = !!G.vivos[eu];
  const fim = ctx.gameover as { winner?: string } | undefined;
  const livre = !G.janela && G.fila.length === 0 && !fim;
  const minhaVez = souJogador && vivo && G.vez === eu;
  const mao = G.maos[eu] ?? [];
  const x = G.fila[0];
  const mortos = G.ordem.filter((p) => !G.vivos[p]);
  const [sel, setSel] = useState<string[]>([]);
  const fxRef = useEkFx(G, eu);

  const alvoDe = (id: string) => { const d = def(id); if (d.efeito !== 'clone') return d.alvo; const k = clonavel(G); return k ? def(k).alvo : undefined; };
  const jogavel = (id: string) => {
    if (id === '?' || !livre || !souJogador || G.cego[eu]) return false;
    const d = def(id);
    if (d.tipo === 'gato') return minhaVez;
    if (d.efeito === 'armageddon' && !(G.playmat.includes('godcat#0') && G.playmat.includes('devilcat#0'))) return false;
    if (NAO_JOGAVEL.includes(d.efeito)) return false;
    if (!vivo && !(G.mortosGuardam && d.morto)) return false;
    if (!d.qualquer && !minhaVez) return false;
    if (d.efeito === 'godcat') return minhaVez;
    const ef = d.efeito === 'clone' ? (clonavel(G) ? def(clonavel(G)!).efeito : '') : d.efeito;
    if (!ef || (d.efeito === 'clairvoyance' && !G.clarividencia) || (ef === 'attackdead' && !mortos.length)) return false;
    return true;
  };
  const selOk = sel.filter((id) => mao.includes(id) && jogavel(id));
  const clicar = (id: string) => {
    const lg = (s: string) => def(s).tipo === 'gato' || def(s).efeito === 'godcat';
    const gato = lg(id) && (def(id).tipo === 'gato' || selOk.some((s) => def(s).tipo === 'gato'));
    if (selOk.includes(id)) setSel(selOk.filter((s) => s !== id));
    else if (gato) setSel([...selOk.filter(lg), id].slice(-3));
    else if (selOk.length && selOk.every((s) => def(s).id === def(id).id)) setSel([...selOk, id].slice(-3));
    else setSel([id]);
  };

  const status = fim ? (fim.winner === eu ? 'Você venceu!' : `${nome(fim.winner ?? '')} venceu!`)
    : G.janela ? (G.euAguardo ? 'Jogar Nope ou passar?' : `${nome(G.janela.jogador)} jogou ${G.janela.ids.map(nomeCarta).join(' + ')}`)
    : x ? (x.jogador === eu ? 'Sua escolha' : textoEspera(x, nome))
    : souJogador && !vivo ? `Você explodiu${G.mortosGuardam ? ': ainda pode usar cartas de morto' : ''}`
    : minhaVez ? (G.cego[eu] ? 'Você está Blind: compre uma carta' : `Sua vez: jogue cartas ou compre${G.pend > 1 ? ` (${G.pend} turnos)` : ''}`)
    : `Vez de ${nome(G.vez)}`;

  const topoDescarte = G.descarte[G.descarte.length - 1];
  const n = G.baralhoN ?? G.baralho.length;
  const visto = G.vistas[eu];
  const base = { G, eu, nome, moves: moves as Record<string, (...a: any[]) => void> };

  return (
    <div className="ek-mesa" ref={fxRef} data-jogadores={G.ordem.length}>
      <header className="ek-topo">
        <h2>{meta.nome}</h2>
        <p className="ek-status" role="status" aria-live="polite" data-minha={minhaVez || x?.jogador === eu || G.euAguardo || undefined}>{status}</p>
      </header>

      <section className="ek-adv" aria-label="Adversários">
        {G.ordem.filter((p) => p !== eu).map((p) => <Assento key={p} G={G} p={p} nome={nome} />)}
      </section>

      <section className="ek-centro" aria-label="Centro da mesa">
        <div className="ek-pilha" data-pilha="baralho" data-n={n}>
          <Verso />
          <small>Baralho · {n}</small>
          {(G.imploPos ?? []).map((i) => <small key={i} className="ek-aviso">Imploding virado: {i + 1}ª</small>)}
        </div>
        <div className="ek-pilha" data-pilha="descarte" data-n={G.descarte.length}>
          {topoDescarte ? <Carta id={topoDescarte} /> : <div className="ek-face ek-face--vazio">vazio</div>}
          <small>Descarte · {G.descarte.length}</small>
        </div>
        <div className="ek-cartao">
          <span className="ek-cartao__rot">{G.dir === 1 ? '↻ Horário' : '↺ Anti-horário'}</span>
          <strong>{G.vez === eu ? 'Sua vez' : `Vez de ${nome(G.vez)}`}</strong>
          <small>{G.pend} turno{G.pend === 1 ? '' : 's'} restante{G.pend === 1 ? '' : 's'}</small>
          {mortos.length > 0 && <small>Mortos: {mortos.map(nome).join(', ')}</small>}
        </div>
        {G.baralhoId === 'good-vs-evil' && (
          <div className="ek-pilha" data-pilha="playmat" data-n={G.playmat.length}>
            <div className="ek-linha">
              {['godcat#0', 'devilcat#0'].map((c) => G.playmat.includes(c) ? <Carta key={c} id={c} mini /> : <div key={c} className="ek-face ek-face--vazio">{def(c).nome}<br />em jogo</div>)}
            </div>
            <small>Playmat · {G.playmat.length}/2</small>
          </div>
        )}
        {G.coroa && (
          <div className="ek-pilha" data-pilha="torre" data-n={G.torre.length}>
            <Verso rot="Tower of Power" />
            <small>Torre · {G.torre.length} · coroa: {nome(G.coroa)}</small>
          </div>
        )}
        {G.janela && <JanelaNope {...base} />}
        {(visto || G.revelado.length > 0 || G.dicas[eu]) && (
          <section className="ek-painel ek-futuro" aria-label="Topo do baralho">
            {visto && <><h3 className="ek-painel__tit">Topo do baralho (só você vê)</h3><div className="ek-linha">{visto.map((c, i) => <Carta key={i} id={c} mini />)}</div></>}
            {G.revelado.length > 0 && <><h3 className="ek-painel__tit">Revelado a todos</h3><div className="ek-linha">{G.revelado.map((c, i) => <Carta key={i} id={c} mini />)}</div></>}
            {G.dicas[eu] && <p className="ek-painel__txt">{G.dicas[eu]}</p>}
          </section>
        )}
      </section>

      <div className="ek-dir">
      {souJogador && (
        <section className="ek-eu" aria-label="Você" data-vez={minhaVez || undefined} data-morto={!vivo || undefined}>
          <div className="ek-eu__cab">
            <strong>{nome(eu)}</strong>
            <span className="ek-qtd">{mao.length}</span>
            <Selos G={G} p={eu} nome={nome} />
            {(G.mesa[eu] ?? []).map((c) => <Carta key={c} id={c} mini extra={<small className="ek-carta__rot">Na mesa</small>} />)}
          </div>
          <div className="ek-mao" aria-label="Sua mão">
            {mao.length ? mao.map((c, i) => {
              const j = jogavel(c) || (minhaVez && livre && selOk.length > 0 && selOk.every((s) => def(s).id === def(c).id) && def(c).tipo !== 'kitten' && !def(c).fora);
              return <Carta key={`${c}-${i}`} id={c} opcao={j} sel={selOk.includes(c)} marca={G.marcadas.includes(c)}
                onClick={j ? () => clicar(c) : undefined} dica={j ? (def(c).tipo === 'gato' ? 'Selecionar para par/trinca' : 'Selecionar para jogar') : undefined} />;
            }) : <span className="ek-vazio">mão vazia</span>}
          </div>
        </section>
      )}

      <section className="ek-base" aria-label="Histórico e ações">
        <div className="ek-logbox">
          <h3 className="ek-painel__tit">Histórico</h3>
          <ol className="ek-log">{G.log.slice(-30).reverse().map((l, i) => <li key={G.log.length - i} data-novo={i === 0 || undefined}>{nomeLog(l)}</li>)}</ol>
        </div>
        <div className="ek-acoes">
          {x && x.jogador === eu ? <Escolha key={`${x.tipo}-${G.log.length}`} {...base} />
            : selOk.length ? <Jogada {...base} sel={selOk} alvoDe={alvoDe} limpar={() => setSel([])} />
            : minhaVez && livre ? (
              <section className="ek-painel" data-minha>
                <h3 className="ek-painel__tit">Sua vez{G.pend > 1 ? ` · ${G.pend} turnos` : ''}</h3>
                <p className="ek-painel__txt">{G.cego[eu] ? 'Blind: sua mão está escondida até você comprar.' : 'Selecione cartas na mão para jogar, ou compre para encerrar o turno.'}</p>
                <div className="ek-btns">
                  <button type="button" className="ek-btn" onClick={() => moves.comprar()} data-dica="Comprar a carta do topo e encerrar 1 turno">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><rect x="5" y="3" width="12" height="16" rx="2" /><path d="M9 21h10a2 2 0 0 0 2-2V8" /></svg>
                    Comprar
                  </button>
                </div>
              </section>
            ) : <p className="ek-espera">{fim ? '' : G.janela || x ? 'Aguardando…' : `${nome(G.vez)} está jogando…`}</p>}
        </div>
      </section>
      </div>

      {fim && (
        <div className="ek-fim" role="alertdialog" aria-modal="true" aria-labelledby="ek-fim-t">
          <div className="ek-fim__cartao">
            <h2 id="ek-fim-t">{status}</h2>
            <ul>{G.ordem.map((p) => <li key={p} data-vencedor={p === fim.winner || undefined}><span>{nome(p)}</span><span>{G.vivos[p] ? 'Sobreviveu' : 'Explodiu'}</span></li>)}</ul>
            <a className="ek-btn" href={location.pathname}>Voltar ao início</a>
          </div>
        </div>
      )}
    </div>
  );
}
