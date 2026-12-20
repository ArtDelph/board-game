import { useState } from 'react';
import type { EkState, Pend } from '../../../games/exploding-kittens/game';
import { CARTAS, def } from '../../../games/exploding-kittens/cartas';
import { Carta, nomeCarta } from './Carta';

type Moves = Record<string, (...a: any[]) => void>;
interface Base { G: EkState; eu: string; nome: (p: string) => string; moves: Moves }

const ESPERA: Record<string, string> = {
  defuse: 'está desarmando um Exploding Kitten', inserir: 'está enterrando uma carta (Bury)', implo: 'está recolocando o Imploding Kitten',
  lixo: 'escolhe uma carta para embaralhar no baralho', topo: 'escolhe uma carta para o topo (Potluck)', ordenar: 'está reordenando o topo do baralho',
  arm1: 'arma o Armageddon e esconde as cartas', arm2: 'decide se mantém ou troca a carta (Armageddon)',
  dig: 'está cavando (Dig Deeper)', heck: 'decide a carta de baixo (Raising Heck)', reviver: 'escolhe quem volta ao jogo',
};
export const textoEspera = (x: Pend, nome: (p: string) => string) =>
  `${nome(x.jogador)} ${x.tipo === 'dar' ? `escolhe uma carta para dar a ${nome(x.para ?? '')}` : ESPERA[x.tipo] ?? 'está escolhendo'}…`;

/** Janela de Nope: cartas jogadas, contagem de Nopes e resposta. */
export function JanelaNope({ G, nome, moves }: Base) {
  const j = G.janela!;
  const cancelada = j.nopes % 2 === 1;
  return (
    <section className="ek-painel" data-minha={G.euAguardo || undefined} aria-label="Janela de Nope">
      <h3 className="ek-painel__tit">{nome(j.jogador)} jogou{j.params.alvo ? ` em ${nome(j.params.alvo)}` : ''}</h3>
      <div className="ek-linha">
        {j.ids.map((id) => <Carta key={id} id={id} mini />)}
        <div className="ek-nopes" data-cancelada={cancelada || undefined}>
          <strong>{j.nopes}</strong><small>Nope{j.nopes === 1 ? '' : 's'}</small>
          <span>{cancelada ? 'Cancelada' : 'Valendo'}</span>
        </div>
      </div>
      {G.euAguardo ? (
        <div className="ek-btns">
          <button type="button" className="ek-btn ek-btn--verm" onClick={() => moves.nope()} data-dica={cancelada ? 'Nope no Nope: a carta volta a valer' : 'Cancelar esta carta'}>Nope!</button>
          <button type="button" className="ek-btn ek-btn--sec" onClick={() => moves.passar()} data-dica="Deixar como está">Passar</button>
        </div>
      ) : <p className="ek-espera">Aguardando quem tem Nope…</p>}
    </section>
  );
}

/** Escolhe posicao 0..n no baralho (0 = topo). */
function Posicao({ n, onEscolher }: { n: number; onEscolher: (i: number) => void }) {
  const [v, setV] = useState(1);
  const ok = Number.isInteger(v) && v >= 1 && v <= n + 1;
  return (
    <div className="ek-btns">
      <button type="button" className="ek-btn" onClick={() => onEscolher(0)} data-dica="Será a próxima carta comprada">Topo</button>
      {n >= 1 && <button type="button" className="ek-btn ek-btn--sec" onClick={() => onEscolher(1)} data-dica="Segunda carta do baralho">2ª</button>}
      {n >= 2 && <button type="button" className="ek-btn ek-btn--sec" onClick={() => onEscolher(2)} data-dica="Terceira carta do baralho">3ª</button>}
      <button type="button" className="ek-btn ek-btn--sec" onClick={() => onEscolher(n)} data-dica="Última carta do baralho">Fundo</button>
      <button type="button" className="ek-btn ek-btn--sec" onClick={() => onEscolher(Math.floor(Math.random() * (n + 1)))} data-dica="Posição sorteada (nem você sabe)">Aleatória</button>
      <label className="ek-pos">Posição <input type="number" min={1} max={n + 1} value={v} onChange={(e) => setV(Number(e.target.value))} /> de {n + 1}</label>
      <button type="button" className="ek-btn ek-btn--sec" disabled={!ok} onClick={() => onEscolher(v - 1)} data-dica="Pôr na posição digitada (1 = topo)">Pôr</button>
    </div>
  );
}

/** Reordenar o topo (Alter/Share the Future): setas trocam vizinhos; esquerda = topo. */
function Ordenar({ cartas, onOk }: { cartas: string[]; onOk: (ordem: number[]) => void }) {
  const [ordem, setOrdem] = useState(() => cartas.map((_, i) => i));
  const troca = (a: number, b: number) => setOrdem((o) => { const r = [...o]; [r[a], r[b]] = [r[b], r[a]]; return r; });
  return (
    <>
      <div className="ek-linha ek-ordem">
        {ordem.map((k, i) => (
          <div key={k} className="ek-ordem__item">
            <small>{i === 0 ? 'Topo' : `${i + 1}ª`}</small>
            <Carta id={cartas[k]} mini />
            <div className="ek-ordem__setas">
              <button type="button" className="ek-seta" disabled={i === 0} onClick={() => troca(i, i - 1)} aria-label="Mais para o topo">◀</button>
              <button type="button" className="ek-seta" disabled={i === ordem.length - 1} onClick={() => troca(i, i + 1)} aria-label="Mais para baixo">▶</button>
            </div>
          </div>
        ))}
      </div>
      <div className="ek-btns"><button type="button" className="ek-btn" onClick={() => onOk(ordem)} data-dica="Devolver ao topo nesta ordem">Confirmar ordem</button></div>
    </>
  );
}

/** Pendencia da fila que e minha. */
export function Escolha({ G, eu, nome, moves }: Base) {
  const x = G.fila[0];
  const [opc, setOpc] = useState<string | null>(null);
  const esc = (v: unknown) => moves.escolher(v);
  const mao = G.maos[eu] ?? [];
  const n = G.baralhoN ?? G.baralho.length;
  const t = (s: string) => <h3 className="ek-painel__tit">{s}</h3>;
  let corpo;
  switch (x.tipo) {
    case 'defuse': {
      const o = opc && x.opcoes!.includes(opc) ? opc : x.opcoes!.length === 1 ? x.opcoes![0] : null;
      corpo = <>
        {t('Exploding Kitten! Desarme e esconda-o no baralho')}
        <div className="ek-linha">
          <Carta id={x.carta!} mini />
          {x.opcoes!.map((c) => <Carta key={c} id={c} mini opcao sel={o === c} onClick={() => setOpc(c)} dica={c === 'zombie-kitten' ? 'Usar Zombie Kitten (e reviver um morto)' : c === 'godcat' ? 'Usar Godcat como Defuse (volta ao playmat)' : 'Usar Defuse'} />)}
        </div>
        {o ? <Posicao n={n} onEscolher={(i) => esc(`${o}:${i}`)} /> : <p className="ek-dica">Escolha a carta que vai usar.</p>}
      </>;
      break;
    }
    case 'inserir': case 'implo':
      corpo = <>
        {t(x.tipo === 'implo' ? 'Imploding Kitten: recoloque-o virado para cima' : 'Bury: esconda a carta no baralho')}
        <div className="ek-linha"><Carta id={x.carta ?? '?'} mini /></div>
        <Posicao n={n} onEscolher={esc} />
      </>;
      break;
    case 'dar': case 'lixo': case 'topo':
      corpo = <>
        {t(x.tipo === 'dar' ? `Escolha uma carta para dar a ${nome(x.para ?? '')}` : x.tipo === 'topo' ? 'Potluck: escolha uma carta para o topo do baralho' : 'Escolha uma carta para embaralhar no baralho')}
        <div className="ek-linha">{mao.map((c, i) => <Carta key={`${c}-${i}`} id={c} mini opcao onClick={() => esc(c === '?' ? '?' : c)} dica="Escolher esta" />)}</div>
        <div className="ek-btns"><button type="button" className="ek-btn ek-btn--sec" onClick={() => esc('?')} data-dica="Sortear uma carta da sua mão">Aleatória</button></div>
      </>;
      break;
    case 'ordenar':
      corpo = <>{t('Reordene o topo do baralho')}<Ordenar key={x.cartas!.join()} cartas={x.cartas!} onOk={esc} /></>;
      break;
    case 'dig':
      corpo = <>
        {t('Dig Deeper: ficar com esta ou cavar mais fundo?')}
        <div className="ek-linha"><Carta id={x.carta!} mini /></div>
        <div className="ek-btns">
          <button type="button" className="ek-btn" onClick={() => esc('fica')} data-dica="Ficar com esta carta">Ficar</button>
          <button type="button" className="ek-btn ek-btn--sec" onClick={() => esc('troca')} data-dica="Esta volta ao topo e você compra a próxima">Cavar mais</button>
        </div>
      </>;
      break;
    case 'heck':
      corpo = <>
        {t('Raising Heck: a carta de baixo')}
        <div className="ek-linha"><Carta id={x.carta!} mini /></div>
        <div className="ek-btns">
          <button type="button" className="ek-btn" onClick={() => esc('fica')} data-dica="Ficar com ela">Ficar</button>
          <button type="button" className="ek-btn ek-btn--sec" onClick={() => esc('topo')} data-dica="Pôr no topo do baralho">Pôr no topo</button>
        </div>
      </>;
      break;
    case 'arm1':
      corpo = <>
        {t(`Armageddon: qual carta vai, virada para baixo, para ${nome(x.para ?? '')}?`)}
        <div className="ek-linha"><Carta id="godcat#0" mini /><Carta id="devilcat#0" mini /></div>
        <div className="ek-btns">
          <button type="button" className="ek-btn" onClick={() => esc('godcat#0')} data-dica="Ele recebe o Godcat se mantiver; você fica com o Devilcat">Godcat para ele</button>
          <button type="button" className="ek-btn ek-btn--verm" onClick={() => esc('devilcat#0')} data-dica="Ele explode se mantiver; você fica com o Godcat">Devilcat para ele</button>
        </div>
      </>;
      break;
    case 'arm2':
      corpo = <>
        {t(`Armageddon: ${nome(x.para ?? '')} pôs uma carta virada diante de você. Manter ou trocar com a dele?`)}
        <div className="ek-linha"><Carta id="?" mini /><Carta id="?" mini /></div>
        <div className="ek-btns">
          <button type="button" className="ek-btn" onClick={() => esc('fica')} data-dica="Ficar com a carta à sua frente">Manter</button>
          <button type="button" className="ek-btn ek-btn--sec" onClick={() => esc('troca')} data-dica="Trocar pela carta de quem armou">Trocar</button>
        </div>
      </>;
      break;
    case 'reviver':
      corpo = <>
        {t('Zombie Kitten: quem volta ao jogo?')}
        <div className="ek-btns">{x.opcoes!.filter((p) => !G.vivos[p]).map((p) => <button key={p} type="button" className="ek-btn" onClick={() => esc(p)} data-dica="Reviver este jogador">{nome(p)}</button>)}</div>
      </>;
      break;
    default: corpo = t('Escolha…');
  }
  return <section className="ek-painel" data-minha aria-label="Sua escolha">{corpo}</section>;
}

const NOMEAVEIS = [...new Map(CARTAS.filter((c) => !c.fora).map((c) => [c.id, c.nome])).entries()].sort((a, b) => a[1].localeCompare(b[1]));

const CORINGA = [...new Map(CARTAS.filter((c) => !c.fora && c.tipo === 'acao' && !['barking', 'clairvoyance', 'armageddon'].includes(c.efeito)).map((c) => [c.id, c.nome])).entries()].sort((a, b) => a[1].localeCompare(b[1]));

/** Carta(s) selecionada(s) da mao: alvo, nome da trinca e confirmar. */
export function Jogada({ G, eu, nome, moves, sel, alvoDe, limpar }: Base & { sel: string[]; alvoDe: (id: string) => string | undefined; limpar: () => void }) {
  const [nomeT, setNomeT] = useState('defuse');
  const outros = G.ordem.filter((p) => p !== eu);
  const alvos = (k?: string) => outros.filter((p) => (k === 'morto' ? !G.vivos[p] : G.vivos[p] && (k === 'vivo' || G.maos[p].length > 0)));
  const ehGato = (i: string) => def(i).tipo === 'gato' || def(i).efeito === 'godcat';
  const gatos = sel.length > 1 ? sel.every(ehGato) : sel.length === 1 && def(sel[0]).tipo === 'gato';
  const [como, setComo] = useState('skip');
  const coringa = !gatos && sel.length === 1 && def(sel[0]).efeito === 'godcat';
  const cancelar = <button type="button" className="ek-btn ek-btn--sec" onClick={limpar} data-dica="Desfazer a seleção">Cancelar</button>;
  if (gatos) {
    if (sel.length < 2) return <section className="ek-painel"><h3 className="ek-painel__tit">Gatos: escolha outro igual (par) ou mais dois (trinca)</h3><div className="ek-btns">{cancelar}</div></section>;
    const nomes = new Set(sel.map((i) => (def(i).efeito === 'godcat' ? '*' : def(i).gato)).filter((g) => g !== '*'));
    if (nomes.size > 1) return <section className="ek-painel"><h3 className="ek-painel__tit">Os gatos precisam ser iguais (Feral Cat vale como qualquer um)</h3><div className="ek-btns">{cancelar}</div></section>;
    const ok = alvos('vivoComMao');
    return (
      <section className="ek-painel" data-minha>
        <h3 className="ek-painel__tit">{sel.length === 2 ? 'Par: roube uma carta aleatória de…' : 'Trinca: nomeie uma carta e peça a…'}</h3>
        {sel.length === 3 && (
          <label className="ek-pos">Carta <select value={nomeT} onChange={(e) => setNomeT(e.target.value)}>{NOMEAVEIS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
        )}
        <div className="ek-btns">
          {ok.map((p) => <button key={p} type="button" className="ek-btn" onClick={() => { moves.jogarGatos(sel, p, sel.length === 3 ? nomeT : undefined); limpar(); }} data-dica={`${G.maos[p].length} cartas`}>{nome(p)}</button>)}
          {!ok.length && <span className="ek-espera">Ninguém com cartas na mão.</span>}
          {cancelar}
        </div>
      </section>
    );
  }
  const id = sel[0];
  const k = coringa ? def(como).alvo : alvoDe(id);
  const jogar = (alvo?: string) => { moves.jogar(id, { ...(alvo ? { alvo } : {}), ...(coringa ? { como } : {}) }); limpar(); };
  const ok = k ? alvos(k) : [];
  return (
    <section className="ek-painel" data-minha>
      <h3 className="ek-painel__tit">{nomeCarta(id)}{k ? (k === 'morto' ? ': escolha um jogador morto' : ': escolha o alvo') : ''}</h3>
      {coringa && <label className="ek-pos">Jogar como <select value={como} onChange={(e) => setComo(e.target.value)}>{CORINGA.map(([cid, n]) => <option key={cid} value={cid}>{n}</option>)}</select></label>}
      <div className="ek-btns">
        {k ? ok.map((p) => <button key={p} type="button" className="ek-btn" onClick={() => jogar(p)} data-dica={G.vivos[p] ? `${G.maos[p].length} cartas` : 'Morto'}>{nome(p)}</button>)
          : <button type="button" className="ek-btn" onClick={() => jogar()} data-dica={def(id).textoPt}>Jogar</button>}
        {k && !ok.length && <span className="ek-espera">Nenhum alvo válido.</span>}
        {cancelar}
      </div>
    </section>
  );
}
