import { useEffect, useState, type CSSProperties } from 'react';
import { MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import { MAX_PROPOSTAS, cobranca, ofertaValida, patrimonio, podeObra, posses, type MochilaoState, type Oferta } from '../../../games/mochilao/game';
import { CASAS, DIARIA, NIVEIS, POSTAIS, PREMIO_FESTA, REGIOES, TOTAL, custoObra, diaria, preco, valorVenda } from '../../../games/mochilao/tabuleiro';
import { FOTOS } from './fotos';
import { Dado, Icone } from './Icone';
import { useSomMochilao } from './useSomMochilao';
import './mochilao.css';

export const CORES = ['#d8432a', '#2f74c0', '#2f8f5b', '#f2b632', '#7d4fa8', '#1b2250'];
/** Linha e coluna de cada casa no anel 9x9, em sentido horário a partir do canto de cima. */
const lugar = (i: number): CSSProperties =>
  i <= 8 ? { gridRow: 1, gridColumn: i + 1 } : i <= 16 ? { gridRow: i - 7, gridColumn: 9 } : i <= 24 ? { gridRow: 9, gridColumn: 25 - i } : { gridRow: 33 - i, gridColumn: 1 };
const corCasa = (i: number) => { const c = CASAS[i]; return c.tipo === 'destino' ? REGIOES[c.regiao].cor : c.tipo === 'transporte' ? '#4a5076' : '#f2b632'; };
const ESPECIAL: Record<string, string> = {
  partida: `Cada volta completa rende ${DIARIA}.`, postal: 'Vire um cartão-postal e veja o que acontece.', engarrafado: 'Quem para aqui fica sem a próxima vez.',
  festa: `Quem para aqui recebe ${PREMIO_FESTA}.`, carona: 'Quem para aqui vai para qualquer destino do tabuleiro.',
};

export function MochilaoBoard({ G, ctx, moves, playerID, matchData }: BoardProps<MochilaoState>) {
  const eu = playerID ?? undefined;
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const frase = (t: string) => t.replace(/\{(\d+)\}/g, (_, id) => nome(id));
  const cor = (p: string) => CORES[Number(p) % CORES.length];
  useSomMochilao(G, eu);

  const [foco, setFoco] = useState<number | null>(null);
  const [negocio, setNegocio] = useState<Oferta | null>(null);
  // Separado do valor: com o campo em branco (0) não dá para saber o lado pelo sinal.
  const [pedindo, setPedindo] = useState(false);
  const atual = ctx.currentPlayer;
  useEffect(() => { setNegocio(null); setPedindo(false); }, [atual]);
  const minha = eu === atual && !ctx.gameover && !G.oferta;
  const livre = minha && (G.etapa === 'rolar' || G.etapa === 'livre');
  const aqui = G.casa[atual];
  const alvos = G.etapa === 'escolher' && G.dados ? [G.dados[0], G.dados[1], G.dados[0] + G.dados[1]].map((n) => (aqui + n) % TOTAL) : [];
  const ver = foco ?? (G.etapa === 'comprar' ? aqui : eu ? G.casa[eu] : aqui);
  const casa = CASAS[ver];
  const foto = FOTOS[casa.nome];
  const dono = G.dono[ver];

  const status = ctx.gameover ? (G.vencedores.length > 1 ? `Empate: ${G.vencedores.map(nome).join(' e ')}` : `${nome(G.vencedores[0])} venceu!`)
    : G.oferta ? `${nome(G.oferta.para)} está avaliando uma proposta…`
    : !minha ? `Vez de ${nome(atual)}…`
    : { rolar: 'Sua vez: role os dados', escolher: 'Escolha como usar os dados', comprar: `Comprar ${CASAS[aqui].nome}?`, carona: 'Carona: toque num destino', divida: `Venda bens: faltam ${-G.saldo[atual]}`, livre: 'Invista, negocie ou encerre a vez', fim: '' }[G.etapa];

  const alternar = (lado: 'dou' | 'quero', i: number) => negocio && setNegocio({ ...negocio, [lado]: negocio[lado].includes(i) ? negocio[lado].filter((x) => x !== i) : [...negocio[lado], i] });
  const lista = (l: number[]) => l.map((i) => CASAS[i].nome).join(', ');
  const resumo = (bens: number[], valor: number) => [lista(bens), valor > 0 ? `R$ ${valor}` : ''].filter(Boolean).join(' + ') || 'nada';
  const parceiros = eu ? ctx.playOrder.filter((p) => p !== eu && !G.fora.includes(p)) : [];

  const escolhas = (lado: 'dou' | 'quero', p: string) => {
    const bens = posses(G, p).filter((i) => !G.nivel[i]);
    return (
      <fieldset><legend>{lado === 'dou' ? 'Você dá' : `${nome(p)} dá`}</legend>
        {bens.map((i) => <label key={i}><input type="checkbox" checked={negocio!.dou.includes(i) || negocio!.quero.includes(i)} onChange={() => alternar(lado, i)} /><i style={{ background: corCasa(i) }} />{CASAS[i].nome}</label>)}
        {!bens.length && <small>Nada sem hospedagem.</small>}
      </fieldset>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mo-mesa" layoutScroll>
        <header className="mo-topo">
          <h2>Mochilão</h2>
          <p className="mo-status" role="status" aria-live="polite" data-minha={minha || undefined}>{status}</p>
        </header>

        <section className="mo-jogadores" data-n={ctx.playOrder.length} aria-label="Viajantes">
          {ctx.playOrder.map((p) => (
            <article key={p} data-assento={p} className="mo-assento" data-vez={(p === atual && !ctx.gameover) || undefined} data-fora={G.fora.includes(p) || undefined} style={{ '--cor': cor(p) } as CSSProperties}>
              <header><strong>{p === eu ? 'Você' : nome(p)}</strong></header>
              <b>R$ {G.saldo[p]}</b>
              <small>{G.fora.includes(p) ? 'Voltou para casa' : <>Patrimônio <span>{patrimonio(G, p)}{G.pula[p] ? ' · parado' : ''}</span></>}</small>
            </article>
          ))}
        </section>

        <section className="mo-tabuleiro" aria-label="Tabuleiro">
          {CASAS.map((c, i) => {
            const d = G.dono[i];
            const quem = ctx.playOrder.filter((p) => G.casa[p] === i && !G.fora.includes(p));
            const podeIr = minha && (alvos.includes(i) || (G.etapa === 'carona' && c.tipo === 'destino'));
            return (
              <button key={i} type="button" className="mo-casa" style={{ ...lugar(i), '--cor': corCasa(i), '--dono': d ? cor(d) : 'transparent' } as CSSProperties}
                data-canto={i % 8 === 0 || undefined} data-foco={ver === i || undefined} data-alvo={podeIr || undefined}
                aria-label={`${c.nome}${d ? `, de ${nome(d)}` : ''}${quem.length ? `, aqui: ${quem.map(nome).join(', ')}` : ''}`} onClick={() => { if (podeIr && G.etapa === 'escolher') { setFoco(null); moves.viajar(alvos.indexOf(i)); } else setFoco(i); }}>
                <span className="mo-faixa">{'●'.repeat(G.nivel[i])}</span>
                {FOTOS[c.nome] ? <img className="mo-mini" src={FOTOS[c.nome].src} alt="" decoding="async" draggable={false} /> : <span className="mo-icone"><Icone i={i} /></span>}
                <span className="mo-nome">{c.nome}</span>
                <span className="mo-pinos">{quem.map((p) => <motion.i key={p} layoutId={`pino-${p}`} data-vez={p === atual || undefined} style={{ background: cor(p) }} transition={{ type: 'spring', stiffness: 180, damping: 24 }} />)}</span>
              </button>
            );
          })}
          <div className="mo-centro">
            <small className="mo-rodada">Rodada {G.rodada} de {G.limite}</small>
            {G.dados
              ? <motion.div key={G.dados.join() + atual + G.rodada} className="mo-dados" initial={{ rotate: -25, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }}><Dado v={G.dados[0]} /><Dado v={G.dados[1]} /></motion.div>
              : <p className="mo-lema">Cinco regiões,<br />uma mochila</p>}
            {G.postal !== null && <motion.p key={G.postal} className="mo-postal" initial={{ rotateY: 90 }} animate={{ rotateY: 0 }}>{POSTAIS[G.postal].t}</motion.p>}
            {minha && <div className="mo-acoes">
              {G.etapa === 'rolar' && <button type="button" className="mo-btn" onClick={() => { setFoco(null); moves.rolar(); }}>Rolar dados</button>}
              {G.etapa === 'escolher' && alvos.map((a, k) => (k === 1 && G.dados![0] === G.dados![1] ? null
                : <button key={k} type="button" className="mo-btn" title={`Ir para ${CASAS[a].nome}`} onClick={() => { setFoco(null); moves.viajar(k); }}>Andar {k === 2 ? G.dados![0] + G.dados![1] : G.dados![k]}<small>{CASAS[a].nome}</small></button>))}
              {G.etapa === 'comprar' && <>
                <button type="button" className="mo-btn" disabled={G.saldo[atual] < preco(aqui)} onClick={() => moves.comprar()}>Comprar por {preco(aqui)}</button>
                <button type="button" className="mo-btn mo-btn--sec" onClick={() => moves.recusar()}>Deixar passar</button>
              </>}
              {G.etapa === 'carona' && <button type="button" className="mo-btn" disabled={foco === null || CASAS[foco].tipo !== 'destino'} onClick={() => { moves.pegarCarona(foco); setFoco(null); }}>{foco !== null && CASAS[foco].tipo === 'destino' ? `Ir para ${CASAS[foco].nome}` : 'Toque num destino'}</button>}
              {G.etapa === 'livre' && <button type="button" className="mo-btn" onClick={() => { setNegocio(null); setFoco(null); moves.encerrarVez(); }}>Encerrar a vez</button>}
            </div>}
          </div>
        </section>

        <section className="mo-painel" aria-label="Detalhes e ações">
          {G.oferta && (
            <div className="mo-cartao mo-proposta">
              <strong>Proposta de {nome(G.oferta.de)} para {nome(G.oferta.para)}</strong>
              <p>{nome(G.oferta.de)} dá: <b>{resumo(G.oferta.dou, G.oferta.dinheiro)}</b></p>
              <p>{nome(G.oferta.para)} dá: <b>{resumo(G.oferta.quero, -G.oferta.dinheiro)}</b></p>
              {eu === G.oferta.para && <div className="mo-acoes"><button type="button" className="mo-btn" onClick={() => moves.responder(true)}>Aceitar</button><button type="button" className="mo-btn mo-btn--sec" onClick={() => moves.responder(false)}>Recusar</button></div>}
              {eu === G.oferta.de && <button type="button" className="mo-btn mo-btn--sec" onClick={() => moves.responder(false)}>Retirar proposta</button>}
            </div>
          )}

          <div className="mo-cartao" style={{ '--cor': corCasa(ver) } as CSSProperties}>
            <header className="mo-ficha"><span className="mo-icone"><Icone i={ver} /></span><div><strong>{casa.nome}</strong><small>{casa.tipo === 'destino' ? `${casa.uf} · ${REGIOES[casa.regiao].nome}` : casa.tipo === 'transporte' ? 'Transporte' : 'Casa especial'}</small></div></header>
            {foto && <figure className="mo-foto"><img src={foto.src} alt={casa.nome} decoding="async" /><figcaption>Foto: <a href={foto.pagina} target="_blank" rel="noreferrer">{foto.autor}</a>, {foto.licenca}</figcaption></figure>}
            {casa.tipo === 'destino' || casa.tipo === 'transporte' ? <>
              <p>{dono ? <>De <b>{dono === eu ? 'você' : nome(dono)}</b> · cobra <b>{cobranca(G, ver)}</b>{casa.tipo === 'destino' && ` · ${NIVEIS[G.nivel[ver]]}`}</> : <>À venda por <b>{casa.preco}</b></>}</p>
              <ul className="mo-tabela">{casa.tipo === 'destino'
                ? NIVEIS.map((n, k) => <li key={n} data-atual={(dono && G.nivel[ver] === k) || undefined}><span>{n}</span><b>{diaria(ver, k, 1)}</b></li>)
                : [1, 2, 3, 4].map((n) => <li key={n}><span>{n} transporte{n > 1 && 's'}</span><b>{diaria(ver, 0, n)}</b></li>)}</ul>
              {casa.tipo === 'destino' && <small>Com 2, 3 ou 4 destinos da região: +25%, +50% ou o dobro.</small>}
              {dono === eu && eu && minha && G.etapa !== 'escolher' && G.etapa !== 'carona' && <div className="mo-acoes">
                {casa.tipo === 'destino' && G.nivel[ver] < 3 && livre && <button type="button" className="mo-btn" disabled={!podeObra(G, eu, ver)} title="Precisa de 2 destinos na região" onClick={() => { setFoco(ver); moves.melhorar(ver); }}>Abrir {NIVEIS[G.nivel[ver] + 1].toLowerCase()} ({custoObra(ver)})</button>}
                <button type="button" className="mo-btn mo-btn--sec" onClick={() => { setFoco(ver); moves.vender(ver); }}>Vender {G.nivel[ver] ? 'hospedagem' : 'ao banco'} (+{valorVenda(ver, G.nivel[ver]) - (G.nivel[ver] ? valorVenda(ver, G.nivel[ver] - 1) : 0)})</button>
              </div>}
            </> : <p>{ESPECIAL[casa.tipo]}</p>}
          </div>

          {eu && <div className="mo-cartao">
            <strong>Seus bens</strong>
            <div className="mo-bens">{posses(G, eu).map((i) => <button key={i} type="button" aria-pressed={ver === i} onClick={() => setFoco(i)}><i style={{ background: corCasa(i) }} />{CASAS[i].nome}{'●'.repeat(G.nivel[i])}</button>)}{!posses(G, eu).length && <small>Nenhum destino ainda.</small>}</div>
            {livre && !negocio && parceiros.length > 0 && <button type="button" className="mo-btn mo-btn--sec" disabled={G.propostas >= MAX_PROPOSTAS} title="Troque destinos, transportes e dinheiro" onClick={() => { setPedindo(false); setNegocio({ de: eu, para: parceiros[0], dou: [], quero: [], dinheiro: 0 }); }}>Negociar</button>}
            {livre && negocio && <form className="mo-negocio" onSubmit={(e) => { e.preventDefault(); moves.propor(negocio.para, negocio.dou, negocio.quero, negocio.dinheiro); setNegocio(null); }}>
              <label>Com quem <select value={negocio.para} onChange={(e) => setNegocio({ ...negocio, para: e.target.value, quero: [] })}>{parceiros.map((p) => <option key={p} value={p}>{nome(p)}</option>)}</select></label>
              {escolhas('dou', eu)}{escolhas('quero', negocio.para)}
              <label>Dinheiro <select value={pedindo ? 'peco' : 'pago'} onChange={(e) => { const p = e.target.value === 'peco'; setPedindo(p); setNegocio({ ...negocio, dinheiro: Math.abs(negocio.dinheiro) * (p ? -1 : 1) || 0 }); }}><option value="pago">Eu pago</option><option value="peco">Eu peço</option></select>
                <input type="number" inputMode="numeric" aria-label="Valor" min={0} step={1} value={Math.abs(negocio.dinheiro) || ''} placeholder="0" onChange={(e) => setNegocio({ ...negocio, dinheiro: Math.abs(Math.trunc(Number(e.target.value) || 0)) * (pedindo ? -1 : 1) || 0 })} /></label>
              <div className="mo-acoes"><button type="submit" className="mo-btn" disabled={!ofertaValida(G, negocio)}>Enviar proposta</button><button type="button" className="mo-btn mo-btn--sec" onClick={() => setNegocio(null)}>Cancelar</button></div>
            </form>}
          </div>}

          <ul className="mo-log" aria-label="Histórico">{G.log.slice(-6).map((l) => <li key={l.n}>{frase(l.t)}</li>)}</ul>
        </section>

        {ctx.gameover && (
          <div className="mo-final" role="alertdialog" aria-label="Fim de jogo">
            <div className="mo-cartao">
              <h2>{status}</h2>
              <ul className="mo-tabela">{[...ctx.playOrder].sort((a, b) => patrimonio(G, b) - patrimonio(G, a)).map((p) => <li key={p}><span>{nome(p)}</span><b>{G.fora.includes(p) ? 'saiu' : patrimonio(G, p)}</b></li>)}</ul>
              <a className="mo-btn" href={location.pathname}>Voltar ao início</a>
            </div>
          </div>
        )}
      </motion.div>
    </MotionConfig>
  );
}
