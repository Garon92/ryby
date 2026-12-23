import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { g92NotFoundPage, g92Pwa } from './src/kit/pwa.ts';

export default defineConfig({
  base: '/ryby/',
  server: { port: 5175, strictPort: true },
  preview: { port: 5175, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
  plugins: [
    VitePWA(
      g92Pwa('ryby', {
        description: 'Dědův rybářský deník: čtyři české vody, 59 druhů ryb, jeden prut a kocour Mourek.',
        themeColor: '#23483c',
        backgroundColor: '#f3ead6',
        maxFileSizeMB: 3,
      }),
    ),
    g92NotFoundPage('ryby'),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // how a patient bot fares – run with `SLOW=1 npx vitest run tests/balance.slow.test.ts`
    exclude: process.env.SLOW ? [] : ['tests/**/*.slow.test.ts'],
  },
});
