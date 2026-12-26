type Envio = { type: string; args: unknown[] };
type Ouvinte = (e: Envio) => void;
type ComId = { _stateID: number };

/**
 * Entrega dos estados a quem está na sala, no lugar da padrão do boardgame.io.
 * Jogos com `deltaState` (Rabisco) mandam só a diferença, marcada com o número do estado que o AUTOR da jogada tinha.
 * Se ele estava um passo atrás (traço e palpite ao mesmo tempo), o navegador de todos descarta a diferença e a tela congela.
 * Aqui ela sai com o número do estado de que foi de fato calculada; jogada recusada não muda nada e não é enviada.
 */
export class Entrega {
  private salas = new Map<string, Ouvinte[]>();
  publish(canal: string, e: Envio) {
    let envio = e;
    if (e.type === 'patch') {
      const [sala, , antes, depois] = e.args as [string, number, ComId, ComId];
      if (antes._stateID === depois._stateID) return;
      envio = { type: 'patch', args: [sala, antes._stateID, antes, depois] };
    }
    for (const f of this.salas.get(canal) ?? []) f(envio);
  }
  subscribe(canal: string, f: Ouvinte) { this.salas.set(canal, [...(this.salas.get(canal) ?? []), f]); }
  unsubscribeAll(canal: string) { this.salas.delete(canal); }
}
