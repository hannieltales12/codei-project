// Testa os SQL do Supabase (schema, políticas e views) num Postgres local em memória (PGlite).
// Uso: npm run test:sql
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const sql = f => readFileSync(new URL(`../../supabase/${f}`, import.meta.url), 'utf8');
const db = new PGlite();

// Simula o que o Supabase já tem: papéis da API e auth.uid().
const PRELUDIO = `
  create role anon; create role authenticated;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
  grant usage on schema public to anon, authenticated;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  -- O Supabase concede SELECT em tudo de "public" aos papéis da API por padrão; reproduzimos isso
  -- para provar que os REVOKE dos arquivos realmente fecham o acesso.
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

const A1 = 'a0000000-0000-4000-8000-000000000001'; // turma A: U3 completa, 6 de 7 no critério
const A2 = 'a0000000-0000-4000-8000-000000000002'; // turma A: começou a U3, parou no 3.2
const A3 = 'a0000000-0000-4000-8000-000000000003'; // sem turma: U1 completa, 4 de 6 no critério
const A4 = 'a0000000-0000-4000-8000-000000000004'; // teste-dev: deve ser ignorado
const S = n => `5e550000-0000-4000-8000-00000000000${n}`;

let seq = 0;
const T0 = Date.parse('2026-12-01T10:00:00Z');
const ev = (sessao, aluno, tipo, campos = {}, minutos = seq) => ({
  uid_cliente: `e0000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`,
  sessao_id: sessao, aluno_id: aluno, tipo,
  ocorrido_em: new Date(T0 + minutos * 60000).toISOString(),
  ...campos
});
const concluido = (s, a, u, d, tentativa, extra = {}) => ev(s, a, 'desafio_concluido', {
  unidade: u, desafio: d, tentativa, erros: tentativa - 1, dicas: extra.dicas ?? 0, tempo_ms: extra.tempo_ms ?? 60000,
  treino: !!extra.treino, dados: { dentro_do_criterio: tentativa <= 2, variacoes: extra.variacoes ?? 0, xp: 10 }
});
const iniciado = (s, a, u, d, treino = false) => ev(s, a, 'desafio_iniciado', { unidade: u, desafio: d, variacao: 'v0', treino });

async function inserir(tabela, linhas) {
  for (const l of linhas) {
    const cols = Object.keys(l);
    await db.query(
      `insert into public.${tabela} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')})`,
      cols.map(c => (c === 'dados' ? JSON.stringify(l[c]) : l[c]))
    );
  }
}

before(async () => {
  await db.exec(PRELUDIO);
  await db.exec(sql('01_schema.sql'));
  await db.exec(sql('02_policies.sql'));
  await db.exec(sql('03_views.sql'));

  await inserir('sessao', [
    { id: S(1), aluno_id: A1, turma: 'Turma A', plataforma: 'web' },
    { id: S(2), aluno_id: A2, turma: ' Turma A ', plataforma: 'pwa' },
    { id: S(3), aluno_id: A3, turma: null, plataforma: 'web' },
    { id: S(4), aluno_id: A4, turma: 'teste-dev', plataforma: 'web' }
  ]);

  const e = [];
  // Aluno 1: nivelamento sugere U3, segue a sugestão, faz a U3 toda (3.4 em 3 tentativas), conclui em 40 min.
  e.push(ev(S(1), A1, 'app_aberto', {}, 0));
  e.push(ev(S(1), A1, 'nivelamento_resposta', { unidade: 'U0', dados: { questao: 1, tema: 'Sequência', alternativa: 2, acertou: false } }, 1));
  e.push(ev(S(1), A1, 'nivelamento_resposta', { unidade: 'U0', dados: { questao: 1, tema: 'Sequência', alternativa: 0, acertou: true } }, 2)); // corrigiu
  e.push(ev(S(1), A1, 'nivelamento_resultado', { unidade: 'U0', dados: { acertos: 8, nivel_sugerido: 'U3' } }, 3));
  e.push(ev(S(1), A1, 'ponto_de_entrada', { unidade: 'U0', dados: { sugerido: 'U3', escolhido: 'U3' } }, 3));
  ['3.1', '3.2', '3.3', '3.4', '3.5', '3.6', '3.7'].forEach((d, i) => {
    e.push(iniciado(S(1), A1, 'U3', d));
    e.push(concluido(S(1), A1, 'U3', d, d === '3.4' ? 3 : 1, { tempo_ms: 120000 * (i + 1), dicas: d === '3.4' ? 2 : 0 }));
  });
  e.push(ev(S(1), A1, 'unidade_concluida', { unidade: 'U3', dados: { concluidos: 7, dentro_de_2_tentativas: 6, atingiu_70: true } }, 45));
  e.push(ev(S(1), A1, 'minute_paper', { unidade: 'U3', desafio: '3.7', dados: { texto: 'Ajudou a ver cada valor.' } }, 46));
  // Primeira linha da U3 do aluno 1 foi no minuto 5 (iniciado 3.1 tem minutos = seq); ajusta para tempo corrido conhecido:
  e.find(x => x.tipo === 'desafio_iniciado' && x.aluno_id === A1 && x.desafio === '3.1').ocorrido_em = new Date(T0 + 5 * 60000).toISOString();

  // Aluno 2: escolhe a U2 apesar da sugestão U3; vai para a U3, 3.1 em 3 tentativas + treino do 3.1 (ignorado), abandona no 3.2.
  e.push(ev(S(2), A2, 'app_aberto', {}, 0));
  e.push(ev(S(2), A2, 'nivelamento_resposta', { unidade: 'U0', dados: { questao: 1, tema: 'Sequência', alternativa: 'nao_sei', acertou: false } }, 1));
  e.push(ev(S(2), A2, 'nivelamento_resultado', { unidade: 'U0', dados: { acertos: 7, nivel_sugerido: 'U3' } }, 2));
  e.push(ev(S(2), A2, 'ponto_de_entrada', { unidade: 'U0', dados: { sugerido: 'U3', escolhido: 'U2' } }, 2));
  e.push(iniciado(S(2), A2, 'U3', '3.1'));
  e.push(concluido(S(2), A2, 'U3', '3.1', 3, { tempo_ms: 300000, variacoes: 1 }));
  e.push(iniciado(S(2), A2, 'U3', '3.1', true));
  e.push(concluido(S(2), A2, 'U3', '3.1', 1, { treino: true, tempo_ms: 1000 }));
  e.push(iniciado(S(2), A2, 'U3', '3.2'));

  // Aluno 3 (sem turma): U1 completa, 4 de 6 no critério; chega ao chefe 1.6.
  e.push(ev(S(3), A3, 'app_aberto', {}, 0));
  ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6'].forEach((d, i) => {
    e.push(iniciado(S(3), A3, 'U1', d));
    e.push(concluido(S(3), A3, 'U1', d, i < 4 ? 1 : 4));
  });
  e.push(ev(S(3), A3, 'unidade_concluida', { unidade: 'U1', dados: { concluidos: 6, dentro_de_2_tentativas: 4, atingiu_70: false } }));

  // Aluno 4 (teste-dev): nada dele pode aparecer.
  e.push(ev(S(4), A4, 'app_aberto', {}, 0));
  e.push(iniciado(S(4), A4, 'U3', '3.1'));
  e.push(concluido(S(4), A4, 'U3', '3.1', 1));

  await inserir('evento', e);
});

const linhas = async (q, p) => (await db.query(q, p)).rows;
const uma = async (q, p) => { const r = await linhas(q, p); assert.equal(r.length, 1, `esperava 1 linha: ${q}`); return r[0]; };
const num = v => (v == null ? v : Number(v));

test('vw_desafio_resumo: taxa de acerto em até 2 tentativas, médias e sinal de redesign', async () => {
  const d31 = await uma(`select * from vw_desafio_resumo where turma = '(todas)' and desafio = '3.1'`);
  assert.equal(num(d31.alunos_iniciaram), 2);            // aluno 4 (teste-dev) fora; treino não conta
  assert.equal(num(d31.alunos_concluiram), 2);
  assert.equal(num(d31.pct_ate_2_tentativas), 50);       // aluno 1 em 1, aluno 2 em 3
  assert.equal(num(d31.media_tentativas), 2);
  assert.equal(num(d31.pct_usaram_variacao), 50);
  assert.equal(num(d31.tempo_mediano_s), 210);           // mediana de 120 s e 300 s
  assert.equal(d31.sinal, 'revisar');

  const d32 = await uma(`select * from vw_desafio_resumo where turma = '(todas)' and desafio = '3.2'`);
  assert.equal(num(d32.alunos_iniciaram), 2);
  assert.equal(num(d32.alunos_concluiram), 1);
  assert.equal(num(d32.pct_concluiram), 50);
  assert.equal(d32.sinal, 'ok');

  const turmaA = await uma(`select * from vw_desafio_resumo where turma = 'Turma A' and desafio = '3.1'`);
  assert.equal(num(turmaA.alunos_iniciaram), 2); // " Turma A " com espaços cai na mesma turma
  const semTurma = await linhas(`select distinct turma from vw_desafio_resumo order by 1`);
  assert.deepEqual(semTurma.map(r => r.turma), ['(sem turma)', '(todas)', 'Turma A']);
});

test('vw_unidade_criterio: 5 de 7 (U3) e 5 de 6 (U1) por aluno', async () => {
  const a1 = await uma(`select * from vw_unidade_criterio where aluno_id = $1 and unidade = 'U3'`, [A1]);
  assert.equal(num(a1.concluidos), 7);
  assert.equal(num(a1.dentro_do_criterio), 6);
  assert.equal(a1.concluiu_unidade, true);
  assert.equal(a1.atingiu_criterio, true);
  assert.equal(a1.liberou_proxima, true);

  const a2 = await uma(`select * from vw_unidade_criterio where aluno_id = $1`, [A2]);
  assert.equal(num(a2.concluidos), 1);
  assert.equal(num(a2.dentro_do_criterio), 0);
  assert.equal(a2.concluiu_unidade, false);

  const a3 = await uma(`select * from vw_unidade_criterio where aluno_id = $1`, [A3]);
  assert.equal(num(a3.desafios_na_unidade), 6);
  assert.equal(num(a3.dentro_do_criterio), 4);
  assert.equal(a3.concluiu_unidade, true);
  assert.equal(a3.atingiu_criterio, false);
  assert.equal(a3.turma, '(sem turma)');

  assert.equal((await linhas(`select * from vw_unidade_criterio where aluno_id = $1`, [A4])).length, 0);

  const r = await uma(`select * from vw_unidade_criterio_resumo where turma = '(todas)' and unidade = 'U3'`);
  assert.equal(num(r.alunos_com_algum_desafio), 2);
  assert.equal(num(r.alunos_concluiram), 1);
  assert.equal(num(r.alunos_atingiram_criterio), 1);
  assert.equal(num(r.pct_atingiu_entre_quem_concluiu), 100);
});

test('vw_funil: abriram, nivelamento, começaram, chefe, concluíram', async () => {
  const u3 = await uma(`select * from vw_funil where turma = '(todas)' and unidade = 'U3'`);
  assert.deepEqual(
    [u3.abriram_o_app, u3.fizeram_nivelamento, u3.comecaram, u3.chegaram_ao_chefe, u3.concluiram, u3.atingiram_70].map(num),
    [3, 2, 2, 1, 1, 1]
  );
  const u1 = await uma(`select * from vw_funil where turma = '(sem turma)' and unidade = 'U1'`);
  assert.deepEqual([u1.abriram_o_app, u1.comecaram, u1.chegaram_ao_chefe, u1.concluiram, u1.atingiram_70].map(num), [1, 1, 1, 1, 0]);
});

test('vw_tempo_unidade: tempo ativo e corrido, comparação com 50 min', async () => {
  const u3 = await uma(`select * from vw_tempo_unidade where turma = '(todas)' and unidade = 'U3'`);
  assert.equal(num(u3.alunos), 2);
  assert.equal(num(u3.alunos_que_concluiram), 1);
  assert.equal(num(u3.tempo_ativo_mediano_min), 30.5);    // mediana de 56 min (aluno 1) e 5 min (aluno 2)
  assert.equal(num(u3.tempo_corrido_mediano_min), 40);    // do minuto 5 ao 45
  assert.equal(num(u3.previsto_min), 50);
  assert.equal(num(u3.pct_concluiu_em_ate_50_min), 100);
});

test('extras: nivelamento por questão, faixas e reflexões', async () => {
  const q1 = await uma(`select * from vw_nivelamento_questao where turma = '(todas)' and questao = 1`);
  assert.equal(num(q1.alunos), 2);
  assert.equal(num(q1.pct_acerto), 50);           // aluno 1 corrigiu para a certa (vale a última resposta)
  assert.equal(num(q1.pct_ainda_nao_sei), 50);

  const f = await uma(`select * from vw_nivelamento_faixa where turma = '(todas)' and nivel_sugerido = 'U3'`);
  assert.deepEqual([f.alunos, f.seguiram_sugestao, f.escolheram_outro].map(num), [2, 1, 1]);
  assert.equal(num(f.media_acertos), 7.5);

  const mp = await linhas(`select * from vw_minute_paper`);
  assert.deepEqual(mp.map(r => [r.turma, r.desafio, r.texto]), [['Turma A', '3.7', 'Ajudou a ver cada valor.']]);
  assert.equal('aluno_id' in mp[0], false);
});

test('segurança: papéis da API não leem tabelas nem views', async () => {
  for (const papel of ['anon', 'authenticated']) {
    for (const obj of ['evento', 'sessao', 'vw_evento', 'vw_desafio_resumo', 'vw_unidade_criterio', 'vw_funil', 'vw_tempo_unidade', 'vw_minute_paper']) {
      await assert.rejects(
        db.transaction(async tx => { await tx.exec(`set local role ${papel}`); await tx.query(`select * from public.${obj} limit 1`); }),
        /permission denied/, `${papel} conseguiu ler ${obj}`
      );
    }
  }
});

test('segurança: aluno só insere em nome próprio; banco valida tipo e tamanho do texto', async () => {
  const comoAluno = (uid, fn) => db.transaction(async tx => {
    await tx.exec(`set local role authenticated`);
    await tx.query(`select set_config('teste.uid', $1, true)`, [uid]);
    await fn(tx);
  });
  const novo = (aluno, extra = {}) => ({ id: crypto.randomUUID(), aluno_id: aluno, ...extra });
  const s = novo(A1);
  await comoAluno(A1, tx => tx.query(`insert into sessao (id, aluno_id, plataforma) values ($1, $2, 'web')`, [s.id, A1]));
  await assert.rejects(comoAluno(A1, tx => tx.query(`insert into sessao (id, aluno_id) values ($1, $2)`, [crypto.randomUUID(), A2])), /row-level security/);
  const inserirEvento = (tipo, dados) => comoAluno(A1, tx => tx.query(
    `insert into evento (uid_cliente, sessao_id, aluno_id, ocorrido_em, tipo, dados) values ($1, $2, $3, now(), $4, $5)`,
    [crypto.randomUUID(), s.id, A1, tipo, JSON.stringify(dados)]));
  await inserirEvento('minute_paper', { texto: 'ok' });
  await assert.rejects(inserirEvento('apagar_tudo', null), /check/);
  await assert.rejects(inserirEvento('minute_paper', { texto: 'x'.repeat(1001) }), /check/);
  await assert.rejects(comoAluno(A1, tx => tx.query(`update evento set tipo = 'tentativa'`)), /permission denied/);
  await assert.rejects(comoAluno(A1, tx => tx.query(`delete from evento`)), /permission denied/);
});
