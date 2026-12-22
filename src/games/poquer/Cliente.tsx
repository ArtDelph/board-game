import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { PoquerGame } from '../../../games/poquer/game';
import { PoquerBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export const PoquerClient = Client({ game: PoquerGame, board: comChat(PoquerBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
