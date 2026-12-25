import { useEffect, useState } from 'react';
import { chave, limpo } from '../../games/festa';
import { MAX_TEMAS, PACOTES, TAM_TEMA, TEMAS_STOP } from '../../games/stop/categorias';
import { Ajuda } from '../salaUi';

const CHAVE = 'bg:stop-temas';
const textos = (v: unknown, max: number) => (Array.isArray(v) ? v.map((x) => limpo(x, TAM_TEMA)).filter((x) => chave(x)).slice(0, max) : []);
/** Temas criados e a última escolha, guardados neste aparelho. */
export function lerTemas(): { meus: string[]; marcados: string[] } {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as { meus?: unknown; marcados?: unknown } | null;
    const meus = textos(v?.meus, 60);
    const conhecidos = new Set([...Object.values(TEMAS_STOP).flat(), ...meus]);
    const marcados = textos(v?.marcados, MAX_TEMAS).filter((t) => conhecidos.has(t));
    return { meus, marcados: marcados.length ? marcados : PACOTES.classico.itens };
  } catch { return { meus: [], marcados: PACOTES.classico.itens }; }
}

export function TemasStop({ marcados, setMarcados }: { marcados: string[]; setMarcados: (l: string[]) => void }) {
  const [meus, setMeus] = useState(() => lerTemas().meus);
  const [novo, setNovo] = useState('');
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify({ meus, marcados })); } catch { /* sem espaco: vale so agora */ } }, [meus, marcados]);
  const cheio = marcados.length >= MAX_TEMAS;
  const alternar = (t: string) => { if (marcados.includes(t)) setMarcados(marcados.filter((x) => x !== t)); else if (!cheio) setMarcados([...marcados, t]); };
  const criar = () => {
    const t = limpo(novo, TAM_TEMA);
    if (!chave(t)) return;
    const igual = [...Object.values(TEMAS_STOP).flat(), ...meus].find((x) => chave(x) === chave(t));
    if (!igual) setMeus([...meus, t]);
    if (!marcados.includes(igual ?? t) && !cheio) setMarcados([...marcados, igual ?? t]);
    setNovo('');
  };
  const grupo = (nome: string, itens: string[], meu = false) => (
    <div key={nome} className="ts-grupo" role="group" aria-label={nome}>
      <strong>{nome}</strong>
      <div className="ts-lista">
        {itens.map((t) => (
          <span key={t} className="ts-item">
            <button type="button" className="ts-tema" aria-pressed={marcados.includes(t)} disabled={cheio && !marcados.includes(t)} onClick={() => alternar(t)}>{t}</button>
            {meu && <button type="button" className="ts-x" aria-label={`Apagar o tema ${t}`} onClick={() => { setMeus(meus.filter((x) => x !== t)); setMarcados(marcados.filter((x) => x !== t)); }}>×</button>}
          </span>
        ))}
      </div>
    </div>
  );
  return (
    <fieldset>
      <legend>Temas ({marcados.length} de {MAX_TEMAS}) <Ajuda dica="Toque para marcar ou desmarcar. Os temas que você cria ficam guardados neste aparelho." /></legend>
      <div className="ts-lista" role="group" aria-label="Atalhos">
        {Object.values(PACOTES).map((p) => <button key={p.nome} type="button" className="ts-atalho" onClick={() => setMarcados(p.itens)}>{p.nome}</button>)}
        <button type="button" className="ts-atalho" onClick={() => setMarcados([])}>Desmarcar tudo</button>
      </div>
      <div className="ts-novo">
        <input value={novo} maxLength={TAM_TEMA} aria-label="Criar um tema" placeholder="Criar um tema" autoComplete="off" onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); criar(); } }} />
        <button type="button" className="hp-btn" disabled={!chave(novo)} onClick={criar}>Adicionar</button>
      </div>
      {meus.length > 0 && grupo('Seus temas', meus, true)}
      {Object.entries(TEMAS_STOP).map(([g, l]) => grupo(g, l))}
    </fieldset>
  );
}
