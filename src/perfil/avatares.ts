/** Avatares desenhados para o site. Viram JPEG 128px (o mesmo formato da foto enviada). */
const svg = (fundo: string, desenho: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128" stroke="#1b2250" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0h128v128H0z" fill="${fundo}" stroke="none"/>${desenho}</svg>`)}`;

const olhos = (y: number, d = 18) => `<g fill="#1b2250" stroke="none"><circle cx="${64 - d}" cy="${y}" r="6"/><circle cx="${64 + d}" cy="${y}" r="6"/></g>`;

export const AVATARES = [
  { id: 'gato', nome: 'Gato', src: svg('#f2b632', `<path d="M28 62L26 24l26 18h24l26-18-2 38c8 30-14 46-36 46S20 92 28 62z" fill="#f7f0df"/>${olhos(70)}<path d="M58 84l6 6 6-6M20 80l18 4M20 96l18-4M108 80l-18 4M108 96l-18-4" fill="none"/>`) },
  { id: 'raposa', nome: 'Raposa', src: svg('#bfe0c3', `<path d="M22 22l30 22h24l30-22-4 48-38 42-38-42z" fill="#e0702f"/><path d="M26 70l38 42 38-42c-18-2-30 8-38 18-8-10-20-20-38-18z" fill="#f7f0df"/>${olhos(64)}<circle cx="64" cy="106" r="7" fill="#1b2250"/>`) },
  { id: 'sapo', nome: 'Sapo', src: svg('#e4eefb', `<circle cx="40" cy="44" r="20" fill="#3fae6c"/><circle cx="88" cy="44" r="20" fill="#3fae6c"/><ellipse cx="64" cy="78" rx="46" ry="32" fill="#3fae6c"/>${olhos(44, 24)}<path d="M38 80q26 22 52 0" fill="none"/>`) },
  { id: 'coruja', nome: 'Coruja', src: svg('#1b2250', `<path d="M24 34l20 6h40l20-6v46c0 22-18 34-40 34S24 102 24 80z" fill="#a9744a"/><circle cx="47" cy="62" r="18" fill="#f7f0df"/><circle cx="81" cy="62" r="18" fill="#f7f0df"/>${olhos(62, 17)}<path d="M56 78h16l-8 14z" fill="#f2b632"/>`) },
  { id: 'urso', nome: 'Urso', src: svg('#d8432a', `<circle cx="32" cy="38" r="17" fill="#c48d5c"/><circle cx="96" cy="38" r="17" fill="#c48d5c"/><circle cx="64" cy="70" r="42" fill="#c48d5c"/><ellipse cx="64" cy="86" rx="20" ry="16" fill="#f7f0df"/>${olhos(62, 17)}<circle cx="64" cy="80" r="6" fill="#1b2250"/><path d="M64 86v8" fill="none"/>`) },
  { id: 'lua', nome: 'Lua', src: svg('#3b4590', `<circle cx="62" cy="66" r="42" fill="#f7e7a8"/><g fill="none"><path d="M42 62q6 6 12 0M72 62q6 6 12 0M50 84q12 10 26 0"/></g><path d="M104 18l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#f2b632" stroke="none"/>`) },
  { id: 'dado', nome: 'Dado', src: svg('#8fbe9a', `<g transform="rotate(-10 64 64)"><rect x="28" y="28" width="72" height="72" rx="14" fill="#fff"/><g fill="#d8432a" stroke="none"><circle cx="46" cy="46" r="7"/><circle cx="82" cy="46" r="7"/><circle cx="64" cy="64" r="7"/><circle cx="46" cy="82" r="7"/><circle cx="82" cy="82" r="7"/></g></g>`) },
  { id: 'pinguim', nome: 'Pinguim', src: svg('#e4eefb', `<ellipse cx="64" cy="72" rx="40" ry="48" fill="#1b2250"/><path d="M38 66c0-22 22-22 26-8 4-14 26-14 26 8 4 26-8 44-26 44S34 92 38 66z" fill="#fff"/>${olhos(64, 14)}<path d="M54 76h20l-10 12z" fill="#f2b632"/>`) },
  { id: 'panda', nome: 'Panda', src: svg('#bfe0c3', `<circle cx="32" cy="36" r="17" fill="#1b2250"/><circle cx="96" cy="36" r="17" fill="#1b2250"/><circle cx="64" cy="70" r="43" fill="#fff"/><ellipse cx="45" cy="66" rx="13" ry="16" fill="#1b2250"/><ellipse cx="83" cy="66" rx="13" ry="16" fill="#1b2250"/><g fill="#fff" stroke="none"><circle cx="46" cy="64" r="5"/><circle cx="82" cy="64" r="5"/></g><circle cx="64" cy="86" r="6" fill="#1b2250"/><path d="M54 96q10 8 20 0" fill="none"/>`) },
  { id: 'coelho', nome: 'Coelho', src: svg('#d6458f', `<ellipse cx="46" cy="34" rx="13" ry="30" fill="#fff"/><ellipse cx="82" cy="34" rx="13" ry="30" fill="#fff"/><circle cx="64" cy="82" r="36" fill="#fff"/>${olhos(76, 15)}<path d="M58 90h12l-6 7zM64 97v6M54 106q10 6 20 0" fill="none"/>`) },
  { id: 'polvo', nome: 'Polvo', src: svg('#0e8c99', `<path d="M28 74c-4-70 76-70 72 0l12 30q-12 10-20-8-4 22-18 12-10 14-20 0-14 10-18-12-8 18-20 8z" fill="#f4a0a0"/>${olhos(62, 15)}<path d="M54 80q10 9 20 0" fill="none"/>`) },
  { id: 'robo', nome: 'Robô', src: svg('#f2b632', `<path d="M64 34V18" fill="none"/><circle cx="64" cy="16" r="7" fill="#d8432a"/><rect x="24" y="34" width="80" height="72" rx="16" fill="#c9d3e0"/><rect x="38" y="50" width="52" height="24" rx="12" fill="#1b2250"/><g fill="#7ff0d0" stroke="none"><circle cx="52" cy="62" r="6"/><circle cx="76" cy="62" r="6"/></g><path d="M46 90h36M56 84v12M72 84v12" fill="none"/>`) },
  { id: 'cogumelo', nome: 'Cogumelo', src: svg('#8fbe9a', `<path d="M48 70h32v34q-16 12-32 0z" fill="#fff"/><path d="M18 72c0-68 92-68 92 0z" fill="#d8432a"/><g fill="#fff" stroke="none"><circle cx="42" cy="52" r="8"/><circle cx="68" cy="34" r="9"/><circle cx="90" cy="56" r="7"/></g>${olhos(86, 9)}`) },
  { id: 'sol', nome: 'Sol', src: svg('#cfe6f7', `<path d="M64 10v14M64 104v14M10 64h14M104 64h14M26 26l10 10M92 92l10 10M102 26L92 36M36 92l-10 10" fill="none"/><circle cx="64" cy="64" r="32" fill="#f2b632"/>${olhos(60, 12)}<path d="M50 74q14 14 28 0" fill="none"/>`) },
  { id: 'barco', nome: 'Barco', src: svg('#e4eefb', `<path d="M62 18v60H28z" fill="#fff"/><path d="M70 32l30 46H70z" fill="#d8432a"/><path d="M20 84h90l-18 22H36z" fill="#7a4a26"/><path d="M14 114q12-10 24 0t24 0 24 0 24 0" fill="none" stroke="#1f6fd6"/>`) },
  { id: 'cacto', nome: 'Cacto', src: svg('#f7f0df', `<path d="M52 92V34a12 12 0 0 1 24 0v22h6V46a8 8 0 0 1 16 0v14a12 12 0 0 1-12 12H76v20zM52 76H42a12 12 0 0 1-12-12V54a8 8 0 0 1 16 0v6h6z" fill="#3fae6c"/><path d="M38 92h52l-8 26H46z" fill="#d8432a"/><circle cx="64" cy="22" r="7" fill="#d6458f"/>`) },
];

export const avatarParaFoto = (src: string) => new Promise<string>((res, rej) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    c.getContext('2d')!.drawImage(img, 0, 0, 128, 128);
    res(c.toDataURL('image/jpeg', 0.9));
  };
  img.onerror = () => rej(new Error('Não consegui desenhar o avatar.'));
  img.src = src;
});
