import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { arte } from './games/bangduel/arte';

const CENAS: { legenda: string; cartas: string[] }[] = [
  { legenda: 'Dois personagens em jogo: um na frente, outro protegido na retaguarda.', cartas: ['tex_killer', 'wyatt_earp'] },
  { legenda: 'Atire no ativo adversário: 1 carta BANG! por turno.', cartas: ['colt', 'toco_ramirez'] },
  { legenda: 'O alvo evita com Mancato!, Barril ou Chapéu, ou perde 1 de vida.', cartas: ['mancato', 'barile', 'cappello'] },
  { legenda: 'Troque de posição na hora certa para usar outra habilidade.', cartas: ['acqua', 'annie_oakey'] },
];

export function BangDuelAnimado() {
  const k = usePasso(CENAS.length, 3200);
  const icone = (n: string) => <img src={arte(n)} alt="" style={{ height: 44, borderRadius: 4 }} />;
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={130}
        cartoes={[[icone('colt'), 'Seu turno', 'Compre 2, jogue, descarte até a sua vida.'], [icone('wild_bill'), 'Personagens', 'Ativo age; retaguarda espera.'], [icone('mirino'), 'Vitória', 'Derrube todos do outro lado.']]}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
          {CENAS[k].cartas.map((n, i) => <motion.img key={`${k}-${n}`} src={arte(n)} alt="" style={{ height: 124, borderRadius: 6 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} />)}
        </div>
      </Resumo>
    </MotionConfig>
  );
}
