# Arquitetura do Codei

O Codei é um site estático (HTML, CSS e JavaScript, sem framework) que funciona como app instalável (PWA). Ele registra o uso de forma anônima num banco Postgres do Supabase. A equipe analisa esses dados por views SQL e os exporta em CSV.

## Fluxo dos dados

```mermaid
flowchart LR
  subgraph Aparelho do aluno
    A[app.js<br/>lógica do piloto] -- "track(tipo, props)" --> T[telemetry.js<br/>fila de eventos]
    C[consentimento.js<br/>aceitar / recusar] -- decide --> T
    T <--> L[(localStorage<br/>codei:fila)]
    A <--> P[(localStorage<br/>codei:progresso)]
    SW[service worker<br/>cache offline]
  end

  T -- "lote a cada 10 s ou 20 eventos<br/>fetch keepalive ao sair<br/>reenvio ao voltar online" --> API

  subgraph Supabase
    API[API REST<br/>+ login anônimo] -- "INSERT apenas<br/>(RLS)" --> DB[(Postgres<br/>sessao, evento)]
    DB --> V[views<br/>03_views.sql]
  end

  V -- "chave secreta" --> X[scripts/exportar_dados.mjs]
  V -- "painel" --> E[SQL Editor<br/>Download CSV]
  X --> CSV[docs/dados/*.csv]
  E --> CSV
  CSV --> R[Relatório da disciplina]

  GH[GitHub<br/>main] -- "push = deploy" --> VC[Vercel<br/>HTTPS]
  VC -- "HTML, JS, CSS" --> A
```

Versão em texto, para quem não vê o diagrama:

```
Aluno usa o app ──► app.js chama track() ──► telemetry.js guarda na fila (localStorage)
                                                   │
                     (só se o aluno aceitou)       ▼
                                   envio em lote ──► Supabase API ──► Postgres (sessao, evento)
                                                                            │
                                                                            ▼
                                                     views (03_views.sql) ──► CSV ──► relatório
```

## Peças

| Arquivo | Papel |
|---|---|
| `index.html` | Marcação do app (a mesma do piloto) |
| `src/app.js` | Lógica do piloto, movida sem reescrita. Os únicos acréscimos são as chamadas `track()`, o progresso salvo, a correção do botão "Tentar de novo" e o gancho de teste `?e2e` |
| `src/styles.css` | CSS do piloto, mais as fontes locais e o estilo do aviso de privacidade |
| `src/telemetry.js` | `track()`, fila persistente, envio em lote, reenvio e respeito ao consentimento |
| `src/supabase.js` | Login anônimo e INSERT pela API REST (`fetch`, sem biblioteca) |
| `src/consentimento.js` | Aviso de privacidade (LGPD) e botão Privacidade |
| `src/config.js` | Versão do app |
| `public/manifest.webmanifest`, `public/icons/` | Instalação como app |
| `vite.config.js` | Build e service worker (`vite-plugin-pwa`) |
| `vercel.json` | Cabeçalhos de cache da hospedagem |
| `supabase/01_schema.sql` | Tabelas `sessao` e `evento`, com validações |
| `supabase/02_policies.sql` | RLS: o app só insere, em nome próprio |
| `supabase/03_views.sql` | Views de avaliação |
| `scripts/exportar_dados.mjs` | Views → CSV |

## Decisões e por quê

- **Sem framework.** O JavaScript do piloto continua igual. O Vite só separa os arquivos, gera o build e o service worker.
- **PWA em vez de app de loja.** Instala no Android e no iPhone sem loja, sem APK e sem custo.
- **Telemetria que nunca atrapalha.** Toda falha é silenciosa. Sem rede, os eventos esperam no `localStorage` e sobem depois. Recusado o consentimento, nada sai do aparelho.
- **Evento sem duplicação.** Cada evento tem um `uid_cliente` gerado no aparelho, e o banco recusa repetidos (409). Assim, reenviar um lote depois de uma queda de rede é seguro.
- **Segurança por RLS.** A chave do app é pública por natureza. O banco só aceita `INSERT`, e só com `aluno_id = auth.uid()`. Ninguém lê nada pelo app. As views usam `security_invoker` e também ficam fechadas para a API pública.
- **Fim da sessão sem UPDATE.** O app não altera linhas: o fim da sessão vem do evento `sessao_encerrada`.

## Testes

| Comando | O que cobre |
|---|---|
| `npm test` | Playwright no desktop e no celular (390×844): paridade com o piloto, unidades completas, regras pedagógicas, acessibilidade, PWA/offline, telemetria (com Supabase simulado), consentimento e progresso salvo |
| `npm run test:sql` | SQL num Postgres em memória (PGlite): números das views com dados conhecidos, permissões e validações do banco |
| `SUPABASE_REAL=1 npx playwright test supabase-real` | Envio real ao Supabase, com a internet caindo no meio, e leitura bloqueada |
| `PROD_URL=https://codei-project.vercel.app npx playwright test` | A suíte inteira contra o site publicado |
