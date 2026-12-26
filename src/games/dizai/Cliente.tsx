import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { DizAiGame } from '../../../games/dizai/game';
import { DizAiBoard } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

export const DizAiClient = Client({ game: DizAiGame, board: comChat(DizAiBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
