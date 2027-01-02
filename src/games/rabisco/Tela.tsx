import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ALT, CORES, ESPESSURAS, Folha, LARG, MAX_BALDES, MAX_PEDACOS, NOMES_CORES, balde, codificar, figura, type Ponto } from '../../../games/rabisco/traco';

// Cor em 32 bits na ordem do ImageData (ABGR).
const RGBA = CORES.map((c) => { const n = parseInt(c.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });
function mostrar(cv: HTMLCanvasElement, f: Folha) {
  const c = cv.getContext('2d');
  if (!c) return;
  const img = c.createImageData(LARG, ALT), px = new Uint32Array(img.data.buffer);
  for (let i = 0; i < px.length; i++) px[i] = RGBA[f.px[i]];
  c.putImageData(img, 0, 0);
}
/** Guarda o que já está na folha e só aplica o que chegou depois; se algo saiu (desfazer), refaz. */
function criarPintor() {
  const folha = new Folha();
  let feitos: string[] = [];
  return (pedacos: string[]) => {
    if (feitos.length > pedacos.length || feitos.some((s, i) => s !== pedacos[i])) { folha.limpar(); feitos = []; }
    for (const s of pedacos.slice(feitos.length)) folha.aplicar(s);
    feitos = pedacos.slice();
    return folha;
  };
}
const emOrdem = (t: Record<string, string>) => Object.keys(t).sort((a, b) => Number(a) - Number(b)).map((k) => t[k]);
const FERRAMENTAS = [
  ['lapis', 'Lápis', <path d="M4 20l1-5L16 4l4 4L9 19z" />],
  ['l', 'Linha', <path d="M5 19L19 5" />],
  ['r', 'Retângulo', <rect x="4" y="6" width="16" height="12" />],
  ['e', 'Elipse', <ellipse cx="12" cy="12" rx="9" ry="7" />],
  ['b', 'Balde de tinta', <path d="M10 4l8 8-7 7-7-7 8-8M4 12h14M20 15q3 4 0 5-3-1 0-5" />],
] as const;
type Ferramenta = (typeof FERRAMENTAS)[number][0];

/** Desenho visto por quem adivinha: só acompanha o estado. */
export function Tela({ tracos }: { tracos: Record<string, string> }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [pintar] = useState(criarPintor);
  useEffect(() => { if (cv.current) mostrar(cv.current, pintar(emOrdem(tracos))); }, [tracos, pintar]);
  return <div className="rb-folha"><canvas ref={cv} className="rb-tela" width={LARG} height={ALT} role="img" aria-label="Desenho em andamento" /></div>;
}

/** Folha do artista: desenha na hora no próprio aparelho e manda os pedaços a cada 250 ms. */
export function Prancheta({ inicial, enviar, desfazer, limpar, unico }: { inicial: Record<string, string>; enviar: (s: string) => void; desfazer: () => void; limpar: () => void;
  /** Um traço só, com caneta fixa (Impostor, um traço por vez); `pecas` = quantos pedaços dele já foram. */
  unico?: { cor: number; esp: number; pecas: number; max: number; passar: () => void } }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const feitos = useRef<string[]>(emOrdem(inicial));
  // Lápis: `pts` são os que faltam mandar. Figura: `ini` até `ult`, mandada inteira ao soltar.
  const atual = useRef<{ id: number; tipo: 'lapis' | 'l' | 'r' | 'R' | 'e' | 'E'; novo: boolean; pts: Ponto[]; ini: Ponto; ult: Ponto; cor: number; esp: number } | null>(null);
  const [pintar] = useState(criarPintor);
  // Quantos pedaços já havia na folha antes do meu traço.
  const [base] = useState(() => feitos.current.length - (unico?.pecas ?? 0));
  const previa = useRef<Folha | null>(null);
  const [ferr, setFerr] = useState<Ferramenta>('lapis');
  const [cheio, setCheio] = useState(false);
  const [cor, setCor] = useState(unico?.cor ?? 0);
  const [esp, setEsp] = useState(unico?.esp ?? 0);
  const mandar = useRef(enviar);
  mandar.current = enviar;

  const pendente = () => {
    const a = atual.current;
    if (!a) return null;
    if (a.tipo === 'lapis') return a.pts.length ? codificar(a.novo, a.cor, a.esp, a.pts) : null;
    return Math.hypot(a.ult[0] - a.ini[0], a.ult[1] - a.ini[1]) < 6 ? null : figura(a.tipo, a.cor, a.esp, a.ini, a.ult);
  };
  const redesenhar = () => {
    if (!cv.current) return;
    let f = pintar(feitos.current);
    const s = pendente();
    if (s) {
      const p = (previa.current ??= new Folha());
      p.copiar(f);
      p.aplicar(s);
      f = p;
    }
    mostrar(cv.current, f);
  };
  const guardar = (s: string) => {
    if (unico ? feitos.current.length - base >= unico.max : feitos.current.length >= MAX_PEDACOS) return;
    feitos.current.push(s);
    mandar.current(s);
  };
  const descarregar = () => {
    const a = atual.current;
    if (a?.tipo !== 'lapis' || !a.pts.length) return;
    for (let i = 0; i < a.pts.length; i += 100) {
      const s = codificar(a.novo, a.cor, a.esp, a.pts.slice(i, i + 100));
      a.novo = false;
      guardar(s);
    }
    a.pts = [];
  };
  useEffect(() => {
    redesenhar();
    const id = setInterval(descarregar, 250);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ponto = (e: { clientX: number; clientY: number }): Ponto => {
    // Desconta a borda: no balde poucos pixels decidem se é dentro ou fora.
    const el = cv.current!, r = el.getBoundingClientRect();
    return [((e.clientX - r.left - el.clientLeft) / el.clientWidth) * LARG, ((e.clientY - r.top - el.clientTop) / el.clientHeight) * ALT];
  };
  const baixar = (e: PointerEvent<HTMLCanvasElement>) => {
    if (atual.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (unico && feitos.current.length > base) return;
    e.preventDefault();
    const p = ponto(e);
    if (ferr === 'b') {
      if (feitos.current.filter((s) => s[0] === 'b').length >= MAX_BALDES) return;
      const x = Math.min(LARG - 1, Math.max(0, Math.round(p[0]))), y = Math.min(ALT - 1, Math.max(0, Math.round(p[1])));
      if (pintar(feitos.current).px[y * LARG + x] !== cor) { guardar(balde(cor, p)); redesenhar(); }
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const tipo = cheio && ferr === 'r' ? 'R' : cheio && ferr === 'e' ? 'E' : ferr;
    atual.current = { id: e.pointerId, tipo, novo: true, pts: [p], ini: p, ult: p, cor, esp };
    redesenhar();
  };
  const mover = (e: PointerEvent<HTMLCanvasElement>) => {
    const a = atual.current;
    if (!a || a.id !== e.pointerId) return;
    if (a.tipo !== 'lapis') a.ult = ponto(e);
    else {
      const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const ev of evs.length ? evs : [e.nativeEvent]) {
        const p = ponto(ev);
        if (Math.hypot(p[0] - a.ult[0], p[1] - a.ult[1]) < 6) continue;
        a.pts.push(p);
        a.ult = p;
      }
    }
    redesenhar();
  };
  const soltar = (e: PointerEvent<HTMLCanvasElement>) => {
    const a = atual.current;
    if (a?.id !== e.pointerId) return;
    if (a.tipo === 'lapis') descarregar();
    else if (e.type === 'pointerup') { a.ult = ponto(e); const s = pendente(); if (s) guardar(s); }
    atual.current = null;
    redesenhar();
  };
  const voltar = () => {
    if (feitos.current.length <= (unico ? base : 0) || atual.current) return;
    while (feitos.current.length) if (feitos.current.pop()![0] !== 'c') break;
    redesenhar();
    desfazer();
  };
  const apagar = () => { if (atual.current) return; feitos.current = []; redesenhar(); limpar(); };

  return (
    <>
      <div className="rb-folha">
        <canvas ref={cv} className="rb-tela rb-tela--minha" width={LARG} height={ALT} aria-label="Área de desenho" onPointerDown={baixar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} />
      </div>
      {unico ? (
        <div className="rb-ferr" role="group" aria-label="Seu traço">
          <button type="button" className="rb-acao" disabled={!unico.pecas} onClick={voltar}>Refazer traço</button>
          <button type="button" className="rb-acao" disabled={!unico.pecas} onClick={unico.passar}>Passar a vez</button>
        </div>
      ) : <div className="rb-ferr" role="group" aria-label="Ferramentas">
        {CORES.map((c, i) => <button key={c} type="button" className="rb-cor" style={{ background: c }} aria-label={i === 1 ? 'branco (borracha)' : NOMES_CORES[i]} aria-pressed={cor === i} onClick={() => setCor(i)} />)}
        {ESPESSURAS.map((x, i) => <button key={x} type="button" className="rb-esp" aria-label={['Traço fino', 'Traço médio', 'Traço grosso'][i]} aria-pressed={esp === i} onClick={() => setEsp(i)}><i style={{ width: 6 + i * 7, height: 6 + i * 7 }} /></button>)}
        {FERRAMENTAS.map(([id, nome, icone]) => <button key={id} type="button" className="rb-esp" aria-label={nome} title={nome} aria-pressed={ferr === id} onClick={() => setFerr(id)}><svg viewBox="0 0 24 24" aria-hidden="true">{icone}</svg></button>)}
        <button type="button" className="rb-esp" aria-label="Figuras preenchidas" title="Figuras preenchidas" aria-pressed={cheio} onClick={() => setCheio(!cheio)}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" fill="currentColor" /></svg></button>
        <button type="button" className="rb-acao" onClick={voltar}>Desfazer</button>
        <button type="button" className="rb-acao" onClick={apagar}>Limpar</button>
      </div>}
    </>
  );
}
