// Tabuleiro de cada facção (informação pública).
import { COLUNAS, contar, reserva, type Estado } from '../../../games/root/estado';
import { tramasAbertas } from '../../../games/root/corvos';
import { FACCAO, Icone, arte, lider, nomeCarta, nomeDaPeca, personagem, urlLider, urlPersonagem } from './arte';
import { CartaImg } from './Cartas';

const COLUNA = { recrutar: 'Recrutar', mover: 'Mover', batalhar: 'Batalhar', construir: 'Construir' } as const;
const RELACAO = ['Indiferente', 'Amigável 1', 'Amigável 2', 'Aliado'];

interface Props { G: Estado; pid: string; nome: string; vez: boolean; eu?: boolean; verCarta: (c: number) => void }

export function Painel({ G, pid, nome, vez, eu, verCarta }: Props) {
  const p = G.jogadores[pid];
  const f = p.faccao;
  const info = FACCAO[f];
  const brasao = arte(`faccao-${f}`);
  return (
    <section className="rt-painel" data-assento={pid} data-vez={vez || undefined} style={{ borderTopColor: info.cor }}>
      <header>
        {brasao ? <img src={brasao} alt="" width="34" height="34" /> : <span className="rt-ic" style={{ background: info.cor, width: 30, height: 30 }}>{info.letra}</span>}
        <span><strong>{nome}{eu ? ' (você)' : ''}</strong><small>{info.nome}</small></span>
        <b title="Pontos de vitória">{p.coalizao !== null ? 'Coalizão' : p.dominio !== null ? 'Domínio' : `${p.pontos} PV`}</b>
      </header>
      <p>{p.mao.length} carta(s){f !== 'malandro' && <> · reserva: {reserva(G, f)} guerreiros</>}</p>
      {p.dominio !== null && <p>{nomeCarta(p.dominio)} <button type="button" className="rt-link" onClick={() => verCarta(p.dominio!)}>ver</button></p>}
      {f === 'marquesa' && <p>Serrarias {contar(G, 'serraria')}/6 · Oficinas {contar(G, 'oficina')}/6 · Recrutadores {contar(G, 'recrutador')}/6 · Madeira {contar(G, 'madeira')}/8</p>}
      {f === 'aguias' && <>
        <p>Poleiros {contar(G, 'poleiro')}/7{G.lider && <> · Líder: <strong title={lider(G.lider).efeito}>{lider(G.lider).nome}</strong></>}</p>
        <div className="rt-decreto">
          {G.lider && urlLider(G.lider) && <img src={urlLider(G.lider)} alt={lider(G.lider).efeito} title={lider(G.lider).efeito} />}
          {COLUNAS.map((c) => <div key={c}><em>{COLUNA[c]}</em>{G.decreto[c].map((x, k) => <button type="button" key={k} className="rt-link" onClick={() => x > 0 && verCarta(x)}>{nomeCarta(x)}</button>)}</div>)}
        </div>
      </>}
      {f === 'corvos' && <p>Tramas no mapa {contar(G, 'trama')}/8 · reveladas {tramasAbertas(G)}. Revelar marca 1 PV por trama aberta.</p>}
      {f === 'alianca' && <p>Apoiadores {G.nApoiadores} · Oficiais {G.oficiais} · Simpatia {contar(G, 'simpatia')}/10 · Bases {contar(G, 'base')}/3</p>}
      {f === 'malandro' && G.personagem && <>
        <div className="rt-personagem">
          {urlPersonagem(G.personagem) && <img src={urlPersonagem(G.personagem)} alt="" />}
          <p><strong>{personagem(G.personagem).nome}</strong><br />{personagem(G.personagem).efeito}</p>
        </div>
        <p className="rt-itens">{G.mochila.map((i, k) => <span key={k} data-virado={i.virado || undefined} data-quebrado={i.danificado || undefined} title={`${nomeDaPeca(i.tipo)}${i.virado ? ', virado' : ''}${i.danificado ? ', danificado' : ''}`}><Icone peca={i.tipo} s={24} /></span>)}</p>
        <p>{Object.entries(G.relacoes).map(([x, n]) => `${FACCAO[x as keyof typeof FACCAO].nome}: ${n === 'hostil' ? 'Hostil' : RELACAO[n!]}`).join(' · ')}</p>
      </>}
      {p.itens.length > 0 && <p className="rt-itens">Fabricados: {p.itens.map((i, k) => <Icone key={k} peca={i} s={22} />)}</p>}
      {p.area.length > 0 && <div className="rt-area">{p.area.map((c) => <CartaImg key={c} n={c} onClick={() => verCarta(c)} />)}</div>}
    </section>
  );
}
