// Sons próprios, sintetizados na hora (sem arquivos).
export type SomPavio = 'chiado' | 'passa' | 'nao' | 'vida' | 'estouro';
let ac: AudioContext | null = null;

function nota(a: AudioContext, f: number, t: number, dur: number, vol: number, tipo: OscillatorType = 'triangle', ate = f) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur);
}
function ruido(a: AudioContext, dur: number, vol: number, freq: number) {
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b;
  f.frequency.value = freq;
  f.type = freq > 2000 ? 'highpass' : 'lowpass';
  g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination);
  s.start();
}

export function tocar(som: SomPavio, volume: number) {
  if (!volume || typeof AudioContext === 'undefined') return;
  ac ??= new AudioContext();
  if (ac.state === 'suspended') void ac.resume();
  const t = ac.currentTime, v = 0.3 * volume;
  if (som === 'chiado') ruido(ac, 0.12, v * 0.35, 5000);
  if (som === 'passa') { nota(ac, 520, t, 0.09, v); nota(ac, 780, t + 0.08, 0.12, v); }
  if (som === 'nao') nota(ac, 180, t, 0.22, v * 0.7, 'square', 120);
  if (som === 'vida') [523, 659, 784, 1047].forEach((f, i) => nota(ac!, f, t + i * 0.09, 0.18, v));
  if (som === 'estouro') { ruido(ac, 0.9, Math.min(1, v * 3), 900); nota(ac, 140, t, 0.5, v * 1.5, 'sine', 35); }
}
