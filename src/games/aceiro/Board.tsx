import { useState } from 'react';
import type { BoardProps } from 'boardgame.io/react';
import { destinos, FOCOS, MAO, PAPEIS, podeBase, podeConter, podeDar, precisa, RITMO, SURTOS, type AceiroState } from '../../../games/aceiro/game';
import { CIDADES, COR, FRENTES, SIMBOLO } from '../../../games/aceiro/mapa';
import { Assentos, Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Mapa, resumoCidade } from './Mapa';
import '../festa/novos.css';
import './aceiro.css';

const cidade = (c: number) => `${SIMBOLO[CIDADES[c][1]]} ${CIDADES[c][0]}`;

export function AceiroBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<AceiroState>) {
  const nome = nomeDe(matchData);
  const fim = G.fim;
  const vez = ctx.currentPlayer;
  const faltam = !!matchData?.some((m) => !m.name);
  const agir = !fim && !faltam && eu === vez;
  const acao = agir && G.fase === 'acoes';
  const [sel, setSel] = useState<number | null>(null);
  useSomAoMudar(`${G.aviso.n}-${!!fim}`, fim ? (fim.vitoria ? 'skVitoria' : 'virar') : 'virar');

  const aqui = G.onde[vez];
  const vizinhas = destinos(G, vez);
  const status = fim ? `${fim.vitoria ? 'O grupo venceu!' : 'O grupo perdeu.'} ${fim.motivo}`
    : faltam ? 'Esperando todos entrarem'
      : G.fase === 'descartar' ? (agir ? `Descarte até ficar com ${MAO} cartas` : `${nome(vez)} está descartando`)
        : agir ? `Sua vez: ${G.acoes} ${G.acoes > 1 ? 'ações' : 'ação'}` : `Vez de ${nome(vez)}`;
  const extra = G.aviso.texto ? `${nome(G.aviso.p)} ${G.aviso.texto}` : undefined;
  const Botao = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => <button type="button" className="ft-btn ft-btn--sec" onClick={onClick}>{children}</button>;

  return (
    <Mesa titulo="Pandemic" status={status} extra={extra}>
      <Assentos ids={ctx.playOrder} nome={nome} eu={eu} vez={fim ? null : vez} marca={(p) => String(G.maos[p].length)} />
      <ul className="ac-painel ic-mao" aria-label="Situação">
        <li>Alastramentos {G.surtos}/{SURTOS}</li>
        <li>Fogo: {RITMO[G.estiagens]} por vez</li>
        <li>Cartas: {G.baralho.length}</li>
        {FRENTES.map((f, i) => <li key={f} style={{ background: COR[i] }}>{SIMBOLO[i]} {f}: {G.contidas[i] ? 'contida ✓' : `${G.reserva[i]}/${FOCOS} livres`}</li>)}
      </ul>
      <Mapa focos={G.focos} bases={G.bases} onde={G.onde} sel={sel} onSel={setSel} />
      {sel != null && (
        <div className="ac-sel" role="status">
          <p>{resumoCidade(sel, G.focos[sel])}</p>
          {acao && vizinhas.includes(sel) && <Botao onClick={() => { moves.andar(sel); setSel(null); }}>Ir para {CIDADES[sel][0]}</Botao>}
        </div>
      )}
      {acao && (
        <section className="ac-acoes" aria-label="Ações">
          <p><strong>Você está em {resumoCidade(aqui, G.focos[aqui])}</strong></p>
          <div className="fs-btns">
            {FRENTES.map((f, i) => G.focos[aqui][i] > 0 && <button key={f} type="button" className="ft-btn" onClick={() => moves.apagar(i)}>Apagar fogo {SIMBOLO[i]} {f}</button>)}
            {FRENTES.map((f, i) => podeConter(G, vez, i) && <button key={f} type="button" className="ft-btn" onClick={() => moves.conter(i)}>Conter {f} ({precisa(G, vez)} cartas)</button>)}
            {podeBase(G, vez) && <button type="button" className="ft-btn" onClick={() => moves.base()}>Abrir base aqui</button>}
          </div>
          <div className="fs-btns" role="group" aria-label="Andar">
            {vizinhas.map((c) => <Botao key={c} onClick={() => moves.andar(c)}>Ir: {cidade(c)}</Botao>)}
          </div>
          <div className="fs-btns" role="group" aria-label="Voar e passar cartas">
            {G.maos[vez].map((c, i) => c !== aqui && !vizinhas.includes(c) && <Botao key={`v${i}`} onClick={() => moves.voar(i)}>Voar: {cidade(c)}</Botao>)}
            {ctx.playOrder.flatMap((q) => [[vez, q], [q, vez]].flatMap(([de, para]) => G.maos[de].map((c, i) => podeDar(G, de, para, i)
              && <Botao key={`${de}-${para}-${i}`} onClick={() => moves.passar(de, para, i)}>{de === vez ? `Dar ${cidade(c)} a ${nome(para)}` : `Pegar ${cidade(c)} de ${nome(de)}`}</Botao>)))}
          </div>
          <button type="button" className="ft-btn" onClick={() => moves.encerrar()}>Encerrar ações</button>
        </section>
      )}
      <ul className="ac-equipe" aria-label="Equipe">
        {ctx.playOrder.map((p) => (
          <li key={p} data-assento={p}>
            <strong>{Number(p) + 1}. {nome(p)}{p === eu ? ' (você)' : ''} · {PAPEIS[G.papeis[p]].nome}</strong>
            <small>{PAPEIS[G.papeis[p]].faz} Está em {CIDADES[G.onde[p]][0]}.</small>
            <div className="ac-mao">
              {G.maos[p].map((c, i) => (agir && G.fase === 'descartar' && p === eu
                ? <button key={i} type="button" className="ac-carta" style={{ background: COR[CIDADES[c][1]] }} onClick={() => moves.descartar(i)}>Descartar {cidade(c)}</button>
                : <span key={i} className="ac-carta" style={{ background: COR[CIDADES[c][1]] }}>{cidade(c)}</span>))}
            </div>
          </li>
        ))}
      </ul>
    </Mesa>
  );
}
