import { comChat } from '../chat';
import { API } from '../../grupoApi';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { CoupGame } from '../../../games/coup/game';
import { CoupBoard } from './Board';

export const SERVER = API;

export const CoupClient = Client({
  game: CoupGame,
  board: comChat(CoupBoard),
  multiplayer: SocketIO({ server: SERVER }),
  debug: false,
});
