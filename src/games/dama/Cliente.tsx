import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { DamaGame } from '../../../games/dama/game';
import { DamaBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const DamaClient = Client({ game: DamaGame, board: comChat(DamaBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
