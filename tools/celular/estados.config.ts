// Só para gerar estados do conferir.mjs; os testes normais usam vitest.config.ts.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: {
    testTimeout: 300_000,
    include: ['games/*/partida.test.ts', 'games/bang/p-base.test.ts', 'tools/celular/estados.robos.ts'],
    setupFiles: ['tools/celular/estados.setup.ts'],
  },
});
