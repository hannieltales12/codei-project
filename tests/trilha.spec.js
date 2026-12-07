import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import {
  APP, estado, abrirApp, fazerNivelamento, abrirDesafioPeloMapa,
  conferir, resolver, irParaEncerramento, percorrerUnidade
} from './helpers.js';

const PILOTO = pathToFileURL(path.resolve('docs/codei-trilha-u0-u3-git.html')).href;

/* ---------- Paridade com o piloto original ---------- */

test.describe('paridade com o piloto', () => {
  test('boas-vindas, nivelamento e ficha técnica idênticos', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('codei:consentimento', JSON.stringify('recusado')));
    const capturar = async url => {
      await page.goto(url);
      const telas = {};
      telas.boasVindas = await page.locator('#view').innerText();
      telas.cabecalho = await page.locator('header.top').innerText();
      // O botão Privacidade é um acréscimo da versão publicada (aviso LGPD); o resto do rodapé é o do piloto.
      telas.rodape = (await page.locator('footer.foot').innerText()).replace(/\s*Privacidade/, '');
      await page.click('#go');
      for (let i = 0; i < 8; i++) {
        await page.locator('label.opt:has(input[value="-1"])').click();
        await page.click('#nx');
      }
      telas.resultado = await page.locator('#view').innerText();
      await page.click('#btnAbout');
      telas.ficha = await page.locator('table.meta').innerText();
      await page.click('#back');
      await page.click('#btnMap');
      telas.mapa = await page.locator('#view').innerText();
      return telas;
    };
    const piloto = await capturar(PILOTO);
    const app = await capturar(APP);
    expect(app).toEqual(piloto);
  });

  test('mesmo estilo computado nos elementos principais', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('codei:consentimento', JSON.stringify('recusado')));
    const estilos = async url => {
      await page.goto(url);
      return page.evaluate(() => ['header.top', '#view', 'footer.foot', '#go', 'h1'].map(s => {
        const cs = getComputedStyle(document.querySelector(s));
        return [s, cs.color, cs.backgroundColor, cs.fontSize, cs.fontWeight, cs.padding, cs.borderRadius, cs.display];
      }));
    };
    expect(await estilos(APP)).toEqual(await estilos(PILOTO));
  });
});

/* ---------- U0: nivelamento nas três faixas ---------- */

test.describe('nivelamento', () => {
  for (const [acertos, sugerido, botao] of [[2, 'U1', '#accept'], [5, 'U2', '#acceptU2'], [8, 'U3', '#acceptU3']]) {
    test(`${acertos} acertos sugere ${sugerido}`, async ({ page }) => {
      await abrirApp(page);
      await fazerNivelamento(page, acertos);
      await expect(page.locator('#h')).toHaveText(`Você acertou ${acertos} de 8`);
      await expect(page.locator('.suggest .big')).toContainText(sugerido);
      await expect(page.locator(`${botao}.primary`)).toBeFocused();
      await page.click(botao);
      const st = await estado(page);
      expect(st.track).toBe(sugerido);
      expect(st.log.at(-1)).toMatchObject({ evento: 'ponto_de_entrada', sugerido, escolhido: sugerido });
    });
  }

  test('voltar e refazer o nivelamento', async ({ page }) => {
    await abrirApp(page);
    await page.click('#go');
    await expect(page.locator('#nx')).toBeDisabled();
    await page.locator('label.opt:has(input[value="0"])').click();
    await page.click('#nx');
    await page.click('#pv');
    await expect(page.locator('input[value="0"]')).toBeChecked();
  });
});

/* ---------- Unidades completas ---------- */

test.describe('unidades completas', () => {
  test('U1 acertando de primeira libera a U2', async ({ page }) => {
    await abrirApp(page);
    await percorrerUnidade(page, 'U1', [1, 1, 1, 1, 1, 1]);
    await expect(page.locator('#view')).toContainText('Você concluiu toda a U1 com 6 de 6');
    await expect(page.locator('#gou2')).toBeVisible();
    expect((await estado(page)).xp).toBe(90);
  });

  test('U2 completa errando e acertando, com critério atingido (5 de 7)', async ({ page }) => {
    await abrirApp(page);
    await percorrerUnidade(page, 'U2', [1, 3, 1, 2, 1, 3, 1]);
    await expect(page.locator('#view')).toContainText('Você concluiu toda a Unidade 2 com 5 de 7');
  });

  test('U3 completa abaixo do critério (4 de 7)', async ({ page }) => {
    await abrirApp(page);
    await percorrerUnidade(page, 'U3', [3, 1, 3, 1, 3, 1, 1]);
    await expect(page.locator('#view')).toContainText('com 4 de 7 acertos em até 2 tentativas (critério: pelo menos 5 de 7)');
  });

  test('U3 completa no critério (5 de 7)', async ({ page }) => {
    await abrirApp(page);
    await percorrerUnidade(page, 'U3', [3, 1, 3, 1, 2, 1, 1]);
    await expect(page.locator('#view')).toContainText('Você concluiu toda a Unidade 3 com 5 de 7');
  });

  test('Módulo Git completo', async ({ page }) => {
    await abrirApp(page);
    await percorrerUnidade(page, 'GIT', [1, 2, 1]);
    await expect(page.locator('#view')).toContainText('Módulo Extra de Git');
  });
});

/* ---------- Regras pedagógicas ---------- */

test.describe('regras pedagógicas', () => {
  test('errar não tira XP', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    for (let i = 0; i < 3; i++) {
      await conferir(page, true);
      expect((await estado(page)).xp).toBe(0);
    }
    await conferir(page, false);
    await expect(page.locator('.result .big')).toHaveText('+10 XP');
    expect((await estado(page)).xp).toBe(10);
  });

  test('acertar sem dica dá bônus de 5 XP', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    await resolver(page, 1);
    expect((await estado(page)).xp).toBe(15);
  });

  test('dicas graduadas pelos erros: cutucada, dica 1, dica 2 e variação no 4º erro', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    const titulo = page.locator('#strip .tit');
    await conferir(page, true); await expect(titulo).toHaveText('Ainda não');
    await conferir(page, true); await expect(titulo).toHaveText('Dica 1');
    await conferir(page, true); await expect(titulo).toHaveText('Dica 2');
    await expect(page.locator('#vari')).toHaveCount(0);
    await conferir(page, true);
    await expect(page.locator('#vari')).toBeVisible();
    const antes = (await estado(page)).v.id;
    await page.click('#vari');
    const depois = await estado(page);
    expect(depois.v.id).not.toBe(antes);
    expect(depois.log.at(-1)).toMatchObject({ evento: 'variacao_pedida', erros: 4 });
    await expect(page.locator('.eyebrow').first()).toContainText('variação');
  });

  test('pedir dica: dica 1, dica 2 e aviso de fim das dicas', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await page.click('#hint'); await expect(page.locator('#strip .tit')).toHaveText('Dica 1');
    await page.click('#hint'); await expect(page.locator('#strip .tit')).toHaveText('Dica 2');
    await page.click('#hint'); await expect(page.locator('#strip')).toContainText('Essas são todas as dicas.');
  });

  test('treinar variação não vale XP', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    await resolver(page, 1);
    await irParaEncerramento(page);
    await page.click('#train');
    await expect(page.locator('.eyebrow').first()).toContainText('treino');
    await resolver(page, 1);
    await expect(page.locator('.result .big')).toHaveText('Treino');
    expect((await estado(page)).xp).toBe(15);
  });

  test('minute paper registrado no log da sessão', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 6);
    await resolver(page, 1);
    await irParaEncerramento(page, 'Ajudou a ver o valor de cada variável.');
    const st = await estado(page);
    expect(st.log.at(-1)).toMatchObject({ evento: 'minute_paper', desafio: '3.7', resposta: 'Ajudou a ver o valor de cada variável.' });
  });
});

/* ---------- Progresso salvo no aparelho ---------- */

test.describe('progresso salvo', () => {
  test('XP, desafios, nivelamento e log sobrevivem a recarregar a página', async ({ page }) => {
    await abrirApp(page);
    await fazerNivelamento(page, 5);
    await page.click('#acceptU2');
    await page.click('#goU2');
    await resolver(page, 1);
    await irParaEncerramento(page);
    await page.click('#next');
    await resolver(page, 3);
    await irParaEncerramento(page);
    const antes = await estado(page);

    await page.reload();
    await expect(page.locator('#h')).toHaveText('Boas-vindas ao Codei'); // abre na tela inicial, como o piloto
    await expect(page.locator('#xp')).toHaveText(String(antes.xp));
    const depois = await estado(page);
    expect(depois.xp).toBe(antes.xp);
    expect(depois.log).toEqual(antes.log);

    await page.click('#btnMap');
    await expect(page.locator('#view')).toContainText('Unidade 2 · 2 de 7 concluídos · 1 de 7 dentro do critério');
    await expect(page.locator('#view')).toContainText('Concluída · 5 de 8 acertos');
    await page.click('#contNext'); // "Continuar de onde parei" vai para a U1, a primeira com desafio pendente
    expect((await estado(page)).track).toBe('U1');
  });

  test('desafio já feito não dá XP de novo depois de recarregar', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 1);
    await resolver(page, 1);
    await page.reload();
    await abrirDesafioPeloMapa(page, 'U3', 1);
    await expect(page.locator('.eyebrow').first()).toContainText('treino');
    await resolver(page, 1);
    await expect(page.locator('.result .big')).toHaveText('Treino');
    expect((await estado(page)).xp).toBe(15);
  });

  test('progresso salvo corrompido não quebra o app', async ({ page }) => {
    const erros = []; page.on('pageerror', e => erros.push(e));
    await page.addInitScript(() => {
      localStorage.setItem('codei:consentimento', JSON.stringify('recusado'));
      localStorage.setItem('codei:progresso', JSON.stringify({ xp: 'muito', u1Progress: [1, 2], placed: { score: 'x' }, log: 'nada' }));
    });
    await page.goto(APP);
    await expect(page.locator('#xp')).toHaveText('0');
    await page.click('#btnMap');
    await expect(page.locator('#view')).toContainText('Unidade 1 · 0 de 6 concluídos');
    expect(erros).toEqual([]);
  });

  test('JSON inválido no progresso salvo não quebra o app', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('codei:consentimento', JSON.stringify('recusado'));
      localStorage.setItem('codei:progresso', '{isso não é json');
    });
    await page.goto(APP);
    await expect(page.locator('#h')).toHaveText('Boas-vindas ao Codei');
  });
});

/* ---------- Mapa e ficha técnica ---------- */

test.describe('mapa e ficha técnica', () => {
  test('mapa marca desafios feitos e abre qualquer desafio', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U2', 4);
    expect((await estado(page)).c.code).toBe('2.5');
    await resolver(page, 1);
    await irParaEncerramento(page);
    await page.click('#map');
    await expect(page.locator('[data-launch="U2:4"]')).toContainText('Resolvido ✓');
    await expect(page.locator('#view')).toContainText('Unidade 2 · 1 de 7 concluídos');
  });

  test('ficha técnica mostra os dados da sessão', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U3', 0);
    await resolver(page, 2);
    await page.click('#btnAbout');
    const dados = JSON.parse(await page.locator('#logbox').inputValue());
    expect(dados.xp).toBe(15); // 1 erro só gera a cutucada, que não conta como dica: bônus mantido
    expect(dados.u3_concluidos).toBe(1);
    expect(dados.eventos.at(-1)).toMatchObject({ evento: 'desafio_resolvido', desafio: '3.1', tentativas: 2, acerto_ate_2_tentativas: true });
  });
});

/* ---------- Acessibilidade ---------- */

test.describe('acessibilidade', () => {
  test('A− / A+ ajustam o tamanho do texto', async ({ page }) => {
    await abrirApp(page);
    const fs = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fs').trim());
    await expect(page.locator('#fsDown')).toBeDisabled();
    await page.click('#fsUp');
    expect(await fs()).toBe('1.125');
    await page.click('#fsUp'); await page.click('#fsUp');
    await expect(page.locator('#fsUp')).toBeDisabled();
    await page.click('#fsDown');
    expect(await fs()).toBe('1.25');
  });

  test('região aria-live anuncia a tela', async ({ page }) => {
    await abrirApp(page);
    await expect(page.locator('#live')).toHaveAttribute('aria-live', 'polite');
    await page.click('#go');
    await expect(page.locator('#live')).toContainText('Qual é a ordem mais lógica');
  });

  test('nivelamento só com teclado', async ({ page }) => {
    await abrirApp(page);
    await page.keyboard.press('Enter');
    await expect(page.locator('#h')).toContainText('suco de laranja');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await page.keyboard.press('Enter');
    await expect(page.locator('.eyebrow').first()).toContainText('Questão 2 de 8');
  });

  test('ordenar passos só com teclado (G.1)', async ({ page }, info) => {
    test.skip(info.project.name === 'celular', 'no celular a ordenação usa botões subir/descer');
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'GIT', 0);
    const { v } = await estado(page);
    const n = v.steps.length;
    for (let i = 0; i < n; i++) {
      await page.locator(`#pool .card[data-id="${i}"]`).focus();
      await page.keyboard.press('Enter');
      await page.locator(`#board .slots .slot[data-i="${i}"] .drop.empty`).focus();
      await page.keyboard.press('Enter');
    }
    await page.locator('#check').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#h')).toHaveText('Isso aí!');
  });

  test('"Tentar de novo" devolve o foco à resposta, sem erro, fora dos desafios de ordenar', async ({ page }) => {
    const erros = []; page.on('pageerror', e => erros.push(e));
    await abrirApp(page);
    for (const [track, idx, alvo] of [['U3', 1, 'input[name="chopt"]'], ['U3', 0, 'select'], ['U1', 1, '.tool-btn']]) {
      await abrirDesafioPeloMapa(page, track, idx);
      await conferir(page, true);
      await page.click('#retry');
      await expect(page.locator('#strip')).toBeHidden();
      await expect(page.locator(`#view ${alvo}`).first()).toBeFocused();
    }
    expect(erros).toEqual([]);
  });

  test('sem estouro horizontal na largura da tela', async ({ page }) => {
    await abrirApp(page);
    await abrirDesafioPeloMapa(page, 'U1', 3);
    const estoura = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(estoura).toBe(false);
  });
});

