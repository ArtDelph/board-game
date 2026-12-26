import { BARALHO, NOMES, type Cor, type Tipo } from '../../../games/quintal/cartas';
import minhoca from '../../../assets/quintal/minhoca.webp';
import passaro from '../../../assets/quintal/passaro.webp';
import regador from '../../../assets/quintal/regador.webp';
import gato from '../../../assets/quintal/gato.webp';
import gude from '../../../assets/quintal/gude.webp';
import pena from '../../../assets/quintal/pena.webp';
import poteGude from '../../../assets/quintal/pote-gude.webp';
import potePena from '../../../assets/quintal/pote-pena.webp';
import poteMinhoca from '../../../assets/quintal/pote-minhoca.webp';
import potePassaro from '../../../assets/quintal/pote-passaro.webp';
import poteRegador from '../../../assets/quintal/pote-regador.webp';
import vagalume from '../../../assets/quintal/vagalume.webp';

export const PAPEL: Record<Cor, string> = { vermelho: '#f4b8a8', azul: '#bfd6f2', verde: '#c9e2c0', amarelo: '#ffe08a', roxo: '#e0cbea' };

const ARTE: Record<Tipo, string> = {
  minhoca, passaro, regador, gato, gude, pena, 'pote-gude': poteGude, 'pote-pena': potePena, 'pote-minhoca': poteMinhoca, 'pote-passaro': potePassaro, 'pote-regador': poteRegador, vagalume,
};

export function Desenho({ tipo }: { tipo: Tipo }) {
  return <img src={ARTE[tipo]} alt="" draggable={false} />;
}

export function Carta({ id, marcada, par, onClick, rotulo }: { id: number; marcada?: boolean; par?: boolean; onClick?: () => void; rotulo?: string }) {
  const { tipo, cor } = BARALHO[id];
  const nome = `${NOMES[tipo]}, ${cor}`;
  const corpo = <><Desenho tipo={tipo} /><span>{NOMES[tipo]}</span><small>{cor}</small></>;
  return onClick
    ? <button type="button" className="qt-carta" style={{ background: PAPEL[cor] }} data-marcada={marcada || undefined} data-par={par || undefined} aria-pressed={marcada} aria-label={rotulo ? `${rotulo}: ${nome}` : nome} title={nome} onClick={onClick}>{corpo}</button>
    : <span className="qt-carta" style={{ background: PAPEL[cor] }} role="img" aria-label={nome} title={nome}>{corpo}</span>;
}
