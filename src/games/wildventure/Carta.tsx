import type { ReactNode } from 'react';
import { NOME_ESPECIE, textoEfs, textoGatilho, type Carta as Dados } from '../../../games/wildventure/cartas';
import { SIMBOLO } from '../../../games/wildventure/mapa';
import { cartaDe, idDe, type EmJogo } from '../../../games/wildventure/game';
import { arte } from '../../../assets/wildventure';

const TIPO = { habitante: 'Habitante', equip: 'Equipamento', predio: 'Prédio' };

export function texto(c: Dados, encantada?: boolean): ReactNode {
  if (c.tipo === 'habitante') return <>{c.livre && <b>Livre. </b>}{textoEfs(c.ef)}</>;
  if (c.tipo === 'equip') return <><b>{textoGatilho(c.gatilho)}:</b> quem fez leva 1. <b>Relíquia:</b> {textoEfs(c.reliquia)}</>;
  const muda = c.encanto.modo === 'muda';
  return <><b>{textoGatilho(c.gatilho)}:</b> {textoEfs(encantada && muda ? c.encanto.ef : c.ef)}. {!encantada && <span className="wv-encanto"><b>{muda ? 'Encantado vira' : 'Ao encantar'}:</b> {textoEfs(c.encanto.ef)}</span>}</>;
}

export function Carta({ uid, jogo, sel, children }: { uid: string; jogo?: EmJogo; sel?: number; children?: ReactNode }) {
  const c = cartaDe(uid);
  if (!c) return <div className="wv-carta wv-verso" aria-label="Carta virada" />;
  const img = arte(idDe(uid));
  return (
    <article className="wv-carta" data-especie={c.especie} data-sel={sel != null || undefined}>
      <header><strong>{c.nome}</strong><span className="wv-custo" title="Custo em moedas">{c.custo}</span></header>
      {img && <img src={img} alt="" loading="lazy" />}
      <small className="wv-tipo">{TIPO[c.tipo]} · {NOME_ESPECIE[c.especie]}</small>
      <p>{texto(c, !!jogo?.encanto)}</p>
      <footer>
        {jogo ? <span title="Suprimentos">● {jogo.sup}</span> : c.tipo !== 'predio' && <span title="Suprimentos ao entrar">● {c.sup}</span>}
        {jogo?.encanto && <span title="Encantado">{SIMBOLO[jogo.encanto]}</span>}
        {sel != null && <span>✓ {sel + 1}º</span>}
      </footer>
      {children}
    </article>
  );
}
