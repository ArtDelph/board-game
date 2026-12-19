import { useState, type CSSProperties } from 'react';
import { ACOES, personagemDaAcao, type AcaoId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

const BASE: AcaoId[] = ['renda', 'ajudaExterna', 'golpe', 'taxar', 'assassinar', 'extorquir'];
// Acoes sem personagem: cor neutra (ouro) ou de ataque (golpe).
const COR_NEUTRA: Partial<Record<AcaoId, string>> = { renda: '#e0c068', ajudaExterna: '#e0c068', golpe: '#ef4d5e' };

interface Props {
  moedas: number;
  inquisidor?: boolean;
  alvos: { id: string; nome: string }[];
  onAcao: (acao: AcaoId, alvo?: string) => void;
}

export function Acoes({ moedas, inquisidor, alvos, onAcao }: Props) {
  const ORDEM: AcaoId[] = inquisidor ? [...BASE, 'trocarInq', 'examinar'] : [...BASE, 'trocar'];
  const { Icone } = arte;
  const [escolhendo, setEscolhendo] = useState<AcaoId | null>(null);
  const obrigatorio = moedas >= 10;

  function clicar(a: AcaoId) {
    if (ACOES[a].temAlvo) setEscolhendo(escolhendo === a ? null : a);
    else onAcao(a);
  }

  return (
    <section className="coup-acoes" aria-label="Suas ações">
      <h3 className="coup-titulo">
        Sua vez
        {obrigatorio && <span className="coup-titulo__aviso">Golpe obrigatório (10+ moedas)</span>}
      </h3>
      <div className="coup-acoes__lista" role="group">
        {ORDEM.map((a) => {
          const def = ACOES[a];
          const motivo = obrigatorio && a !== 'golpe' ? 'Golpe obrigatório' : moedas < def.custo ? `Precisa de ${def.custo} moedas` : '';
          const carta = personagemDaAcao(a);
          const cor = carta ? arte.tokens.cartas[carta].botao : (COR_NEUTRA[a] ?? '#e0c068');
          const ativa = escolhendo === a;
          return (
            <button
              key={a}
              type="button"
              className="coup-acao"
              data-acao={a}
              data-bluff={carta ? 'sim' : 'nao'}
              style={{ '--c': cor } as CSSProperties}
              aria-pressed={ativa}
              disabled={!!motivo}
              title={motivo || undefined}
              onClick={() => clicar(a)}
            >
              <span className="coup-acao__icone">
                <Icone id={a} />
              </span>
              <span className="coup-acao__txt">
                <span className="coup-acao__nome">{tema.acoes[a]}</span>
                <span className="coup-acao__sub">{motivo || (carta ? tema.cartas[carta].nome : 'Sem risco')}</span>
              </span>
              {def.custo > 0 && (
                <span className="coup-acao__custo" aria-label={`custa ${def.custo} moedas`}>
                  {def.custo}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {escolhendo && (
        <div className="coup-alvos" role="group" aria-label={`Alvo de ${tema.acoes[escolhendo]}`}>
          <span className="coup-alvos__rotulo">
            <Icone id="alvo" tamanho={18} /> Escolha o alvo
          </span>
          {alvos.map((t) => (
            <button
              key={t.id}
              type="button"
              className="coup-btn coup-btn--alvo"
              onClick={() => {
                onAcao(escolhendo, t.id);
                setEscolhendo(null);
              }}
            >
              {t.nome}
            </button>
          ))}
          <button type="button" className="coup-btn coup-btn--fantasma" onClick={() => setEscolhendo(null)}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  );
}
