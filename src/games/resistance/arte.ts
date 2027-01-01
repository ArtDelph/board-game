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
import merlin from '../../../assets/resistance/codex/merlin.webp';
import percival from '../../../assets/resistance/codex/percival.webp';
import leal from '../../../assets/resistance/codex/leal.webp';
import assassino from '../../../assets/resistance/codex/assassino.webp';
import morgana from '../../../assets/resistance/codex/morgana.webp';
import mordred from '../../../assets/resistance/codex/mordred.webp';
import oberon from '../../../assets/resistance/codex/oberon.webp';
import capanga from '../../../assets/resistance/codex/capanga.webp';
import trama from '../../../assets/resistance/codex/trama.webp';
import { MAUS, type Papel } from '../../../games/resistance/cartas';

const AVALON: Partial<Record<Papel, string>> = { merlin, percival, leal, assassino, morgana, mordred, oberon, capanga };

export const ARTE = { trama, verso, sim, nao, lider, sucesso, sabotagem, agente: agente1, espiao: espiao1 };
/** Retrato do papel; agente e espião alternam entre duas versões conforme o assento. */
export const retrato = (papel: Papel, p: string) => AVALON[papel] ?? (MAUS.includes(papel) ? [espiao1, espiao2] : [agente1, agente2])[Number(p) % 2];
