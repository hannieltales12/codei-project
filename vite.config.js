import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { outDir: 'dist', target: 'es2020' },
  server: { port: 5173 },
  preview: { port: 4173 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',   // nova versão publicada substitui a antiga na próxima abertura
      injectRegister: 'script',     // registra o service worker sem mexer no app.js
      manifest: false,              // usamos public/manifest.webmanifest
      workbox: {
        // Guarda o app inteiro em cache para funcionar sem rede.
        globPatterns: ['**/*.{html,js,css,woff2,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
        clientsClaim: true,         // já controla a página na primeira visita
        skipWaiting: true,
        cleanupOutdatedCaches: true
      }
    })
  ]
});
