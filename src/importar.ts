const CHAVE = 'bg-recarga';

/** Baixa um pedaço do site. Se falhar (rede oscilou ou saiu versão nova e o arquivo antigo sumiu), tenta de novo e recarrega a página uma única vez. */
export async function importar<T>(f: () => Promise<T>): Promise<T> {
  try { return await f(); } catch {
    await new Promise((r) => setTimeout(r, 800));
    try { return await f(); } catch (e) {
      let ultima = Date.now();
      try { ultima = Number(sessionStorage.getItem(CHAVE)) || 0; } catch { /* sem armazenamento: não recarrega, evita laço */ }
      if (navigator.onLine && Date.now() - ultima > 60_000) {
        sessionStorage.setItem(CHAVE, String(Date.now()));
        location.reload();
        return new Promise<T>(() => {}); // segura a tela de carregamento até a página recarregar
      }
      throw e;
    }
  }
}
