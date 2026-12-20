import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { SkullGame } from '../../../games/skull/game';
import { SkullBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const SkullClient = Client({ game: SkullGame, board: comChat(SkullBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
