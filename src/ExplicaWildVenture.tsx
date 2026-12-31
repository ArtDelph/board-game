import { motion, MotionConfig } from 'motion/react';
import { Resumo, usePasso } from './ExplicaResumo';
import { arte } from '../assets/wildventure';

const CENAS: [string[], string][] = [
  [['ap-corvo', 'ap-sapo', 'ap-coelho'], 'Cada um escolhe um aprendiz antes de começar.'],
  [['ninho', 'vitoria-regia', 'toca'], 'No turno, faça 2 ações: jogar uma carta ou ativar uma.'],
  [['eq-ce1', 'pr-co1', 'sa1'], 'Equipamentos pagam quem cumpre a condição; prédios ajudam o dono.'],
  [['co1', 'sa3', 'ce3'], 'Guarde as três espécies: menor grupo vezes o maior.'],
];

const Icone = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#1b2250" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

export function WildVentureAnimado() {
  const k = usePasso(CENAS.length, 3200);
  return <MotionConfig reducedMotion="user"><Resumo k={k} total={CENAS.length} legenda={CENAS[k][1]} altura={110} cartoes={[
    [<Icone d="M5 4h11v14H5zM8 7h11v14H8" />, 'Seu turno', '2 ações: jogar ou ativar.'],
    [<Icone d="M4 19c4-1 3-7 8-8s3-6 8-7M4 19h.01M20 4h.01" />, 'Aventura', 'Ande pela trilha e pegue o prêmio.'],
    [<Icone d="M7 4h10v5a5 5 0 0 1-10 0zM12 14v4M8 20h8" />, 'Pontos', 'Habitantes, prédios e equipamentos.'],
  ]}><motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>{CENAS[k][0].map((n) => (arte(n) ? <img key={n} src={arte(n)} alt="" style={{ width: '30%', maxWidth: 130, borderRadius: 8 }} /> : <Icone key={n} d="M5 4h14v16H5z" />))}</motion.div></Resumo></MotionConfig>;
}
