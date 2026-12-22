/** Regras puras da Vitrine (mecanica de "mostrar ou contratar"). Carta = [valor de cima, valor de baixo]; vale o de cima. */
export type Carta = [number, number];

export const inverter = (c: Carta): Carta => [c[1], c[0]];
/** Vira a mao inteira: a ordem se inverte e cada carta fica de ponta-cabeca. */
export const virarMao = (m: Carta[]): Carta[] => [...m].reverse().map(inverter);

export function baralho(n: number): Carta[] {
  const l: Carta[] = [];
  for (let a = 1; a <= 10; a++) for (let b = a + 1; b <= 10; b++) l.push([a, b]);
  if (n === 3) return l.filter(([, b]) => b !== 10);
  if (n === 2 || n === 4) return l.filter(([a, b]) => !(a === 9 && b === 10));
  return l;
}

export const porJogador: Record<number, number> = { 2: 11, 3: 12, 4: 11, 5: 9 };

/** [quantidade, 1 se for trinca/grupo, menor valor] ou null se nao for uma combinacao. */
export function forca(cartas: Carta[]): [number, number, number] | null {
  const v = cartas.map((c) => c[0]);
  if (!v.length) return null;
  const grupo = v.every((x) => x === v[0]);
  const passo = v.length > 1 ? v[1] - v[0] : 0;
  const seq = Math.abs(passo) === 1 && v.every((x, i) => i === 0 || x - v[i - 1] === passo);
  return grupo || seq ? [v.length, grupo ? 1 : 0, Math.min(...v)] : null;
}

export function vence(novas: Carta[], mesa: Carta[]) {
  const a = forca(novas);
  if (!a) return false;
  const b = forca(mesa);
  if (!b) return true;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

export function podeMostrar(mao: Carta[], mesa: Carta[]) {
  for (let i = 0; i < mao.length; i++) for (let j = i + 1; j <= mao.length; j++) if (vence(mao.slice(i, j), mesa)) return true;
  return false;
}

/** Mao e mesa depois de contratar (pegar uma ponta da mesa e encaixar na posicao pos). */
export function contratado(mao: Carta[], mesa: Carta[], lado: 'esq' | 'dir', virar: boolean, pos: number) {
  const resto = [...mesa];
  const c = lado === 'esq' ? resto.shift()! : resto.pop()!;
  const nova = [...mao];
  nova.splice(pos, 0, virar ? inverter(c) : c);
  return { mao: nova, mesa: resto };
}

/** Existe alguma contratacao que permita mostrar em seguida? */
export function podeContratarEMostrar(mao: Carta[], mesa: Carta[]) {
  for (const lado of ['esq', 'dir'] as const) for (const virar of [false, true]) for (let p = 0; p <= mao.length; p++) {
    const r = contratado(mao, mesa, lado, virar, p);
    if (mesa.length && podeMostrar(r.mao, r.mesa)) return true;
  }
  return false;
}
