import { useState } from 'react';
import { catalogo as games } from '../games/metas';

export interface Noite {
  partidas: number;
  jogados: string[];
  membros: { nome: string; vitorias?: number }[];
}
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const junta = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

/** O texto que vai para o chat da turma. */
export function textoDaNoite({ partidas, jogados, membros }: Noite) {
  const placar = membros.filter((m) => m.vitorias).sort((a, b) => b.vitorias! - a.vitorias!);
  const campeoes = placar.filter((m) => m.vitorias === placar[0].vitorias).map((m) => m.nome);
  const nomes = jogados.map((id) => games.find((x) => x.meta.id === id)?.meta.nome ?? id);
  return [
    'Nossa noite no Mesa & Amigos',
    !campeoes.length ? 'Ninguém somou vitória.' : `${campeoes.length === 1 ? 'Campeão' : 'Empate na frente'}: ${junta(campeoes)}, com ${vezes(placar[0].vitorias!, 'vitória', 'vitórias')}.`,
    `${vezes(partidas, 'partida', 'partidas')}${nomes.length ? `. Jogamos ${junta(nomes)}` : ''}.`,
    ...placar.map((m) => `${m.nome}: ${m.vitorias}`),
  ].join('\n');
}

/** Fechamento da noite, dentro do cartão do placar (não zera nada). */
export function ResumoNoite({ noite }: { noite: Noite }) {
  const [aberto, setAberto] = useState(false);
  const [aviso, setAviso] = useState('');
  const texto = aberto ? textoDaNoite(noite) : '';
  async function mandar() {
    setAviso('');
    try {
      if (typeof navigator.share === 'function') await navigator.share({ text: texto });
      else { await navigator.clipboard.writeText(texto); setAviso('Resumo copiado!'); }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setAviso('Selecione o texto e copie.');
    }
  }
  return (
    <div className="gr-resumo">
      <button type="button" className="ui-btn" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Fechar o resumo' : 'Encerrar a noite'}</button>
      {aberto && (
        <>
          <p>{texto}</p>
          <button type="button" className="ui-btn ui-btn--primario" onClick={mandar}>{typeof navigator.share === 'function' ? 'Compartilhar' : 'Copiar'}</button>
          {aviso && <p className="ui-msg" role="status">{aviso}</p>}
        </>
      )}
    </div>
  );
}
