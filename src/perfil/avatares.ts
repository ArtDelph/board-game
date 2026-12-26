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
