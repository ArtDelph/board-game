// Mordaca (carta "Gag" do Wild West Show): quem fala perde 1 vida; gesto pode.
// Modulo leve: o chat (compartilhado por todos os jogos) importa daqui.

/** A Mordaca vale para `p`? Quem nao tem vida a perder fala de graca. */
export function amordacado(G: any, p: string): boolean { // eslint-disable-line @typescript-eslint/no-explicit-any
  const j = G?.jog?.[p];
  return G?.wws === 'gag' && !G.vencedor && !!j?.vivo && !j.fantasma && !j.sombra && !j.assombrado;
}

/** So emojis e gesto, nao e fala. */
export const soGesto = (t: string) => /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200D\uFE0F\s])+$/u.test(t);
