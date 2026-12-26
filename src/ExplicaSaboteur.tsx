import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Aparece } from './ExplicaDixit';
import { ACAO_TXT, CAMINHO_TXT, CRISTAL_TXT, PAPEL_TXT, type Texto } from './games/saboteur/textos';

const urls = import.meta.glob('../assets/saboteur/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const C = ({ n }: { n: string }) => <span className="dxd-carta" style={{ backgroundImage: `url(${urls[`../assets/saboteur/${n}.jpg`]})` }} />;

const PASSOS: { titulo: string; sub: string; texto: string; palco: ReactNode }[] = [
  { titulo: 'Seu papel', sub: 'passo 1', texto: 'Em segredo, você é minerador ou saboteiro. Não revele.',
    palco: (<><Aparece de={0.05} x={30}><C n="papel-minerador" /></Aparece><Aparece de={0.25} x={70}><C n="papel-saboteiro" /></Aparece></>) },
  { titulo: 'Caminho', sub: 'passo 2', texto: 'Na sua vez, jogue uma carta (ou descarte) e compre outra. Caminhos ligam ao início, com as passagens combinando.',
    palco: (<><Aparece de={0.03} x={16}><C n="inicio" /></Aparece><Aparece de={0.2} x={36}><C n="cam-retaH" /></Aparece><Aparece de={0.37} x={56}><C n="cam-cruz" /></Aparece><Aparece de={0.54} x={76}><C n="meta-ouro" /></Aparece></>) },
  { titulo: 'Ferramentas', sub: 'passo 3', texto: 'Quebre a picareta, lanterna ou carrinho de alguém: ele não coloca caminho até consertar.',
    palco: (<><Aparece de={0.05} ate={0.5} x={30}><C n="acao-q-pica" /></Aparece><Aparece de={0.5} x={70}><C n="acao-c-pica" /></Aparece></>) },
  { titulo: 'Desabamento e mapa', sub: 'passo 4', texto: 'Desabamento remove um caminho (menos o início). O mapa espia uma das 3 cartas de destino.',
    palco: (<><Aparece de={0.05} x={30}><C n="acao-desaba" /></Aparece><Aparece de={0.3} x={70}><C n="acao-mapa" /></Aparece></>) },
  { titulo: 'Ouro', sub: 'passo 5', texto: 'Se o ouro for alcançado, mineradores dividem as pepitas. Se acabarem as cartas, os saboteiros ganham.',
    palco: (<><Aparece de={0.05} x={30}><C n="ouro-3" /></Aparece><Aparece de={0.3} x={70}><C n="ouro-2" /></Aparece></>) },
];

type Item = [Texto, string, number?];
/** Todas as cartas: [texto, imagem, quantas ha no baralho]. */
const CARTAS: { titulo: string; grupos: [string, Item[]][] }[] = [
  { titulo: 'Cartas do jogo base', grupos: [
    ['Papéis (secretos)', [[PAPEL_TXT.o, 'papel-minerador'], [PAPEL_TXT.s, 'papel-saboteiro']]],
    ['Caminhos', [[CAMINHO_TXT.aberto, 'cam-cruz', 31], [CAMINHO_TXT.beco, 'cam-xCruz', 9]]],
    ['Ações', [[ACAO_TXT.quebrar, 'acao-q-pica', 9], [ACAO_TXT.consertar, 'acao-c2-pica_lanterna', 9], [ACAO_TXT.desaba, 'acao-desaba', 3], [ACAO_TXT.mapa, 'acao-mapa', 6]]],
    ['Destinos', [[{ t: 'Ouro', dica: 'Uma das 3 cartas de destino. Quando o caminho chega nela, a rodada acaba.' }, 'meta-ouro', 1], [{ t: 'Carvão', dica: 'As outras duas. Não valem nada: a rodada continua.' }, 'meta-carvao', 2]]],
  ] },
  { titulo: 'Cartas do Saboteur 2 (opção da sala)', grupos: [
    ['Papéis (com os saboteiros)', [[PAPEL_TXT.az, 's2-azul'], [PAPEL_TXT.vd, 's2-verde'], [PAPEL_TXT.chefe, 's2-chefe'], [PAPEL_TXT.aprov, 's2-aproveitador'], [PAPEL_TXT.geo, 's2-geologo']]],
    ['Caminhos', [[CAMINHO_TXT.az, 's2-cam-dAz1', 3], [CAMINHO_TXT.vd, 's2-cam-dVd1', 3], [CAMINHO_TXT.escada, 's2-cam-esc1', 4], [CAMINHO_TXT.separado, 's2-cam-ponte', 10], [CRISTAL_TXT, 's2-cam-o11', 10]]],
    ['Ações', [[ACAO_TXT.preso, 'a2-preso', 3], [ACAO_TXT.livre, 'a2-livre', 4], [ACAO_TXT.roubo, 'a2-roubo', 4], [ACAO_TXT.maosfora, 'a2-maosfora', 3], [ACAO_TXT.trocar, 'a2-trocar', 2], [ACAO_TXT.inspecao, 'a2-inspecao', 2], [ACAO_TXT.chapeus, 'a2-chapeus', 2]]],
  ] },
];

function TodasAsCartas() {
  return CARTAS.map(({ titulo, grupos }, i) => (
    <details key={titulo} open={i === 0} style={{ margin: '10px 0' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{titulo}</summary>
      {grupos.map(([nome, itens]) => (
        <section key={nome}>
          <h4 style={{ margin: '12px 0 6px' }}>{nome}</h4>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 8 }}>
            {itens.map(([x, n, qtd]) => (
              <li key={x.t} style={{ display: 'flex', gap: 10, padding: 8, border: '2px solid #1b2250', borderRadius: 10, background: '#fffaf0', color: '#1b2250', fontSize: 14, lineHeight: 1.35 }}>
                <img src={urls[`../assets/saboteur/${n}.jpg`]} alt="" loading="lazy" style={{ width: 54, height: 85, flex: 'none', objectFit: 'cover', borderRadius: 6 }} />
                <span><strong>{x.t}{qtd ? ` (${qtd})` : ''}</strong><br />{x.dica}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </details>
  ));
}

export function SaboteurAnimado() {
  return (
    <>
    <div className="pp-grade">
      {PASSOS.map((p, i) => (
        <motion.article key={p.titulo} className="pp-card" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.06 }}>
          <div className="pp-topo"><div><h4>{p.titulo}</h4><small>{p.sub}</small></div></div>
          <div className="pp-palco dxd-palco" aria-hidden="true">{p.palco}</div>
          <p>{p.texto}</p>
        </motion.article>
      ))}
    </div>
    <TodasAsCartas />
    </>
  );
}
