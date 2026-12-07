// Helpers da suíte: dirigem o app pela interface, como um aluno faria.
// O gancho window.__codei (só com ?e2e) serve apenas para LER o desafio atual e calcular a resposta.
import { expect } from '@playwright/test';

export const APP = '/?e2e';

export async function estado(page) {
  return page.evaluate(() => {
    const { S, ch, sc } = window.__codei;
    const c = ch();
    return {
      screen: S.screen, track: S.track, cIdx: S.cIdx, xp: S.xp, slots: S.slots, log: S.log,
      c: { code: c.code, type: c.type, hasReflect: !!c.hasReflect, isBoss: !!c.isBoss },
      v: JSON.parse(JSON.stringify(sc())),
      narrow: matchMedia('(max-width: 640px)').matches
    };
  });
}

/** Abre o app. Na primeira abertura aparece o aviso de privacidade: por padrão os testes recusam o envio. */
export async function abrirApp(page, { consentimento = 'recusado' } = {}) {
  await page.goto(APP);
  const aviso = page.locator('dialog#consentimento[open]');
  if (consentimento && await aviso.isVisible()) await page.click(consentimento === 'aceito' ? '#cs-aceitar' : '#cs-recusar');
  await expect(page.locator('#h')).toHaveText('Boas-vindas ao Codei');
}

/** Responde o nivelamento acertando as `acertos` primeiras questões e marcando "Ainda não sei" nas demais. */
export async function fazerNivelamento(page, acertos) {
  await page.click('#go');
  for (let i = 0; i < 8; i++) {
    const valor = i < acertos ? '0' : '-1';
    await page.locator(`label.opt:has(input[name="q"][value="${valor}"])`).click();
    await page.click('#nx');
  }
  await expect(page.locator('#h')).toContainText('Você acertou');
}

/** Abre um desafio pelo mapa da trilha e avança pelas telas de introdução até o desafio. */
export async function abrirDesafioPeloMapa(page, track, idx) {
  await page.click('#btnMap');
  await page.click(`[data-launch="${track}:${idx}"]`);
  await chegarAoDesafio(page);
}

export async function chegarAoDesafio(page) {
  for (let i = 0; i < 5; i++) {
    const { screen } = await estado(page);
    if (screen === 'challenge') return;
    const botao = { u3Intro: '#goU3', u2Intro: '#goU2', mission: '#go', example: '#ok' }[screen];
    if (!botao) throw new Error('Tela inesperada antes do desafio: ' + screen);
    await page.click(botao);
  }
  throw new Error('Não chegou ao desafio');
}

/* ---------- Soluções por tipo ---------- */

function caminhoLabirinto(v) {
  const dirs = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  const parede = (x, y) => v.walls.some(w => w[0] === x && w[1] === y);
  const key = s => `${s.x},${s.y},${s.g}`;
  const ini = { x: v.start[0], y: v.start[1], g: false, path: [] };
  const fila = [ini], visto = new Set([key(ini)]);
  while (fila.length) {
    const s = fila.shift();
    if (s.x === v.goal[0] && s.y === v.goal[1]) return s.path;
    if (s.path.length >= 14) continue;
    for (const [d, [dx, dy]] of Object.entries(dirs)) {
      let x = s.x + dx, y = s.y + dy, g = s.g;
      if (x < 0 || x > 4 || y < 0 || y > 4 || parede(x, y)) continue;
      if (v.gate[0] === x && v.gate[1] === y && !g) continue;
      if (v.button[0] === x && v.button[1] === y) g = true;
      const belt = v.belts && v.belts[`${x},${y}`];
      if (belt) {
        const ex = x + belt[0], ey = y + belt[1];
        if (ex >= 0 && ex <= 4 && ey >= 0 && ey <= 4 && !parede(ex, ey)) {
          x = ex; y = ey;
          if (v.button[0] === x && v.button[1] === y) g = true;
        }
      }
      const n = { x, y, g, path: [...s.path, d] };
      if (!visto.has(key(n))) { visto.add(key(n)); fila.push(n); }
    }
  }
  throw new Error('Labirinto sem solução');
}

function hanoi(n, de, para, aux, out = []) {
  if (n === 0) return out;
  hanoi(n - 1, de, aux, para, out);
  out.push(`${de}:${para}`);
  hanoi(n - 1, aux, para, de, out);
  return out;
}

async function montarOrdem(page, alvo) {
  const st = await estado(page);
  if (st.narrow) {
    // Celular: lista com botões subir/descer.
    for (let i = 0; i < alvo.length; i++) {
      let j = (await estado(page)).slots.indexOf(alvo[i]);
      while (j > i) { await page.click(`#board [data-mv="-1"][data-i="${j}"]`); j--; }
    }
  } else {
    // Desktop: seleciona o cartão (no grupo ou numa posição) e escolhe a posição de destino.
    for (let i = 0; i < alvo.length; i++) {
      if ((await estado(page)).slots[i] === alvo[i]) continue;
      await page.click(`#board .card[data-id="${alvo[i]}"]`);
      await page.click(`#board .slots .slot[data-i="${i}"] .drop`);
    }
  }
}

async function escolherSelects(page, respostas) {
  for (let i = 0; i < respostas.length; i++) {
    await page.locator(`#u2Mount [data-u2-idx="${i}"]`).selectOption({ value: respostas[i] });
  }
}

/** Preenche o desafio atual com a resposta certa (errar=false) ou com uma errada (errar=true). */
export async function preencher(page, errar = false) {
  const { c, v } = await estado(page);
  const t = c.type;
  if (t === 'order' || t === 'u2_pseudoorder') {
    const certo = v.acceptOrders ? v.acceptOrders[0] : v.steps.map((_, i) => i);
    await montarOrdem(page, errar ? [...certo].reverse() : certo);
  } else if (t === 'choice' || t === 'u2_boss') {
    const idx = errar ? v.opts.findIndex((_, i) => i !== v.okIdx) : v.okIdx;
    const nome = t === 'choice' ? 'chopt' : 'u2f2c';
    await page.locator(`label:has(input[name="${nome}"][value="${idx}"])`).click();
  } else if (t === 'u2_match') {
    await escolherSelects(page, v.rows.map(r => errar ? v.options.find(o => o !== r.answer) : r.answer));
  } else if (t === 'u2_blockmap') {
    await escolherSelects(page, v.lines.map(l => errar ? v.letters.find(o => o !== l.answer) : l.answer));
  } else if (['u2_flowfill', 'u2_pseudofill', 'u3_trace'].includes(t)) {
    await escolherSelects(page, v.blanks.map(b => errar ? b.opts.find(o => o !== b.answer) : b.answer));
  } else if (t === 'factory') {
    await limparFila(page);
    const g = v.target;
    const fila = errar ? ['tape']
      : [...(g.stripe ? ['tape'] : []), g.base === 'blue' ? 'paint_blue' : 'paint_green', ...(g.stripe ? ['untape'] : []), ...(g.visor ? ['visor'] : []), ...(g.cap ? ['cap_yellow'] : [])];
    for (const id of fila) await page.click(`[data-add-tool="${id}"]`);
  } else if (t === 'registers') {
    await limparFila(page);
    for (const m of errar ? ['A:B'] : ['A:C', 'B:A', 'C:B']) await page.click(`[data-add-reg="${m}"]`);
  } else if (t === 'blindmaze') {
    await limparFila(page);
    for (const d of errar ? ['L'] : caminhoLabirinto(v)) await page.click(`[data-add-dir="${d}"]`);
  } else if (t === 'hanoi') {
    await limparFila(page);
    const aux = ['A', 'B', 'C'].find(p => p !== v.fromPeg && p !== v.toPeg);
    for (const m of errar ? ['B:A'] : hanoi(v.disks, v.fromPeg, v.toPeg, aux)) await page.click(`[data-add-hanoi="${m}"]`);
  } else if (t === 'parallel') {
    const plano = errar ? [] : [['place_base', 'fetch_core'], ['calib_laser', 'fit_core'], ['solder', 'none'], ['none', 'seal']];
    for (let i = 0; i < v.turns; i++) {
      const [a1, a2] = plano[i] || ['none', 'none'];
      await page.locator(`#p1_${i}`).selectOption(a1);
      await page.locator(`#p2_${i}`).selectOption(a2);
    }
  } else {
    throw new Error('Tipo de desafio sem solução no teste: ' + t);
  }
}

async function limparFila(page) {
  const b = page.locator('[data-clear-q]');
  if (await b.count()) await b.click();
}

/** Confere uma tentativa. Retorna true se acertou. */
export async function conferir(page, errar = false) {
  const strip = page.locator('#strip');
  if (await strip.isVisible()) await page.click('#retry');
  await preencher(page, errar);
  await page.click('#check');
  if (errar) {
    await expect(strip).toBeVisible();
    return false;
  }
  await expect(page.locator('#h')).toHaveText('Isso aí!');
  return true;
}

/** Resolve o desafio atual com `tentativas` tentativas (as anteriores à última erram de propósito). */
export async function resolver(page, tentativas = 1) {
  for (let i = 1; i < tentativas; i++) await conferir(page, true);
  await conferir(page, false);
}

/** Do "Isso aí!" até a tela de encerramento do desafio (pula o minute paper, se houver). */
export async function irParaEncerramento(page, reflexao = null) {
  await page.click('#cont');
  const { screen } = await estado(page);
  if (screen === 'reflect') {
    if (reflexao) {
      await page.fill('#ref', reflexao);
      await page.click('#send');
      await page.click('#cont2');
    } else {
      await page.click('#skip');
    }
  }
  await expect(page.locator('#h')).toContainText('concluído');
}

/** Percorre uma unidade inteira a partir do primeiro desafio. `plano[i]` = tentativas no desafio i. */
export async function percorrerUnidade(page, track, plano) {
  await abrirDesafioPeloMapa(page, track, 0);
  for (let i = 0; i < plano.length; i++) {
    await resolver(page, plano[i]);
    await irParaEncerramento(page);
    if (i < plano.length - 1) {
      await page.click('#next');
      await chegarAoDesafio(page);
    }
  }
}

/* ---------- Supabase simulado (testes de telemetria e consentimento) ---------- */

export const ALUNO = '11111111-1111-4111-8111-111111111111';

/** Supabase falso: guarda o que o app envia. `modo()` decide a resposta: 'ok' | 'cair' | 'lote400'. */
export async function supabaseFalso(context, modo = () => 'ok') {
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

export const consentir = (context, valor = 'aceito') =>
  context.addInitScript(v => { if (!localStorage.getItem('codei:consentimento')) localStorage.setItem('codei:consentimento', JSON.stringify(v)); }, valor);

/** Força um envio imediato (o app também envia sozinho a cada 10 s). */
export const descarregar = page => page.evaluate(() => window.dispatchEvent(new Event('online')));
export const errosDoApp = page => {
  const erros = [];
  page.on('pageerror', e => erros.push(e));
  return erros;
};
export const tipos = db => db.evento.map(e => e.tipo);
export const fila = page => page.evaluate(() => JSON.parse(localStorage.getItem('codei:fila') || '[]'));

