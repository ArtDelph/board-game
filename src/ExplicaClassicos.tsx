import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import wK from '../assets/xadrez/wK.svg';
import wR from '../assets/xadrez/wR.svg';
import wN from '../assets/xadrez/wN.svg';
import bK from '../assets/xadrez/bK.svg';
import bP from '../assets/xadrez/bP.svg';
import ekKitten from '../assets/exploding-kittens/cartas/exploding-kitten.webp';
import ekDefuse from '../assets/exploding-kittens/cartas/defuse.webp';
import ekAttack from '../assets/exploding-kittens/cartas/attack-2x.webp';
import ekFeral from '../assets/exploding-kittens/cartas/feral-cat.webp';
import ekBeard from '../assets/exploding-kittens/cartas/beard-cat.webp';
import oNeigh from '../assets/unstable-oficial/cartas/neigh.jpg';
import oRainbow from '../assets/unstable-oficial/cartas/rainbow.jpg';
import oAmericorn from '../assets/unstable-oficial/cartas/americorn.jpg';
import oPoison from '../assets/unstable-oficial/cartas/unicornpoison.jpg';
import oYay from '../assets/unstable-oficial/cartas/yay.jpg';
import oNarval from '../assets/unstable-oficial/cartas/thegreatnarwhal.jpg';
import oPuppi from '../assets/unstable-oficial/cartas/puppicorn.jpg';

// Estas cartas ficam fora do repositorio (.gitignore): na publicacao entram as do Unstable oficial.
const locais = import.meta.glob<string>('../assets/unstable/cartas/{the-great-narwhal,rainbow-unicorn,americorn,puppicorn}.jpg', { eager: true, query: '?url', import: 'default' });
const local = (nome: string, reserva: string) => locais[`../assets/unstable/cartas/${nome}.jpg`] ?? reserva;
const uNarval = local('the-great-narwhal', oNarval);
const uRainbow = local('rainbow-unicorn', oRainbow);
const uAmericorn = local('americorn', oAmericorn);
const uPuppi = local('puppicorn', oPuppi);

const fila = { display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' } as const;

/** Cartoes de resumo + demo em passos (avanca sozinha, salvo com movimento reduzido). */
function Demo({ resumo, passos }: { resumo: [string, string][]; passos: { t: string; palco: ReactNode }[] }) {
  const [i, setI] = useState(0);
  const reduzido = useReducedMotion();
  useEffect(() => {
    if (reduzido || document.documentElement.hasAttribute('data-calma')) return;
    const id = setTimeout(() => setI((x) => (x + 1) % passos.length), 3800);
    return () => clearTimeout(id);
  }, [i, reduzido, passos.length]);
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ ...fila, alignItems: 'stretch', marginBottom: 12 }}>
        {resumo.map(([t, d]) => (
          <div key={t} style={{ flex: '1 1 150px', border: '2px solid #1b2250', borderRadius: 12, padding: 10, background: '#fffaf0', boxShadow: '3px 3px 0 #1b2250' }}>
            <strong>{t}</strong><br /><small>{d}</small>
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'center' }}>
        <div key={i}>{passos[i].palco}</div>
        <p style={{ minHeight: 48, margin: '8px 0' }}>{passos[i].t}</p>
        <div style={fila}>
          {passos.map((p, k) => (
            <button key={p.t} type="button" aria-label={`Passo ${k + 1}`} aria-current={k === i || undefined} onClick={() => setI(k)}
              style={{ width: 28, height: 28, borderRadius: '50%', border: '2px solid #1b2250', background: k === i ? '#f2b632' : '#fffaf0', color: '#1b2250', cursor: 'pointer', padding: 0 }}>{k + 1}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** [coluna, linha]. para = null: capturada (some apos `quando` s). meio: pouso entre dois saltos. */
type Peca = { img?: string; cor?: 'b' | 'p'; dama?: boolean; de: [number, number]; meio?: [number, number]; para?: [number, number] | null; quando?: number };

function Tabuleiro({ cols = 5, rows = 5, pecas }: { cols?: number; rows?: number; pecas: Peca[] }) {
  const reduzido = useReducedMotion();
  const pos = ([c, r]: [number, number]) => ({ left: `${(c / cols) * 100}%`, top: `${(r / rows) * 100}%` });
  return (
    <div style={{ position: 'relative', width: `min(100%, ${cols * 48}px)`, aspectRatio: `${cols} / ${rows}`, margin: '0 auto', border: '3px solid #1b2250', borderRadius: 6, overflow: 'hidden', display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {Array.from({ length: cols * rows }, (_, k) => <div key={k} style={{ background: (Math.floor(k / cols) + (k % cols)) % 2 ? '#b98a5a' : '#f3e2c0' }} />)}
      {pecas.map((p, k) => (
        <motion.div key={k} style={{ position: 'absolute', width: `${100 / cols}%`, height: `${100 / rows}%`, display: 'grid', placeItems: 'center' }}
          initial={reduzido ? false : { ...pos(p.de), opacity: 1 }}
          animate={p.meio && p.para
            ? { left: [p.de, p.meio, p.para].map((x) => pos(x).left), top: [p.de, p.meio, p.para].map((x) => pos(x).top) }
            : { ...pos(p.para ?? p.de), opacity: p.para === null ? 0 : 1 }}
          transition={{ delay: p.quando ?? 1, duration: p.para === null ? 0.3 : p.meio ? 1.6 : 0.8 }}>
          {p.img
            ? <img src={p.img} alt="" style={{ width: '86%', height: '86%' }} />
            : <span style={{ width: '72%', height: '72%', borderRadius: '50%', background: p.cor === 'b' ? '#fffaf0' : '#1b2250', border: '3px solid #d8432a', color: '#f2b632', display: 'grid', placeItems: 'center' }}>{p.dama && <motion.span initial={reduzido ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }}>♛</motion.span>}</span>}
        </motion.div>
      ))}
    </div>
  );
}

function Cartas({ cartas }: { cartas: [string, string][] }) {
  const reduzido = useReducedMotion();
  return (
    <div style={{ ...fila, alignItems: 'flex-start' }}>
      {cartas.map(([img, rotulo], k) => (
        <motion.figure key={k} style={{ margin: 0, width: 92 }} initial={reduzido ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.35 }}>
          <img src={img} alt="" style={{ width: '100%', height: 128, objectFit: 'contain' }} />
          <figcaption style={{ fontSize: '.75rem', fontWeight: 700 }}>{rotulo}</figcaption>
        </motion.figure>
      ))}
    </div>
  );
}

export const XadrezAnimado = () => (
  <Demo
    resumo={[['Sua vez', 'Mova uma peça; brancas começam'], ['Cavalo em L', 'Torre reta, bispo diagonal, dama os dois'], ['Xeque-mate', 'Rei atacado e sem escapatória']]}
    passos={[
      { t: 'O cavalo anda em L e pula as outras peças.', palco: <Tabuleiro pecas={[{ img: wN, de: [1, 4], para: [2, 2] }, { img: bP, de: [1, 3] }, { img: bP, de: [2, 3] }]} /> },
      { t: 'Roque: o rei anda 2 casas e a torre passa por cima dele.', palco: <Tabuleiro cols={8} rows={1} pecas={[{ img: wK, de: [4, 0], para: [6, 0] }, { img: wR, de: [7, 0], para: [5, 0] }]} /> },
      { t: 'Xeque-mate: a torre ataca e os próprios peões prendem o rei.', palco: <Tabuleiro pecas={[{ img: bK, de: [3, 0] }, { img: bP, de: [2, 1] }, { img: bP, de: [3, 1] }, { img: bP, de: [4, 1] }, { img: wR, de: [0, 4], para: [0, 0] }]} /> },
    ]}
  />
);

export const DamaAnimado = () => (
  <Demo
    resumo={[['Andar', '1 casa na diagonal'], ['Capturar', 'Obrigatório, para frente e para trás'], ['♛ Dama', 'Anda quantas casas quiser']]}
    passos={[
      { t: 'A peça anda 1 casa na diagonal.', palco: <Tabuleiro pecas={[{ cor: 'b', de: [0, 3], para: [1, 2] }]} /> },
      { t: 'Pode capturar? Então tem que capturar, pulando para a casa vazia atrás.', palco: <Tabuleiro pecas={[{ cor: 'b', de: [0, 3], para: [2, 1] }, { cor: 'p', de: [1, 2], para: null, quando: 1.5 }]} /> },
      { t: 'Vale a sequência que captura mais peças, inclusive voltando para trás.', palco: <Tabuleiro pecas={[{ cor: 'b', de: [0, 3], meio: [2, 1], para: [4, 3] }, { cor: 'p', de: [1, 2], para: null, quando: 1.6 }, { cor: 'p', de: [3, 2], para: null, quando: 2.4 }]} /> },
      { t: 'Chegou à última fileira, vira dama e passa a correr a diagonal inteira.', palco: <Tabuleiro pecas={[{ cor: 'b', dama: true, de: [0, 3], para: [3, 0] }]} /> },
    ]}
  />
);

export const ExplodingAnimado = () => (
  <Demo
    resumo={[['1. Jogue', 'Quantas cartas quiser, ou nenhuma'], ['2. Compre', '1 carta para terminar a vez'], ['Sobreviva', 'Kitten sem Defuse = fora']]}
    passos={[
      { t: 'Comprou um Exploding Kitten? O Defuse salva, e você esconde o Kitten de volta no baralho.', palco: <Cartas cartas={[[ekKitten, 'Comprou…'], [ekDefuse, 'Defuse!']]} /> },
      { t: 'Attack: você não compra e o próximo joga 2 turnos.', palco: <Cartas cartas={[[ekAttack, 'Attack']]} /> },
      { t: 'Par de gatos iguais rouba uma carta aleatória. Feral Cat vale como qualquer gato.', palco: <Cartas cartas={[[ekBeard, 'Gato'], [ekFeral, 'Feral Cat']]} /> },
    ]}
  />
);

export const UnstableAnimado = () => (
  <Demo
    resumo={[['1. Comprar', 'Efeitos de início e 1 carta'], ['2. Agir', 'Jogar uma carta ou comprar mais 1'], ['Vencer', '7 Criaturas (6 com 6 a 8 jogadores)']]}
    passos={[
      { t: 'Criaturas entram no seu estábulo.', palco: <Cartas cartas={[[uPuppi, 'Criatura']]} /> },
      { t: 'Os outros podem responder com Contravento e cancelar a jogada.', palco: <Cartas cartas={[[uRainbow, '✋ Cancelada!']]} /> },
      { t: 'Junte 7 Criaturas para vencer. No fim do turno, fique com no máximo 7 cartas.', palco: <Cartas cartas={[[uPuppi, '1'], [uRainbow, '2'], [uAmericorn, '3'], [uNarval, '… até 7']]} /> },
    ]}
  />
);

export const UnstableOficialAnimado = () => (
  <Demo
    resumo={[['1. Comprar', 'Efeitos de início e 1 carta'], ['2. Agir', 'Jogar uma carta ou comprar mais 1'], ['Vencer', '7 Unicórnios (6 com 6 a 8 jogadores)']]}
    passos={[
      { t: 'Unicórnios entram no seu estábulo; muitos têm efeito ao entrar.', palco: <Cartas cartas={[[oRainbow, 'Unicórnio'], [oAmericorn, 'Unicórnio']]} /> },
      { t: 'Magic tem efeito único; Upgrade e Downgrade ficam num estábulo.', palco: <Cartas cartas={[[oPoison, 'Magic'], [oYay, 'Upgrade']]} /> },
      { t: 'Neigh cancela a carta que outro jogador está jogando.', palco: <Cartas cartas={[[oNeigh, 'Neigh']]} /> },
    ]}
  />
);

/** Campo de Caca em miniatura (6 x 5) com uma carta destacada. */
function Campo({ verso, fundo }: { verso: string; fundo: string }) {
  const reduzido = useReducedMotion();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 26px)', gap: 4, justifyContent: 'center' }}>
      {Array.from({ length: 30 }, (_, k) => (
        <motion.div key={k} style={{ height: 34, borderRadius: 4, border: '2px solid #1b2250', display: 'grid', placeItems: 'center', fontSize: '.8rem', background: '#1b2250', color: '#f7f0df' }}
          animate={k === 14 ? { backgroundColor: fundo } : undefined} transition={{ delay: reduzido ? 0 : 1 }}>
          {k === 14 && <motion.span initial={reduzido ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>{verso}</motion.span>}
        </motion.div>
      ))}
    </div>
  );
}

export const UnstableSoloAnimado = () => (
  <Demo
    resumo={[['👁 Revelar', 'Olhe uma carta do Campo'], ['✖ Destruir', 'Mande uma carta ao Cemitério'], ['Vencer', '24 pontos ou mais']]}
    passos={[
      { t: 'Revelar: espie uma carta antes de arriscar.', palco: <Campo verso="👁" fundo="#f2b632" /> },
      { t: 'Destruir um Básico vale +1 ponto no fim.', palco: <Campo verso="+1" fundo="#2e7d4f" /> },
      { t: 'Cuidado: destruir um Nitrido custa 2 pontos.', palco: <Campo verso="-2" fundo="#d8432a" /> },
    ]}
  />
);
