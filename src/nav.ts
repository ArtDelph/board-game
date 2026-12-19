/** Navegacao sem recarregar a pagina (mantem a chamada de voz do grupo ligada). */
export const navegar = (search: string) => {
  history.pushState(null, '', location.pathname + search);
  dispatchEvent(new Event('bg:nav'));
};
