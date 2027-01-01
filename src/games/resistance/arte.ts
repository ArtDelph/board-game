// Caminhos da arte num lugar só: trocar aqui quando houver versão pintada.
import agente1 from '../../../assets/resistance/resistencia-1.svg';
import agente2 from '../../../assets/resistance/resistencia-2.svg';
import espiao1 from '../../../assets/resistance/espiao-1.svg';
import espiao2 from '../../../assets/resistance/espiao-2.svg';
import verso from '../../../assets/resistance/verso.svg';
import sim from '../../../assets/resistance/voto-sim.svg';
import nao from '../../../assets/resistance/voto-nao.svg';
import lider from '../../../assets/resistance/lider.svg';
import sucesso from '../../../assets/resistance/missao-sucesso.svg';
import sabotagem from '../../../assets/resistance/missao-sabotagem.svg';
import { MAUS, type Papel } from '../../../games/resistance/cartas';

export const ARTE = { verso, sim, nao, lider, sucesso, sabotagem, agente: agente1, espiao: espiao1 };
/** Retrato do papel; o assento alterna entre as duas versões. */
export const retrato = (papel: Papel, p: string) => (MAUS.includes(papel) ? [espiao1, espiao2] : [agente1, agente2])[Number(p) % 2];
