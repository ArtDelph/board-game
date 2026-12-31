// Decisões fora da sequência normal (G.pendente[0]): uma tela para cada tipo.
import { useState } from 'react';
import type { Resposta } from '../../../games/root/game';
import { CARTA, construcoesETokens, naipeDe, reserva, serve, type Decisao, type Estado, type Lider, type Peca, mapaDe, vizinhas } from '../../../games/root/estado';
import { destinosDaIncursao } from '../../../games/root/game';
import { MARCOS, ondeMarco } from '../../../games/root/marcos';
import { efeitosDe } from '../../../games/root/combate';
import { LIDERES, MALANDROS } from '../../../games/root/cartas';
import { IDS } from '../../../games/root/tabuleiro';
import { FACCAO, nomeCarta, nomeDaPeca, urlLider, urlPersonagem, Icone } from './arte';
import { Copias, Sel, Varios, type Opcao } from './Campos';
import { CartaImg, Funcao } from './Cartas';
import { vale } from './regras';

const EFEITO: Record<string, string> = {
  armeiros: 'Armeiros: ignorar os acertos dos dados (descarta)', armadilheiros: 'Armadilheiros: +1 acerto (descarta)',
  'taticas-brutais': 'Táticas Brutais: +1 acerto (o defensor marca 1 PV)', 'golpe-rapido': 'Golpe Rápido: gastar 1 espada para +1 acerto',
};

export const TITULO: Record<Decisao['tipo'], string> = {
  prepMarco: 'Ponha o marco', prepMarquesa: 'Prepare a Marquesa', prepAguias: 'Prepare as Águias', prepCorvos: 'Prepare os Corvos', prepMalandro: 'Escolha o personagem',
  emboscada: 'Quer emboscar?', contraEmboscada: 'Cancelar a emboscada?', arbitro: 'Chamar o Árbitro?', efeitoBatalha: 'Efeitos de batalha',
  baixas: 'Escolha o que perder', danos: 'Danifique itens', hospital: 'Hospital de Campanha', indignacao: 'Indignação', incursao: 'Incursão',
  apoiadores: 'Descarte apoiadores', descartar: 'Descarte cartas', itensDemais: 'Jogue itens fora', novoLider: 'Novo líder',
};

function Lideres({ usados, valor, onChange }: { usados: Lider[]; valor?: string; onChange: (l: Lider) => void }) {
  return <div className="rt-escolha">{LIDERES.map((l) => (
    <button type="button" key={l.id} aria-pressed={valor === l.id} disabled={usados.includes(l.id)} onClick={() => onChange(l.id)}>
      {urlLider(l.id) && <img src={urlLider(l.id)} alt="" />}<strong>{l.nome}</strong><small>{l.efeito}</small>
    </button>
  ))}</div>;
}

interface Props { G: Estado; d: Decisao; floresta?: number; clareira?: number; responder: (r: Resposta) => void }

export function Decisoes({ G, d, floresta, clareira, responder }: Props) {
  const [r, setR] = useState<Resposta>({});
  const [varios, setVarios] = useState<number[]>([]);
  const p = G.jogadores[d.quem];
  const b = G.batalha;
  const set = (x: Resposta) => setR({ ...r, ...x });
  const enviar = (x: Resposta) => { responder(x); setR({}); setVarios([]); };
  let corpo: React.ReactNode = null;
  let resposta: Resposta = r;
  let passar: string | null = null;

  const cartas = (lista: number[], filtro: (c: number) => boolean) => (
    <>
      <div className="rt-mao">{lista.filter(filtro).map((c) => <CartaImg key={c} n={c} marcada={r.carta === c} onClick={() => set({ carta: c })} />)}</div>
      <Funcao n={r.carta} />
    </>
  );
  const batalha = b && <p><strong style={{ color: FACCAO[b.atacante].cor }}>{FACCAO[b.atacante].nome}</strong> ataca <strong style={{ color: FACCAO[b.defensor].cor }}>{FACCAO[b.defensor].nome}</strong> na clareira {b.clareira}.{!['emboscada', 'rolar'].includes(b.passo) && <> Dados: {b.dadoAtaque} × {b.dadoDefesa}.</>}</p>;

  if (d.tipo === 'prepMarco') {
    const onde = r.clareira ?? clareira;
    resposta = { clareira: onde };
    corpo = <>
      <p><strong>{MARCOS[d.marco].nome}</strong>: {MARCOS[d.marco].efeito} <em>{MARCOS[d.marco].onde}</em></p>
      <Sel rotulo="Clareira (ou toque no mapa)" valor={onde} opcoes={ondeMarco(G, d.marco).map((i) => [i, `Clareira ${i}`])} onChange={(x) => set({ clareira: Number(x) })} />
    </>;
  } else if (d.tipo === 'prepMarquesa') {
    const canto = r.canto ?? clareira;
    resposta = { ...r, canto };
    const perto: Opcao[] = canto && mapaDe(G).cantos.includes(canto) ? [canto, ...vizinhas(G, canto)].map((i) => [i, `Clareira ${i}`]) : [];
    corpo = <>
      <p>A Fortaleza vai num canto; os três prédios, nele ou nas vizinhas.</p>
      <Sel rotulo="Canto" valor={canto} opcoes={mapaDe(G).cantos.map((i) => [i, `Clareira ${i}`])} onChange={(x) => set({ canto: Number(x) })} />
      {(['serraria', 'oficina', 'recrutador'] as const).map((k) => <Sel key={k} rotulo={nomeDaPeca(k)} valor={r[k]} opcoes={perto} onChange={(x) => set({ [k]: Number(x) })} />)}
    </>;
  } else if (d.tipo === 'prepAguias') {
    const temKeep = Object.values(G.clareiras).some((c) => c.fortaleza);
    corpo = <>
      <Lideres usados={G.lideresUsados} valor={r.lider} onChange={(lider) => set({ lider })} />
      {!temKeep && <Sel rotulo="Canto do poleiro" valor={r.canto} opcoes={mapaDe(G).cantos.map((i) => [i, `Clareira ${i}`])} onChange={(x) => set({ canto: Number(x) })} />}
    </>;
  } else if (d.tipo === 'prepCorvos') {
    const onde = (['raposa', 'coelho', 'rato'] as const).map((n, k) => ({ n, v: r.clareiras?.[k] }));
    corpo = <>
      <p>Um guerreiro numa clareira de cada naipe.</p>
      {onde.map(({ n, v }, k) => <Sel key={n} rotulo={`Clareira de ${n}`} valor={v || undefined} opcoes={IDS.filter((i) => naipeDe(G, i) === n).map((i) => [i, `Clareira ${i}`])}
        onChange={(x) => set({ clareiras: onde.map((o, m) => (m === k ? Number(x ?? 0) : o.v ?? 0)) })} />)}
    </>;
  } else if (d.tipo === 'novoLider') {
    corpo = <Lideres usados={G.lideresUsados} valor={r.lider} onChange={(lider) => set({ lider })} />;
  } else if (d.tipo === 'prepMalandro') {
    const f = r.floresta ?? floresta;
    resposta = { ...r, floresta: f };
    corpo = <>
      <div className="rt-escolha">{MALANDROS.map((m) => (
        <button type="button" key={m.id} aria-pressed={r.personagem === m.id} onClick={() => set({ personagem: m.id })}>
          {urlPersonagem(m.id) && <img src={urlPersonagem(m.id)} alt="" />}<strong>{m.nome}</strong><small>{m.efeito}</small>
          <span>{m.itens.map((i, k) => <Icone key={k} peca={i} s={18} />)}</span>
        </button>
      ))}</div>
      <Sel rotulo="Floresta inicial (ou toque no mapa)" valor={f} opcoes={mapaDe(G).florestas.map((x, i) => [i, `Floresta ${i + 1} (${x.join(', ')})`])} onChange={(x) => set({ floresta: x === undefined ? undefined : Number(x) })} />
    </>;
  } else if (d.tipo === 'emboscada' || d.tipo === 'contraEmboscada') {
    passar = d.tipo === 'emboscada' ? 'Não emboscar' : 'Deixar acontecer';
    corpo = <>{batalha}{cartas(p.mao, (c) => CARTA[c]?.tipo === 'emboscada' && !!b && serve(c, naipeDe(G, b.clareira)))}</>;
  } else if (d.tipo === 'hospital') {
    passar = 'Não usar';
    corpo = <><p>Gaste uma carta de {naipeDe(G, d.clareira)} (ou pássaro) para levar {d.n} guerreiro(s) à Fortaleza.</p>{cartas(p.mao, (c) => serve(c, naipeDe(G, d.clareira)))}</>;
  } else if (d.tipo === 'incursao') {
    const onde = destinosDaIncursao(G, d.clareira);
    const n = reserva(G, 'corvos');
    resposta = { clareiras: varios };
    corpo = <><p>Faltam corvos: escolha {n} clareira(s) vizinha(s) da {d.clareira}.</p>
      <Varios rotulo="Clareiras" max={n} valor={varios} onChange={setVarios} opcoes={onde.map((i) => [i, `Clareira ${i}`] as [number, string])} /></>;
  } else if (d.tipo === 'indignacao') {
    corpo = <><p>Entregue à Aliança uma carta do naipe da clareira {d.clareira} (ou pássaro).</p>{cartas(p.mao, (c) => serve(c, naipeDe(G, d.clareira)))}</>;
  } else if (d.tipo === 'arbitro') {
    corpo = <>{batalha}<p>O Árbitro marca 1 PV e as espadas dele reforçam a sua defesa.</p>
      <div className="rt-botoes"><button type="button" onClick={() => enviar({ aceitar: true })}>Chamar o Árbitro</button><button type="button" onClick={() => enviar({ aceitar: false })}>Não chamar</button></div></>;
  } else if (d.tipo === 'efeitoBatalha') {
    const validos = b ? efeitosDe(G, b, d.lado) : [];
    resposta = { usar: varios.map((k) => validos[k]) };
    corpo = <>{batalha}<Copias rotulo="Usar" itens={validos} max={validos.length} valor={varios} onChange={setVarios} mostrar={(id) => EFEITO[id]} /></>;
  } else if (d.tipo === 'baixas') {
    const tem: Peca[] = b ? construcoesETokens(G, b.clareira, p.faccao) : [];
    resposta = { pecas: varios.map((k) => tem[k]) };
    corpo = <>{batalha}<Copias rotulo="Peças removidas" itens={tem} max={Math.min(d.n, tem.length)} valor={varios} onChange={setVarios} mostrar={nomeDaPeca} /></>;
  } else if (d.tipo === 'danos') {
    resposta = { itens: varios, aliados: r.aliados ?? 0 };
    corpo = <>{batalha}<p>{d.n} acerto(s) para absorver.</p>
      <Varios rotulo="Itens danificados" max={d.n} valor={varios} onChange={setVarios} opcoes={G.mochila.flatMap((i, k) => (i.danificado || i.coagido ? [] : [[k, `${nomeDaPeca(i.tipo)}${i.virado ? ' (virado)' : ''}`] as [number, string]]))} />
      {d.comAliados > 0 && <Sel rotulo="Guerreiros aliados perdidos" valor={r.aliados ?? 0} opcoes={Array.from({ length: Math.min(d.n, d.comAliados) + 1 }, (_, i) => [i, String(i)])} onChange={(x) => set({ aliados: Number(x ?? 0) })} />}</>;
  } else if (d.tipo === 'apoiadores' || d.tipo === 'descartar') {
    const lista = d.tipo === 'apoiadores' ? G.apoiadores : p.mao;
    resposta = { cartas: varios.map((k) => lista[k]) };
    corpo = <Copias rotulo="Cartas" itens={lista} max={d.n} valor={varios} onChange={setVarios} mostrar={nomeCarta} />;
  } else if (d.tipo === 'itensDemais') {
    resposta = { itens: varios };
    corpo = <Copias rotulo="Itens a remover" itens={G.mochila} max={d.n} valor={varios} onChange={setVarios} mostrar={(i) => `${nomeDaPeca(i.tipo)}${i.danificado ? ' (quebrado)' : ''}`} />;
  }

  const ok = vale(G, d.quem, { responder: resposta });
  return (
    <section className="rt-decisao" aria-label={TITULO[d.tipo]}>
      <h3>{TITULO[d.tipo]}</h3>
      {corpo}
      {d.tipo !== 'arbitro' && <div className="rt-botoes">
        <button type="button" className="rt-ok" disabled={!ok || (passar !== null && r.carta === undefined)} onClick={() => enviar(resposta)}>Confirmar</button>
        {passar && <button type="button" onClick={() => enviar({})}>{passar}</button>}
      </div>}
    </section>
  );
}
