import { test, expect } from '@playwright/test';
import {
  APP, abrirApp, abrirDesafioPeloMapa, resolver, irParaEncerramento, percorrerUnidade,
  ALUNO, supabaseFalso, descarregar, errosDoApp, tipos, fila
} from './helpers.js';

const aviso = page => page.locator('dialog#consentimento');
const pedidosSupabase = page => {
  const lista = [];
  page.on('request', r => { if (/\/(auth|rest)\/v1\//.test(r.url())) lista.push(r.url()); });
  return lista;
};

test.describe('consentimento', () => {
  test('primeira abertura mostra o aviso completo, modal e acessível', async ({ page }) => {
    await page.goto(APP);
    const d = aviso(page);
    await expect(d).toBeVisible();
    expect(await d.evaluate(el => el.matches(':modal'))).toBe(true);
    await expect(d).toHaveAttribute('aria-labelledby', 'cs-titulo');
    await expect(page.locator('#cs-titulo')).toBeFocused();
    for (const trecho of [
      'O que é registrado', 'minute paper', 'O que não é registrado', 'nome, e-mail, matrícula',
      'não escreva dados pessoais', 'avaliar e melhorar a trilha', 'até o fim do semestre 2026.2', 'Se recusar'
    ]) await expect(d).toContainText(trecho);
    await expect(page.locator('#cs-turma')).toHaveAttribute('maxlength', '40');
    await expect(page.locator('#cs-aceitar')).toBeVisible();
    await expect(page.locator('#cs-recusar')).toBeVisible();
  });

  test('Esc não fecha o aviso sem uma escolha na primeira abertura', async ({ page }) => {
    await page.goto(APP);
    await page.keyboard.press('Escape');
    await expect(aviso(page)).toBeVisible();
  });

  test('enquanto o aluno não decide, nada é enviado', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    const pedidos = pedidosSupabase(page);
    await page.goto(APP);
    await expect(aviso(page)).toBeVisible();
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(pedidos).toEqual([]);
    expect(db.auth).toBe(0);
    expect(await fila(page)).toEqual([]);
  });

  test('recusar: app 100% funcional e nada chega ao banco, nem depois de reabrir', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    const pedidos = pedidosSupabase(page);
    const erros = errosDoApp(page);
    await abrirApp(page, { consentimento: 'recusado' });
    await expect(page.locator('#go')).toBeFocused(); // foco volta para a tela
    await percorrerUnidade(page, 'GIT', [1, 3, 1]);
    await abrirDesafioPeloMapa(page, 'U1', 5);
    await resolver(page, 2);
    await irParaEncerramento(page, 'Reflexão que não deve sair do aparelho.');
    await page.reload();
    await expect(aviso(page)).toBeHidden();
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(pedidos).toEqual([]);
    expect(db.auth + db.sessao.length + db.evento.length).toBe(0);
    expect(await fila(page)).toEqual([]);
    expect(erros).toEqual([]);
  });

  test('aceitar com turma: sessão leva a turma e os eventos de antes da escolha são enviados', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    await page.goto(APP);
    await page.fill('#cs-turma', '  BTI 2026.2  ');
    await page.click('#cs-aceitar');
    await expect(aviso(page)).toBeHidden();
    await expect(page.locator('#live')).toContainText('envio dos dados de uso foi aceito');
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await expect.poll(() => tipos(db), { timeout: 15_000 }).toEqual(expect.arrayContaining(['app_aberto', 'desafio_concluido']));
    expect(db.sessao).toHaveLength(1);
    expect(db.sessao[0]).toMatchObject({ turma: 'BTI 2026.2', aluno_id: ALUNO });
    await page.reload();
    await expect(aviso(page)).toBeHidden();
  });

  test('aceitar sem turma: turma fica vazia', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    await page.goto(APP);
    await page.click('#cs-aceitar');
    await descarregar(page);
    await expect.poll(() => db.sessao.length, { timeout: 15_000 }).toBe(1);
    expect(db.sessao[0].turma).toBeNull();
  });

  test('botão Privacidade reabre o aviso e permite mudar de ideia', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    await abrirApp(page, { consentimento: 'aceito' });
    await descarregar(page);
    await expect.poll(() => db.evento.length, { timeout: 15_000 }).toBeGreaterThan(0);

    await page.click('#btnPriv');
    await expect(aviso(page)).toBeVisible();
    await expect(page.locator('.cs-atual')).toContainText('envio aceito');
    await page.keyboard.press('Escape'); // fora da primeira abertura, Esc fecha sem mudar nada
    await expect(aviso(page)).toBeHidden();
    await expect(page.locator('#btnPriv')).toBeFocused();

    await page.click('#btnPriv');
    await page.click('#cs-recusar');
    const antes = db.evento.length;
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(db.evento.length).toBe(antes);
    expect(await fila(page)).toEqual([]);

    await page.click('#btnPriv');
    await expect(page.locator('.cs-atual')).toContainText('envio recusado');
  });

  test('aviso só com teclado', async ({ page }) => {
    await page.goto(APP);
    await page.keyboard.press('Tab'); // campo turma
    await expect(page.locator('#cs-turma')).toBeFocused();
    await page.keyboard.type('Turma A');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#cs-recusar')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(aviso(page)).toBeHidden();
    await expect(page.locator('#go')).toBeFocused();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('codei:consentimento')))).toBe('recusado');
  });

  test('cabe na tela do celular e respeita o tamanho de texto', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(APP);
    const caixa = await aviso(page).boundingBox();
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Aceitar e recusar visíveis sem rolar: recusar tem que ser tão fácil quanto aceitar.
    await expect(page.locator('#cs-aceitar')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#cs-recusar')).toBeInViewport({ ratio: 1 });
  });
});
