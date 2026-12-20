import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { BoardProps } from 'boardgame.io/react';
import type { SkullState } from '../../../games/skull/game';
import { Disco, Icone, varsCss } from '../../../assets/skull';
import { useSomSkull } from './useSomSkull';
import { Assento, Placar } from './Assento';
import { Contador, Pulso, molaViva, useTremor, type Origem } from './Fx';
import './skull.css';

const estiloTokens = varsCss() as CSSProperties;

export function SkullBoard({ G, ctx, moves, playerID, matchData }: BoardProps<SkullState>) {
  const nome = (id: string) => matchData?.find((m) => String(m.id) === id)?.name ?? `Jogador ${Number(id) + 1}`;
  const eu = playerID ?? undefined;
  const minhaVez = !!eu && ctx.currentPlayer === eu;
  const vivos = ctx.playOrder.filter((p) => G.discos[p].length > 0);
  const total = ctx.playOrder.reduce((s, p) => s + G.pilha[p].length, 0);
  const todos = vivos.every((p) => G.pilha[p].length > 0);
  const [n, setN] = useState(1);
  const minimo = G.aposta + 1;
  const valor = Math.min(Math.max(n, minimo), Math.max(total, minimo));
  const vencedor = (ctx.gameover as { vencedores?: string[] } | undefined)?.vencedores?.[0];
  const souDesafiante = !!eu && G.apostador === eu;
  const desafiante = G.apostador ? nome(G.apostador) : '';
  // Apenas exibicao: rosas ja reveladas no desafio.
  const rosas = ctx.playOrder.reduce((s, p) => s + G.pilha[p].slice(G.pilha[p].length - G.reveladas[p]).filter((d) => d === 'r').length, 0);
  useSomSkull(G, ctx, eu);

  // Efeitos: so leem G (nunca alteram regras).
  const voo = useRef<Origem>(null);
  const [cartaoRef, tremerCartao] = useTremor<HTMLDivElement>();
  const [flash, setFlash] = useState(0);
  const [ouro, setOuro] = useState(0);
  useEffect(() => {
    if (!G.caveiraDe) return;
    setFlash((k) => k + 1);
    tremerCartao(0.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [G.caveiraDe]);
  useEffect(() => { if (G.sucesso) setOuro((k) => k + 1); }, [G.sucesso]);

  const status =
    G.etapa === 'colocar' ? (todos ? (minhaVez ? 'Sua vez: coloque outro disco ou faça uma aposta' : `${nome(ctx.currentPlayer)} está decidindo…`) : minhaVez ? 'Coloque um disco virado para baixo' : `${nome(ctx.currentPlayer)} está colocando um disco…`)
    : G.etapa === 'apostar' ? (minhaVez ? `Aposta atual: ${G.aposta}. Aumente ou passe` : `${nome(ctx.currentPlayer)} decide: aumentar ou passar`)
    : G.etapa === 'revelar' ? (souDesafiante ? `Faltam ${Math.max(G.aposta - rosas, 0)} rosa(s): escolha a pilha de um adversário` :`${desafiante} está revelando discos…`)
    : G.etapa === 'perda' ? (souDesafiante ? 'Você achou sua própria caveira: escolha o disco que vai perder' : `${desafiante} escolhe o disco que perde…`)
    : G.sucesso ? `${desafiante} cumpriu a aposta e ganhou 1 ponto!` : `${desafiante} falhou${G.caveiraDe ? ` (caveira de ${nome(G.caveiraDe)})` : ''} e perde um disco`;

  const podeRevelar = (p: string) => G.etapa === 'revelar' && souDesafiante && p !== eu && G.reveladas[p] < G.pilha[p].length;
  const assento = (p: string, ehEu = false) => (
    <Assento key={p} p={p} nome={nome(p)} G={G} vez={ctx.currentPlayer === p && G.etapa !== 'fim'} eu={ehEu} podeRevelar={podeRevelar(p)} onRevelar={() => moves.revelar(p)} voo={ehEu ? voo : undefined} />
  );
  const outros = ctx.playOrder.filter((p) => p !== eu);
  const podeApostar = minhaVez && ((G.etapa === 'colocar' && todos) || G.etapa === 'apostar');
  const podeColocar = minhaVez && G.etapa === 'colocar';
  const etapaNome = { colocar: 'Preparação', apostar: 'Leilão', revelar: 'Desafio', perda: 'Desafio', fim: 'Resultado' }[G.etapa];

  return (
    <MotionConfig reducedMotion="user">
      <div className="sk-mesa" style={estiloTokens} data-jogadores={ctx.playOrder.length}>
        <header className="sk-topo">
          <div className="sk-topo__meio">
            <h2>Skull</h2>
            <p className="sk-status" role="status" aria-live="polite" data-minha={minhaVez || undefined}>
              <motion.span key={status} style={{ display: 'inline-block' }} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>{status}</motion.span>
            </p>
          </div>
          <div className="sk-topo__lado" aria-hidden="true" />
        </header>

        <section className="sk-adv" aria-label="Adversários">
          {outros.map((p) => assento(p))}
        </section>

        <section className="sk-centro" aria-label="Aposta">
          <div className="sk-cartao" ref={cartaoRef}>
            <Pulso k={ouro} className="sk-cartao__ouro" delay={0.35} />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={etapaNome} className="sk-etapa" initial={{ opacity: 0, y: -10, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 10, x: '-50%' }} transition={molaViva}>{etapaNome}</motion.span>
            </AnimatePresence>
            <div className="sk-aposta">
              <span className="sk-aposta__rot">Aposta</span>
              <span className="sk-aposta__num">
                <Contador valor={G.aposta} />
                <AnimatePresence>
                  {ouro > 0 && G.sucesso && (
                    <motion.span key={ouro} className="sk-mais1" aria-hidden="true" initial={{ opacity: 0, y: 6, scale: 0.6 }} animate={{ opacity: [0, 1, 1, 0], y: -26, scale: 1 }} transition={{ duration: 1.4, delay: 0.4, ease: 'easeOut' }}>+1</motion.span>
                  )}
                </AnimatePresence>
              </span>
              <small>{G.apostador ? <>desafiante: <strong>{desafiante}</strong></> : `${total} disco${total === 1 ? '' : 's'} na mesa`}</small>
            </div>
            {(G.etapa === 'revelar' || G.etapa === 'perda' || G.etapa === 'fim') && G.aposta > 0 && (
              <div className="sk-progresso" role="img" aria-label={`${rosas} de ${G.aposta} rosas reveladas`}>
                {Array.from({ length: G.aposta }, (_, i) => <motion.span key={i} className="sk-progresso__p" data-ok={i < rosas || undefined} initial={false} animate={{ scale: i < rosas ? [1, 1.5, 1] : 1 }} transition={{ duration: 0.4, delay: 0.45 }} />)}
                <small>{rosas}/{G.aposta} rosas</small>
              </div>
            )}

            {podeApostar && (
              <div className="sk-acoes">
                <div className="sk-passo" role="group" aria-label="Rosas a revelar">
                  <button type="button" className="sk-passo__b" aria-label="Diminuir" disabled={valor <= minimo} onClick={() => setN(valor - 1)}><Icone id="menos" /></button>
                  <output aria-live="polite">{valor}</output>
                  <button type="button" className="sk-passo__b" aria-label="Aumentar" disabled={valor >= total} onClick={() => setN(valor + 1)}><Icone id="mais" /></button>
                </div>
                <button type="button" className="sk-btn sk-btn--ico" data-dica={`Desafio: revelar ${valor} rosa${valor === 1 ? '' : 's'} sem achar caveira`} disabled={valor < minimo || valor > total} onClick={() => moves.apostar(valor)}>
                  <Icone id="apostar" /><span>{G.etapa === 'apostar' ? 'Aumentar' : 'Apostar'}</span>
                </button>
                {G.etapa === 'apostar' && G.apostador !== eu && (
                  <button type="button" className="sk-btn sk-btn--sec sk-btn--ico" data-dica="Sair do leilão nesta rodada" onClick={() => moves.passar()}>
                    <Icone id="passar" /><span>Passar</span>
                  </button>
                )}
              </div>
            )}
            {souDesafiante && G.etapa === 'fim' && !vencedor && (
              <button type="button" className="sk-btn sk-btn--ico" data-dica="Recolher os discos e começar outra rodada" onClick={() => moves.continuar()}>
                <Icone id="continuar" /><span>Próxima rodada</span>
              </button>
            )}
            {G.etapa === 'fim' && !souDesafiante && !vencedor && <p className="sk-dica">Aguardando {desafiante} continuar…</p>}
          </div>
        </section>

        {eu && (
          <section className="sk-eu" aria-label="Você">
            {assento(eu, true)}
            <div className="sk-mao-box">
              <span className="sk-mao__rot">
                {G.etapa === 'perda' && souDesafiante ? <><Icone id="perder" />Escolha o disco a perder</> : podeColocar ? <><Icone id="colocar" />Clique num disco para colocar</> : 'Sua mão'}
              </span>
              <div className="sk-mao" aria-label="Sua mão">
                {G.etapa === 'perda' && souDesafiante ? (
                  [...new Set(G.discos[eu])].map((d) => (
                    <button key={d} type="button" className="sk-disco-btn" data-perder onClick={() => moves.descartar(d)} data-dica={d === 'c' ? 'Perder a caveira' : 'Perder uma rosa'} aria-label={d === 'c' ? 'Perder a caveira' : 'Perder uma rosa'}>
                      <Disco tipo={d} />
                    </button>
                  ))
                ) : G.mao[eu].length ? (
                  G.mao[eu].map((d, i) => (
                    <motion.button key={`${d}-${i}`} layout type="button" className="sk-disco-btn" disabled={!podeColocar} onClick={(e) => { voo.current = { r: e.currentTarget.getBoundingClientRect(), t: performance.now() }; moves.colocar(d); }}
                      data-dica={podeColocar ? `Colocar ${d === 'c' ? 'a caveira' : 'uma rosa'} virada para baixo` : undefined} aria-label={`Colocar ${d === 'c' ? 'caveira' : 'rosa'}`}
                      whileHover={podeColocar ? { y: -6 } : undefined} whileTap={podeColocar ? { scale: 0.94 } : undefined}>
                      <Disco tipo={d} />
                    </motion.button>
                  ))
                ) : <span className="sk-vazia">todos os seus discos estão na mesa</span>}
              </div>
            </div>
          </section>
        )}

        {vencedor !== undefined && (
          <motion.div className="sk-fim" role="alertdialog" aria-modal="true" aria-labelledby="sk-fim-t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.6 }}>
            <motion.div className="sk-fim__cartao" initial={{ opacity: 0, scale: 0.85, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ ...molaViva, delay: 0.7 }}>
              <motion.span style={{ display: 'inline-block' }} initial={{ rotate: -180, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.7, delay: 0.85 }}>
                <Disco tipo="r" className="sk-fim__disco" />
              </motion.span>
              <h2 id="sk-fim-t">{nome(vencedor)} venceu!</h2>
              <ul>{ctx.playOrder.map((p, i) => <motion.li key={p} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 1 + i * 0.07 }} data-vencedor={p === vencedor || undefined}><span>{nome(p)}</span><Placar pontos={G.pontos[p]} /></motion.li>)}</ul>
              <a className="sk-btn sk-btn--ico" href={location.pathname}><Icone id="voltar" /><span>Voltar ao lobby</span></a>
            </motion.div>
          </motion.div>
        )}
        <Pulso k={flash} className="sk-flash" delay={0.35} />
      </div>
    </MotionConfig>
  );
}
