import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PISTAS, porId, type Casa } from '../../../games/olimpiada/dados';
import type { OlimpiadaState } from '../../../games/olimpiada/game';
import { Retrato } from './arte';

/** Saltos maiores que isto (teleporte, troca) vão direto, sem passar casa por casa. */
const SALTO = 8;
const PASSO_MS = 170;

/** Posições mostradas: seguem as reais uma casa por vez. Só visual. */
function useAndar(n: number, alvo: Record<string, number>) {
  const parado = useReducedMotion();
  const [visto, setVisto] = useState({ n, pos: alvo });
  const mesma = visto.n === n;
  const pos: Record<string, number> = {};
  for (const id in alvo) pos[id] = !parado && mesma ? visto.pos[id] ?? alvo[id] : alvo[id];
  const andando = Object.keys(alvo).filter((id) => pos[id] !== alvo[id]);

  const chave = `${n}:${JSON.stringify(alvo)}`;
  const onde = JSON.stringify(pos);
  useEffect(() => {
    if (!andando.length) {
      if (!mesma || JSON.stringify(visto.pos) !== JSON.stringify(alvo)) setVisto({ n, pos: alvo });
      return;
    }
    const t = setTimeout(() => {
      const prox = { ...pos };
      for (const id of andando) {
        const falta = alvo[id] - prox[id];
        prox[id] = Math.abs(falta) > SALTO ? alvo[id] : prox[id] + Math.sign(falta);
      }
      setVisto({ n, pos: prox });
    }, PASSO_MS);
    return () => clearTimeout(t);
  }, [chave, onde]); // eslint-disable-line react-hooks/exhaustive-deps

  return { pos, andando };
}

/** Anel de 13×5 (em pé nas telas estreitas), no sentido horário a partir do canto de cima. */
function lugarDe(i: number): [number, number] {
  if (i <= 12) return [i + 1, 1];
  if (i <= 15) return [13, i - 11];
  if (i <= 28) return [29 - i, 5];
  return [1, 33 - i];
}
const vars = (c: number, l: number) => ({ '--c': c, '--l': l }) as CSSProperties;

const tipoDe = (casa: Casa | undefined) => (casa?.tropeco ? 'tropeco' : casa?.estrela ? 'estrela' : casa?.seta ? 'seta' : casa?.redemoinho !== undefined ? 'giro' : undefined);

export function Pista({ G, cor, aoVer, children }: { G: OlimpiadaState; cor: (dono: string) => number; aoVer: (id: string) => void; children: ReactNode }) {
  const R = G.R!;
  const p = PISTAS[R.pista];
  const casaDe = (pos: number) => Math.max(0, Math.min(p.fim, R.invertida ? p.fim - pos : pos));
  const { pos, andando } = useAndar(R.n, Object.fromEntries(R.vagas.map((v) => [v.carta, casaDe(v.pos)])));
  const vez = G.fase === 'corrida' ? R.vagas[R.vez]?.carta : null;
  // Pares de redemoinho ganham a mesma cor.
  const pares = Object.keys(p.casas).map(Number).filter((i) => (p.casas[i].redemoinho ?? -1) > i).sort((a, b) => a - b);

  return (
    <div className="ol-pista" data-pista={p.id} aria-label={`Pista ${p.nome}`}>
      {Array.from({ length: p.fim + 1 }, (_, i) => {
        const casa = p.casas[i];
        const tipo = i === 0 ? 'largada' : i === p.fim ? 'chegada' : tipoDe(casa);
        const aqui = R.vagas.filter((v) => (!v.fora || v.lugar) && pos[v.carta] === i);
        const fera = R.feraSolta !== null && casaDe(R.feraSolta) === i;
        const marca = i === 0 ? 'Largada' : i === p.fim ? 'Chegada' : casa?.tropeco ? '✖ cai' : casa?.estrela ? '★ +1'
          : casa?.seta ? `${casa.seta > 0 ? '»+' : '«−'}${Math.abs(casa.seta)}` : casa?.redemoinho !== undefined ? `◎ ${casa.redemoinho}`
            : i === p.reviravolta ? '🌀' : i === p.curva1 ? '1ª curva' : i === p.curva2 ? '2ª curva' : '';
        const ponto = R.pinhata.includes(R.invertida ? p.fim - i : i);
        const par = casa?.redemoinho !== undefined ? pares.indexOf(Math.min(i, casa.redemoinho)) : undefined;
        const total = aqui.length + (fera ? 1 : 0);
        return (
          <div key={i} className="ol-casa" style={vars(...lugarDe(i))} data-tipo={tipo} data-par={par}
            data-curva={i === p.curva1 || i === p.curva2 || undefined} data-lotacao={total > 4 ? 'cheia' : total > 2 ? 'media' : total}>
            <small><i>{i}</i>{marca && <b>{marca}</b>}{ponto && <b className="ol-ponto">•1</b>}</small>
            <div className="ol-fichas">
              {aqui.map((v) => (
                <motion.button layoutId={`ol-${v.carta}`} transition={{ type: 'spring', stiffness: 520, damping: 34 }} key={v.carta} type="button" className="ol-ficha"
                  data-assento={v.dono} data-cor={cor(v.dono)} data-vez={v.carta === vez || undefined} data-andando={andando.includes(v.carta) || undefined}
                  data-caido={v.caido || undefined} data-chegou={v.lugar || undefined} onClick={() => aoVer(v.carta)} title={porId[v.carta].nome}>
                  <span><Retrato id={v.fera ? 'lobisboca-fera' : v.carta} vivo /></span>
                  {v.javalis > 0 && <i><Retrato id="javali-montaria" vivo />{v.javalis > 1 ? v.javalis : ''}</i>}
                </motion.button>
              ))}
              {fera && <span className="ol-ficha" title="Lobisboca solto"><span><Retrato id="lobisboca-fera" vivo /></span></span>}
            </div>
          </div>
        );
      })}
      <div className="ol-casa ol-partida" style={vars(...lugarDe(31))} aria-hidden="true" />
      <div className="ol-centro">{children}</div>
    </div>
  );
}

const PINTAS: Record<number, number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

/** Face do dado: pintas de 1 a 6; outros valores em número. */
export function Face({ valor }: { valor: number }) {
  const pintas = PINTAS[valor];
  return (
    <span className="ol-face" role="img" aria-label={`Dado ${valor}`}>
      {pintas ? Array.from({ length: 9 }, (_, i) => <i key={i} data-on={pintas.includes(i) || undefined} />) : <b>{valor}</b>}
    </span>
  );
}
