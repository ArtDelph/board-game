import { useState, type ReactNode } from 'react';
import { faceDe, letra, nomeCarta, SIMBOLO } from '../baralho/Carta';
import { CartaMesa, Mini } from '../baralho/CartaMesa';
import { Mao } from '../baralho/Mao';
import { Assento, Eu, Mesa } from '../baralho/Mesa';
import { assento, useRecolheVaza } from '../baralho/voo';
import { MAX_SINAIS, SINAIS, type Sinal, type Sinais } from '../../../games/truco/sinais';
import { Clima, Sinaleira, SinalFeito } from './Clima';
import './truco.css';

type C = { naipe: 'club' | 'diamond' | 'heart' | 'spade'; valor: string };
/** O que o Paulista e o Mineiro têm em comum no estado. */
type Estado = {
  n: number; maos: Record<string, (C | null)[]>; mesa: { p: string; carta: C | null; coberta: boolean }[];
  rodadas: number[]; vez: string; valor: number; pontos: number[]; etapa: string; sinais?: Sinais;
  pedido: { valor: number; por: string } | null; resultado: { time: number; motivo: string } | null;
};
type Props = {
  titulo: string; G: Estado; ordem: string[]; eu?: string; nome: (p: string) => string; time: (p: string) => number;
  status: string; chamando: boolean; minhaVez: boolean; manilha: (c: C) => boolean;
  /** Quadro à esquerda do centro: vira ou manilhas fixas. */
  referencia: ReactNode; ordemCartas: readonly string[];
  jogar: (i: number, coberta: boolean) => void;
  /** Botões de truco, resposta e próxima mão. */
  acoes: ReactNode; fim: boolean;
  /** Valor pedido -> o que se grita. */
  gritos: Record<number, string>; sinalizar: (s: Sinal) => void;
};

export const cod = (c: C) => `${c.naipe}_${c.valor}`;

/** Manilhas fixas, da mais forte para a mais fraca. */
export const Fixas = ({ cartas }: { cartas: readonly C[] }) => (
  <div className="tr-ref"><div className="tr-fixas">{cartas.map((c) => <Mini key={cod(c)} face={faceDe(cod(c))} marca="ouro" />)}</div><span>Manilhas fixas</span></div>
);
export const Vira = ({ c, manilha }: { c: C; manilha: string }) => (
  <div className="tr-ref"><CartaMesa key={cod(c)} face={faceDe(cod(c))} vira titulo={`Vira: ${nomeCarta(faceDe(cod(c)))}`} /><span>Manilha: <b>{letra(manilha)}</b></span></div>
);

/** Mesa dos dois trucos. As regras ficam em games/; aqui só se lê o estado. */
export function MesaTruco({ titulo, G, ordem, eu, nome, time, status, chamando, minhaVez, manilha, referencia, ordemCartas, jogar, acoes, fim, gritos, sinalizar }: Props) {
  const [sel, setSel] = useState<string | null>(null);
  const [sinalizando, setSinalizando] = useState(false);
  const mao = (eu ? G.maos[eu] ?? [] : []).flatMap((c, i) => (c ? [{ c, i, id: cod(c) }] : []));
  const escolhida = mao.find((x) => x.id === sel);
  const meuTime = eu !== undefined ? time(eu) : -1;
  const duplas = G.n === 4;
  const nTimes = duplas ? 2 : G.n;
  const idJogada = (j: Estado['mesa'][number]) => (j.carta && !j.coberta ? cod(j.carta) : `coberta-${j.p}`);
  const fechada = G.mesa.length === G.n && G.etapa === 'jogo';
  const levou = fechada && G.rodadas[G.rodadas.length - 1] >= 0 ? G.vez : null;
  useRecolheVaza(G.mesa.map(idJogada), levou);

  const nomeTime = (t: number) => (t === meuTime ? (duplas ? 'Nós' : 'Você') : duplas && meuTime >= 0 ? 'Eles' : ordem.filter((p) => time(p) === t).map(nome).join(' e '));
  const mandar = (coberta: boolean) => { if (escolhida) { jogar(escolhida.i, coberta); setSel(null); } };
  const meuIdx = eu ? ordem.indexOf(eu) : 0;
  const outros = ordem.map((_, i) => ordem[(meuIdx + i) % ordem.length]).filter((p) => p !== eu);
  const podeCobrir = G.rodadas.length >= 1;

  const meuSinal = eu ? G.sinais?.[eu] : undefined;
  const resta = MAX_SINAIS - (meuSinal?.n ?? 0);
  const podeSinal = duplas && !!eu && !fim && mao.length > 0 && resta > 0;
  const ultima = G.mesa[G.mesa.length - 1];

  return (
    <>
    <Clima G={G} gritos={gritos} eu={eu} meuTime={meuTime} nome={nome} forte={!!ultima?.carta && !ultima.coberta && manilha(ultima.carta)} />
    <Mesa classe="tr-mesa" titulo={titulo} status={status} minha={chamando}
      info={(
        <div className="tr-placar">
          {Array.from({ length: nTimes }, (_, t) => (
            <span key={t} className="tr-time" data-meu={t === meuTime || undefined} title={ordem.filter((p) => time(p) === t).map(nome).join(' e ')}><span>{nomeTime(t)}</span><b>{G.pontos[t]}</b></span>
          ))}
          <span className="tr-time tr-time--valor">Mão vale <b key={G.valor}>{G.valor}</b></span>
        </div>
      )}
      nAdv={outros.length}
      adv={outros.map((p) => {
        const abertas = (G.maos[p] ?? []).filter((c): c is C => !!c);
        return (
          <Assento key={p} p={p} nome={nome(p)} n={G.maos[p]?.length ?? 0} vez={G.vez === p && G.etapa === 'jogo'} parceiro={duplas && time(p) === meuTime}>
            {G.sinais?.[p] && <SinalFeito key={G.sinais[p].n} {...G.sinais[p]} />}
            {abertas.length > 0 && <span className="tr-abertas">{abertas.map((c) => <Mini key={cod(c)} face={faceDe(cod(c))} marca={manilha(c) ? 'ouro' : undefined} />)}</span>}
          </Assento>
        );
      })}
      centro={(
        <div className="mb-papel tr-centro">
          {referencia}
          <div className="tr-rodada">
            <div className="tr-jogadas">
              {ordem.map((p) => {
                const j = G.mesa.find((x) => x.p === p);
                return (
                  <div key={p} className="tr-jogada">
                    {j ? (
                      <CartaMesa key={idJogada(j)} id={idJogada(j)} de={assento(p)} face={j.coberta || !j.carta ? { verso: true } : faceDe(cod(j.carta))}
                        titulo={j.coberta ? 'Carta coberta' : undefined} marca={levou === p ? 'venceu' : j.carta && !j.coberta && manilha(j.carta) ? 'ouro' : undefined} apagada={!!levou && levou !== p} />
                    ) : <span className="mb-vaga" data-vez={(G.vez === p && G.etapa === 'jogo' && !fechada) || undefined} />}
                    <span>{p === eu ? 'Você' : nome(p)}</span>
                  </div>
                );
              })}
            </div>
            <ol className="tr-rodadas" aria-label="Rodadas da mão">
              {[0, 1, 2].map((i) => {
                const r = G.rodadas[i];
                return <li key={i} data-r={r === undefined ? undefined : r === -1 ? 'e' : r === meuTime ? 'n' : 'a'}>{i + 1}ª{r === undefined ? '' : `: ${r === -1 ? 'empate' : nomeTime(r)}`}</li>;
              })}
            </ol>
          </div>
        </div>
      )}
      mao={eu && (
        <Mao grande itens={mao.map(({ c, id }) => ({ id, face: faceDe(id), marca: manilha(c) ? 'ouro' : undefined, titulo: manilha(c) ? `${nomeCarta(faceDe(id))}, manilha` : undefined }))}
          sel={sel ? [sel] : []} de=".tr-ref" vazia={fim ? 'Mão encerrada.' : 'Você já jogou todas as cartas.'}
          onToque={(id) => { if (id !== sel) setSel(id); else if (minhaVez) mandar(false); else setSel(null); }}
          eu={<Eu p={eu} nome={nome(eu)} vez={minhaVez}>{meuSinal && <SinalFeito key={meuSinal.n} {...meuSinal} meu />}</Eu>}
          dica={minhaVez ? (escolhida ? 'Toque de novo para jogar aberta.' : 'Escolha uma carta.') : `Ordem: ${ordemCartas.map(letra).join(' ')}, manilha por cima`} />
      )}
      base={(
        <>
          {podeSinal && sinalizando && <Sinaleira lista={SINAIS} resta={resta} fazer={(s) => { sinalizar(s); setSinalizando(false); }} />}
          {minhaVez && <button type="button" className="mb-btn mb-btn--jogar" disabled={!escolhida} onClick={() => mandar(false)}>{escolhida ? `Jogar ${letra(escolhida.c.valor)}${SIMBOLO[escolhida.c.naipe]}` : 'Jogar carta'}</button>}
          {minhaVez && podeCobrir && <button type="button" className="mb-btn mb-btn--papel" disabled={!escolhida} title="Carta virada: perde de qualquer carta aberta" onClick={() => mandar(true)}>Coberta</button>}
          {acoes}
          {podeSinal && <button type="button" className="mb-btn mb-btn--papel" aria-expanded={sinalizando} title="Fazer um sinal que só a sua dupla vê" onClick={() => setSinalizando(!sinalizando)}>{sinalizando ? 'Fechar sinais' : 'Sinal'}</button>}
        </>
      )} />
    </>
  );
}
