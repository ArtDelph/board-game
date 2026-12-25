import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { nomeCarta, type Face } from './Carta';
import { CartaMesa, type Marca } from './CartaMesa';

export type ItemMao = {
  /** Único dentro da mão (cartas repetidas recebem sufixo). */
  id: string; face: Face;
  /** Identidade da carta para o movimento; padrão = id. */
  voo?: string;
  /** true = pode jogar agora (contorno dourado); false = não pode (fica apagada e explica o motivo ao tocar). */
  ok?: boolean; motivo?: string; marca?: Marca; titulo?: string;
};

/** Ids estáveis mesmo com dois baralhos: 'heart_7', 'heart_7#1'. Ignora cartas ainda ocultas. */
export function itensDe(cartas: string[]): { id: string; c: string }[] {
  const vistas = new Map<string, number>();
  return cartas.filter((c) => c !== 'x').map((c) => {
    const k = vistas.get(c) ?? 0;
    vistas.set(c, k + 1);
    return { id: k ? `${c}#${k}` : c, c };
  });
}

/**
 * Conta do leque: cartas em fileiras, com pelo menos 28 px visíveis de cada uma.
 * Não cabendo numa fileira, abre outra em vez de espremer.
 */
export function medirLeque(n: number, largura: number, vw: number, vh: number, grande?: boolean) {
  const deitado = vh <= 480;
  const base = deitado ? 54 : vw <= 480 ? 64 : vh <= 820 ? 76 : 88;
  const cw = grande && !deitado ? Math.round(base * 1.2) : base;
  const alt = cw * 1.4;
  const porLinha = Math.max(1, Math.floor((largura - cw) / 28) + 1);
  const linhas = Math.max(1, Math.ceil(n / porLinha));
  const maxAlt = Math.max(alt, vh * 0.36);
  const revela = linhas > 1 ? Math.min(Math.max(44, alt * 0.48), (maxAlt - alt) / (linhas - 1)) : 0;
  const cheia = Math.ceil(n / linhas);
  const pos = Array.from({ length: n }, (_, i) => {
    const l = Math.floor(i / cheia), k = Math.min(cheia, n - l * cheia);
    const passo = k > 1 ? Math.min(cw + 6, (largura - cw) / (k - 1)) : 0;
    return { x: (largura - cw - passo * (k - 1)) / 2 + passo * (i % cheia), y: l * revela };
  });
  return { cw, altura: alt + (linhas - 1) * revela, pos };
}

type Props = {
  itens: ItemMao[]; sel?: string[];
  /** `direto` = mouse ou teclado; no toque, o primeiro toque só levanta a carta. */
  onToque?: (id: string, direto: boolean) => void;
  /** Seletor de onde chegam cartas novas. */
  de?: string;
  /** Etiqueta do jogador, à esquerda da linha de cima. */
  eu?: ReactNode; dica?: ReactNode; extra?: ReactNode;
  grande?: boolean; vazia?: string;
};

export function Mao({ itens, sel = [], onToque, de, eu, dica, extra, grande, vazia }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const [tela, setTela] = useState({ w: 0, vw: innerWidth, vh: innerHeight });
  const [aviso, setAviso] = useState('');
  const ponteiro = useRef('');
  const chave = itens.map((i) => i.id).join();

  useLayoutEffect(() => {
    const ler = () => {
      const n = { w: caixa.current?.clientWidth ?? 0, vw: innerWidth, vh: innerHeight };
      setTela((t) => (t.w === n.w && t.vw === n.vw && t.vh === n.vh ? t : n));
    };
    ler();
    const ro = new ResizeObserver(ler);
    if (caixa.current) ro.observe(caixa.current);
    addEventListener('resize', ler);
    return () => { ro.disconnect(); removeEventListener('resize', ler); };
  }, []);
  useEffect(() => { setAviso(''); }, [chave]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(''), 3200);
    return () => clearTimeout(t);
  }, [aviso]);

  // Carta recém-comprada ganha um ponto até a mão mudar de novo.
  const antes = useRef<string[]>(itens.map((i) => i.id));
  const [nova, setNova] = useState('');
  useEffect(() => {
    const a = antes.current, chegou = itens.filter((i) => !a.includes(i.id));
    antes.current = itens.map((i) => i.id);
    setNova(chegou.length === 1 && a.length ? chegou[0].id : '');
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  const { cw, altura, pos } = medirLeque(itens.length, tela.w, tela.vw, tela.vh, grande);
  const tocar = (it: ItemMao) => {
    const direto = ponteiro.current !== 'touch' && ponteiro.current !== 'pen';
    ponteiro.current = '';
    if (it.ok === false) { setAviso(it.motivo ?? 'Esta carta não pode ser jogada agora.'); return; }
    setAviso('');
    onToque?.(it.id, direto);
  };

  return (
    <div className="mao">
      <div className="mao__topo">
        {eu}
        <p className="mao__dica" role="status" data-aviso={aviso ? '' : undefined}>{aviso || dica}</p>
        {extra}
      </div>
      <div ref={caixa} className="mao__leque" role="group" aria-label={`Sua mão, ${itens.length} cartas`} style={{ height: itens.length ? altura : 44, '--cw': `${cw}px`, '--z': 1 } as CSSProperties}>
        {!itens.length && <span className="mao__vazia">{vazia ?? 'Sem cartas na mão.'}</span>}
        {tela.w > 0 && itens.map((it, i) => (
          <button key={it.id} type="button" className="mao__carta" style={{ transform: `translate(${pos[i].x}px, ${pos[i].y}px)` }}
            aria-label={`${it.titulo ?? nomeCarta(it.face)}${it.ok === false ? ', não pode jogar' : ''}`} aria-pressed={onToque ? sel.includes(it.id) : undefined}
            aria-disabled={it.ok === false || !onToque || undefined} data-parada={!onToque || undefined} data-pode={(it.ok && !!onToque) || undefined}
            onPointerDown={(e) => { ponteiro.current = e.pointerType; }} onClick={() => tocar(it)}>
            <CartaMesa face={it.face} id={it.voo ?? it.id} de={de} atraso={Math.min(i, 13) * 18} marca={it.marca} apagada={it.ok === false}>
              {nova === it.id && <span className="mao__nova" aria-hidden="true" />}
            </CartaMesa>
          </button>
        ))}
      </div>
    </div>
  );
}
