// Cliente mínimo do Supabase: login anônimo e INSERT via API REST.
// Usa fetch direto (sem a biblioteca @supabase/supabase-js) para ficar leve e permitir keepalive.

const URL_BASE = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const CHAVE_SESSAO = 'codei:auth';

export const configurado = Boolean(URL_BASE && CHAVE);

function lerSessao() {
  try { return JSON.parse(localStorage.getItem(CHAVE_SESSAO)) || null; } catch (e) { return null; }
}
function gravarSessao(s) {
  try { localStorage.setItem(CHAVE_SESSAO, JSON.stringify(s)); } catch (e) {}
}

let sessao = lerSessao();
let pedidoEmAndamento = null;
// Se o login falhar (ex.: login anônimo desligado no painel), espera cada vez mais antes de tentar de novo.
let falhasLogin = 0;
let proximaTentativaLogin = 0;

async function chamarAuth(caminho, corpo) {
  const r = await fetch(`${URL_BASE}/auth/v1/${caminho}`, {
    method: 'POST',
    headers: { apikey: CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  if (!r.ok) throw new Error(`auth ${caminho}: HTTP ${r.status}`);
  const d = await r.json();
  if (!d.access_token || !d.user?.id) throw new Error('auth: resposta sem sessão');
  const s = {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expira_em: Date.now() + (d.expires_in || 3600) * 1000,
    user_id: d.user.id
  };
  gravarSessao(s);
  return s;
}

/** Devolve uma sessão válida, criando o usuário anônimo na primeira vez e renovando o token quando vence. */
export async function obterSessao() {
  if (!configurado) return null;
  if (sessao && sessao.expira_em - Date.now() > 60_000) return sessao;
  if (Date.now() < proximaTentativaLogin) return null;
  if (!pedidoEmAndamento) {
    pedidoEmAndamento = (async () => {
      try {
        if (sessao?.refresh_token) {
          try { sessao = await chamarAuth('token?grant_type=refresh_token', { refresh_token: sessao.refresh_token }); }
          catch (e) { if (navigator.onLine === false) throw e; sessao = null; /* refresh inválido: novo login abaixo */ }
        }
        if (!sessao) sessao = await chamarAuth('signup', { data: {} });
        falhasLogin = 0;
        return sessao;
      } catch (e) {
        falhasLogin++;
        proximaTentativaLogin = Date.now() + Math.min(600_000, 15_000 * 2 ** falhasLogin);
        throw e;
      }
    })().finally(() => { pedidoEmAndamento = null; });
  }
  return pedidoEmAndamento;
}

/** Esquece a sessão (ex.: token recusado com 401); a próxima chamada a obterSessao() refaz o login. */
export function descartarSessao() {
  sessao = null;
  proximaTentativaLogin = 0;
  try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) {}
}

/** Sessão em memória, sem rede (para o envio no fechamento da página, que não pode esperar). */
export function sessaoAtual() {
  return sessao && sessao.expira_em > Date.now() ? sessao : null;
}

/**
 * INSERT de várias linhas. Não usa on_conflict: ele exige permissão de leitura, que o app não tem.
 * Uma linha repetida (mesmo id / uid_cliente) faz o banco responder 409, e quem chama trata.
 */
export async function inserir(tabela, linhas, { token, keepalive = false } = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/${tabela}`, {
    method: 'POST',
    keepalive,
    headers: {
      apikey: CHAVE,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    },
    body: JSON.stringify(linhas)
  });
  if (!r.ok) {
    const erro = new Error(`insert ${tabela}: HTTP ${r.status}`);
    erro.status = r.status;
    throw erro;
  }
}
