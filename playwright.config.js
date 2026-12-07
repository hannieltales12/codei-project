import { defineConfig, devices } from '@playwright/test';

// Os testes rodam contra o build de produção (dist/), servido pelo `vite preview`.
// Com PROD_URL=https://... rodam contra o site publicado (sem subir servidor local).
const PROD_URL = process.env.PROD_URL;
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.js', // tests/sql/*.test.mjs roda com node --test (npm run test:sql)
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: PROD_URL || 'http://localhost:4173',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure'
  },
  webServer: PROD_URL ? undefined : {
    command: 'npm run build && npm run preview -- --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'celular', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true } }
  ]
});
