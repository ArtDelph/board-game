import { useState } from 'react';
import { conquista, temPremio, validas } from '../../../games/flamecraft/conquistas';

/** O progresso do solo fica neste navegador. */
const CHAVE = 'flamecraft-conquistas';
export function lerConquistas(): string[] {
  try { return validas(JSON.parse(localStorage.getItem(CHAVE) ?? '[]')); } catch { return []; }
}
export function salvarConquistas(ids: string[]): string[] {
  const lista = validas(ids);
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch { /* armazenamento bloqueado: vale só nesta tela */ }
  return lista;
}

/** Fim do solo: desbloqueia 1 (ou 2) das conquistas cumpridas. */
export function Conquistas({ fim, abertas, desbloquear }: { fim: { cumpridas: string[]; pode: number }; abertas: string[]; desbloquear: (id: string) => void }) {
  // O que já estava aberto quando a partida acabou não gasta a escolha.
  const [antes] = useState(abertas);
  const feitas = fim.cumpridas.filter((id) => !antes.includes(id));
  const novas = feitas.filter(temPremio);
  const semPremio = feitas.filter((id) => !temPremio(id));
  const aviso = semPremio.length > 0 && <small>Cumpridas, com prêmio ainda não disponível: {semPremio.map((id) => conquista(id).nome).join(', ')}.</small>;
  const escolhidas = novas.filter((id) => abertas.includes(id)).length;
  if (!novas.length) return <div><p>Nenhuma conquista para desbloquear desta vez.</p>{aviso}</div>;
  if (!fim.pode) return <div><p>Conquistas cumpridas: {novas.map((id) => conquista(id).nome).join(', ')}. Falta fama para desbloquear.</p>{aviso}</div>;
  return (
    <div>
      <p>Desbloqueie até {fim.pode}:</p>
      <div className="bof-botoes">
        {novas.map((id) => (
          <button type="button" key={id} disabled={abertas.includes(id) || escolhidas >= fim.pode} onClick={() => desbloquear(id)}>
            {conquista(id).nome}<small>{abertas.includes(id) ? 'Desbloqueada' : conquista(id).exige}</small>
          </button>
        ))}
      </div>
      {aviso}
    </div>
  );
}
