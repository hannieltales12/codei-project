# Codei — Trilha de Lógica

Projeto do Grupo 4 da disciplina IMD0253 — Design Instrucional (UFRN/IMD).

A trilha é uma aplicação web (PWA) com quatro unidades e um módulo opcional:

- **U0**: nivelamento diagnóstico;
- **U1**: pensamento lógico e sequência;
- **U2**: algoritmos, fluxogramas e pseudocódigo;
- **U3**: variáveis, entrada, saída e teste de mesa;
- **Módulo Git**: kit prático, opcional.

A aplicação registra o uso de forma anônima, para a fase de Avaliação do modelo ADDIE.

O app funciona no navegador do computador e do celular. No celular, também pode ser instalado pelo navegador como app (PWA), no Android e no iPhone, sem loja.

## Endereço

**https://codei-project.vercel.app/**

No celular, abra o endereço e use "Instalar app" (Android) ou "Adicionar à Tela de Início" (iPhone). Veja [docs/deploy.md](docs/deploy.md).

## Estado

Publicado com Vite, PWA, Supabase e Vercel. O piloto original está em [docs/codei-trilha-u0-u3-git.html](docs/codei-trilha-u0-u3-git.html). Abra esse arquivo direto no navegador para ver a versão de referência.

O plano completo e as decisões estão em [PROMPT.md](PROMPT.md).

## Pré-requisitos

- Node.js 20 ou mais recente
- Git

## Como rodar

```
npm install
npm run dev        # servidor de desenvolvimento em http://localhost:5173
npm run build      # gera o site estático em dist/
npm run preview    # serve o dist/ em http://localhost:4173
```

## Testes

```
npx playwright install chromium   # só na primeira vez
npm test
```

A suíte em `tests/trilha.spec.js` roda contra o build de produção, no desktop e numa tela de celular (390×844). Ela:

- compara o app com o piloto original;
- percorre as unidades errando e acertando;
- confere o nivelamento, as dicas, o critério de 5 de 7, o mapa, a ficha técnica e a acessibilidade.

Para rodar os mesmos testes contra o site publicado: `PROD_URL=https://codei-project.vercel.app npx playwright test` (no PowerShell: `$env:PROD_URL="https://codei-project.vercel.app"; npx playwright test`).

Os testes leem o desafio atual por um gancho que só existe com `?e2e` na URL.

## Estrutura

- `index.html`: marcação do app
- `src/app.js`: lógica do piloto, movida sem reescrita
- `src/styles.css`: CSS do piloto
- `src/config.js`: versão do app
- `src/telemetry.js`, `src/supabase.js`: registro de uso
- `src/consentimento.js`: aviso de privacidade
- `supabase/`: SQL do banco (tabelas, segurança e views de avaliação)
- `scripts/exportar_dados.mjs`: exporta as views em CSV para o relatório
- `tests/`: testes Playwright (`npm test`) e testes de SQL (`npm run test:sql`)
- `docs/`: piloto original, [arquitetura](docs/arquitetura.md), [privacidade](docs/privacidade.md), [deploy e exportação](docs/deploy.md)
