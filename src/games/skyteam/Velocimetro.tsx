import { RODADAS, freioMax, marcaAzul, marcaLaranja, modVento, temVento, type SkyState } from '../../../games/skyteam/game';

/** Somas possíveis dos dois motores: o valor v ocupa a coluna v - 1. */
const VALORES = Array.from({ length: 11 }, (_, i) => i + 2);
/** Marcador na divisa logo depois do valor (abaixo de 2 = antes da primeira casa). */
const divisa = (v: number) => (v < 2 ? { gridColumn: 1, justifySelf: 'start' } : { gridColumn: v - 1, justifySelf: 'end' });

export function Velocimetro({ G }: { G: SkyState }) {
  const azul = marcaAzul(G), laranja = marcaLaranja(G), freio = freioMax(G), pouso = G.rodada === RODADAS;
  // Com vento a soma pode passar das pontas; o destaque fica na primeira ou na última casa.
  const soma = G.velocidade == null || (pouso && G.fase === 'conversa') ? null : Math.max(2, Math.min(12, G.velocidade));
  const zona = (v: number) => (pouso ? (v <= freio ? 'ok' : 'alto') : v <= azul ? '0' : v <= laranja ? '1' : '2');
  const resultado = soma == null ? null : [...G.log].reverse().find((t) => t.startsWith(`Motores ${G.velocidade}:`) || t.startsWith('Pouso:'));

  return (
    <div className="sk-cartao sk-grupo sk-velocimetro">
      <h3>Velocidade <small>soma dos dois motores{temVento(G) && ` ${modVento(G) < 0 ? '−' : '+'} ${Math.abs(modVento(G))} de vento`}</small></h3>
      <div className="sk-escala" aria-hidden="true">
        <i className="sk-pino sk-pino-freio" style={divisa(freio)}>▼</i>
        {VALORES.map((v) => (
          <span key={v} className="sk-marca" data-zona={zona(v)} data-soma={v === soma || undefined} style={{ gridColumn: v - 1 }}>{v}</span>
        ))}
        <i className="sk-pino sk-pino-azul" style={divisa(azul)}>▲</i>
        <i className="sk-pino sk-pino-laranja" style={divisa(laranja)}>▲</i>
      </div>
      {pouso ? (
        <p className="sk-legenda">
          <span data-zona="ok"><b>Pousa</b> soma até {freio}</span>
          <span data-zona="alto"><b>Passa direto</b> acima de {freio}</span>
        </p>
      ) : (
        <p className="sk-legenda">
          <span data-zona="0"><b>Avança 0</b> até {azul}</span>
          <span data-zona="1"><b>Avança 1</b> de {azul + 1} a {laranja}</span>
          <span data-zona="2"><b>Avança 2</b> {laranja < 12 ? `de ${laranja + 1} a 12` : 'impossível'}</span>
        </p>
      )}
      <small><em className="sk-pino-azul">▲</em> sobe com o trem · <em className="sk-pino-laranja">▲</em> sobe com os flapes · <em className="sk-pino-freio">▼</em> freios seguram {freio} no pouso</small>
      {resultado && <strong role="status">{resultado}</strong>}
    </div>
  );
}
