// Exporta as views de avaliação do Supabase para CSV, para o relatório da disciplina.
//
// Uso:   node scripts/exportar_dados.mjs [--saida=docs/dados] [--formato=br|padrao] [--turma="BTI 2026.2"]
//
// Precisa, no .env (que NÃO vai para o GitHub):
//   VITE_SUPABASE_URL=https://....supabase.co
//   SUPABASE_SECRET_KEY=sb_secret_...    (painel > Project Settings > API Keys > Secret keys)
// A chave secreta lê tudo: nunca coloque no código, no GitHub nem no Vercel.
//
// Formatos:
//   br     (padrão) separador ";" e vírgula decimal: abre direto no Excel em português.
//   padrao separador "," e ponto decimal: Google Sheets, R, Python.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const VIEWS = [
  ['vw_desafio_resumo', 'Por desafio: quem tentou, acerto em até 2 tentativas, médias, tempo mediano e sinal de redesign'],
  ['vw_unidade_criterio_resumo', 'Por unidade: quantos alunos atingiram o critério de 70%'],
  ['vw_unidade_criterio', 'Por aluno (código anônimo) e unidade: desafios dentro do critério'],
  ['vw_funil', 'Funil: abriram, nivelamento, começaram, chegaram ao chefe, concluíram'],
  ['vw_tempo_unidade', 'Tempo mediano por unidade x 50 minutos previstos'],
  ['vw_nivelamento_questao', 'Nivelamento: acerto por questão'],
  ['vw_nivelamento_faixa', 'Nivelamento: nível sugerido x ponto de entrada escolhido'],
  ['vw_minute_paper', 'Reflexões enviadas (revise antes de publicar)']
];

const args = Object.fromEntries(process.argv.slice(2).map(a => {
  const m = a.match(/^--([^=]+)=?(.*)$/);
  return m ? [m[1], m[2] || true] : [a, true];
}));
const SAIDA = args.saida || 'docs/dados';
const BR = (args.formato || 'br') !== 'padrao';
const SEP = BR ? ';' : ',';

if (existsSync('.env')) process.loadEnvFile('.env');
const URL_BASE = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const CHAVE = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!URL_BASE || !CHAVE) {
  console.error(`Faltam variáveis no .env:
  VITE_SUPABASE_URL=${URL_BASE || '(vazio)'}
  SUPABASE_SECRET_KEY=${CHAVE ? '(ok)' : '(vazio)'}

Gere a chave secreta em: Supabase > Project Settings > API Keys > Secret keys > Create.
Sem chave? Use o caminho manual descrito em docs/deploy.md (SQL Editor > Download CSV).`);
  process.exit(1);
}

// Chaves novas (sb_secret_...) vão só no header apikey; a service_role antiga (JWT) vai também no Authorization.
const headers = { apikey: CHAVE, Accept: 'application/json' };
if (CHAVE.startsWith('eyJ')) headers.Authorization = `Bearer ${CHAVE}`;

async function lerView(view) {
  const linhas = [];
  const PAGINA = 1000;
  for (let ini = 0; ; ini += PAGINA) {
    let url = `${URL_BASE}/rest/v1/${view}?select=*`;
    if (args.turma) url += `&turma=eq.${encodeURIComponent(args.turma)}`;
    const r = await fetch(url, { headers: { ...headers, Range: `${ini}-${ini + PAGINA - 1}`, 'Range-Unit': 'items' } });
    if (!r.ok) {
      const corpo = await r.text();
      if (r.status === 404) throw new Error(`a view ${view} não existe. Rode supabase/03_views.sql no SQL Editor.`);
      if (r.status === 401 || r.status === 403) throw new Error(`acesso negado (${r.status}). Confira a SUPABASE_SECRET_KEY no .env.`);
      throw new Error(`HTTP ${r.status}: ${corpo.slice(0, 200)}`);
    }
    const pagina = await r.json();
    linhas.push(...pagina);
    if (pagina.length < PAGINA) return linhas;
  }
}

function celula(v) {
  if (v == null) return '';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (typeof v === 'number') return BR ? String(v).replace('.', ',') : String(v);
  if (typeof v === 'object') v = JSON.stringify(v);
  let s = String(v);
  if (/^\d+\.\d+$/.test(s) && BR) s = s.replace('.', ','); // numeric do Postgres chega como texto
  return /["\n\r]/.test(s) || s.includes(SEP) ? `"${s.replace(/"/g, '""')}"` : s;
}

function csv(linhas) {
  if (!linhas.length) return '';
  const cols = Object.keys(linhas[0]);
  return [cols.join(SEP), ...linhas.map(l => cols.map(c => celula(l[c])).join(SEP))].join('\r\n') + '\r\n';
}

mkdirSync(SAIDA, { recursive: true });
console.log(`Exportando de ${URL_BASE} para ${SAIDA}/ (formato ${BR ? 'Excel pt-BR' : 'padrão'}${args.turma ? `, turma ${args.turma}` : ''})\n`);
let falhou = false;
for (const [view, descricao] of VIEWS) {
  try {
    const linhas = await lerView(view);
    // BOM no início: o Excel reconhece UTF-8 e mostra os acentos certos.
    writeFileSync(join(SAIDA, `${view}.csv`), '﻿' + csv(linhas));
    console.log(`  ✓ ${view}.csv  ${String(linhas.length).padStart(5)} linhas  — ${descricao}`);
  } catch (e) {
    falhou = true;
    console.error(`  ✗ ${view}: ${e.message}`);
  }
}
console.log(falhou ? '\nTerminou com erros.' : '\nPronto.');
process.exit(falhou ? 1 : 0);
