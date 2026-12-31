import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { arteCarta, artePapel } from './arte';

const PAPEIS = [
  ['xerife', 'Xerife', 'À mostra. Vence sem Fora da Lei e Renegado.'],
  ['ajudante', 'Ajudante', 'Protege o Xerife. Vence com ele.'],
  ['foradalei', 'Fora da Lei', 'Vence se o Xerife cair.'],
  ['renegado', 'Renegado', 'Vence sendo o último de pé.'],
] as const;
const CARTAS = [['tiro', 'Tiro', '1 por turno'], ['errou', 'Errou!', 'desvia'], ['cerveja', 'Cerveja', '+1 vida']] as const;
const CENAS = [
  { carta: 'tiro', texto: 'Ana joga um Tiro em quem está ao alcance.', vidas: 4 },
  { carta: 'errou', texto: 'Bia responde com Errou!: nada acontece.', vidas: 4 },
  { carta: 'tiro', texto: 'Outro Tiro, e Bia sem Errou!: perde 1 vida.', vidas: 3 },
  { carta: 'cerveja', texto: 'No turno dela, Bia bebe uma Cerveja e recupera.', vidas: 4 },
];
const caixa = { border: '2px solid #1b2250', borderRadius: 12, background: '#fffaf0', padding: 10, boxShadow: '0 3px 0 #1b2250', textAlign: 'center' as const };
const fileira = { display: 'flex', flexWrap: 'wrap' as const, gap: 10, justifyContent: 'center', margin: '0 0 12px' };
const figura = (src: string | undefined, nome: string, w = 62) => (src
  ? <img src={src} alt="" width={w} height={Math.round(w * 4 / 3)} style={{ borderRadius: 8, objectFit: 'cover' }} />
  : <span style={{ ...caixa, width: w, height: w * 4 / 3, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700 }}>{nome}</span>);

export function BangAnimado() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % CENAS.length), 2600);
    return () => clearInterval(t);
  }, []);
  const c = CENAS[i];
  return (
    <MotionConfig reducedMotion="user">
      <div style={{ margin: '8px 0 16px' }}>
        <div style={fileira}>
          {PAPEIS.map(([id, nome, texto]) => (
            <figure key={id} style={{ ...caixa, margin: 0, width: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              {figura(artePapel(id), nome)}<b>{nome}</b><figcaption style={{ fontSize: 12 }}>{texto}</figcaption>
            </figure>
          ))}
        </div>
        <div style={fileira}>
          <div style={caixa}><b>1.</b> Compre 2</div>
          <div style={caixa}><b>2.</b> Jogue (1 Tiro)</div>
          <div style={caixa}><b>3.</b> Descarte até suas vidas</div>
        </div>
        <div style={fileira}>
          {CARTAS.map(([id, nome, texto]) => (
            <div key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 12 }}>{figura(arteCarta(id), nome)}<b>{nome}</b><span>{texto}</span></div>
          ))}
        </div>
        <div style={{ ...caixa, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minHeight: 180 }}>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }}>
              {figura(arteCarta(c.carta), c.carta, 72)}
            </motion.div>
          </AnimatePresence>
          <p style={{ margin: 0 }} aria-live="off">{c.texto}</p>
          <p style={{ margin: 0, color: '#d8432a', letterSpacing: 3 }} aria-label={`Bia: ${c.vidas} vidas`}>Bia {'●'.repeat(c.vidas)}{'○'.repeat(4 - c.vidas)}</p>
        </div>
      </div>
    </MotionConfig>
  );
}
