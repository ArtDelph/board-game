import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { SaboteurGame } from '../../../games/saboteur/game';
import { SaboteurBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const SaboteurClient = Client({ game: SaboteurGame, board: comChat(SaboteurBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
