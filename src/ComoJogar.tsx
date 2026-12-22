import { useEffect, useRef } from 'react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { PromosAnimados } from './ExplicaPromos';
import { SkullAnimado } from './ExplicaSkull';
import { DixitAnimado } from './ExplicaDixit';
import { SaboteurAnimado } from './ExplicaSaboteur';
import { ItoAnimado } from './ExplicaIto';
import { TrucoAnimado } from './ExplicaTruco';
import { BuracoAnimado } from './ExplicaBuraco';
import { SuecaAnimado } from './ExplicaSueca';
import { CachetaAnimado } from './ExplicaCacheta';
import { PoquerAnimado } from './ExplicaPoquer';
import { CopasAnimado } from './ExplicaCopas';
import { MauMauAnimado } from './ExplicaMauMau';
import { LivreAnimado } from './ExplicaLivre';
import { BlackjackAnimado } from './ExplicaBlackjack';
import { EscopaAnimado } from './ExplicaEscopa';
import { FodinhaAnimado } from './ExplicaFodinha';
import { PifeAnimado } from './ExplicaPife';
import { TrucoMineiroAnimado } from './ExplicaTrucoMineiro';
import { LoveLetterAnimado } from './ExplicaLoveLetter';
import { VitrineAnimado, ViraViraAnimado } from './ExplicaDuasFaces';
import { XadrezAnimado, DamaAnimado, ExplodingAnimado, UnstableAnimado, UnstableOficialAnimado, UnstableSoloAnimado } from './ExplicaClassicos';
import { ajuda } from '../games/ajuda';
import turno from '../assets/coup/resumo-turno.jpg';
import personagens from '../assets/coup/resumo-personagens.jpg';

/** Botão + janela "Como jogar" com o resumo das regras do jogo. */
export function ComoJogar({ jogo, nome, className = 'hp-btn', children }: { jogo: string; nome: string; className?: string; children?: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const a = ajuda[jogo];
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  if (!a) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)} {...(children ? { 'aria-label': `Como jogar ${nome}`, title: `Como jogar ${nome}` } : {})}>{children ?? `Como jogar ${nome}`}</button>
      <dialog ref={ref} onClose={() => setAberto(false)} onClick={(e) => e.target === ref.current && setAberto(false)} aria-label={`Como jogar ${nome}`}
        style={{ maxWidth: 720, width: '92vw', maxHeight: '90dvh', overflow: 'auto', border: '3px solid #1b2250', borderRadius: 16, background: '#f7f0df', color: '#1b2250', padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Como jogar {nome}</h2>
        <p><strong>Objetivo:</strong> {a.objetivo}</p>
        {jogo === 'coup' && (
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0 16px' }}>
            <img src={turno} alt="Resumo de turno do Coup" style={{ width: 'min(100%, 240px)', height: 'auto', borderRadius: 10, boxShadow: '0 4px 12px #0004' }} />
            <img src={personagens} alt="Resumo dos personagens do Coup" style={{ width: 'min(100%, 300px)', height: 'auto', borderRadius: 10, boxShadow: '0 4px 12px #0004' }} />
          </div>
        )}
        {jogo === 'coup' && (
          <>
            <PromosAnimados />
          </>
        )}
        {jogo === 'xadrez' && <XadrezAnimado />}
        {jogo === 'dama' && <DamaAnimado />}
        {jogo === 'exploding-kittens' && <ExplodingAnimado />}
        {jogo === 'unstable' && <UnstableAnimado />}
        {jogo === 'unstable-oficial' && <UnstableOficialAnimado />}
        {jogo === 'unstable-solo' && <UnstableSoloAnimado />}
        {jogo === 'vitrine' && <VitrineAnimado />}
        {jogo === 'viravira' && <ViraViraAnimado />}
        {jogo === 'skull' && <SkullAnimado />}
        {jogo === 'loveletter' && <LoveLetterAnimado />}
        {jogo === 'dixit' && <DixitAnimado />}
        {jogo === 'saboteur' && <SaboteurAnimado />}
        {jogo === 'ito' && <ItoAnimado />}
        {jogo === 'cacheta' && <CachetaAnimado />}
        {jogo === 'poquer' && <PoquerAnimado />}
        {jogo === 'copas' && <CopasAnimado />}
        {jogo === 'maumau' && <MauMauAnimado />}
        {jogo === 'livre' && <LivreAnimado />}
        {jogo === 'blackjack' && <BlackjackAnimado />}
        {jogo === 'escopa' && <EscopaAnimado />}
        {jogo === 'fodinha' && <FodinhaAnimado />}
        {jogo === 'pife' && <PifeAnimado />}
        {jogo === 'trucomineiro' && <TrucoMineiroAnimado />}
        {jogo === 'truco' && <TrucoAnimado />}
        {jogo === 'buraco' && <BuracoAnimado />}
        {jogo === 'sueca' && <SuecaAnimado />}
        <ol style={{ paddingLeft: 20, display: 'grid', gap: 6 }}>{a.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p style={{ marginBottom: 4 }}><strong>Dicas</strong></p>
        <ul style={{ paddingLeft: 20, marginTop: 0 }}>{a.dicas.map((p) => <li key={p}>{p}</li>)}</ul>
        <button type="button" className="hp-btn hp-btn--azul" autoFocus onClick={() => setAberto(false)}>Entendi</button>
      </dialog>
    </>
  );
}
