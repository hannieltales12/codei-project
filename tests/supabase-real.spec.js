// Teste contra o Supabase REAL (grava dados de verdade, marcados com turma "teste-dev").
// Não roda no `npm test` comum. Para rodar:
//   PowerShell:  $env:SUPABASE_REAL=1; npx playwright test supabase-real --project=desktop
//   Bash:        SUPABASE_REAL=1 npx playwright test supabase-real --project=desktop
// Para apagar depois (SQL Editor):  delete from sessao where turma = 'teste-dev';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirApp, fazerNivelamento, chegarAoDesafio, resolver, irParaEncerramento } from './helpers.js';

test.skip(!process.env.SUPABASE_REAL, 'só roda com SUPABASE_REAL=1');

test('percorrer a U3 grava no Supabase real, inclusive com a internet caindo no meio', async ({ page, context, request }) => {
  await context.addInitScript(() => {
    if (!localStorage.getItem('codei:consentimento')) {
      localStorage.setItem('codei:consentimento', JSON.stringify('aceito'));
      localStorage.setItem('codei:turma', JSON.stringify('teste-dev'));
    }
  });
  const respostas = [];
  page.on('response', r => {
    if (/supabase\.co\/(rest|auth)\/v1\//.test(r.url())) respostas.push({ url: r.url().replace(/\?.*/, ''), status: r.status() });
  });

  await abrirApp(page);
  await fazerNivelamento(page, 8);
  await page.click('#acceptU3');
  await chegarAoDesafio(page);
  for (let i = 0; i < 7; i++) {
    if (i === 3) await context.setOffline(true);   // internet cai no 3.4 e 3.5
    if (i === 5) await context.setOffline(false);  // volta no 3.6
    await resolver(page, i === 3 ? 3 : 1);
    await irParaEncerramento(page, i === 6 ? 'Teste automatizado (teste-dev).' : null);
    if (i < 6) { await page.click('#next'); await chegarAoDesafio(page); }
  }
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('codei:fila') || '[]').length), { timeout: 30_000 }).toBe(0);

  console.log(JSON.stringify(respostas, null, 1));
  expect(respostas.some(r => r.url.endsWith('/auth/v1/signup') && r.status === 200)).toBe(true);
  expect(respostas.some(r => r.url.endsWith('/rest/v1/sessao') && r.status === 201)).toBe(true);
  expect(respostas.filter(r => r.url.endsWith('/rest/v1/evento') && r.status === 201).length).toBeGreaterThan(0);
  expect(respostas.filter(r => r.status >= 400)).toEqual([]);

  // Segurança: com a chave pública e o token do aluno, NÃO dá para ler os dados.
  const env = Object.fromEntries(readFileSync('.env', 'utf8').split(/\r?\n/).filter(l => l.includes('='))
    .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
  const sessao = await page.evaluate(() => JSON.parse(localStorage.getItem('codei:auth')));
  for (const tabela of ['sessao', 'evento']) {
    const r = await request.get(`${env.VITE_SUPABASE_URL}/rest/v1/${tabela}?select=*&limit=5`, {
      headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${sessao.access_token}` }
    });
    const corpo = await r.text();
    console.log('leitura', tabela, r.status(), corpo.slice(0, 120));
    expect(r.status() === 200 ? JSON.parse(corpo) : []).toEqual([]);
  }
});
