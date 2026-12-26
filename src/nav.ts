/** Navegacao sem recarregar a pagina (mantem a chamada de voz do grupo ligada). */
export const navegar = (search: string) => {
  history.pushState(null, '', location.pathname + search);
  dispatchEvent(new Event('bg:nav'));
};

/** Atualiza a query string sem empilhar entrada no historico, sincronizando o estado do App. */
export const substituirUrl = (search: string) => {
  history.replaceState(null, '', location.pathname + search);
  dispatchEvent(new Event('bg:nav'));
};
