import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { DamaGame } from '../../../games/dama/game';
import { DamaBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export const DamaClient = Client({ game: DamaGame, board: comChat(DamaBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
