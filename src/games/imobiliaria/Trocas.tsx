import { useState } from 'react';
import { CASAS, GRUPOS } from '../../../games/imobiliaria/casas';
import { lugaresDe, reais, trocavel, type ImobState, type Troca } from '../../../games/imobiliaria/game';

export const corDaCasa = (i: number) => { const c = CASAS[i]; return c.tipo === 'lugar' ? GRUPOS[c.grupo].cor : c.tipo === 'transporte' ? '#1b2250' : '#8b90ad'; };

const Lista = ({ G, itens, dinheiro }: { G: ImobState; itens: number[]; dinheiro: number }) => (
  <ul className="im-itens">
    {itens.map((i) => <li key={i}><i style={{ background: corDaCasa(i) }} />{CASAS[i].nome}{G.posse[i]?.hip && ' (hipotecado)'}</li>)}
    {dinheiro > 0 && <li><b>{reais(dinheiro)}</b></li>}
    {!itens.length && !dinheiro && <li>nada</li>}
  </ul>
);

export function VerTroca({ G, troca, nome }: { G: ImobState; troca: Troca; nome: (p: string) => string }) {
  return (
    <div className="im-troca">
      <div><strong>{nome(troca.de)} dá</strong><Lista G={G} itens={troca.dou} dinheiro={troca.pago} /></div>
      <div><strong>{nome(troca.para)} dá</strong><Lista G={G} itens={troca.quero} dinheiro={troca.peco} /></div>
    </div>
  );
}

const Escolha = ({ G, p, sel, mudar }: { G: ImobState; p: string; sel: number[]; mudar: (s: number[]) => void }) => {
  const meus = lugaresDe(G, p);
  return (
    <div className="im-chips">
      {meus.map((i) => (
        <button key={i} type="button" aria-pressed={sel.includes(i)} disabled={!trocavel(G, p, i)} title={trocavel(G, p, i) ? undefined : 'Venda as obras desta cor antes de trocar'}
          onClick={() => mudar(sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i])}>
          <i style={{ background: corDaCasa(i) }} />{CASAS[i].nome}
        </button>
      ))}
      {!meus.length && <small>Sem lugares.</small>}
    </div>
  );
};

/** Montagem da proposta, dentro do painel (sem janela por cima da mesa). */
export function MontarTroca({ G, eu, outros, nome, enviar, fechar }: {
  G: ImobState; eu: string; outros: string[]; nome: (p: string) => string;
  enviar: (o: Omit<Troca, 'de'>) => void; fechar: () => void;
}) {
  const [para, setPara] = useState(outros[0]);
  const [dou, setDou] = useState<number[]>([]);
  const [quero, setQuero] = useState<number[]>([]);
  const [pago, setPago] = useState(0);
  const [peco, setPeco] = useState(0);
  const num = (v: string, max: number) => Math.min(max, Math.max(0, Math.floor(Number(v)) || 0));
  return (
    <div className="im-cartao" role="group" aria-label="Montar troca">
      <label className="im-campo">Trocar com
        <select value={para} onChange={(e) => { setPara(e.target.value); setQuero([]); setPeco(0); }}>{outros.map((p) => <option key={p} value={p}>{nome(p)}</option>)}</select>
      </label>
      <strong>Você dá</strong>
      <Escolha G={G} p={eu} sel={dou} mudar={setDou} />
      <label className="im-campo">R$ <input type="number" inputMode="numeric" min={0} max={G.jog[eu].din} step={10} value={pago || ''} placeholder="0" onChange={(e) => { setPago(num(e.target.value, G.jog[eu].din)); setPeco(0); }} /></label>
      <strong>Você recebe</strong>
      <Escolha G={G} p={para} sel={quero} mudar={setQuero} />
      <label className="im-campo">R$ <input type="number" inputMode="numeric" min={0} max={G.jog[para].din} step={10} value={peco || ''} placeholder="0" onChange={(e) => { setPeco(num(e.target.value, G.jog[para].din)); setPago(0); }} /></label>
      <div className="im-acoes">
        <button type="button" className="im-btn" disabled={!dou.length && !quero.length} onClick={() => { enviar({ para, dou, quero, pago, peco }); fechar(); }}>Propor troca</button>
        <button type="button" className="im-btn im-btn--sec" onClick={fechar}>Cancelar</button>
      </div>
    </div>
  );
}
