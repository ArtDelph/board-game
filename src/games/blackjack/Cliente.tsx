import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { BlackjackGame } from '../../../games/blackjack/game';
import { BlackjackBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export const BlackjackClient = Client({ game: BlackjackGame, board: comChat(BlackjackBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
