// Troca o SocketIO dos jogos por um mestre local (no próprio navegador): nada de servidor.
import { Local } from '../../node_modules/boardgame.io/dist/esm/multiplayer.js';

const NOMES = ['Maria Fernanda', 'João', 'Ana Clara', 'Bartolomeu', 'Luísa', 'Pedro', 'Bia', 'Caetano', 'Duda', 'Enzo', 'Gabi', 'Heitor', 'Íris', 'Joaquim', 'Lara', 'Miguel', 'Nina', 'Otávio'];
const fabrica = Local();

export { Local };
export const SocketIO = () => (opts) => {
  const n = window.__n || opts.numPlayers;
  // Opções de sala escolhidas na página de teste (`npm run testar`).
  const s = window.__setup;
  const game = s === undefined ? opts.game : { ...opts.game, setup: (contexto, d) => opts.game.setup(contexto, d ?? s) };
  const t = fabrica({ ...opts, game, numPlayers: n });
  const ligar = t.connect.bind(t);
  t.connect = () => {
    ligar();
    const dados = Array.from({ length: n }, (_, id) => ({ id, name: NOMES[id], isConnected: true }));
    setTimeout(() => t.notifyClient({ type: 'matchData', args: [t.matchID, dados] }), 100);
  };
  return t;
};
