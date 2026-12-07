import { test, expect } from '@playwright/test';
import { APP, abrirApp, fazerNivelamento, abrirDesafioPeloMapa, resolver } from './helpers.js';

async function esperarServiceWorker(page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
    }
  });
}

test.describe('PWA', () => {
  test('manifesto válido e ícones acessíveis', async ({ page, request }) => {
    await page.goto(APP);
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const manifesto = await (await request.get(href)).json();
    expect(manifesto).toMatchObject({ short_name: 'Codei', display: 'standalone', theme_color: '#0A6F61', start_url: '/' });
    for (const ic of manifesto.icons) {
      const r = await request.get(ic.src);
      expect(r.status(), ic.src).toBe(200);
      expect(r.headers()['content-type']).toContain('image/png');
    }
    expect(manifesto.icons.some(i => i.purpose === 'maskable')).toBe(true);
  });

  test('o Chrome considera o app instalável', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium');
    await page.goto(APP);
    await esperarServiceWorker(page);
    const cdp = await page.context().newCDPSession(page);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    expect(installabilityErrors).toEqual([]);
  });

  test('fontes servidas pelo próprio app, sem Google Fonts', async ({ page, baseURL }) => {
    const externas = [];
    page.on('request', r => { if (!r.url().startsWith(new URL(baseURL).origin)) externas.push(r.url()); });
    await abrirApp(page);
    await page.evaluate(() => document.fonts.ready);
    const carregadas = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '')));
    expect(carregadas).toContain('Nunito');
    expect(externas).toEqual([]);
  });

  test('funciona com a rede desligada depois da primeira visita', async ({ page, context }) => {
    await abrirApp(page);
    await esperarServiceWorker(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#h')).toHaveText('Boas-vindas ao Codei');
    await fazerNivelamento(page, 5);
    await abrirDesafioPeloMapa(page, 'U1', 0);
    await resolver(page, 2);
    await expect(page.locator('.result .big')).toContainText('XP');
    const fonteOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 16px Nunito'); });
    expect(fonteOk).toBe(true);
    await context.setOffline(false);
  });
});
