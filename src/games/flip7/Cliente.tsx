import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { Flip7Game } from '../../../games/flip7/game';
import { Flip7Board } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

export const Flip7Client = Client({ game: Flip7Game, board: comChat(Flip7Board), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
