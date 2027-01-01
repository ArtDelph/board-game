import { useEffect, useState, type ReactNode } from 'react';
import { Ampliar } from '../../Ampliar';
import type { BoardProps } from 'boardgame.io/react';
import { BECO, BENS, COMPANHEIROS, TEXTO_MELHORIA, chique, dragao, encanto, loja, melhoria, type Bem as TBem, type Ficha } from '../../../games/flamecraft/dados';
import { alvosTroca, opcoesNpc, pagamento, pedagio, podeAcender, podeVisitar, possui, semVisita, vagasPara, vizinhas, type FcState, type Jogador, type Ref } from '../../../games/flamecraft/game';
import { arte } from '../../../assets/flamecraft';
import { Mesa, nomeDe, useSomAoMudar } from '../festa/Mesa';
import { Bem, CartaLoja, Contador, Custo, Dragao, Encanto, Recompensa, Visitante } from './Pecas';
import { conquista } from '../../../games/flamecraft/conquistas';
import { Presentear } from './Presentear';
import { Conquistas, lerConquistas, salvarConquistas } from './Conquistas';
import './flamecraft.css';

const todas: Ficha[] = [...BENS, 'moeda'];
const temDe = (j: Jogador) => (f: Ficha) => (f === 'moeda' ? j.moedas : j.bens[f]);

export function FlamecraftBoard({ G, ctx, moves, playerID: eu, matchData }: BoardProps<FcState>) {
  const nome = nomeDe(matchData);
  const [mao, setMao] = useState<string | null>(null);
  const [visita, setVisita] = useState<{ casa: number; presentes: Ficha[] } | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [preparo, setPreparo] = useState<{ v?: string; b?: TBem; r?: string; cor?: TBem }>({});
  const [presente, setPresente] = useState<{ para: string; premio: 'fama' | 'moeda'; ficha: Ficha }[]>([]);
  const [devolve, setDevolve] = useState<string[]>([]);
  const [encNpc, setEncNpc] = useState<string | null>(null);
  const [pedra, setPedra] = useState<Record<string, Ficha | ''>>({});
  const [abertas, setAbertas] = useState(lerConquistas);
  useSomAoMudar(G.log.length + G.turnos * 100, G.fim ? 'skVitoria' : 'virar');
  const t = G.turno;
  const passo = `${G.turnos}|${t.passo}|${G.pend.length}|${G.pend[G.pend.length - 1]?.t}`;
  useEffect(() => { setMao(null); setVisita(null); setAberto(null); setDevolve([]); setEncNpc(null); setPresente([]); setPedra({}); }, [passo]);

  const ids = ctx.playOrder;
  const sozinho = ids.length === 1;
  const meu = eu == null ? undefined : G.jog[eu];
  const vez = ctx.currentPlayer;
  const completa = !matchData?.some((m) => !m.name);
  const minha = !!meu && eu === vez && !G.fim && completa;
  const emPreparo = !!meu && (meu.escolha.length > 0 || meu.bemInicial || meu.reservaInicial);
  const pd = G.pend[G.pend.length - 1];
  const livre = minha && !pd && !emPreparo;
  const outros = ids.filter((p) => p !== eu);
  const alvos = sozinho ? ['banco'] : outros;
  const nomeAlvo = (p: string) => (p === 'banco' ? 'reserva' : nome(p));
  const casaAtual = t.casa === null ? null : G.vila[t.casa];
  const lojaAtual = casaAtual && !casaAtual.oculta ? loja(casaAtual.id) : null;
  const res = (...a: unknown[]) => moves.resolver(...a);
  const texto = (s: string) => s.replace(/\{(\d+)\}/g, (_, p) => nome(p));

  const status = G.fim
    ? `${G.fim.vencedores.map(nome).join(' e ')} ${G.fim.vencedores.length > 1 ? 'vencem' : 'vence'}${G.fim.titulo ? ` como ${G.fim.titulo}` : ''}!`
    : `${eu === vez ? 'Sua vez' : `Vez de ${nome(vez)}`}${G.restam !== null ? ' · última rodada' : ''}`;

  // ---------- Lojas ----------
  const visitar = (casa: number) => {
    const quem = pedagio(G, eu!, casa).length;
    if (!quem) { moves.visitar(casa, []); return; }
    const reserva = todas.flatMap((f) => Array<Ficha>(temDe(meu!)(f)).fill(f));
    setVisita({ casa, presentes: reserva.slice(0, quem) });
  };
  const colocando = pd?.t === 'colocar' ? pd : null;
  const podeColocarAqui = (casa: number, vaga: number) => {
    if (!minha || !mao || !meu!.mao.includes(mao)) return null;
    const normal = !pd && t.passo === 'colher' && !t.colocou && !t.acendeu && !t.usouHab && casa === t.casa;
    if (!colocando && !normal) return null;
    return vagasPara(G, mao, colocando?.livre, colocando?.casa).some(([c, v]) => c === casa && v === vaga) ? () => { moves.colocar(mao, casa, vaga); setMao(null); } : null;
  };
  const acaoDragao = (casa: number, vaga: number, pilha: number) => {
    if (!minha) return null;
    const ref: Ref = { casa, vaga, pilha };
    const id = G.vila[casa]!.vagas[vaga][pilha];
    if (pd?.t === 'trocar') return alvosTroca(G, pd.ref).some((a) => a.casa === casa && a.vaga === vaga && a.pilha === pilha) ? { rotulo: 'Trocar', fazer: () => res(casa, vaga, pilha) } : null;
    if (pd?.t === 'hidras') return pd.ids.includes(id) ? { rotulo: 'Acender', fazer: () => res(id) } : null;
    if (emPreparo || !podeAcender(G, eu!, ref)) return null;
    return { rotulo: 'Acender', fazer: () => moves.acender(ref, false), outra: t.pocus ? () => moves.acender(ref, true) : undefined };
  };
  const fichasEm = (casa: number) => (
    <>
      {ids.filter((p) => G.jog[p].ficha === casa).map((p) => <i key={p} data-assento={p} title={nome(p)}>{nome(p)[0]}</i>)}
      {BENS.filter((b) => G.npc[b] === casa).map((b) => <i key={b} title="Guardião visitante"><Bem f={b} /></i>)}
    </>
  );
  const cartaDaCasa = (i: number) => {
    const c = G.vila[i];
    if (!c) return <div key={i} className="bof-terreno" aria-label={`Terreno vazio ${i + 1}`} />;
    return (
      <CartaLoja key={i} casa={c} n={i} atual={t.casa === i} fichas={fichasEm(i)}
        alvo={livre && t.passo === 'visitar' && podeVisitar(G, eu!, i)}
        onVisitar={livre && t.passo === 'visitar' && podeVisitar(G, eu!, i) ? () => visitar(i) : undefined}
        acaoDragao={(v, k) => acaoDragao(i, v, k)} acaoVaga={(v) => podeColocarAqui(i, v)} />
    );
  };

  // ---------- Poder das lojas ----------
  const usar = (a?: unknown) => { moves.habilidade(a); setAberto(null); };
  const habilidade = (): ReactNode => {
    if (!livre || t.passo !== 'colher' || !lojaAtual?.hab || t.usouHab > (t.habExtra ? 1 : 0)) return null;
    const j = meu!;
    if (lojaAtual.hab === 'balanca') {
      const custo = pagamento(j, ['cristal', 'cristal']);
      if (!custo) return <p>A troca custa 2 Cristais.</p>;
      return <Contador rotulo="Pagar 2 Cristais e trocar" opc={[...BENS, 'moeda']} total={6} ate unico max={(f) => temDe(j)(f) - custo.filter((x) => x === f).length} onOk={(l) => usar(l)} />;
    }
    if (lojaAtual.hab === 'presentes') {
      const linhas = [0, 1, 2].map((i) => presente[i] ?? { para: alvos[0], premio: 'fama' as const, ficha: (BENS.find((b) => j.bens[b] > 0) ?? 'moeda') as Ficha });
      const muda = (i: number, x: object) => setPresente(linhas.map((l, k) => (k === i ? { ...l, ...x } : l)));
      return (
        <fieldset className="bof-form"><legend>Presentear 3 bens iguais</legend>
          {linhas.map((l, i) => (
            <span key={i}>
              <select aria-label="Ficha" value={l.ficha} onChange={(e) => muda(i, { ficha: e.target.value })}>{todas.map((f) => <option key={f} value={f}>{f}</option>)}</select>
              <select aria-label="Para quem" value={l.para} onChange={(e) => muda(i, { para: e.target.value })}>{alvos.map((p) => <option key={p} value={p}>{nomeAlvo(p)}</option>)}</select>
              <select aria-label="Prêmio" value={l.premio} onChange={(e) => muda(i, { premio: e.target.value })}><option value="fama">♥2</option><option value="moeda">1 moeda</option></select>
            </span>
          ))}
          <button type="button" className="bof-forte" disabled={!possui(j, linhas.map((l) => l.ficha))} onClick={() => usar(linhas)}>Entregar</button>
        </fieldset>
      );
    }
    if (lojaAtual.hab === 'banco') {
      return (
        <div className="bof-botoes">
          <button type="button" disabled={j.fama < 3} onClick={() => usar('sacar')}>Sacar<small>♥3 por 3 moedas</small></button>
          <button type="button" disabled={j.moedas < 2} onClick={() => usar('depositar')}>Depositar<small>2 moedas por ♥5</small></button>
        </div>
      );
    }
    if (lojaAtual.hab === 'beco') {
      const casa = casaAtual!;
      return (
        <div className="bof-botoes">
          {BECO.map((par, i) => <button type="button" key={i} disabled={casa.beco![i] || j.moedas < 2} onClick={() => usar(i)}>{casa.beco![i] ? 'Ocupado' : 'Deixar 2 moedas'}<small><Recompensa premio={par[0]} /> + <Recompensa premio={par[1]} /></small></button>)}
          {casa.beco!.some(Boolean) && <button type="button" onClick={() => usar('recolher')}>Recolher as moedas</button>}
        </div>
      );
    }
    return <button type="button" className="bof-forte" onClick={() => (lojaAtual.hab === 'bazar' ? setAberto('bazar') : usar())}>Usar a loja<small>{lojaAtual.texto}</small></button>;
  };

  // ---------- Visitantes ----------
  const argDe = (id: string, mandar: (arg: unknown) => void): ReactNode => {
    const m = chique(id).meta, j = meu!;
    if (m.k === 'distintos') return <Contador rotulo="Pagar" opc={todas} total={6} ate unico max={temDe(j)} onOk={mandar} />;
    if (m.k === 'devolve') {
      const outras = j.visitantes.filter((x) => x !== id);
      return <button type="button" disabled={!outras.length} onClick={() => mandar(outras)}>Devolver os outros {outras.length}</button>;
    }
    if (m.k === 'estouro') {
      return (
        <div className="bof-botoes">
          {G.fileira.map((e) => {
            const x = encanto(e);
            const vezes = x.tabela ? [4, 3, 2, 1] : [1];
            const k = vezes.find((n) => pagamento(j, Array<TBem[]>(n).fill(x.custo).flat(), x.semMoeda));
            return <button type="button" key={e} disabled={!k} onClick={() => mandar({ enc: e, vezes: k, pag: pagamento(j, Array<TBem[]>(k!).fill(x.custo).flat(), x.semMoeda) })}>{x.nome}<small><Custo custo={x.custo} /></small></button>;
          })}
        </div>
      );
    }
    return <button type="button" onClick={() => mandar(undefined)}>Confirmar</button>;
  };

  // ---------- Companheiro ----------
  const companheiro = (): ReactNode => {
    const comp = meu?.comp;
    if (!minha || !comp || comp.usado || emPreparo) return null;
    const c = COMPANHEIROS[comp.id];
    const malu = comp.id === 'manny' && pd?.t === 'colocar' && pd.carne && !pd.manny;
    if (pd && !malu) return null;
    const pode = { brad: t.passo === 'escolher', daniel: t.passo === 'encantar' && !t.parqueFogo && !t.acesos.length && !t.melhorou, erick: t.passo === 'colher' && t.usouHab === 1 && !t.habExtra, manny: !!malu, peter: false, rich: meu!.moedas > 0, sandara: true, chris: true, luke: G.parque.length > 0, nicole: true }[comp.id];
    if (!pode) return null;
    const chamar = (a?: unknown) => { moves.companheiro(a); setAberto(null); };
    if (comp.id === 'rich' && aberto === 'comp') return <Contador rotulo={`${c.nome}: ganhar`} opc={[...BENS]} total={Math.min(18, 2 * meu!.moedas)} onOk={chamar} />;
    if (comp.id === 'sandara' && aberto === 'comp') {
      const feitos = [...new Set(ids.flatMap((p) => G.jog[p].pontuados))].filter((x) => chique(x).quando === 'sol');
      return <div className="bof-fila">{feitos.map((x) => <Visitante key={x} id={x}>{argDe(x, (arg) => chamar({ id: x, arg }))}</Visitante>)}{!feitos.length && <p>Nenhum visitante de sol revelado ainda.</p>}</div>;
    }
    if (comp.id === 'nicole' && aberto === 'comp') return <div className="bof-botoes">{G.vila.map((x, i) => (x && !x.oculta && vizinhas(G, i).some((v) => G.vila[v] && !G.vila[v]!.oculta) ? <button type="button" key={i} onClick={() => chamar(i)}>Ao redor de {loja(x.id).nome}</button> : null))}</div>;
    return <button type="button" title={c.texto} onClick={() => (['rich', 'sandara', 'nicole'].includes(comp.id) ? setAberto('comp') : chamar())}>Chamar {c.nome}<small>{c.texto}</small></button>;
  };

  // ---------- Pendências ----------
  const pendencia = (): ReactNode => {
    if (!minha || !pd) return null;
    const pular = <button type="button" onClick={() => moves.pular()}>Pular</button>;
    switch (pd.t) {
      case 'bens':
        return pd.regra === 'iguais'
          ? <><p>{pd.motivo}: escolha o bem (ganha 2).</p><div className="bof-botoes">{pd.opc.map((b) => <button type="button" key={b} onClick={() => res(b)}><Bem f={b} n={2} /></button>)}</div></>
          : <><p>{pd.motivo}: ganhe {pd.n}{pd.regra === 'distintos' ? ' bens diferentes' : ' bem'}.</p><Contador key={passo + G.log.length} rotulo="Pegar" opc={pd.opc} total={pd.n} unico={pd.regra === 'distintos'} onOk={res} /></>;
      case 'dragao':
        return <><p>Pegue {pd.n} dragão(ões){pd.soParque ? ' do parque' : ''}{G.opc.parques && !t.parqueAceso ? '. No Parque das Artes, você pode acender um em vez de levar' : ''}.</p>{!pd.soParque && <button type="button" className="bof-forte" disabled={!G.n?.baralho} onClick={() => res(-1)}>Comprar do baralho</button>}</>;
      case 'colocar': return <p>{mao ? 'Agora escolha o espaço marcado na vila.' : 'Escolha um dragão da sua mão para colocar.'}{pd.livre ? ' Os ícones do espaço não importam.' : ''}</p>;
      case 'trocar': return <p>Escolha na vila o dragão que vai trocar de lugar.</p>;
      case 'presente':
        return <><p>Presenteie 1 ficha e ganhe ♥2.</p><div className="bof-botoes">{alvos.flatMap((p) => todas.filter((f) => temDe(meu!)(f) > 0).map((f) => <button type="button" key={p + f} onClick={() => res(p, f)}><Bem f={f} /> para {nomeAlvo(p)}</button>))}</div></>;
      case 'acender':
        return <><p>Acender também {('casa' in pd.ref) ? dragao(G.vila[pd.ref.casa]!.vagas[pd.ref.vaga][pd.ref.pilha]).nome : 'o dragão recebido'}?</p><div className="bof-botoes"><button type="button" className="bof-forte" onClick={() => res()}>Acender</button>{t.pocus && <button type="button" onClick={() => res(true)}>Trocar por ♥2</button>}{pular}</div></>;
      case 'denovo': return <div className="bof-botoes"><button type="button" className="bof-forte" disabled={meu!.moedas < 1} onClick={() => res()}>Pagar 1 moeda e acender de novo</button>{pular}</div>;
      case 'dar':
        return (
          <><p>Fique com um e dê o outro{sozinho ? ' (volta ao baralho)' : ''}.</p>
            <div className="bof-fila">{pd.cartas.map((c) => {
              const botoes = <div className="bof-botoes">{alvos.map((p) => <button type="button" key={p} onClick={() => res(c, p)}>Fico; o outro vai para {nomeAlvo(p)}</button>)}</div>;
              return pd.que === 'chique' ? <Visitante key={c} id={c}>{botoes}</Visitante> : <div key={c} className="bof-carta"><Dragao id={c} />{botoes}</div>;
            })}</div></>
        );
      case 'encbens': {
        const lista = [...G.fileira, ...(meu!.reservado ? [meu!.reservado] : [])];
        const escolhido = aberto && lista.includes(aberto) ? aberto : null;
        return (
          <><p>Ganhe 3 bens do custo de um encantamento.</p>
            <div className="bof-botoes">{lista.map((e) => <button type="button" key={e} aria-pressed={escolhido === e} onClick={() => setAberto(e)}>{encanto(e).nome}<small><Custo custo={encanto(e).custo} /></small></button>)}</div>
            {escolhido && (
              <>
                {!meu!.reservado && G.fileira.includes(escolhido) && <label><input type="checkbox" checked={presente.length > 0} onChange={(e) => setPresente(e.target.checked ? [{ para: '', premio: 'fama', ficha: 'moeda' }] : [])} /> Reservar este encantamento</label>}
                <Contador key={escolhido} rotulo="Pegar" opc={[...new Set(encanto(escolhido).custo)]} total={3} onOk={(l) => res(escolhido, l, presente.length > 0)} />
              </>
            )}</>
        );
      }
      case 'parqueAcender':
        return <><p>Acenda até {pd.n} dragão(ões) do parque.</p><div className="bof-fila">{G.parque.map((d, i) => (pd.feitos.includes(d) ? null : <Dragao key={d} id={d} rotulo="Acender" onClick={() => res(i)} />))}</div>{pular}</>;
      case 'pedra': {
        const pode = todas.filter((f) => temDe(meu!)(f) > 0);
        const escolha = pd.cartas.map((id) => pedra[id]).filter((f): f is Ficha => !!f);
        const ficam = pd.cartas.filter((id) => pedra[id]);
        return (
          <><p>Escama de Pedra: pague 1 bem por cada escama que quiser guardar (sem o efeito dela).</p>
            {pd.cartas.map((id) => (
              <label key={id}>{melhoria(id).nome}
                <select value={pedra[id] ?? ''} onChange={(e) => setPedra({ ...pedra, [id]: e.target.value as Ficha })}>
                  <option value="">Não ficar</option>{pode.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </label>
            ))}
            <button type="button" className="bof-forte" disabled={!possui(meu!, escolha)} onClick={() => res(ficam, escolha)}>Confirmar</button></>
        );
      }
      case 'descer': return <><p>Ponha um visitante no fundo do baralho e compre 2.</p><div className="bof-botoes">{meu!.visitantes.map((v) => <button type="button" key={v} onClick={() => res(v)}>{chique(v).nome}</button>)}</div></>;
      case 'poco': return <div className="bof-botoes"><button type="button" className="bof-forte" onClick={() => res()}>Jogar moeda no poço ({pd.n})</button>{pular}</div>;
      case 'hidras': return <><p>Acenda os híbridos marcados na vila.</p>{pular}</>;
      case 'maoAcender': return <><p>Acenda um dragão da sua mão (faltam {pd.n}).</p><div className="bof-fila">{meu!.mao.map((d) => <Dragao key={d} id={d} rotulo="Acender" onClick={() => res(d)} />)}</div>{pular}</>;
      case 'encNpc': {
        const op = opcoesNpc(G);
        const lista = [...new Set(op.map(([e]) => e))];
        return (
          <><p>Lance um encantamento na vila (de graça, sem fama).</p>
            <div className="bof-botoes">{lista.map((e) => <button type="button" key={e} aria-pressed={encNpc === e} onClick={() => setEncNpc(e)}>{encanto(e).nome}</button>)}</div>
            {encNpc && <div className="bof-botoes">{op.filter(([e]) => e === encNpc).map(([, c]) => <button type="button" key={c} className="bof-forte" onClick={() => res(encNpc, c)}>{loja(G.vila[c]!.id).nome}</button>)}</div>}</>
        );
      }
      case 'devolver':
        return <><p>Limite de 6 dragões: devolva {pd.n}.</p><div className="bof-fila">{meu!.mao.map((d) => <Dragao key={d} id={d} marcado={devolve.includes(d)} rotulo={devolve.includes(d) ? 'Vai embora' : 'Devolver'} onClick={() => setDevolve(devolve.includes(d) ? devolve.filter((x) => x !== d) : [...devolve, d].slice(-pd.n))} />)}</div><button type="button" className="bof-forte" disabled={devolve.length !== pd.n} onClick={() => res(devolve)}>Devolver ao fundo</button></>;
      case 'peter': return <><p>Pipo: ir a uma loja nova e jogar outro turno?</p><div className="bof-botoes">{pd.casas.map((c) => <button type="button" key={c} onClick={() => res(c)}>{loja(G.vila[c]!.id).nome}</button>)}{pular}</div></>;
    }
  };

  // ---------- Encantar ----------
  const encantar = (id: string): ReactNode => {
    if (!livre || t.passo !== 'escolher' || !lojaAtual || casaAtual!.encantos.length >= 3) return null;
    const e = encanto(id);
    if (lojaAtual.icone !== 'curinga' && lojaAtual.icone !== e.tipo) return null;
    const vezes = e.tabela ? e.tabela.map((_, i) => i + 1) : [1];
    return (
      <span className="bof-botoes">
        {vezes.map((k) => {
          const pag = pagamento(meu!, Array<TBem[]>(k).fill(e.custo).flat(), e.semMoeda, t.ferro);
          return <button type="button" key={k} className="bof-forte" disabled={!pag} onClick={() => moves.encantar(id, pag, k)}>Encantar{e.tabela ? ` ${k}×` : ''}{pag && <small><Custo custo={pag} /></small>}</button>;
        })}
      </span>
    );
  };

  const assento = (p: string) => {
    const j = G.jog[p];
    return (
      <li key={p} className="bof-assento" data-assento={p} data-vez={p === vez || undefined}>
        <strong>{p === eu ? 'Você' : nome(p)}</strong>
        <span title="Fama">♥ {j.fama}</span>
        {todas.filter((f) => temDe(j)(f) > 0).map((f) => <Bem key={f} f={f} n={temDe(j)(f)} />)}
        <span title="Dragões na mão">{j.nMao ?? j.mao.length} dragões</span>
        <span title="Visitantes escondidos">✦ {j.nVis ?? j.visitantes.length}</span>
        {j.pontuados.length > 0 && <span>Feitos: {j.pontuados.map((x) => chique(x).nome).join(', ')}</span>}
        {j.comp && <span><Ampliar titulo={COMPANHEIROS[j.comp.id].nome} descricao={<p>{COMPANHEIROS[j.comp.id].texto}</p>} miniatura={<u>{COMPANHEIROS[j.comp.id].nome}{j.comp.usado ? ' (usado)' : ''}</u>} /></span>}
        {j.reservado && <span>Reservado: {encanto(j.reservado).nome}</span>}
        {j.melhorias.length > 0 && <span>Escamas: {j.melhorias.length}</span>}
        {sozinho && <span>Sua cor: <Bem f={j.cor} /></span>}
      </li>
    );
  };

  const ruas = [G.vila.slice(0, 6).map((_, i) => i), G.vila.slice(6, 12).map((_, i) => i + 6)];
  const praca = G.vila.slice(12).map((_, i) => i + 12);
  const capa = arte('capa');

  return (
    <Mesa titulo="Brasa & Ofício" status={status} extra={`Baralho: ${G.n?.baralho ?? G.baralho.length} dragões, ${G.n?.enc ?? G.encBaralho.length} encantamentos`}>
      <div className="bof">
        {G.fim && (
          <section className="bof-painel bof-fim">
            {capa && <img src={capa} alt="" />}
            <h3>Fim de jogo</h3>
            {ids.map((p) => <p key={p}>{nome(p)}: <b>♥ {G.fim!.pontos[p]}</b></p>)}
            {G.fim.detalhes.map((d, i) => <small key={i}>{texto(d)}</small>)}
            {meu && G.fim.conquistas && <Conquistas fim={G.fim.conquistas} abertas={abertas} desbloquear={(id) => setAbertas(salvarConquistas([...abertas, id]))} />}
          </section>
        )}
        <ul className="bof-assentos">{outros.map(assento)}</ul>

        <section className="bof-rua" aria-label="Rua de cima">{ruas[0].map(cartaDaCasa)}</section>

        <section className="bof-painel bof-praca" aria-label="Parque">
          <h3>{G.opc.parques ? 'Parque das Artes' : 'Parque'}</h3>
          <div className="bof-fila">
            {G.parque.map((d, i) => {
              let rotulo: string | undefined, fazer: (() => void) | undefined;
              if (minha && pd?.t === 'dragao') { rotulo = 'Levar'; fazer = () => res(i); }
              else if (livre && podeAcender(G, eu!, { parque: i })) { rotulo = 'Acender'; fazer = () => moves.acender({ parque: i }, false); }
              const emFama = livre && t.pocus && podeAcender(G, eu!, { parque: i });
              return (
                <span key={d} className="bof-par">
                  <Dragao id={d} rotulo={rotulo} onClick={fazer} />
                  {emFama && <button type="button" onClick={() => moves.acender({ parque: i }, true)}>♥2</button>}
                  {minha && pd?.t === 'dragao' && G.opc.parques && !t.parqueAceso && <button type="button" onClick={() => res(i, true)}>Só acender</button>}
                </span>
              );
            })}
          </div>
          <h3>Encantamentos</h3>
          <div className="bof-fila">{G.fileira.map((e) => <Encanto key={e} id={e}>{encantar(e)}</Encanto>)}</div>
          {G.opc.ancioes && (
            <>
              <h3>Escamas Anciãs</h3>
              <div className="bof-fila">{G.melhorias.map((id, i) => {
                const m = melhoria(id), pag = meu && pagamento(meu, m.custo);
                return (
                  <div key={id} className="bof-carta">
                    <strong>{m.nome}</strong><Custo custo={m.custo} /><small>{TEXTO_MELHORIA[m.efeito]}</small>
                    {livre && t.passo === 'encantar' && !t.melhorou && (m.efeito === 'presente'
                      ? <Presentear bem={m.custo[0]} tem={temDe(meu!)} alvos={alvos} nomeAlvo={nomeAlvo} onOk={(fichas, para) => moves.melhorar(i, fichas, para)} />
                      : <button type="button" disabled={!pag} onClick={() => moves.melhorar(i, pag)}>Pegar</button>)}
                  </div>
                );
              })}</div>
            </>
          )}
          {praca.length > 0 && <div className="bof-rua">{praca.map(cartaDaCasa)}</div>}
        </section>

        <section className="bof-rua" aria-label="Rua de baixo">{ruas[1].map(cartaDaCasa)}</section>

        {meu && (
          <section className="bof-painel bof-eu" aria-label="Você">
            <ul className="bof-assentos">{assento(eu!)}</ul>
            <div className="bof-fila" aria-label="Sua mão">
              {meu.mao.map((d) => <Dragao key={d} id={d} marcado={mao === d} rotulo={mao === d ? 'Escolhido' : 'Escolher'} onClick={() => setMao(mao === d ? null : d)} />)}
              {meu.reservado && <Encanto id={meu.reservado}>{encantar(meu.reservado)}</Encanto>}
            </div>
            <div className="bof-fila" aria-label="Seus visitantes">
              {meu.visitantes.map((v) => {
                const sol = chique(v).quando === 'sol', bazar = aberto === 'bazar';
                return (
                  <Visitante key={v} id={v}>
                    {livre && (sol || bazar) && (aberto === v || bazar
                      ? argDe(v, (arg) => { if (bazar) usar({ id: v, arg }); else { moves.pontuar(v, arg); setAberto(null); } })
                      : <button type="button" onClick={() => setAberto(v)}>Pontuar</button>)}
                  </Visitante>
                );
              })}
            </div>
          </section>
        )}

        <section className="bof-painel bof-acoes" aria-label="Ações">
          {minha && emPreparo && (
            <>
              {meu!.escolha.length > 0 && <><p>Fique com 1 visitante ilustre.</p><div className="bof-fila">{meu!.escolha.map((v) => <Visitante key={v} id={v}><button type="button" aria-pressed={preparo.v === v} onClick={() => setPreparo({ ...preparo, v })}>Ficar</button></Visitante>)}</div></>}
              {meu!.bemInicial && <><p>Você joga depois: pegue 1 bem.</p><div className="bof-botoes">{BENS.map((b) => <button type="button" key={b} aria-pressed={preparo.b === b} onClick={() => setPreparo({ ...preparo, b })}><Bem f={b} /></button>)}</div></>}
              {meu!.reservaInicial && <><p>Bento: reserve 1 encantamento.</p><div className="bof-botoes">{G.fileira.map((e) => <button type="button" key={e} aria-pressed={preparo.r === e} onClick={() => setPreparo({ ...preparo, r: e })}>{encanto(e).nome}</button>)}</div></>}
              {ids.length === 1 && <><p>Sua cor (se não escolher, fica a sorteada).</p><div className="bof-botoes">{BENS.map((b) => <button type="button" key={b} aria-pressed={(preparo.cor ?? meu!.cor) === b} onClick={() => setPreparo({ ...preparo, cor: b })}><Bem f={b} /></button>)}</div></>}
              {ids.length === 1 && abertas.length > 0 && <p>Conquistas já desbloqueadas entram nesta partida: {abertas.map((id) => conquista(id).nome).join(', ')}.</p>}
              <button type="button" className="bof-forte" disabled={(meu!.escolha.length > 0 && !preparo.v) || (meu!.bemInicial && !preparo.b) || (meu!.reservaInicial && !preparo.r)} onClick={() => moves.preparar(preparo.v, preparo.b, preparo.r, preparo.cor, ids.length === 1 ? abertas : [])}>Pronto</button>
            </>
          )}
          {livre && t.passo === 'visitar' && !visita && <p role="status">{semVisita(G, eu!) ? 'Nenhuma loja aberta para você.' : 'Visite uma loja da vila.'}</p>}
          {visita && (
            <fieldset className="bof-form"><legend>Presente para entrar em {loja(G.vila[visita.casa]!.id).nome}</legend>
              {pedagio(G, eu!, visita.casa).map((q, i) => (
                <label key={q}>{q.startsWith('npc') ? 'Guardião visitante' : nome(q)}
                  <select value={visita.presentes[i]} onChange={(e) => setVisita({ ...visita, presentes: visita.presentes.map((f, k) => (k === i ? e.target.value as Ficha : f)) })}>{todas.filter((f) => temDe(meu!)(f) > 0).map((f) => <option key={f} value={f}>{f}</option>)}</select>
                </label>
              ))}
              <div className="bof-botoes"><button type="button" className="bof-forte" disabled={!possui(meu!, visita.presentes)} onClick={() => { moves.visitar(visita.casa, visita.presentes); setVisita(null); }}>Entrar</button><button type="button" onClick={() => setVisita(null)}>Voltar</button></div>
            </fieldset>
          )}
          {livre && t.passo === 'escolher' && <><p role="status">Colha na loja ou use um encantamento da fileira.</p><button type="button" className="bof-forte" onClick={() => moves.colher()}>Colher em {lojaAtual?.nome}</button></>}
          {livre && t.passo === 'colher' && <p role="status">{t.colocou || t.acendeu || t.usouHab ? 'Siga na ordem: acender 1 dragão, depois a loja.' : 'Pode colocar 1 dragão, acender 1 e usar a loja, nessa ordem.'}</p>}
          {livre && t.passo === 'encantar' && <p role="status">Acenda quantos dragões quiser desta loja.</p>}
          {pendencia()}
          <div className="bof-botoes">
            {habilidade()}
            {companheiro()}
            {(livre && (t.passo === 'colher' || t.passo === 'encantar' || (t.passo === 'visitar' && semVisita(G, eu!)))) && <button type="button" className="bof-forte" onClick={() => moves.encerrar()}>Encerrar turno</button>}
          </div>
          {!minha && !G.fim && <p role="status">{completa ? `Aguardando ${nome(vez)}.` : 'Aguardando todos entrarem.'}</p>}
        </section>

        <section className="bof-painel bof-log" aria-label="Histórico">
          <ol>{G.log.slice(-8).map((l, i) => <li key={`${G.log.length}-${i}`}>{texto(l)}</li>)}</ol>
        </section>
      </div>
    </Mesa>
  );
}
