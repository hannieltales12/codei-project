// Telemetria do Codei: fila de eventos com envio em lote ao Supabase.
//
// Regras (PROMPT.md, seção 8):
// - API única: track(tipo, props). Nunca bloqueia nem quebra a interface; falhas são silenciosas.
// - Fila em memória espelhada no localStorage: nada se perde se a aba fechar ou a rede cair.
// - Envio a cada 10 s ou a cada 20 eventos; último lote com fetch keepalive ao esconder a página;
//   reenvio ao voltar a ficar online.
// - Sem consentimento, track() não faz nada. Enquanto o aluno não decidiu, os eventos ficam só
//   em memória: aceitar envia; recusar descarta.

import { VERSAO_APP } from './config.js';
import { configurado, obterSessao, sessaoAtual, descartarSessao, inserir } from './supabase.js';

const K_FILA = 'codei:fila';
const K_CONSENTIMENTO = 'codei:consentimento'; // 'aceito' | 'recusado'
const K_TURMA = 'codei:turma';
const INTERVALO_MS = 10_000;
const LOTE = 20;
const MAX_FILA = 3000; // teto para não estourar o localStorage em uso muito longo offline

const ler = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const log = (...a) => { try { console.debug('[telemetria]', ...a); } catch (e) {} };
const novoId = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

const sessaoId = novoId();
const inicioSessao = Date.now();
let fila = ler(K_FILA, []);         // itens já consentidos, aguardando envio: { t: 'sessao'|'evento', linha }
let pendentesSemDecisao = [];       // eventos antes do aluno decidir sobre o consentimento
let enviando = false;
let sessaoEnfileirada = false;

export const plataforma = () =>
  (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true) ? 'pwa' : 'web';

export function consentimento() { return ler(K_CONSENTIMENTO, null); }
export function turma() { return ler(K_TURMA, null); }

function salvarFila() {
  if (fila.length > MAX_FILA) fila = fila.slice(fila.length - MAX_FILA);
  gravar(K_FILA, fila);
}

function enfileirarSessao() {
  if (sessaoEnfileirada) return;
  sessaoEnfileirada = true;
  fila.unshift({
    t: 'sessao',
    linha: {
      id: sessaoId,
      turma: turma(),
      plataforma: plataforma(),
      versao_app: VERSAO_APP,
      user_agent: String(navigator.userAgent || '').slice(0, 400),
      iniciada_em: new Date(inicioSessao).toISOString()
    }
  });
}

function montarEvento(tipo, props = {}) {
  const { unidade, desafio, variacao, tentativa, erros, dicas, acertou, tempo_ms, treino, dados } = props;
  return {
    uid_cliente: novoId(),
    sessao_id: sessaoId,
    ocorrido_em: new Date().toISOString(),
    tipo,
    unidade: unidade ?? null,
    desafio: desafio ?? null,
    variacao: variacao ?? null,
    tentativa: tentativa ?? null,
    erros: erros ?? null,
    dicas: dicas ?? null,
    acertou: acertou ?? null,
    tempo_ms: tempo_ms == null ? null : Math.round(tempo_ms),
    treino: !!treino,
    dados: dados ?? null
  };
}

/** Registra um evento. Nunca lança erro. */
export function track(tipo, props) {
  try {
    const c = consentimento();
    if (c === 'recusado' || !configurado) return;
    const ev = montarEvento(tipo, props);
    if (c !== 'aceito') { pendentesSemDecisao.push(ev); return; }
    enfileirarSessao();
    fila.push({ t: 'evento', linha: ev });
    salvarFila();
    if (fila.filter(i => i.t === 'evento').length >= LOTE) enviar();
  } catch (e) { log('track falhou', e); }
}

/** Grava a decisão do aluno. Aceitar libera os eventos guardados; recusar descarta tudo. */
export function definirConsentimento(aceito, turmaInformada) {
  try {
    gravar(K_CONSENTIMENTO, aceito ? 'aceito' : 'recusado');
    const t = String(turmaInformada || '').trim().slice(0, 40);
    if (t) gravar(K_TURMA, t); else { try { localStorage.removeItem(K_TURMA); } catch (e) {} }
    if (aceito) {
      enfileirarSessao();
      pendentesSemDecisao.forEach(ev => fila.push({ t: 'evento', linha: ev }));
      salvarFila();
      enviar();
    } else {
      fila = []; salvarFila();
    }
    pendentesSemDecisao = [];
  } catch (e) { log('consentimento falhou', e); }
}

/* ---------- Envio ---------- */

// Respostas que dizem respeito à LINHA, não à conexão:
// 409 = já está no banco (reenvio após queda de rede); 400/422 = linha recusada pelas regras do banco.
// Todo o resto (401, 403, 404, 429, 5xx, rede) mantém os eventos na fila para tentar depois.
const problemaDaLinha = s => s === 400 || s === 409 || s === 422;

async function enviarLinhas(tabela, itens, opcoes) {
  try {
    await inserir(tabela, itens.map(i => i.linha), opcoes);
    return itens; // todos gravados
  } catch (e) {
    if (e.status === 401) descartarSessao();
    if (!problemaDaLinha(e.status)) throw e;
    if (itens.length === 1) { if (e.status !== 409) log('linha recusada pelo banco', e.status, itens[0].linha); return itens; }
    if (opcoes.keepalive) throw e; // no fechamento da página não dá para separar; fica para a próxima abertura
    // Lote com alguma linha repetida ou inválida: envia uma a uma, para uma linha não travar a fila.
    const resolvidos = [];
    for (const it of itens) {
      try { await inserir(tabela, [it.linha], opcoes); }
      catch (e2) {
        if (!problemaDaLinha(e2.status)) { retirar(resolvidos); throw e2; }
        if (e2.status !== 409) log('linha recusada pelo banco', e2.status, it.linha);
      }
      resolvidos.push(it);
    }
    return resolvidos;
  }
}

function retirar(enviados) {
  const set = new Set(enviados);
  fila = fila.filter(i => !set.has(i));
  salvarFila();
}

/** Envia o que estiver na fila. keepalive = envio no fechamento da página (sem esperar login). */
export async function enviar({ keepalive = false } = {}) {
  if (enviando || consentimento() !== 'aceito' || !configurado || !fila.length) return;
  if (navigator.onLine === false) return;
  enviando = true;
  try {
    const s = keepalive ? sessaoAtual() : await obterSessao();
    if (!s) return;
    const opcoes = { token: s.access_token, keepalive };
    const comAluno = it => { it.linha.aluno_id = s.user_id; return it; };

    // 1) Sessões primeiro (os eventos dependem delas).
    const sessoes = fila.filter(i => i.t === 'sessao').slice(0, LOTE).map(comAluno);
    if (sessoes.length) retirar(await enviarLinhas('sessao', sessoes, opcoes));
    const sessoesPendentes = new Set(fila.filter(i => i.t === 'sessao').map(i => i.linha.id));

    // 2) Eventos cujas sessões já estão no banco, em lotes.
    const lote = n => fila.filter(i => i.t === 'evento' && !sessoesPendentes.has(i.linha.sessao_id)).slice(0, n).map(comAluno);
    let eventos = lote(keepalive ? 50 : LOTE);
    while (eventos.length) {
      retirar(await enviarLinhas('evento', eventos, opcoes));
      if (keepalive) break;
      eventos = lote(LOTE);
    }
  } catch (e) {
    log('envio adiado', e?.message || e);
  } finally {
    enviando = false;
  }
}

/* ---------- Ciclo de vida ---------- */

let iniciado = false;
export function iniciarTelemetria() {
  if (iniciado) return;
  iniciado = true;
  try {
    track('app_aberto', { dados: { plataforma: plataforma(), versao_app: VERSAO_APP } });
    setInterval(() => enviar(), INTERVALO_MS);
    window.addEventListener('online', () => enviar());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') enviar({ keepalive: true });
    });
    window.addEventListener('pagehide', () => {
      track('sessao_encerrada', { tempo_ms: Date.now() - inicioSessao });
      enviar({ keepalive: true });
    });
    enviar();
  } catch (e) { log('início falhou', e); }
}
