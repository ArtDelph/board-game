import { lazy, Suspense, useState } from 'react';
import { importar } from './importar';
import { Opcional } from './Opcional';

const AparenciaJanela = lazy(() => importar(() => import('./AparenciaJanela')).then((m) => ({ default: m.AparenciaJanela })));

/** Botao + janela de personalizacao (baixada sob demanda ao tocar em Personalizar). */
export function Aparencia({ className = 'hp-btn' }: { className?: string }) {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setAberto(true)}>Personalizar</button>
      {aberto && (
        <Opcional>
          <Suspense fallback={null}>
            <AparenciaJanela aoFechar={() => setAberto(false)} />
          </Suspense>
        </Opcional>
      )}
    </>
  );
}
