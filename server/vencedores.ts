/** Assentos vencedores a partir do ctx.gameover (os jogos usam `vencedores` ou só `winner`). */
export const vencedoresDe = (go: any): Set<string> => new Set<string>((go?.vencedores ?? (go?.winner !== undefined ? [go.winner] : [])).map(String));
