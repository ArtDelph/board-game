import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { ExplodingKittensGame } from '../../../games/exploding-kittens/game';
import { ExplodingKittensBoard } from './Board';
import { SERVER } from '../coup/Cliente';

export const ExplodingKittensClient = Client({ game: ExplodingKittensGame, board: comChat(ExplodingKittensBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
