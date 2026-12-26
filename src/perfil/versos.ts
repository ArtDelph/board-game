/** Versos de carta desenhados em SVG, na mesma proporção dos PNGs do baralho (338x489). */
const carta = (fundo: string, padrao: string, centro: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="338" height="489" viewBox="0 0 338 489">` +
    `<rect x="2" y="2" width="334" height="485" rx="22" fill="#f7f0df" stroke="#1b2250" stroke-width="4"/>` +
    `<defs>${padrao}</defs>` +
    `<rect x="22" y="22" width="294" height="445" rx="12" fill="${fundo}"/>` +
    `<rect x="22" y="22" width="294" height="445" rx="12" fill="url(#p)" stroke="#1b2250" stroke-width="4"/>` +
    `${centro}</svg>`,
  )}`;

const padrao = (lado: number, desenho: string) => `<pattern id="p" width="${lado}" height="${lado}" patternUnits="userSpaceOnUse">${desenho}</pattern>`;
const selo = (miolo: string) => `<circle cx="169" cy="244" r="66" fill="#f7f0df" stroke="#1b2250" stroke-width="5"/>${miolo}`;

export const VERSOS_DESENHADOS: Record<string, { nome: string; src: string }> = {
  estrelas: {
    nome: 'Noite estrelada',
    src: carta('#1b2250', padrao(48, '<path d="M12 4l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z" fill="#f2b632"/><circle cx="36" cy="34" r="2.5" fill="#f7f0df"/>'),
      selo('<path d="M190 281a42 42 0 1 1 0-74 34 34 0 1 0 0 74z" fill="#f2b632" stroke="#1b2250" stroke-width="4"/>')),
  },
  ondas: {
    nome: 'Ondas',
    src: carta('#0e8c99', padrao(40, '<path d="M0 20q10-12 20 0t20 0" fill="none" stroke="#f7f0df" stroke-width="4"/>'),
      selo('<path d="M125 250q22-28 44 0t44 0M125 276q22-28 44 0t44 0" fill="none" stroke="#0e8c99" stroke-width="9" stroke-linecap="round"/><circle cx="169" cy="212" r="15" fill="#d8432a"/>')),
  },
  xadrez: {
    nome: 'Piquenique',
    src: carta('#d8432a', padrao(44, '<path d="M0 0h22v44H0z" fill="#f7f0df" opacity=".28"/><path d="M0 0h44v22H0z" fill="#f7f0df" opacity=".28"/>'),
      selo('<path d="M169 279c-60-38-36-90 0-56 36-34 60 18 0 56z" fill="#d8432a" stroke="#1b2250" stroke-width="4"/>')),
  },
  folhas: {
    nome: 'Jardim',
    src: carta('#1f8a55', padrao(52, '<path d="M8 24C8 10 22 8 24 8c0 14-8 18-16 16z" fill="#bfe0c3"/><path d="M34 46c0-12 12-14 14-14 0 12-6 16-14 14z" fill="#f7f0df" opacity=".6"/>'),
      selo('<g fill="#f2b632" stroke="#1b2250" stroke-width="4"><circle cx="169" cy="212" r="22"/><circle cx="201" cy="235" r="22"/><circle cx="189" cy="272" r="22"/><circle cx="149" cy="272" r="22"/><circle cx="137" cy="235" r="22"/></g><circle cx="169" cy="244" r="20" fill="#d8432a" stroke="#1b2250" stroke-width="4"/>')),
  },
};
