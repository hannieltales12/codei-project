// Gera os ícones do PWA a partir da marca do app ("</>" sobre a cor de destaque).
// Uso: node scripts/gerar_icones.mjs   (precisa do Chromium do Playwright: npx playwright install chromium)
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ACCENT = '#0A6F61';
const INK = '#FFFFFF';
const fonte = readFileSync(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2', import.meta.url)).toString('base64');

// raio: canto arredondado (0 = quadrado cheio); escala: tamanho do texto em relação ao ícone.
const ICONES = [
  { nome: 'icon-192.png', px: 192, raio: 0.22, escala: 0.34 },
  { nome: 'icon-512.png', px: 512, raio: 0.22, escala: 0.34 },
  { nome: 'icon-maskable-512.png', px: 512, raio: 0, escala: 0.26 }, // margem de segurança de 80% para máscaras
  { nome: 'apple-touch-icon.png', px: 180, raio: 0, escala: 0.30 }
];

const html = ({ px, raio, escala }) => `<!doctype html><html><head><style>
@font-face { font-family: JBM; src: url(data:font/woff2;base64,${fonte}) format('woff2'); font-weight: 700; }
html, body { margin: 0; background: transparent; }
.i { width: ${px}px; height: ${px}px; border-radius: ${raio * px}px; background: ${ACCENT}; color: ${INK};
     display: grid; place-items: center; font: 700 ${escala * px}px JBM, monospace; letter-spacing: -0.04em; }
</style></head><body><div class="i">&lt;/&gt;</div></body></html>`;

mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const ic of ICONES) {
  await page.setViewportSize({ width: ic.px, height: ic.px });
  await page.setContent(html(ic));
  await page.evaluate(() => document.fonts.ready);
  const png = await page.locator('.i').screenshot({ omitBackground: true });
  writeFileSync(new URL(`../public/icons/${ic.nome}`, import.meta.url), png);
  console.log('gerado', ic.nome);
}
await browser.close();

// Favicon vetorial (usa a fonte do sistema; só aparece na aba do navegador).
writeFileSync(new URL('../public/icons/favicon.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${ACCENT}"/><text x="32" y="41" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-weight="700" font-size="24" fill="${INK}">&lt;/&gt;</text></svg>\n`);
console.log('gerado favicon.svg');
