import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ALT, CORES, ESPESSURAS, LARG, NOMES_CORES, codificar, decodificar, type Ponto } from '../../../games/rabisco/traco';

function pintar(cv: HTMLCanvasElement, pedacos: string[]) {
  const c = cv.getContext('2d');
  if (!c) return;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, LARG, ALT);
  c.lineCap = c.lineJoin = 'round';
  let ult: Ponto | null = null;
  for (const s of pedacos) {
    const { cor, esp, pts } = decodificar(s);
    c.strokeStyle = cor;
    c.lineWidth = esp;
    c.beginPath();
    const ini: Ponto = s[0] === 'c' && ult ? ult : pts[0];
    c.moveTo(ini[0], ini[1]);
    // O segundo ponto quase igual faz um toque simples virar uma bolinha.
    c.lineTo(ini[0] + 0.01, ini[1]);
    for (const [x, y] of pts) c.lineTo(x, y);
    c.stroke();
    ult = pts[pts.length - 1];
  }
}
const emOrdem = (t: Record<string, string>) => Object.keys(t).sort((a, b) => Number(a) - Number(b)).map((k) => t[k]);

/** Desenho visto por quem adivinha: só acompanha o estado. */
export function Tela({ tracos }: { tracos: Record<string, string> }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (cv.current) pintar(cv.current, emOrdem(tracos)); }, [tracos]);
  return <canvas ref={cv} className="rb-tela" width={LARG} height={ALT} role="img" aria-label="Desenho em andamento" />;
}

/** Folha do artista: desenha na hora no próprio aparelho e manda os pedaços a cada 250 ms. */
export function Prancheta({ inicial, enviar, desfazer, limpar }: { inicial: Record<string, string>; enviar: (s: string) => void; desfazer: () => void; limpar: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const feitos = useRef<string[]>(emOrdem(inicial));
  const atual = useRef<{ id: number; novo: boolean; pts: Ponto[]; ult: Ponto; cor: number; esp: number } | null>(null);
  const [cor, setCor] = useState(0);
  const [esp, setEsp] = useState(0);
  const mandar = useRef(enviar);
  mandar.current = enviar;

  const redesenhar = () => {
    const a = atual.current;
    if (cv.current) pintar(cv.current, a?.pts.length ? [...feitos.current, codificar(a.novo, a.cor, a.esp, a.pts)] : feitos.current);
  };
  const descarregar = () => {
    const a = atual.current;
    if (!a?.pts.length) return;
    for (let i = 0; i < a.pts.length; i += 100) {
      const s = codificar(a.novo, a.cor, a.esp, a.pts.slice(i, i + 100));
      a.novo = false;
      feitos.current.push(s);
      mandar.current(s);
    }
    a.pts = [];
  };
  useEffect(() => {
    redesenhar();
    const id = setInterval(descarregar, 250);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ponto = (e: { clientX: number; clientY: number }): Ponto => {
    const r = cv.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * LARG, ((e.clientY - r.top) / r.height) * ALT];
  };
  const baixar = (e: PointerEvent<HTMLCanvasElement>) => {
    if (atual.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = ponto(e);
    atual.current = { id: e.pointerId, novo: true, pts: [p], ult: p, cor, esp };
    redesenhar();
  };
  const mover = (e: PointerEvent<HTMLCanvasElement>) => {
    const a = atual.current;
    if (!a || a.id !== e.pointerId) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e.nativeEvent]) {
      const p = ponto(ev);
      if (Math.hypot(p[0] - a.ult[0], p[1] - a.ult[1]) < 6) continue;
      a.pts.push(p);
      a.ult = p;
    }
    redesenhar();
  };
  const soltar = (e: PointerEvent<HTMLCanvasElement>) => {
    if (atual.current?.id !== e.pointerId) return;
    descarregar();
    atual.current = null;
  };
  const voltar = () => {
    if (!feitos.current.length || atual.current) return;
    while (feitos.current.length) if (feitos.current.pop()![0] === 'n') break;
    redesenhar();
    desfazer();
  };
  const apagar = () => { if (atual.current) return; feitos.current = []; redesenhar(); limpar(); };

  return (
    <>
      <canvas ref={cv} className="rb-tela rb-tela--minha" width={LARG} height={ALT} aria-label="Área de desenho" onPointerDown={baixar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} />
      <div className="rb-ferr" role="group" aria-label="Ferramentas">
        {CORES.map((c, i) => <button key={c} type="button" className="rb-cor" style={{ background: c }} aria-label={i === 1 ? 'branco (borracha)' : NOMES_CORES[i]} aria-pressed={cor === i} onClick={() => setCor(i)} />)}
        {ESPESSURAS.map((x, i) => <button key={x} type="button" className="rb-esp" aria-label={['Traço fino', 'Traço médio', 'Traço grosso'][i]} aria-pressed={esp === i} onClick={() => setEsp(i)}><i style={{ width: 6 + i * 7, height: 6 + i * 7 }} /></button>)}
        <button type="button" className="rb-acao" onClick={voltar}>Desfazer</button>
        <button type="button" className="rb-acao" onClick={apagar}>Limpar</button>
      </div>
    </>
  );
}
