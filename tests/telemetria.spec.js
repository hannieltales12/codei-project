import { test, expect } from '@playwright/test';
import { abrirApp, fazerNivelamento, abrirDesafioPeloMapa, chegarAoDesafio, conferir, resolver, irParaEncerramento, percorrerUnidade } from './helpers.js';

const ALUNO = '11111111-1111-4111-8111-111111111111';

/** Supabase falso: guarda o que o app envia. `modo()` decide a resposta: 'ok' | 'cair' | 'lote400'. */
async function supabaseFalso(context, modo = () => 'ok') {
  const db = { sessao: [], evento: [], auth: 0, pedidos: [] };
  await context.route(/\/auth\/v1\/(signup|token)/, route => {
    db.auth++;
    return route.fulfill({ json: { access_token: 'token-teste', refresh_token: 'refresh-teste', expires_in: 3600, user: { id: ALUNO } } });
  });
  await context.route(/\/rest\/v1\/(sessao|evento)/, route => {
    const req = route.request();
    const tabela = req.url().match(/rest\/v1\/(\w+)/)[1];
    const linhas = req.postDataJSON();
    const m = modo(tabela);
    if (m === 'cair') return route.abort('internetdisconnected');
    if (m === 'lote400' && linhas.length > 1) return route.fulfill({ status: 400, json: { message: 'lote recusado' } });
    if (m === 'proibido') return route.fulfill({ status: 403, json: { code: '42501', message: 'permission denied' } });
    if (m === 'gravaEPerdeResposta') { // o banco grava, mas a resposta não chega ao app
      const chave = tabela === 'sessao' ? 'id' : 'uid_cliente';
      for (const l of linhas) if (!db[tabela].some(x => x[chave] === l[chave])) db[tabela].push(l);
      return route.abort('connectionreset');
    }
    db.pedidos.push({ tabela, headers: req.headers(), n: linhas.length, url: req.url() });
    // Como o Postgres: chave repetida recusa o lote inteiro com 409.
    const chave = tabela === 'sessao' ? 'id' : 'uid_cliente';
    if (linhas.some(l => db[tabela].some(x => x[chave] === l[chave]))) return route.fulfill({ status: 409, json: { code: '23505' } });
    db[tabela].push(...linhas);
    return route.fulfill({ status: 201, body: '' });
  });
  return db;
}

const consentir = (context, valor = 'aceito') =>
  context.addInitScript(v => { if (!localStorage.getItem('codei:consentimento')) localStorage.setItem('codei:consentimento', JSON.stringify(v)); }, valor);

/** Força um envio imediato (o app também envia sozinho a cada 10 s). */
const descarregar = page => page.evaluate(() => window.dispatchEvent(new Event('online')));
const errosDoApp = page => {
  const erros = [];
  page.on('pageerror', e => erros.push(e));
  return erros;
};
const tipos = db => db.evento.map(e => e.tipo);
const fila = page => page.evaluate(() => JSON.parse(localStorage.getItem('codei:fila') || '[]'));

test.describe('telemetria', () => {
  test('percorrer a U3 gera sessão e eventos completos', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context);
    const erros = errosDoApp(page);
    await abrirApp(page);
    await fazerNivelamento(page, 8);
    await page.click('#acceptU3');
    await page.click('#goU3');
    await resolver(page, 1); await irParaEncerramento(page);
    for (const [i, tent] of [[1, 2], [2, 1], [3, 3], [4, 1], [5, 1], [6, 1]]) {
      await page.click('#next');
      await chegarAoDesafio(page);
      expect(await page.evaluate(() => window.__codei.S.cIdx)).toBe(i);
      if (i === 2) await page.click('#hint');
      await resolver(page, tent);
      await irParaEncerramento(page, i === 6 ? 'O teste de mesa mostrou cada valor.' : null);
    }
    await descarregar(page);
    await expect.poll(() => db.evento.filter(e => e.tipo === 'unidade_concluida').length, { timeout: 15_000 }).toBe(1);

    expect(erros).toEqual([]);
    expect(db.sessao).toHaveLength(1);
    const s = db.sessao[0];
    expect(s).toMatchObject({ aluno_id: ALUNO, plataforma: 'web', versao_app: '1.0.0' });
    expect(db.evento.every(e => e.sessao_id === s.id && e.aluno_id === ALUNO)).toBe(true);
    expect(db.pedidos.every(p => p.headers.authorization === 'Bearer token-teste' && p.headers.apikey)).toBe(true);

    const conta = t => tipos(db).filter(x => x === t).length;
    expect(conta('app_aberto')).toBe(1);
    expect(conta('nivelamento_iniciado')).toBe(1);
    expect(conta('nivelamento_resposta')).toBe(8);
    expect(db.evento.find(e => e.tipo === 'nivelamento_resultado').dados).toMatchObject({ acertos: 8, nivel_sugerido: 'U3' });
    expect(db.evento.find(e => e.tipo === 'ponto_de_entrada').dados).toEqual({ sugerido: 'U3', escolhido: 'U3' });
    expect(db.evento.filter(e => e.tipo === 'desafio_iniciado').map(e => e.desafio)).toEqual(['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7']);
    expect(conta('tentativa')).toBe(1 + 2 + 1 + 3 + 1 + 1 + 1);
    expect(conta('dica_pedida')).toBe(1);
    expect(db.evento.find(e => e.tipo === 'dica_pedida')).toMatchObject({ desafio: '3.3', dados: { nivel: 1 } });

    const concl = db.evento.filter(e => e.tipo === 'desafio_concluido');
    expect(concl.map(e => [e.desafio, e.tentativa, e.dados.dentro_do_criterio])).toEqual([
      ['3.1', 1, true], ['3.2', 2, true], ['3.3', 1, true], ['3.4', 3, false], ['3.5', 1, true], ['3.6', 1, true], ['3.7', 1, true]
    ]);
    expect(concl.every(e => e.unidade === 'U3' && e.tempo_ms >= 0 && e.variacao && e.treino === false)).toBe(true);
    const erradas = db.evento.filter(e => e.tipo === 'tentativa' && e.desafio === '3.4');
    expect(erradas.map(e => [e.tentativa, e.acertou, e.erros])).toEqual([[1, false, 1], [2, false, 2], [3, true, 2]]);
    expect(erradas[0].dados.itens_errados.length).toBeGreaterThan(0);

    expect(db.evento.find(e => e.tipo === 'minute_paper')).toMatchObject({ desafio: '3.7', dados: { texto: 'O teste de mesa mostrou cada valor.' } });
    expect(db.evento.find(e => e.tipo === 'unidade_concluida')).toMatchObject({ unidade: 'U3', dados: { concluidos: 7, dentro_de_2_tentativas: 6, atingiu_70: true } });

    // Nenhum evento duplicado e fila local vazia depois do envio.
    expect(new Set(db.evento.map(e => e.uid_cliente)).size).toBe(db.evento.length);
    expect(await fila(page)).toEqual([]);
  });

  test('variação registra variacao_iniciada', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    for (let i = 0; i < 4; i++) await conferir(page, true);
    await page.click('#vari');
    await resolver(page, 1);
    await descarregar(page);
    await expect.poll(() => tipos(db), { timeout: 15_000 }).toContain('desafio_concluido');
    const v = db.evento.find(e => e.tipo === 'variacao_iniciada');
    const ini = db.evento.find(e => e.tipo === 'desafio_iniciado');
    expect(v).toMatchObject({ desafio: '3.2', erros: 4, treino: false });
    expect(v.variacao).not.toBe(ini.variacao);
    expect(v.dados.variacao_anterior).toBe(ini.variacao);
    expect(db.evento.find(e => e.tipo === 'desafio_concluido')).toMatchObject({ tentativa: 5, variacao: v.variacao });
  });

  test('rede caindo: nada trava, fila guardada e enviada quando volta', async ({ page, context }) => {
    await consentir(context);
    let caiu = true;
    const db = await supabaseFalso(context, () => (caiu ? 'cair' : 'ok'));
    const erros = errosDoApp(page);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 2);
    await irParaEncerramento(page);
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(db.evento).toEqual([]);
    const guardados = await fila(page);
    expect(guardados.filter(i => i.t === 'evento').map(i => i.linha.tipo)).toEqual(
      expect.arrayContaining(['app_aberto', 'desafio_iniciado', 'tentativa', 'desafio_concluido']));

    // A fila sobrevive a fechar e abrir o app.
    await page.reload();
    expect((await fila(page)).length).toBeGreaterThanOrEqual(guardados.length);

    caiu = false;
    await descarregar(page);
    await expect.poll(() => db.evento.filter(e => e.tipo === 'desafio_concluido').length, { timeout: 15_000 }).toBe(1);
    await expect.poll(() => db.sessao.length).toBe(2); // uma por abertura do app
    expect(erros).toEqual([]);
  });

  test('internet desligada no meio da unidade: segue funcionando e sobe depois', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1); await irParaEncerramento(page);
    await context.setOffline(true);
    await page.click('#next');
    await resolver(page, 3); await irParaEncerramento(page);
    await page.click('#next');
    await resolver(page, 1);
    await descarregar(page);
    await page.waitForTimeout(300);
    expect(db.evento.some(e => e.desafio === '3.3')).toBe(false);
    await context.setOffline(false); // dispara o evento "online" no app
    await expect.poll(() => db.evento.filter(e => e.tipo === 'desafio_concluido').map(e => e.desafio).sort(), { timeout: 15_000 })
      .toEqual(['3.1', '3.2', '3.3']);
  });

  test('banco recusando o lote: envia linha a linha', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context, () => 'lote400');
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await expect.poll(() => tipos(db), { timeout: 15_000 }).toEqual(expect.arrayContaining(['app_aberto', 'desafio_iniciado', 'desafio_concluido']));
    expect(await fila(page)).toEqual([]);
  });

  test('fechar a página envia o último lote com sessao_encerrada', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await descarregar(page);
    await expect.poll(() => db.evento.length, { timeout: 15_000 }).toBeGreaterThan(0);
    // Simula o fechamento (a página continua viva para o teste interceptar o envio keepalive).
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })));
    await expect.poll(() => tipos(db), { timeout: 15_000 }).toContain('sessao_encerrada');
    expect(db.evento.find(e => e.tipo === 'sessao_encerrada').tempo_ms).toBeGreaterThan(0);
  });

  test('recusar o consentimento: nada é enviado e o app funciona', async ({ page, context }) => {
    await consentir(context, 'recusado');
    const db = await supabaseFalso(context);
    const pedidos = []; page.on('request', r => { if (r.url().includes('supabase')) pedidos.push(r.url()); });
    await abrirApp(page);
    await percorrerUnidade(page, 'GIT', [1, 2, 1]);
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(pedidos).toEqual([]);
    expect(db.auth + db.evento.length + db.sessao.length).toBe(0);
    expect(await fila(page)).toEqual([]);
  });

  test('banco sem permissão (403): eventos ficam na fila, nada é descartado', async ({ page, context }) => {
    await consentir(context);
    let modo = 'proibido';
    const db = await supabaseFalso(context, () => modo);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await page.waitForTimeout(500);
    const antes = (await fila(page)).filter(i => i.t === 'evento').length;
    expect(antes).toBeGreaterThanOrEqual(4);
    modo = 'ok';
    await descarregar(page);
    await expect.poll(() => db.evento.length, { timeout: 15_000 }).toBe(antes);
    expect(await fila(page)).toEqual([]);
  });

  test('resposta perdida depois de gravar: o reenvio não duplica eventos', async ({ page, context }) => {
    await consentir(context);
    let perder = true;
    const db = await supabaseFalso(context, tabela => (perder && tabela === 'evento' ? 'gravaEPerdeResposta' : 'ok'));
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await expect.poll(() => db.evento.length, { timeout: 15_000 }).toBeGreaterThan(0);
    expect((await fila(page)).length).toBeGreaterThan(0); // o app não sabe que gravou
    perder = false;
    await descarregar(page);
    await expect.poll(() => fila(page), { timeout: 15_000 }).toEqual([]);
    expect(new Set(db.evento.map(e => e.uid_cliente)).size).toBe(db.evento.length);
    expect(db.sessao).toHaveLength(1);
    expect(db.pedidos.every(p => !p.url.includes('on_conflict'))).toBe(true);
  });

  test('login anônimo desligado no painel: app segue, fila guardada, sem insistir no login', async ({ page, context }) => {
    await consentir(context);
    let tentativasLogin = 0;
    await context.route(/\/auth\/v1\//, route => {
      tentativasLogin++;
      return route.fulfill({ status: 422, json: { code: 422, error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' } });
    });
    const erros = errosDoApp(page);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    for (let i = 0; i < 5; i++) { await descarregar(page); await page.waitForTimeout(100); }
    expect(tentativasLogin).toBe(1);
    expect((await fila(page)).some(i => i.linha.tipo === 'desafio_concluido')).toBe(true);
    expect(erros).toEqual([]);
  });

  test('sem decisão de consentimento: nada é enviado', async ({ page, context }) => {
    const db = await supabaseFalso(context);
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 1);
    await descarregar(page);
    await page.waitForTimeout(500);
    expect(db.auth + db.evento.length).toBe(0);
  });

  test('aluno_id fica o mesmo entre aberturas do app', async ({ page, context }) => {
    await consentir(context);
    const db = await supabaseFalso(context);
    await abrirApp(page);
    await descarregar(page);
    await expect.poll(() => db.sessao.length, { timeout: 15_000 }).toBe(1);
    await page.reload();
    await descarregar(page);
    await expect.poll(() => db.sessao.length, { timeout: 15_000 }).toBe(2);
    expect(db.auth).toBe(1); // reaproveitou a sessão anônima guardada
    expect(new Set(db.sessao.map(s => s.aluno_id))).toEqual(new Set([ALUNO]));
  });
});

