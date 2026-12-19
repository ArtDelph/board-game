import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { img } from '../assets/coup/CartaFoto';

const CICLO = 4.2;

function Ponto({ x, rot }: { x: number; rot: string }) {
  return (
    <span className="pp-ponto" style={{ left: `${x}%` }}>
      <i />
      <small>{rot}</small>
    </span>
  );
}

/** Moeda que viaja de `de`% a `para`% (com pausa) dentro de um ciclo repetido. */
function Moeda({ de, para, ini = 0, fim = 0.8, atraso = 0, parar = false }: { de: number; para: number; ini?: number; fim?: number; atraso?: number; parar?: boolean }) {
  const reduzido = useReducedMotion();
  const a = ini + atraso;
  return (
    <motion.b
      className="pp-moeda"
      initial={{ left: `${reduzido ? para : de}%`, opacity: reduzido ? 1 : 0 }}
      animate={reduzido ? undefined : { left: [`${de}%`, `${de}%`, `${para}%`, `${para}%`], opacity: [0, 1, 1, parar ? 0 : 1, 0].slice(0, 4), scale: [0.5, 1, 1, 0.8] }}
      transition={{ duration: CICLO, repeat: Infinity, times: [0, Math.max(0.01, a), Math.min(0.99, a + (fim - ini) * 0.4), 0.98], ease: 'easeInOut' }}
    />
  );
}

const DEMOS: Record<string, { nome: string; vaga: string; texto: string; palco: ReactNode }> = {
  bufao: {
    nome: 'Bufão',
    vaga: 'no lugar do Embaixador',
    texto: 'Desordem: compra 1 carta da Corte e 1 de um adversário (ele escolhe). Troque uma delas por uma sua e devolva as outras. Bloqueia Extorquir e Desordem.',
    palco: (
      <>
        <Ponto x={15} rot="Corte" />
        <Ponto x={50} rot="Você" />
        <Ponto x={85} rot="Alvo" />
        <motion.i className="pp-carta" style={{ background: '#2f8a3f' }} animate={{ left: ['15%', '50%', '50%', '15%'], top: [8, 8, 8, 8] }} transition={{ duration: CICLO, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.i className="pp-carta" style={{ background: '#d8432a' }} animate={{ left: ['85%', '15%', '15%', '85%'] }} transition={{ duration: CICLO, repeat: Infinity, ease: 'easeInOut', delay: 0.25 }} />
      </>
    ),
  },
  burocrata: {
    nome: 'Burocrata',
    vaga: 'no lugar do Duque',
    texto: 'Cooperação: pegue 3 moedas do Tesouro e entregue 1 a um adversário. Bloqueia a Ajuda Externa de qualquer jogador.',
    palco: (
      <>
        <Ponto x={15} rot="Tesouro" />
        <Ponto x={50} rot="Você" />
        <Ponto x={85} rot="Adversário" />
        <Moeda de={15} para={50} atraso={0} />
        <Moeda de={15} para={50} atraso={0.05} />
        <Moeda de={15} para={85} atraso={0.1} fim={1} />
      </>
    ),
  },
  burgues: {
    nome: 'Burguês',
    vaga: 'no lugar do Duque',
    texto: 'Dividendos: pegue 4 moedas. Outros jogadores podem declarar o Burguês e ganham 1 moeda cada, se não forem contestados com sucesso.',
    palco: (
      <>
        <Ponto x={15} rot="Tesouro" />
        <Ponto x={50} rot="Você" />
        <Ponto x={85} rot="Declarante" />
        <Moeda de={15} para={50} atraso={0} />
        <Moeda de={15} para={50} atraso={0.04} />
        <Moeda de={15} para={50} atraso={0.08} />
        <Moeda de={15} para={50} atraso={0.12} />
        <Moeda de={50} para={85} atraso={0.2} fim={1} />
      </>
    ),
  },
  benfeitor: {
    nome: 'Benfeitor',
    vaga: 'no lugar do Embaixador',
    texto: 'Redistribuição: tire 3 moedas de quem tem mais e dê a quem tem menos (empate: você decide). Qualquer jogador pode bloquear a Redistribuição.',
    palco: (
      <>
        <Ponto x={15} rot="Mais rico" />
        <Ponto x={50} rot="Você" />
        <Ponto x={85} rot="Mais pobre" />
        <Moeda de={15} para={85} atraso={0} />
        <Moeda de={15} para={85} atraso={0.06} />
        <Moeda de={15} para={85} atraso={0.12} />
      </>
    ),
  },
  'religiao-catolico': {
    nome: 'A Reforma',
    vaga: 'variante: religiões',
    texto: 'Cada jogador é Católico ou Protestante. Não dá para dar Golpe, Assassinar, Extorquir nem bloquear Ajuda Externa de quem é da mesma religião (a menos que todos sejam). Conversão: pague 1 para mudar a sua religião ou 2 para mudar a de outro; o dinheiro vai ao Asilo. Corrupção: alegue NÃO ter o Duque e leve todo o Asilo (se contestarem e você tiver o Duque, devolve e perde uma influência).',
    palco: (
      <>
        <Ponto x={15} rot="Você" />
        <Ponto x={50} rot="Asilo" />
        <Ponto x={85} rot="Corrupção" />
        <Moeda de={15} para={50} atraso={0} />
        <Moeda de={15} para={50} atraso={0.05} />
        <Moeda de={50} para={85} atraso={0.25} fim={1} />
        <Moeda de={50} para={85} atraso={0.3} fim={1} />
      </>
    ),
  },
  inquisidor: {
    nome: 'A Inquisição',
    vaga: 'variante: marcador',
    texto: 'Usa o Inquisidor e o Duque originais. Subverter (1 moeda ao Tesouro) vira o marcador. Com o marcador no Inquisidor, quando alguém usa Taxar, outro jogador pode alegar o Inquisidor: o Duque paga 1 a ele e recebe só 2 do Tesouro.',
    palco: (
      <>
        <Ponto x={15} rot="Tesouro" />
        <Ponto x={50} rot="Duque" />
        <Ponto x={85} rot="Inquisidor" />
        <Moeda de={15} para={50} atraso={0} />
        <Moeda de={15} para={50} atraso={0.05} />
        <Moeda de={50} para={85} atraso={0.25} fim={1} />
      </>
    ),
  },
};

/** Conteudo animado: um cartao por personagem promocional, com mini-demonstracao em loop. */
export function PromosAnimados() {
  return (
    <div className="pp-grade">
      {Object.entries(DEMOS).map(([id, d], k) => (
        <motion.article key={id} className="pp-card" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: k * 0.08 }}>
          <div className="pp-topo">
            {img(id) && <img src={img(id)} alt={d.nome} className="pp-arte" />}
            <div>
              <h4>{d.nome}</h4>
              <small>{d.vaga}</small>
            </div>
          </div>
          <div className="pp-palco" aria-hidden="true">{d.palco}</div>
          <p>{d.texto}</p>
        </motion.article>
      ))}
    </div>
  );
}

/** Botao + janela "Como funcionam os personagens extras". */
export function ExplicaPromos() {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <>
      <button type="button" className="hp-btn" onClick={() => setAberto(true)}>Ver como funcionam (animado)</button>
      <dialog ref={ref} className="pp-dlg" aria-label="Como funcionam os personagens extras" onClose={() => setAberto(false)} onClick={(e) => e.target === ref.current && setAberto(false)}>
        <h2 style={{ marginTop: 0 }}>Personagens extras</h2>
        {aberto && <PromosAnimados />}
        <button type="button" className="hp-btn hp-btn--azul" autoFocus onClick={() => setAberto(false)}>Entendi</button>
      </dialog>
    </>
  );
}
