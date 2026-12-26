import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { BeiraRioGame } from '../../../games/beirario/game';
import { BeiraRioBoard } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

export const BeiraRioClient = Client({ game: BeiraRioGame, board: comChat(BeiraRioBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
