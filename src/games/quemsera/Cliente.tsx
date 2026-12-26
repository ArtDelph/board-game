import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { QuemSeraGame } from '../../../games/quemsera/game';
import { QuemSeraBoard } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

export const QuemSeraClient = Client({ game: QuemSeraGame, board: comChat(QuemSeraBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
