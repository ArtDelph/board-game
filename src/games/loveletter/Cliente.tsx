import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { LoveLetterGame } from '../../../games/loveletter/game';
import { LoveLetterBoard } from './Board';
import { SERVER } from '../coup/Cliente';
import { SOCKET_OPTS } from '../../conexao';

export const LoveLetterClient = Client({ game: LoveLetterGame, board: comChat(LoveLetterBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
