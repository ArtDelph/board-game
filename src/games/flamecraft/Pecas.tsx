import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Glifo, COR, arte } from '../../../assets/flamecraft';
import { HIDRAS, NOME_BEM, PODER, chique, dragao, encanto, loja, type Ficha, type Premio } from '../../../games/flamecraft/dados';
import type { Casa } from '../../../games/flamecraft/game';

export const Bem = ({ f, n }: { f: Ficha; n?: number }) => (
  <span className="bof-bem" title={NOME_BEM[f]} aria-label={n === undefined ? NOME_BEM[f] : `${n} ${NOME_BEM[f]}`}><Glifo tipo={f} />{n !== undefined && <b>{n}</b>}</span>
);
export const Custo = ({ custo }: { custo: Ficha[] }) => <span className="bof-custo">{custo.map((f, i) => <Bem key={i} f={f} />)}</span>;

export function Recompensa({ premio }: { premio: Premio }) {
  return (
    <span className="bof-premio">
      {premio.fama ? <span title="Fama">♥{premio.fama}</span> : null}
      {premio.moedas ? <Bem f="moeda" n={premio.moedas} /> : null}
      {premio.chique ? <span title="Visitante ilustre">✦{premio.chique}</span> : null}
      {premio.dragao ? <span title="Dragão artesão"><Glifo tipo="dragao" />{premio.dragao}</span> : null}
    </span>
  );
}

/** Tocar na peça mostra o que o dragão faz; a ação (se houver) é confirmada ali. */
export function Dragao({ id, onClick, marcado, rotulo }: { id: string; onClick?: () => void; marcado?: boolean; rotulo?: string }) {
  const [vendo, setVendo] = useState(false);
  const d = dragao(id);
  const img = arte(`dragao-${d.hidra ?? d.tipos[0]}`);
  const poder = d.hidra ? HIDRAS[d.hidra].poder : PODER[d.tipos[0]];
  const corpo = (
    <>
      <span className="bof-figura" style={{ background: d.tipos.length > 1 ? `linear-gradient(135deg, ${COR[d.tipos[0]]}55 50%, ${COR[d.tipos[1]]}55 50%)` : `${COR[d.tipos[0]]}33` }}>
        {img ? <img src={img} alt="" loading="lazy" /> : <Glifo tipo="dragao" tam={30} />}
      </span>
      <strong>{d.tipos.map((t) => <Glifo key={t} tipo={t} tam={12} />)} {d.nome}</strong>
      {rotulo && <small>{rotulo}</small>}
    </>
  );
  return (
    <motion.span className="bof-dragao" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} title={`${d.nome} (${d.tipos.map((t) => NOME_BEM[t]).join(' e ')}): ${poder}`}>
      <button type="button" className={onClick ? undefined : 'bof-ver'} onClick={() => setVendo(true)} aria-haspopup="dialog" aria-pressed={marcado} aria-label={`${rotulo ?? 'Ver dragão'}: ${d.nome}`}>{corpo}</button>
      {vendo && createPortal(
        <dialog className="bof-poder" ref={(el) => { if (el && !el.open) el.showModal(); }} onClose={() => setVendo(false)} aria-label={d.nome}>
          {img && <img src={img} alt="" />}
          <h3>{d.nome}</h3>
          <p className="bof-poder-tipos">{d.tipos.map((t) => <span key={t}><Glifo tipo={t} tam={16} /> {NOME_BEM[t]}</span>)}</p>
          <p><b>Ao acender:</b> {poder}</p>
          <div>
            {onClick && <button type="button" className="bof-forte" onClick={() => { setVendo(false); onClick(); }}>{marcado ? 'Desmarcar' : rotulo ?? 'Usar'}</button>}
            <button type="button" onClick={() => setVendo(false)}>Fechar</button>
          </div>
        </dialog>,
        document.body,
      )}
    </motion.span>
  );
}

export function Encanto({ id, children }: { id: string; children?: ReactNode }) {
  const e = encanto(id);
  return (
    <div className="bof-carta bof-encanto" style={{ borderTopColor: COR[e.tipo] }}>
      <strong><Glifo tipo={e.tipo} /> {e.nome}</strong>
      <Custo custo={e.custo} />
      {e.tabela
        ? <small>Pague de 1 a {e.tabela.length} vezes: {e.tabela.map((f) => `♥${f}`).join(' / ')}</small>
        : <Recompensa premio={e.premio} />}
      {e.semMoeda && <small>Sem moedas</small>}
      {children}
    </div>
  );
}

export function Visitante({ id, children }: { id: string; children?: ReactNode }) {
  const c = chique(id);
  const img = arte(`chique-${c.quando}`);
  return (
    <div className="bof-carta bof-chique" data-quando={c.quando}>
      {img && <img src={img} alt="" loading="lazy" />}
      <strong>{c.quando === 'sol' ? '☀' : '☾'} {c.nome}</strong>
      <small>{c.texto}</small>
      {children}
    </div>
  );
}

export interface LojaProps {
  casa: Casa; n: number; alvo?: boolean; atual?: boolean; fichas: ReactNode;
  onVisitar?: () => void;
  /** Ação sobre um dragão da loja (acender, trocar): devolve o rótulo e o clique. */
  acaoDragao?: (vaga: number, pilha: number) => { rotulo: string; fazer: () => void; outra?: () => void } | null;
  /** Ação sobre um espaço (colocar o dragão escolhido). */
  acaoVaga?: (vaga: number) => (() => void) | null;
}
export function CartaLoja({ casa, n, alvo, atual, fichas, onVisitar, acaoDragao, acaoVaga }: LojaProps) {
  if (casa.oculta) return <div className="bof-loja bof-oculta">Loja nova: abre no fim do turno</div>;
  const l = loja(casa.id);
  const img = arte(`loja-${l.icone}`);
  return (
    <div className="bof-loja" data-alvo={alvo || undefined} data-atual={atual || undefined}>
      {img && <img className="bof-fachada" src={img} alt="" loading="lazy" />}
      <header>
        <Glifo tipo={l.icone} tam={20} />
        <strong>{l.nome}</strong>
        <span className="bof-fichas">{fichas}</span>
      </header>
      {casa.encantos.length > 0 && <p className="bof-enc">{casa.encantos.map((e) => <span key={e} title={encanto(e).nome}><Glifo tipo={encanto(e).tipo} tam={12} /> {encanto(e).nome}</span>)}</p>}
      {l.texto && <p className="bof-texto">{l.texto}</p>}
      <div className="bof-vagas">
        {l.vagas.map((v, i) => {
          const colocar = acaoVaga?.(i);
          return (
            <div key={i} className="bof-vaga">
              {casa.vagas[i].map((d, k) => {
                const a = acaoDragao?.(i, k);
                return (
                  <span key={d} className="bof-par">
                    <Dragao id={d} onClick={a?.fazer} rotulo={a?.rotulo} />
                    {a?.outra && <button type="button" onClick={a.outra}>♥2</button>}
                  </span>
                );
              })}
              {!casa.vagas[i].length && (
                <span className="bof-vazia">
                  <span>{v.icones.map((t) => <Glifo key={t} tipo={t} />)}</span>
                  <Recompensa premio={v.premio} />
                </span>
              )}
              {colocar && <button type="button" className="bof-forte" onClick={colocar}>{casa.vagas[i].length ? 'Empilhar' : 'Colocar'}<span className="bof-so-leitor"> no espaço {i + 1} de {l.nome}</span></button>}
            </div>
          );
        })}
      </div>
      {onVisitar && <button type="button" className="bof-forte" onClick={onVisitar}>Visitar<span className="bof-so-leitor"> {l.nome} (casa {n + 1})</span></button>}
    </div>
  );
}

/** Escolhe quantas fichas de cada tipo (soma exata, ou de 1 até `total`). */
export function Contador({ opc, total, ate, unico, max, rotulo, onOk }: { opc: Ficha[]; total: number; ate?: boolean; unico?: boolean; max?: (f: Ficha) => number; rotulo: string; onOk: (l: Ficha[]) => void }) {
  const [q, setQ] = useState<Record<string, number>>({});
  const soma = opc.reduce((s, f) => s + (q[f] ?? 0), 0);
  const teto = (f: Ficha) => Math.min(max?.(f) ?? total, unico && f !== 'moeda' ? 1 : total);
  return (
    <div className="bof-contador">
      {opc.map((f) => (
        <span key={f} className="bof-conta">
          <button type="button" aria-label={`Menos ${NOME_BEM[f]}`} disabled={!q[f]} onClick={() => setQ({ ...q, [f]: q[f] - 1 })}>−</button>
          <Bem f={f} n={q[f] ?? 0} />
          <button type="button" aria-label={`Mais ${NOME_BEM[f]}`} disabled={soma >= total || (q[f] ?? 0) >= teto(f)} onClick={() => setQ({ ...q, [f]: (q[f] ?? 0) + 1 })}>+</button>
        </span>
      ))}
      <button type="button" className="bof-forte" disabled={ate ? !soma : soma !== total} onClick={() => { onOk(opc.flatMap((f) => Array<Ficha>(q[f] ?? 0).fill(f))); setQ({}); }}>{rotulo} ({soma}/{total})</button>
    </div>
  );
}
