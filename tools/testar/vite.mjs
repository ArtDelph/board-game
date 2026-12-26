// Jogar sozinho para testar: `npm run testar`. Partida local no navegador, sem servidor e sem banco.
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('../..', import.meta.url));
const vite = await createServer({
  configFile: false, root: raiz, plugins: [react()],
  envDir: fileURLToPath(new URL('.', import.meta.url)), // sem .env: não aponta para o site no ar
  resolve: { alias: [{ find: /^boardgame\.io\/multiplayer$/, replacement: fileURLToPath(new URL('../celular/local.js', import.meta.url)) }] },
  server: { port: 5200, host: '127.0.0.1' },
});
await vite.listen();
console.log(`Abra: ${vite.resolvedUrls.local[0]}tools/testar/`);
