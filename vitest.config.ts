import { defineConfig } from 'vitest/config';

// Folga de tempo: os testes tambem rodam na publicacao (Render/Vercel), em maquina mais lenta.
export default defineConfig({
  test: {
    testTimeout: 120_000,
    include: ['{src,server,games}/**/*.test.{ts,tsx}'],
  },
});
