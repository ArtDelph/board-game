import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from '../../ExplicaResumo';
import { Icone, FACCAO, arte, urlCarta } from './arte';
import type { Faccao } from '../../../games/root/tabuleiro';

const Bicho = ({ f, n }: { f: Faccao; n?: number }) => {
  const url = arte(`guerreiro-${f}`);
  return (
    <span style={{ display: 'inline-grid', justifyItems: 'center', fontSize: 12, fontWeight: 700 }}>
      <span style={{ width: 40, height: 40, borderRadius: '50%', background: FACCAO[f].cor, display: 'grid', placeItems: 'center', color: '#fff' }}>
        {url ? <img src={url} alt="" width="34" height="34" /> : FACCAO[f].letra}
      </span>{n}
    </span>
  );
};
const Linha = ({ children }: { children: React.ReactNode }) => <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', height: 80, fontWeight: 700 }}>{children}</div>;

const CENAS = [
  { legenda: 'Mova guerreiros entre clareiras ligadas, governando a origem ou o destino.', palco: <Linha><Bicho f="marquesa" n={3} /><motion.span animate={{ x: [0, 18, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>→</motion.span><span style={{ width: 54, height: 54, borderRadius: '50%', border: '4px solid #d8432a' }} /></Linha> },
  { legenda: 'Batalhe: o atacante fica com o dado maior, o defensor com o menor.', palco: <Linha><Bicho f="marquesa" n={3} /><motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8 }} style={{ fontSize: 28 }}>⚄</motion.span><span style={{ fontSize: 28 }}>⚁</span><Bicho f="aguias" n={2} /></Linha> },
  { legenda: 'Fabrique cartas com suas peças de fabricação para ganhar itens, PV e melhorias.', palco: <Linha>{urlCarta(18) && <img src={urlCarta(18)} alt="" style={{ height: 76 }} />}<span>→</span><Icone peca="bule" s={40} /><span>+2 PV</span></Linha> },
  { legenda: 'Junte 30 pontos antes dos outros.', palco: <Linha><Bicho f="alianca" /><Bicho f="malandro" /><motion.span initial={{ scale: 0.6 }} animate={{ scale: 1.2 }} style={{ fontSize: 26, color: '#d8432a' }}>30 PV</motion.span></Linha> },
];

export function RootAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return (
    <MotionConfig reducedMotion="user">
      <Resumo k={k} total={CENAS.length} legenda={CENAS[k].legenda} altura={86} cartoes={[
        [<Icone peca="tocha" s={38} />, 'A vez', 'Amanhecer, Dia e Anoitecer.'],
        [<Bicho f="marquesa" />, 'Marquesa', 'Constrói com madeira; 3 ações.'],
        [<Bicho f="aguias" />, 'Águias', 'Cumprem um Decreto que só cresce.'],
        [<Bicho f="alianca" />, 'Aliança', 'Simpatia, revoltas e oficiais.'],
        [<Bicho f="malandro" />, 'Malandro', 'Itens, missões e amizades.'],
        [<Bicho f="corvos" />, 'Corvos', 'Tramas escondidas que valem PV ao revelar.'],
        [urlCarta(1) ? <img src={urlCarta(1)} alt="" style={{ height: 46 }} /> : <Icone peca="espada" s={38} />, 'Cartas', 'Fabricar, gastar ou emboscar.'],
      ]}>
        <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{CENAS[k].palco}</motion.div>
      </Resumo>
    </MotionConfig>
  );
}
