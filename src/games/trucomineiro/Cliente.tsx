import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { TrucoMineiroGame } from '../../../games/trucomineiro/game';
import { TrucoMineiroBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export { TrucoMineiroBoard, TrucoMineiroGame };
export const TrucoMineiroClient = Client({ game: TrucoMineiroGame, board: comChat(TrucoMineiroBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
