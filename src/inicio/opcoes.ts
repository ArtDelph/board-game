/** Opções da última sala criada, por jogo (só neste aparelho). Quem lê valida cada campo. */
const chave = (id: string) => `bg-opc:${id}`;

export function lerOpcoes(id: string): Record<string, unknown> {
  try {
    const v = JSON.parse(localStorage.getItem(chave(id)) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}

export function guardarOpcoes(id: string, v: object | null) {
  try {
    if (v) localStorage.setItem(chave(id), JSON.stringify(v));
    else localStorage.removeItem(chave(id));
  } catch { /* sem armazenamento: segue sem lembrar */ }
}
