import { useState, type CSSProperties } from 'react';
import { ACOES, personagemDaAcao, type AcaoId, type CartaId } from '../../../games/coup/content/cartas';
import { arte, tema } from './util';

// Acoes sem personagem: cor neutra (ouro) ou de ataque (golpe).
const COR_NEUTRA: Partial<Record<AcaoId, string>> = { renda: '#e0c068', ajudaExterna: '#e0c068', golpe: '#ef4d5e' };

export interface Placar { id: string; nome: string; moedas: number }

interface Props {
  moedas: number;
  /** Acoes disponiveis nesta partida, na ordem de exibicao (acoesDisponiveis). */
  ordem: AcaoId[];
  alvos: { id: string; nome: string; moedas: number }[];
  /** Minhas cartas ainda ocultas: marca cada acao de personagem como "voce tem" ou "blefe". */
  mao: CartaId[];
  /** Jogadores vivos com moedas (para Redistribuicao). */
  placar: Placar[];
  onAcao: (acao: AcaoId, ...args: string[]) => void;
  /** Reforma: true se a religiao do alvo impede Golpe/Assassinar/Extorquir contra ele. */
  religiaoImpede?: (id: string) => boolean;
}

const EXTRA_SUB: Partial<Record<AcaoId, string>> = { conversao: 'Custa 1 (você) ou 2 (outro)', corrupcao: 'Alega não ter o Duque', subverter: 'Custa 1 moeda' };
const DESC: Record<AcaoId, string> = {
  renda: 'Pegue 1 moeda do Tesouro. Não pode ser bloqueada nem contestada.',
  ajudaExterna: 'Pegue 2 moedas. Duque (ou Burocrata) pode bloquear.',
  golpe: 'Pague 7 moedas: o alvo perde 1 influência. Não pode ser bloqueado.',
  taxar: 'Duque: pegue 3 moedas do Tesouro.',
  assassinar: 'Assassino: pague 3 moedas, o alvo perde 1 influência. A Condessa bloqueia.',
  extorquir: 'Capitão: roube 2 moedas do alvo. Capitão, Embaixador ou Bufão bloqueiam.',
  trocar: 'Embaixador: compre 2 cartas da Corte, fique com as que quiser e devolva 2.',
  trocarInq: 'Inquisidor: compre 1 carta da Corte, troque por uma sua e devolva 1.',
  examinar: 'Inquisidor: veja 1 carta de um adversário; ele escolhe qual mostrar e você decide se ele troca.',
  desordem: 'Bufão: pegue 1 carta da Corte e 1 de um adversário (ele escolhe). Troque uma delas por uma sua e devolva as outras.',
  cooperacao: 'Burocrata: pegue 3 moedas do Tesouro e dê 1 a um adversário.',
  redistribuicao: 'Benfeitor: tire 3 moedas de quem tem mais e dê a quem tem menos.',
  dividendos: 'Burguês: pegue 4 moedas. Quem declarar influenciar ganha 1 moeda sua, se não for contestado.',
  conversao: 'Reforma: pague 1 para mudar sua religião, ou 2 para mudar a de outro. As moedas vão para o Asilo.',
  corrupcao: 'Reforma: diga que NÃO tem o Duque e pegue as moedas do Asilo. Pode ser contestada.',
  subverter: 'Inquisição: pague 1 moeda ao Tesouro e vire o marcador (Inquisidor/Duque).',
};
/** Efeito curto, sempre visivel: no toque, o botao ja executa a acao. */
const EFEITO: Record<AcaoId, string> = {
  renda: '+1 moeda', ajudaExterna: '+2 moedas', golpe: 'Alvo perde 1 carta', taxar: '+3 moedas', assassinar: 'Alvo perde 1 carta',
  extorquir: 'Rouba 2 moedas', trocar: 'Troca com a Corte', trocarInq: 'Troca 1 carta', examinar: 'Vê 1 carta alheia', desordem: 'Mexe nas cartas',
  cooperacao: '+3 e dá 1', redistribuicao: 'Move 3 moedas', dividendos: '+4 moedas', conversao: 'Muda a religião', corrupcao: 'Pega o Asilo', subverter: 'Vira o marcador',
};
const MIN_MOEDAS: Partial<Record<AcaoId, number>> = { conversao: 1, subverter: 1 };
/** No celular a mesa rola: leva a escolha de alvo para a tela. */
const mostrar = (el: HTMLElement | null) => el?.scrollIntoView?.({ block: 'nearest' });
const IMPEDIDAS: AcaoId[] = ['golpe', 'assassinar', 'extorquir'];

export function Acoes({ moedas, ordem: ORDEM, alvos, mao, placar, onAcao, religiaoImpede }: Props) {
  const { Icone } = arte;
  const [escolhendo, setEscolhendo] = useState<AcaoId | null>(null);
  const [doador, setDoador] = useState<string | null>(null);
  const [dica, setDica] = useState<AcaoId | null>(null);
  const obrigatorio = moedas >= 10;

  // Redistribuicao: so pede escolha quando ha empate no mais rico ou no mais pobre.
  const max = Math.max(...placar.map((p) => p.moedas));
  const min = Math.min(...placar.map((p) => p.moedas));
  const doadores = placar.filter((p) => p.moedas === max);
  const receptores = placar.filter((p) => p.moedas === min);
  const iguais = max === min;

  function clicar(a: AcaoId) {
    if (a === 'redistribuicao') {
      if (doadores.length === 1 && receptores.length === 1) onAcao(a);
      else { setEscolhendo(escolhendo === a ? null : a); setDoador(doadores.length === 1 ? doadores[0].id : null); }
    } else if (a === 'conversao') setEscolhendo(escolhendo === a ? null : a);
    else if (ACOES[a].temAlvo) setEscolhendo(escolhendo === a ? null : a);
    else onAcao(a);
  }
  const fechar = () => { setEscolhendo(null); setDoador(null); };

  return (
    <section className="coup-acoes" aria-label="Suas ações">
      {obrigatorio && <h3 className="coup-titulo"><span className="coup-titulo__aviso">Golpe obrigatório (10+ moedas)</span></h3>}
      <div className="coup-acoes__lista" role="group">
        {ORDEM.map((a) => {
          const def = ACOES[a];
          const motivo = obrigatorio && a !== 'golpe' ? 'Golpe obrigatório' : moedas < Math.max(def.custo, MIN_MOEDAS[a] ?? 0) ? `Precisa de ${Math.max(def.custo, MIN_MOEDAS[a] ?? 0)} moedas` : a === 'redistribuicao' && iguais ? 'Todos têm o mesmo número de moedas' : '';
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
              title={motivo || DESC[a]}
              onMouseEnter={() => setDica(a)}
              onFocus={() => setDica(a)}
              onClick={() => { setDica(a); clicar(a); }}
            >
              <span className="coup-acao__icone">
                <Icone id={a} />
              </span>
              <span className="coup-acao__txt">
                <span className="coup-acao__nome">{tema.acoes[a]}</span>
                <span className="coup-acao__efeito">{EFEITO[a]}</span>
                <span className="coup-acao__sub">
                  {motivo || (carta ? tema.cartas[carta].nome : (EXTRA_SUB[a] ?? 'Sem risco'))}
                  {!motivo && carta && <em className="coup-acao__mao" data-tem={mao.includes(carta) ? 'sim' : 'nao'}>{mao.includes(carta) ? 'você tem' : 'blefe'}</em>}
                </span>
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
      {!escolhendo && <p className="coup-acoes__dica" aria-live="polite">{dica && ORDEM.includes(dica) ? DESC[dica] : 'Passe o mouse ou toque numa ação para ver o que ela faz.'}</p>}
      {escolhendo === 'redistribuicao' && (
        <div className="coup-alvos" ref={mostrar} role="group" aria-label="Redistribuição: desempate">
          {!doador ? (
            <>
              <span className="coup-alvos__rotulo">Empate: tirar 3 moedas de quem?</span>
              {doadores.map((t) => <button key={t.id} type="button" className="coup-btn coup-btn--alvo" onClick={() => (receptores.length === 1 ? (onAcao('redistribuicao', t.id, receptores[0].id), fechar()) : setDoador(t.id))}>{t.nome} ({t.moedas})</button>)}
            </>
          ) : (
            <>
              <span className="coup-alvos__rotulo">Empate: dar para quem?</span>
              {receptores.filter((t) => t.id !== doador).map((t) => <button key={t.id} type="button" className="coup-btn coup-btn--alvo" onClick={() => { onAcao('redistribuicao', doador, t.id); fechar(); }}>{t.nome} ({t.moedas})</button>)}
            </>
          )}
          <button type="button" className="coup-btn coup-btn--fantasma" onClick={fechar}>Cancelar</button>
        </div>
      )}
      {escolhendo === 'conversao' && (
        <div className="coup-alvos" ref={mostrar} role="group" aria-label="Conversão">
          <span className="coup-alvos__rotulo">Converter quem?</span>
          <button type="button" className="coup-btn coup-btn--alvo" onClick={() => { onAcao('conversao'); fechar(); }}>Eu mesmo (1 moeda)</button>
          {moedas >= 2 && alvos.map((t) => <button key={t.id} type="button" className="coup-btn coup-btn--alvo" onClick={() => { onAcao('conversao', t.id); fechar(); }}>{t.nome} (2 moedas)</button>)}
          <button type="button" className="coup-btn coup-btn--fantasma" onClick={fechar}>Cancelar</button>
        </div>
      )}
      {escolhendo && escolhendo !== 'redistribuicao' && escolhendo !== 'conversao' && (
        <div className="coup-alvos" ref={mostrar} role="group" aria-label={`Alvo de ${tema.acoes[escolhendo]}`}>
          <span className="coup-alvos__rotulo">
            <Icone id="alvo" tamanho={18} /> Escolha o alvo
          </span>
          {alvos.filter((t) => !(IMPEDIDAS.includes(escolhendo) && religiaoImpede?.(t.id))).map((t) => (
            <button
              key={t.id}
              type="button"
              className="coup-btn coup-btn--alvo"
              onClick={() => {
                onAcao(escolhendo, t.id);
                fechar();
              }}
            >
              {t.nome} <small>{t.moedas === 1 ? '1 moeda' : `${t.moedas} moedas`}</small>
            </button>
          ))}
          <button type="button" className="coup-btn coup-btn--fantasma" onClick={fechar}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  );
}
