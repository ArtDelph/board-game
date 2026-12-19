import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { DixitGame } from '../../../games/dixit/game';
import { DixitBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const DixitClient = Client({ game: DixitGame, board: comChat(DixitBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
