import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { UnstableGame } from '../../../games/unstable/game';
import { UnstableBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const UnstableClient = Client({ game: UnstableGame, board: comChat(UnstableBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
