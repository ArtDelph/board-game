import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { CachetaGame } from '../../../games/cacheta/game';
import { CachetaBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export const CachetaClient = Client({ game: CachetaGame, board: comChat(CachetaBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
