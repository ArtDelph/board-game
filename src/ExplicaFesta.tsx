import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Resumo } from './ExplicaResumo';
import { Simbolo } from './games/elo/Board';

const AZUL = '#1b2250';
const caixa: CSSProperties = { border: `2px solid ${AZUL}`, borderRadius: 12, background: '#fffaf0', padding: '8px 10px', textAlign: 'center' };
function usePasso(n: number, ms = 3000) {
  const [k, setK] = useState(0);
  useEffect(() => { const id = setInterval(() => setK((x) => (x + 1) % n), ms); return () => clearInterval(id); }, [n, ms]);
  return k;
}
function Demo({ resumo, legenda, children }: { resumo: [string, string][]; legenda: string; children: ReactNode }) {
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {resumo.map(([t, d]) => <div key={t} style={{ ...caixa, flex: '1 1 150px', textAlign: 'left' }}><strong>{t}</strong><br /><small>{d}</small></div>)}
      </div>
      {children}
      <p style={{ textAlign: 'center', minHeight: 44 }}>{legenda}</p>
    </>
  );
}
const linha: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 6 };

export function ImpostorAnimado() {
  const k = usePasso(4);
  const gente = [['Ana', 'areia'], ['Beto', 'férias'], ['Caio', 'quente'], ['Duda', 'onda']];
  return (
    <Demo resumo={[['Dica', 'Uma palavra ou expressão curta'], ['Voto', 'Quem parece não saber?'], ['Chute', 'O impostor pego tenta adivinhar']]}
      legenda={['Todos recebem "praia". Caio só sabe a categoria (ou recebe uma palavra parecida).', 'Cada um dá uma dica.', 'A mesa vota em quem deu a dica mais vaga.', 'Era o Caio! Ele ainda pode chutar a palavra.'][k]}>
      <div style={linha}>
        {gente.map(([n, d], i) => (
          <div key={n} style={{ ...caixa, background: k === 3 && i === 2 ? '#f4b8a8' : '#fffaf0', minHeight: 62 }}>
            <small>{n}</small><br />
            <motion.b key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k === 1 ? i * 0.35 : 0 }} style={{ display: 'block', overflowWrap: 'anywhere' }}>{k === 0 ? (i === 2 ? '?' : 'praia') : k === 1 ? d : i === 2 ? `${k === 2 ? 3 : 'Impostor'}${k === 2 ? ' votos' : ''}` : d}</motion.b>
          </div>
        ))}
      </div>
    </Demo>
  );
}

export function StopAnimado() {
  const k = usePasso(4);
  const l = [['Nome', 'Marina', 'Marina'], ['Animal', 'macaco', 'morcego'], ['Fruta', 'manga', '']];
  const notas = [['5', '5'], ['10', '10'], ['15', '0']];
  return (
    <Demo resumo={[['10 pontos', 'Resposta única'], ['5 pontos', 'Alguém escreveu igual'], ['15 pontos', 'Só você respondeu']]}
      legenda={['Saiu a letra M.', 'Preencha todas as categorias.', 'Terminou? Stop! Os outros têm 5 segundos.', 'A mesa confere e soma os pontos.'][k]}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}><motion.b key={k === 2 ? 's' : 'm'} initial={{ scale: 0.5 }} animate={{ scale: 1 }} style={{ ...caixa, background: k === 2 ? '#b93420' : '#f2b632', color: k === 2 ? '#fff' : AZUL, fontSize: 26, minWidth: 44 }}>{k === 2 ? 'STOP!' : 'M'}</motion.b></div>
      <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fffaf0' }}>
        <thead><tr>{['', 'Você', 'Beto'].map((x) => <th key={x} style={{ border: `1px solid ${AZUL}`, padding: 5 }}>{x}</th>)}</tr></thead>
        <tbody>{l.map(([c, ...r], i) => <tr key={c}><th style={{ border: `1px solid ${AZUL}`, padding: 5 }}>{c}</th>{r.map((x, j) => <td key={j} style={{ border: `1px solid ${AZUL}`, padding: 5, textAlign: 'center' }}>{k > 0 ? x || '-' : ''}{k === 3 && <b> {notas[i][j]}</b>}</td>)}</tr>)}</tbody>
      </table>
    </Demo>
  );
}

export function DizAiAnimado() {
  const k = usePasso(4);
  const sinal = (t: string, fundo: string, cor = AZUL) => <b key={t} style={{ ...caixa, padding: '7px 9px', background: fundo, color: cor, whiteSpace: 'nowrap' }}>{t}</b>;
  return (
    <Resumo k={k} total={4} altura={96} cartoes={[
      [sinal('Diz aí…', '#f2b632'), 'Sua vez', 'Uma coisa para cada categoria da mesa.'],
      [sinal('+2', '#b93420', '#fff'), 'Travou?', 'Troque a categoria ou leve a pilha.'],
      [<span key="j" style={{ ...caixa, fontSize: 24, lineHeight: 1 }}>⚖</span>, 'Juiz', 'Resposta forçada: avisa na 1ª, penaliza na 2ª.'],
    ]} legenda={['Duas categorias na mesa.', 'Diga uma coisa para cada uma, sem repetir.', 'Travou? Ponha uma carta da sua mão por cima e responda a nova.', 'Levou a pilha: cada carta conta contra você. Menos cartas vence.'][k]}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10, width: 'min(100%,420px)' }}>
        {[['Fruta amarela', 'manga'], [k < 2 ? 'Capital' : 'Ferramenta', k < 2 ? 'Natal' : 'serrote']].map(([c, r], i) => (
          <motion.div key={c} initial={{ rotate: -6, y: -20, opacity: 0 }} animate={{ rotate: 0, y: 0, opacity: 1 }} style={{ ...caixa, background: k === 3 && i === 1 ? '#f4b8a8' : '#fffdf7', minHeight: 84, boxShadow: k > 1 && i === 1 ? '5px 5px 0 -1px #f2b632, 5px 5px 0 1px #1b2250' : undefined }}>
            <b style={{ display: 'block', padding: '5px 4px', marginBottom: 6, borderRadius: 8, background: AZUL, color: '#f7f0df' }}>{c}</b>
            <span>{k === 1 || (k === 2 && i === 1) ? r : k === 3 && i === 1 ? '+2 cartas' : ''}</span>
          </motion.div>
        ))}
      </div>
    </Resumo>
  );
}

export function EloAnimado() {
  const k = usePasso(4, 3400);
  const cartas = [['praia', 'sol', 1], ['banco', 'nada', 9], ['onda', 'sol', 2], ['castelo', 'lua', 9], ['vela', 'lua', 3], ['fantasma', 'eclipse', 9], ['pizza', 'nada', 9], ['ilha', 'sol', 9]] as const;
  const COR = { sol: '#f7d372', lua: '#bfd6f2', nada: '#e6dcc8', eclipse: AZUL };
  return (
    <Demo resumo={[['Guia', 'Vê as cores e dá uma dica e um número'], ['Equipe', 'Aponta e abre uma carta por vez'], ['Eclipse', 'Quem abrir perde na hora']]}
      legenda={['O guia do Sol vê as cores e diz: "mar, 3".', 'A equipe abre "praia": é do Sol, pode continuar.', 'Abre "onda": também é do Sol.', 'Abre "vela": é da Lua. A vez passa.'][k]}>
      <div style={linha}>
        {cartas.map(([t, c, q]) => {
          const ver = k === 0 || k >= q;
          return <motion.div key={t} animate={{ backgroundColor: ver ? COR[c] : '#fffaf0', color: ver && c === 'eclipse' ? '#ffffff' : AZUL }} style={{ ...caixa, padding: 6, minHeight: 48, overflowWrap: 'anywhere', fontSize: 13 }}><span style={{ display: 'block', height: 20 }}>{ver && <Simbolo cor={c} />}</span><b>{t}</b></motion.div>;
        })}
      </div>
    </Demo>
  );
}

export function RabiscoAnimado() {
  const k = usePasso(4);
  const t = (n: number) => ({ initial: false as const, animate: { pathLength: k >= n ? 1 : 0, opacity: k >= n ? 1 : 0 }, transition: { duration: k >= n ? 1.2 : 0 } });
  return (
    <Demo resumo={[['Desenhe', 'Sem letras nem números'], ['Adivinhe', 'Palpites à vontade'], ['Corra', 'Acertar antes vale mais']]}
      legenda={['A palavra tem 4 letras.', 'Beto: "caixa". Ainda não.', 'Duda: "cama". Quase!', 'Ana: "casa". Acertou!'][k]}>
      <svg viewBox="0 0 200 120" style={{ display: 'block', width: 'min(100%,320px)', margin: '0 auto', background: '#fff', border: `3px solid ${AZUL}`, borderRadius: 12 }} fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.path d="M60 100V56h80v44z" stroke={AZUL} {...t(1)} />
        <motion.path d="M50 58l50-36 50 36" stroke="#d8432a" {...t(2)} />
        <motion.path d="M90 100V76h20v24" stroke="#2f74c0" {...t(3)} />
      </svg>
      <p style={{ textAlign: 'center', font: '700 22px "DM Sans",sans-serif', letterSpacing: 6, margin: '8px 0' }}>{k === 3 ? 'casa' : '____'}</p>
    </Demo>
  );
}
