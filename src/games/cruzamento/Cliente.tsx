import { TelaCarregando } from '../../TelaCarregando';
import { comChat } from '../chat';
import { Client } from 'boardgame.io/react';
import { SocketIO } from 'boardgame.io/multiplayer';
import { CruzamentoGame } from '../../../games/cruzamento/game';
import { CruzamentoBoard } from './Board';
import { API as SERVER } from '../../grupoApi';
import { SOCKET_OPTS } from '../../conexao';

export const CruzamentoClient = Client({ game: CruzamentoGame, board: comChat(CruzamentoBoard), multiplayer: SocketIO({ server: SERVER, socketOpts: SOCKET_OPTS }), debug: false, loading: TelaCarregando });
