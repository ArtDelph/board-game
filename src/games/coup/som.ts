import { useSyncExternalStore } from 'react';

/**
 * Motor de som (Web Audio): baixa latencia, variacao de tom e volume por som.
 * Arquivos em public/sons/ (Mixkit, licenca livre). Fontes em docs/sons.md.
 */
type Def = { arq: string | string[]; vol: number; varia?: number };
const DEFS = {
  distribuir: { arq: 'carta-colocar', vol: 0.5, varia: 0.12 },
  virar: { arq: 'carta-virar', vol: 0.55, varia: 0.08 },
  embaralhar: { arq: 'carta-embaralhar', vol: 0.5 },
  turno: { arq: 'carta-colocar', vol: 0.25, varia: 0.05 },
  moeda: { arq: 'moeda-unica', vol: 0.5, varia: 0.15 },
  adaga: { arq: 'carta-virar', vol: 0.6 },
  bloqueio: { arq: 'contestar-martelo', vol: 0.7 },
  // Duque
  duqueRevela: { arq: 'duque-revela', vol: 0.55 },
  moedasChuva: { arq: ['moedas-chuva', 'moedas-tilintar'], vol: 0.6, varia: 0.1 },
  moedasPremio: { arq: 'moedas-premio', vol: 0.55 },
  moedasSaco: { arq: 'moedas-saco', vol: 0.75 },
  // Contestacao
  contestar: { arq: 'contestar-martelo', vol: 0.9 },
  tensao: { arq: 'contestar-tambor', vol: 0.55 },
  verdade: { arq: 'contestar-verdade', vol: 0.6 },
  mentira: { arq: 'contestar-mentira', vol: 0.6 },
  // Perda de influencia
  perder: { arq: 'perder-impacto', vol: 0.7 },
  queimar: { arq: 'perder-fogo', vol: 0.6 },
  amassar: { arq: 'perder-amassar', vol: 0.5 },
  // Skull (reusa arquivos acima; tom ajustado no useSomSkull)
  skColocar: { arq: 'carta-colocar', vol: 0.4, varia: 0.15 },
  skAposta: { arq: 'moeda-unica', vol: 0.4, varia: 0.08 },
  skPassar: { arq: 'perder-amassar', vol: 0.25, varia: 0.12 },
  skRosa: { arq: 'carta-virar', vol: 0.5, varia: 0.1 },
  skCaveira: { arq: 'contestar-mentira', vol: 0.6 },
  skBaque: { arq: 'perder-impacto', vol: 0.55, varia: 0.05 },
  skSucesso: { arq: 'contestar-verdade', vol: 0.55 },
  skPerda: { arq: 'perder-fogo', vol: 0.45, varia: 0.08 },
  skVitoria: { arq: 'moedas-premio', vol: 0.55 },
  skVez: { arq: 'carta-colocar', vol: 0.2, varia: 0.05 },
  ekCompra: { arq: 'carta-virar', vol: 0.35, varia: 0.1 },
  ekJogar: { arq: 'carta-colocar', vol: 0.4, varia: 0.12 },
  ekNope: { arq: 'contestar-martelo', vol: 0.55, varia: 0.06 },
  ekCancela: { arq: 'perder-amassar', vol: 0.4, varia: 0.08 },
  ekExplode: { arq: 'perder-fogo', vol: 0.65, varia: 0.05 },
  ekDefuse: { arq: 'contestar-verdade', vol: 0.5, varia: 0.05 },
  ekImplo: { arq: 'contestar-tambor', vol: 0.55 },
  ekAtaque: { arq: 'perder-impacto', vol: 0.45, varia: 0.08 },
  ekPular: { arq: 'carta-virar', vol: 0.4, varia: 0.1 },
  ekInverter: { arq: 'carta-embaralhar', vol: 0.3, varia: 0.1 },
  ekEmbaralhar: { arq: 'carta-embaralhar', vol: 0.45, varia: 0.06 },
  ekElimina: { arq: 'perder-impacto', vol: 0.6, varia: 0.04 },
  ekRevive: { arq: 'moedas-premio', vol: 0.4, varia: 0.05 },
  ekVitoria: { arq: 'moedas-premio', vol: 0.55 },
  // Truco (reusa os arquivos acima)
  trTambor: { arq: 'contestar-tambor', vol: 0.6 },
  trPancada: { arq: 'perder-impacto', vol: 0.6, varia: 0.05 },
  trAceita: { arq: 'contestar-martelo', vol: 0.75 },
  trCorre: { arq: 'perder-amassar', vol: 0.5, varia: 0.08 },
  trGanha: { arq: 'moedas-premio', vol: 0.45 },
  trPerde: { arq: 'contestar-mentira', vol: 0.4 },
  trCarta: { arq: 'carta-colocar', vol: 0.45, varia: 0.12 },
  trEmbaralha: { arq: 'carta-embaralhar', vol: 0.4, varia: 0.06 },
  trSinal: { arq: 'moeda-unica', vol: 0.22, varia: 0.05 },
  ekVez: { arq: 'carta-colocar', vol: 0.2, varia: 0.05 },
  // Aviso de vez (todos os jogos) e efeitos de faroeste/palco
  suaVez: { arq: 'suaVez', vol: 0.5, varia: 0.02 },
  tiro: { arq: 'tiro', vol: 0.55, varia: 0.1 },
  ricochete: { arq: 'ricochete', vol: 0.35, varia: 0.16 },
  impacto: { arq: 'impacto', vol: 0.55, varia: 0.1 },
  palco: { arq: 'palco', vol: 0.4, varia: 0.12 },
} satisfies Record<string, Def>;
export type NomeSom = keyof typeof DEFS;

const BASE = `${import.meta.env.BASE_URL}sons/`;
const CHAVE = 'bg:som';

// ---------- config (mudo/volume) com store externo p/ React ----------
type Config = { mudo: boolean; volume: number; timbre?: string };
/** Timbre escolhido em Personalizar: velocidade do som e corte dos agudos. */
export const TIMBRES: [string, string, number, number][] = [['', 'Original', 1, 0], ['feltro', 'Abafado', 0.95, 1600], ['madeira', 'Grave', 0.75, 0], ['brinquedo', 'Agudo', 1.35, 0]];
let config: Config = (() => {
  try {
    return { mudo: false, volume: 0.8, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') };
  } catch {
    return { mudo: false, volume: 0.8 };
  }
})();
const ouvintes = new Set<() => void>();
export function setSom(p: Partial<Config>) {
  config = { ...config, ...p };
  localStorage.setItem(CHAVE, JSON.stringify(config));
  if (master && ctx) master.gain.setTargetAtTime(config.mudo ? 0 : config.volume, ctx.currentTime, 0.05);
  ouvintes.forEach((f) => f());
}
export function useSom(): Config {
  return useSyncExternalStore((f) => (ouvintes.add(f), () => ouvintes.delete(f)), () => config, () => config);
}

// ---------- audio ----------
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function ac(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = config.mudo ? 0 : config.volume;
    master.connect(ctx.destination);
    // Politica de autoplay: destrava no primeiro gesto.
    const destravar = () => ctx?.state === 'suspended' && ctx.resume();
    window.addEventListener('pointerdown', destravar, { passive: true });
    window.addEventListener('keydown', destravar);
  }
  return ctx;
}

const cache = new Map<string, Promise<AudioBuffer | null>>();
function carregar(arq: string) {
  let p = cache.get(arq);
  if (!p) {
    const c = ac();
    p = c
      ? fetch(`${BASE}${arq}.mp3`)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((b) => c.decodeAudioData(b))
          .catch(() => null)
      : Promise.resolve(null);
    cache.set(arq, p);
  }
  return p;
}
const arquivos = (d: Def) => (Array.isArray(d.arq) ? d.arq : [d.arq]);

export function precarregarSons() {
  Object.values(DEFS).forEach((d) => arquivos(d).forEach(carregar));
}

/** `atraso` em segundos; `tom` multiplica a velocidade (1 = normal). */
export function playSom(nome: NomeSom, o: { vol?: number; atraso?: number; tom?: number } = {}): void {
  const c = ac();
  if (!c || !master) return;
  if (c.state === 'suspended') void c.resume();
  const d: Def = DEFS[nome];
  const lista = arquivos(d);
  const arq = lista[Math.floor(Math.random() * lista.length)];
  const pedido = c.currentTime;
  void carregar(arq).then((buf) => {
    if (!buf || !master) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const [, , velocidade, corte] = TIMBRES.find((t) => t[0] === config.timbre) ?? TIMBRES[0];
    src.playbackRate.value = velocidade * (o.tom ?? 1) * (1 + (Math.random() - 0.5) * (d.varia ?? 0));
    const g = c.createGain();
    g.gain.value = d.vol * (o.vol ?? 1);
    if (corte) {
      const filtro = c.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = corte;
      src.connect(filtro).connect(g).connect(master);
    } else src.connect(g).connect(master);
    src.start(Math.max(c.currentTime, pedido + (o.atraso ?? 0)));
  });
}

// ---------- ambiente (loop do cenario) ----------
let amb: { src: AudioBufferSourceNode; g: GainNode; arq: string } | null = null;
export function tocarAmbiente(arq: string | null, vol = 0.18) {
  const c = ac();
  if (!c || !master || amb?.arq === arq) return;
  if (amb) {
    const velho = amb;
    velho.g.gain.setTargetAtTime(0, c.currentTime, 0.4);
    setTimeout(() => velho.src.stop(), 2000);
    amb = null;
  }
  if (!arq) return;
  void carregar(arq).then((buf) => {
    if (!buf || !master || amb?.arq === arq) return;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(vol, c.currentTime, 1);
    src.connect(g).connect(master);
    src.start();
    amb = { src, g, arq };
  });
}
