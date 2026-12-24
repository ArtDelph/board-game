import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { UnstableSoloGame } from '../../../games/unstable-solo/game';
import { UnstableSoloBoard } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

// comChat mantém aviso de reconexão e fim de jogo em grupo (chat/voz ficam ociosos com 1 jogador).
export const UnstableSoloClient = Client({ game: UnstableSoloGame, board: comChat(UnstableSoloBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
