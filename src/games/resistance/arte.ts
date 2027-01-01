// Caminhos da arte num lugar só: trocar aqui quando houver versão pintada.
import agente1 from '../../../assets/resistance/codex/resistencia-1.webp';
import agente2 from '../../../assets/resistance/codex/resistencia-2.webp';
import espiao1 from '../../../assets/resistance/codex/espiao-1.webp';
import espiao2 from '../../../assets/resistance/codex/espiao-2.webp';
import verso from '../../../assets/resistance/codex/verso.webp';
import sim from '../../../assets/resistance/voto-sim.svg';
import nao from '../../../assets/resistance/voto-nao.svg';
import lider from '../../../assets/resistance/lider.svg';
import sucesso from '../../../assets/resistance/codex/missao-sucesso.webp';
import sabotagem from '../../../assets/resistance/codex/missao-sabotagem.webp';
import { MAUS, type Papel } from '../../../games/resistance/cartas';

export const ARTE = { verso, sim, nao, lider, sucesso, sabotagem, agente: agente1, espiao: espiao1 };
/** Retrato do papel; o assento alterna entre as duas versões. */
export const retrato = (papel: Papel, p: string) => (MAUS.includes(papel) ? [espiao1, espiao2] : [agente1, agente2])[Number(p) % 2];
