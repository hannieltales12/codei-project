// Gera DADOS DE DEMONSTRAÇÃO no Supabase real: 12 alunos simulados usando o app de verdade,
// nas turmas "Demo A" e "Demo B". Serve para os CSV de exemplo do relatório.
// Não roda no `npm test` comum. Para rodar:
//   PowerShell:  $env:DEMO=1; npx playwright test dados-demo --project=desktop
//   Bash:        DEMO=1 npx playwright test dados-demo --project=desktop
// Para apagar depois (SQL Editor):  delete from sessao where turma like 'Demo %';
import { test, expect } from '@playwright/test';
import { fazerNivelamento, chegarAoDesafio, resolver, irParaEncerramento, APP } from './helpers.js';

test.skip(!process.env.DEMO, 'só roda com DEMO=1');
test.describe.configure({ mode: 'parallel' });

const REFLEXOES = [
  'A ordem importa porque cada passo depende do anterior.',
  'Usar uma variável auxiliar evita perder o valor.',
  'O fluxograma deixa mais fácil enxergar a decisão.',
  'Fazer o teste de mesa linha por linha mostrou onde eu errava.',
  'Separar o problema em partes menores ajudou.',
  'Percebi que o computador faz exatamente o que está escrito.'
];

// acertos no nivelamento, botão de entrada, plano de tentativas por desafio
// (null = abandona ao abrir aquele desafio), desafios em que pede dica antes de responder.
const ALUNOS = [
  { turma: 'Demo A', acertos: 2, entrada: '#accept', plano: [1, 1, 2, 1, 3, 1], dicas: [4] },
  { turma: 'Demo A', acertos: 3, entrada: '#accept', plano: [2, 1, 1, 4, 2, 1], dicas: [3] },
  { turma: 'Demo A', acertos: 1, entrada: '#accept', plano: [1, 3, null], dicas: [1] },
  { turma: 'Demo A', acertos: 5, entrada: '#acceptU2', plano: [1, 2, 1, 3, 1, 2, 1], dicas: [3] },
  { turma: 'Demo A', acertos: 6, entrada: '#acceptU2', plano: [3, 1, 4, 1, 2, 3, 1], dicas: [0, 2] },
  { turma: 'Demo A', acertos: 4, entrada: '#acceptU2', plano: [1, 1, 2, null], dicas: [] },
  { turma: 'Demo B', acertos: 8, entrada: '#acceptU3', plano: [1, 1, 1, 2, 1, 1, 1], dicas: [] },
  { turma: 'Demo B', acertos: 7, entrada: '#acceptU3', plano: [1, 3, 1, 1, 4, 1, 2], dicas: [4] },
  { turma: 'Demo B', acertos: 7, entrada: '#acceptU2', plano: [1, 1, 1, 1, 1, 1, 1], dicas: [] },
  { turma: 'Demo B', acertos: 8, entrada: '#acceptU3', plano: [2, 2, 3, 1, 1, null], dicas: [2] },
  { turma: 'Demo B', acertos: 5, entrada: '#acceptU2', plano: [2, 1, 1, 2, 3, 1, 2], dicas: [4] },
  { turma: 'Demo B', acertos: 0, entrada: '#accept', plano: [1, 1, 1, 1, 1, 1], dicas: [], git: true }
];

ALUNOS.forEach((aluno, n) => {
  test(`aluno demo ${n + 1} (${aluno.turma})`, async ({ page, context }) => {
    test.setTimeout(180_000);
    await context.addInitScript(t => {
      if (!localStorage.getItem('codei:consentimento')) {
        localStorage.setItem('codei:consentimento', JSON.stringify('aceito'));
        localStorage.setItem('codei:turma', JSON.stringify(t));
      }
    }, aluno.turma);
    await page.goto(APP);
    await fazerNivelamento(page, aluno.acertos);
    await page.click(aluno.entrada);
    await chegarAoDesafio(page);

    for (let i = 0; i < aluno.plano.length; i++) {
      const tentativas = aluno.plano[i];
      if (tentativas === null) break; // abandonou com o desafio aberto
      if (aluno.dicas.includes(i)) await page.click('#hint');
      await resolver(page, tentativas);
      const { c } = await page.evaluate(() => ({ c: window.__codei.ch() }));
      await irParaEncerramento(page, c.hasReflect ? REFLEXOES[(n + i) % REFLEXOES.length] : null);
      if (i < aluno.plano.length - 1) { await page.click('#next'); await chegarAoDesafio(page); }
    }

    if (aluno.git) { // depois da U1, explora o Módulo Git
      await page.click('#gogit');
      await chegarAoDesafio(page);
      for (let g = 0; g < 3; g++) {
        await resolver(page, g === 1 ? 2 : 1);
        await irParaEncerramento(page);
        if (g < 2) { await page.click('#next'); await chegarAoDesafio(page); }
      }
    }

    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('codei:fila') || '[]').length), { timeout: 60_000 }).toBe(0);
  });
});

