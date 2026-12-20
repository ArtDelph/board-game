import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { UnstableSoloGame } from '../../../games/unstable-solo/game';
import { UnstableSoloBoard } from './Board';
import { SERVER } from '../coup/Cliente';

// comChat mantém aviso de reconexão e fim de jogo em grupo (chat/voz ficam ociosos com 1 jogador).
export const UnstableSoloClient = Client({ game: UnstableSoloGame, board: comChat(UnstableSoloBoard), multiplayer: SocketIO({ server: SERVER }), debug: false });
