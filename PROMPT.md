# Prompt — Codei: publicar a trilha como aplicação web e mobile, com registro de uso

> Como usar: abra o Claude Code (ou outro agente) com a pasta `C:\Projects\codei_project` e cole este
> arquivo inteiro como primeira mensagem. Coloque o HTML atual do piloto
> (`codei-trilha-u0-u3-git.html`) dentro da pasta antes de começar: ele é a fonte do conteúdo.

---

## 1. Papel e objetivo

Você é o desenvolvedor responsável por transformar um piloto HTML de página única em uma aplicação
publicada, usável por alunos reais no navegador e no celular, com registro de uso em banco de dados.

Trabalhe inteiramente dentro de `C:\Projects\codei_project`. Todo código, script, SQL, teste e
documentação ficam nessa pasta.

## 2. Contexto do projeto

- Disciplina IMD0253 — Design Instrucional, UFRN/IMD, Grupo 4. Projeto "Codei — Trilha de Lógica".
- Modelo ADDIE. As fases de Análise, Design e Desenvolvimento estão feitas; esta entrega cobre
  **Implementação** e prepara a **Avaliação**.
- O piloto atual é um único arquivo HTML com CSS e JavaScript embutidos (vanilla, sem framework,
  estado em `localStorage`). Contém:
  - **U0** — nivelamento diagnóstico de 8 questões, que sugere o ponto de entrada (U1, U2 ou U3);
  - **U1** — pensamento lógico e sequência, com simulações interativas;
  - **U2** — algoritmos, fluxogramas e pseudocódigo (7 desafios);
  - **U3** — variáveis, entrada, saída, operações e teste de mesa (7 desafios);
  - **Módulo Git** — kit prático opcional.
- Regras pedagógicas que o produto precisa preservar: errar não tira XP; dicas graduadas
  (cutucada → dica → exemplo → variação no 4º erro); critério de domínio de 70% (5 de 7 desafios
  acertados em até 2 tentativas); variações para treino sem valer critério.
- Acessibilidade já implementada e que **não pode regredir**: regiões `aria-live`, navegação por
  teclado em todas as interações, botões A− / A+ de tamanho de fonte, respeito a
  `prefers-reduced-motion`, alternativas textuais aos elementos visuais.

## 3. Restrições

- É um projeto de faculdade: equipe pequena, prazo curto, **custo zero** (apenas planos gratuitos) e
  manutenção simples. Prefira sempre a solução mais direta que atenda ao requisito.
- **Não reescreva o conteúdo pedagógico nem a lógica dos desafios.** Enunciados, gabaritos, dicas,
  variações, textos de acerto e regras de XP ficam exatamente como estão no HTML atual. A migração é
  estrutural, não editorial.
- Não troque de paradigma sem necessidade: nada de React, Next ou TypeScript. O JavaScript existente
  deve continuar funcionando com o mínimo de alteração possível.
- Nenhum dado pessoal identificável é coletado (ver seção 7).

## 4. Stack

| Camada | Escolha | Por quê |
|---|---|---|
| Build e dev server | **Vite** (template vanilla) | Aproveita o JS atual quase intacto, build estático, dev server com hot reload |
| App instalável no celular | **PWA** via `vite-plugin-pwa` | Instala no Android e no iPhone sem loja, funciona offline, custo zero |
| Banco e API | **Supabase** (Postgres gerenciado) | Free tier, API REST pronta, autenticação anônima, painel para consultar os dados |
| Hospedagem web | **Vercel** | Deploy a partir do GitHub, HTTPS automático, preview por branch |
| Testes | **Playwright** | Já existe suíte de teste do piloto; reaproveitar |

Se o Supabase não for viável (conta, bloqueio institucional), a alternativa é **PocketBase** em um
container no Fly.io. Avise antes de trocar.

## 5. Estrutura de pastas a criar

```
C:\Projects\codei_project\
├─ README.md                  # o que é, como rodar, como publicar
├─ PROMPT.md                  # este arquivo
├─ .gitignore
├─ .env.example               # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
├─ package.json
├─ vite.config.js
├─ index.html                 # só a marcação do app
├─ public/
│  ├─ manifest.webmanifest
│  ├─ icons/                  # 192px, 512px e maskable
│  └─ fonts/                  # Nunito e JetBrains Mono locais, para uso offline
├─ src/
│  ├─ app.js                  # lógica atual do piloto, movida sem reescrita
│  ├─ styles.css              # CSS atual, movido
│  ├─ config.js               # versão do app, flags
│  ├─ supabase.js             # cliente
│  └─ telemetry.js            # NOVO: fila de eventos e envio
├─ supabase/
│  ├─ 01_schema.sql
│  ├─ 02_policies.sql
│  └─ 03_views.sql
├─ scripts/
│  └─ exportar_dados.mjs      # gera CSV para o relatório da disciplina
├─ tests/
│  └─ trilha.spec.js
├─ docs/
│  ├─ arquitetura.md
│  ├─ privacidade.md
│  ├─ deploy.md
│  └─ codei-trilha-u0-u3-git.html   # piloto original, só como referência
```

## 6. Modelo de dados

Duas tabelas e algumas views. Escreva em `supabase/01_schema.sql`:

```sql
-- Uma sessão por abertura do app em um dispositivo.
create table sessao (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      uuid not null,              -- anônimo, gerado no dispositivo
  turma         text,                       -- opcional, digitado pelo aluno
  plataforma    text,                       -- 'web' | 'pwa'
  versao_app    text,
  user_agent    text,
  iniciada_em   timestamptz not null default now(),
  encerrada_em  timestamptz
);

-- Um registro por ação relevante do aluno.
create table evento (
  id           bigserial primary key,
  sessao_id    uuid not null references sessao(id) on delete cascade,
  aluno_id     uuid not null,
  ocorrido_em  timestamptz not null,        -- relógio do dispositivo
  recebido_em  timestamptz not null default now(),
  tipo         text not null,
  unidade      text,                        -- 'U0' | 'U1' | 'U2' | 'U3' | 'GIT'
  desafio      text,                        -- '3.5'
  variacao     text,                        -- id da variante exibida
  tentativa    int,
  erros        int,
  dicas        int,
  acertou      boolean,
  tempo_ms     int,
  treino       boolean not null default false,
  dados        jsonb                        -- carga livre específica do evento
);

create index on evento (aluno_id, ocorrido_em);
create index on evento (desafio);
create index on evento (tipo);
```

### Eventos a registrar

| `tipo` | Quando | Campos relevantes |
|---|---|---|
| `app_aberto` | ao carregar | plataforma, versao_app |
| `nivelamento_iniciado` | começou a U0 | — |
| `nivelamento_resposta` | respondeu uma questão | `dados`: questão, alternativa, acertou |
| `nivelamento_resultado` | terminou a U0 | `dados`: acertos, nível sugerido, acertos por eixo |
| `ponto_de_entrada` | escolheu por onde começar | `dados`: sugerido, escolhido |
| `desafio_iniciado` | abriu um desafio | unidade, desafio, variacao, treino |
| `tentativa` | clicou em Conferir | tentativa, acertou, erros, `dados`: itens errados |
| `dica_pedida` | pediu dica | `dados`: nível da dica (1, 2 ou 3) |
| `variacao_iniciada` | abriu uma variação | desafio, variacao, treino |
| `desafio_concluido` | resolveu | tentativa, erros, dicas, tempo_ms, `dados`: dentro_do_criterio |
| `minute_paper` | enviou a reflexão | desafio, `dados`: texto |
| `unidade_concluida` | fechou a unidade | unidade, `dados`: concluídos, dentro de 2 tentativas, atingiu 70% |
| `sessao_encerrada` | saiu do app | tempo_ms da sessão |

O piloto já acumula um log interno em `S.log` e o exibe na "Ficha técnica". Ligue a telemetria nos
**mesmos pontos** em que esse log é alimentado, em vez de criar uma segunda contabilidade.

### Views para a fase de Avaliação

Em `supabase/03_views.sql`, crie pelo menos:

- `vw_desafio_resumo` — por desafio: quantos alunos tentaram, taxa de acerto em até 2 tentativas,
  média de tentativas, média de dicas, tempo mediano. **É o que mostra quais desafios precisam de
  redesign.**
- `vw_unidade_criterio` — por aluno e unidade: quantos desafios dentro do critério e se atingiu os
  5 de 7. **É a medida do objetivo de aprendizagem.**
- `vw_funil` — quantos alunos abriram, começaram, chegaram ao desafio-chefe e concluíram cada unidade.
- `vw_tempo_unidade` — tempo mediano por unidade, para comparar com os 50 minutos previstos.

## 7. Privacidade (LGPD) — requisito, não opcional

- **Não colete** nome, e-mail, matrícula, CPF nem qualquer identificador direto.
- `aluno_id` é um UUID gerado no primeiro acesso e guardado em `localStorage`. Não é vinculável a uma
  pessoa pelo banco.
- `turma` é texto livre e opcional (ex.: "BTI 2026.2"), só para o grupo separar os dados por turma.
- Na primeira abertura, mostre um aviso curto e claro: o que é registrado, para quê (avaliar e
  melhorar a trilha, na disciplina), por quanto tempo, e um botão de recusar. **Quem recusa usa o app
  normalmente, só sem envio** — a telemetria vira no-op e tudo fica em `localStorage`.
- O texto do minute paper é enviado; diga isso no aviso.
- Documente tudo em `docs/privacidade.md`.

## 8. Telemetria — comportamento exigido

`src/telemetry.js` precisa:

1. Expor uma função única: `track(tipo, props)`.
2. **Nunca bloquear nem quebrar a interface.** Qualquer falha de rede é silenciosa (no máximo
   `console.debug`). Se o Supabase estiver fora, o app continua funcionando por inteiro.
3. Enfileirar em memória e persistir a fila em `localStorage`, para não perder evento quando a aba
   fecha ou a internet cai — cenário comum em laboratório e em celular na rede da universidade.
4. Enviar em lote: a cada 10 segundos ou a cada 20 eventos, o que vier primeiro.
5. Usar `navigator.sendBeacon` no `visibilitychange` para o último lote.
6. Reenviar a fila pendente ao voltar a ficar online.
7. Respeitar a recusa de consentimento: sem consentimento, `track()` não faz nada.

## 9. Fases de implementação

Execute na ordem. Cada fase termina com o app funcionando; não comece a seguinte com a anterior
quebrada. Faça um commit por fase.

### Fase 0 — Repositório
O repositório já existe: `https://github.com/hannieltales12/codei-project.git` (remoto `origin`,
branch `main`). Crie `.gitignore` (node_modules, dist, .env, test-results, playwright-report),
`README.md` e versione o HTML do piloto em `docs/` como referência.
**Pronto quando:** `git log` tem o commit inicial, o HTML original está versionado e foi enviado ao GitHub.

### Fase 1 — Migrar para Vite sem mudar comportamento
Crie o projeto Vite vanilla. Separe o arquivo único em `index.html` (marcação), `src/styles.css` (o
bloco `<style>` inteiro) e `src/app.js` (o bloco `<script>` inteiro, sem reescrever a lógica).
**Pronto quando:** `npm run dev` abre a trilha idêntica ao piloto, e `npm run build` gera `dist/` que
roda igual. A suíte Playwright passa contra o `dist/`.

### Fase 2 — PWA
Adicione `vite-plugin-pwa`, `manifest.webmanifest` (nome "Codei", tema na cor do app, `display:
standalone`) e ícones. O service worker guarda o app em cache para uso offline.
**Pronto quando:** o Chrome oferece "Instalar app", e a trilha abre e funciona com a rede desligada.

### Fase 3 — Supabase e telemetria
Crie o projeto no Supabase, rode os SQL, ative autenticação anônima, configure `.env`. Implemente
`src/supabase.js` e `src/telemetry.js` e ligue as chamadas `track()` nos pontos da seção 6.
**Pronto quando:** percorrer a U3 inteira no navegador gera as linhas correspondentes em `evento`, e
desligar a internet no meio não trava nada e a fila sobe depois.

### Fase 4 — Consentimento e turma
Tela de aviso na primeira abertura, com aceitar e recusar, e campo opcional de turma.
**Pronto quando:** recusar mantém o app 100% funcional e nada chega ao banco.

### Fase 5 — Deploy web
Suba para o GitHub, conecte ao Vercel, configure as variáveis de ambiente.
**Pronto quando:** a URL pública abre no celular e no desktop, e um acesso pelo celular aparece em
`sessao` com `plataforma` correta.

### Fase 6 — Views e exportação
Rode `03_views.sql` e escreva `scripts/exportar_dados.mjs`, que lê as views e grava CSV em `docs/`
para colar no relatório da disciplina.
**Pronto quando:** `node scripts/exportar_dados.mjs` gera os CSV com dados reais de teste.

## 10. Segurança

- A chave `anon` do Supabase fica exposta no navegador — isso é esperado, mas por isso **RLS é
  obrigatória**. Em `02_policies.sql`: habilite RLS nas duas tabelas, permita `insert` para o papel
  anônimo e **não crie política de `select`**. Assim ninguém lê os dados pelo app; o grupo consulta
  pelo painel do Supabase, já autenticado como dono.
- Nunca comite `.env` nem a `service_role key`.
- Valide no banco o que o cliente manda: `tipo` restrito por `check`, e limite de tamanho no texto do
  minute paper.

## 11. Testes

Reaproveite e estenda a suíte Playwright: percorrer cada unidade errando e acertando, verificar as
dicas graduadas, o critério de 5 de 7, o mapa, o nivelamento nas três faixas e a ficha técnica.
Acrescente: telemetria com rede falhando, consentimento recusado e app offline.
Rode também em viewport de celular (390×844).

## 12. Entregáveis

1. Repositório completo em `C:\Projects\codei_project` conforme a estrutura da seção 5.
2. URL pública funcionando no desktop e no celular (instalável como PWA no Android e no iPhone,
   sem loja e sem APK).
3. `docs/arquitetura.md` com um diagrama simples do fluxo app → telemetria → Postgres → views.
4. `docs/privacidade.md` com o texto do consentimento e a lista do que é coletado.
5. `docs/deploy.md` com o passo a passo para outro integrante do grupo republicar sozinho.
6. CSV de exemplo das views, para o relatório.

## 13. Como se comunicar durante o trabalho

- Pergunte antes de: trocar qualquer item da stack, alterar conteúdo pedagógico, ou criar conta em
  serviço que exija cartão.
- Ao fim de cada fase, relate em três linhas: o que ficou pronto, o que não funcionou e o que falta.
- Não invente conteúdo de desafio. Se algo no HTML original parecer errado, aponte em vez de corrigir
  por conta própria.

## 14. Decisões tomadas após a análise do piloto

Estas decisões ajustam as seções anteriores e prevalecem sobre elas.

1. **Somente aplicação web (PWA).** Não há Capacitor, APK nem pasta `android/`. O celular usa a URL
   pública e pode instalar o PWA pelo navegador (Android e iPhone).
2. **Eventos de telemetria.** O `S.log` do piloto só cobre `nivelamento`, `ponto_de_entrada`,
   `variacao_pedida`, `desafio_resolvido` e `minute_paper`. Onde já existe `S.log.push`, chame também
   `track()` com o nome da seção 6 (`desafio_resolvido` → `desafio_concluido`, `variacao_pedida` →
   `variacao_iniciada`, `nivelamento` → `nivelamento_resultado`). Para os eventos que o piloto não
   registra (`app_aberto`, `nivelamento_iniciado`, `nivelamento_resposta`, `desafio_iniciado`,
   `tentativa`, `dica_pedida`, `unidade_concluida`, `sessao_encerrada`), acrescente só a chamada
   `track()` em `check()`, `askHint()`, `startRun()` e afins, sem alterar a lógica. A Ficha técnica
   continua mostrando o `S.log` como está.
3. **Persistência do progresso.** O piloto só guarda fonte e som; XP e progresso se perdem ao
   recarregar. Passe a salvar XP, progresso das unidades, nivelamento e `S.log` em `localStorage`
   (prefixo `codei:`), usando o objeto `store` que já existe. Regras pedagógicas não mudam.
4. **Critério por unidade.** U1 tem 6 desafios (critério 5 de 6, como no piloto); U2 e U3 têm 7
   (5 de 7). O Módulo Git (3 desafios, sem desafio-chefe) fica fora do critério e do funil de chefe.
   Desafios-chefe: 1.6, 2.7 e 3.7.
5. **Reset CSS do esqueleto.** O `<style>` da linha 1 do HTML (safe-area, `[hidden]`) vai para o topo
   de `src/styles.css`, para o visual ficar idêntico.
6. **Envio do último lote.** `sendBeacon` não envia cabeçalhos (`apikey`, `Authorization`). Use
   `fetch(url, { keepalive: true })` no `visibilitychange`, que cumpre o mesmo papel.
7. **Autenticação.** Usar autenticação anônima do Supabase. `aluno_id` = id do usuário anônimo
   (`auth.uid()`), persistido pela sessão do Supabase no `localStorage`. As políticas de `insert` valem
   para o papel `authenticated` e exigem `aluno_id = auth.uid()`. Sem política de `select` nem de
   `update`. Se a autenticação anônima falhar, a telemetria vira no-op e o app segue normalmente.
8. **Fim da sessão.** Como não há `update`, `sessao.encerrada_em` não é preenchido pelo app; as views
   calculam o fim da sessão pelo evento `sessao_encerrada` (ou pelo último evento da sessão).
9. **Fontes offline.** Nunito e JetBrains Mono passam a ser servidas de `public/fonts/` em vez do
   Google Fonts, para o PWA funcionar sem rede.
10. **Testes.** Não há suíte Playwright do piloto na pasta; escreva `tests/trilha.spec.js` do zero,
    cobrindo o que a seção 11 pede.
11. **Minute paper.** O aviso de consentimento orienta o aluno a não escrever dados pessoais na
    reflexão; o banco limita o texto a 1000 caracteres.
12. **Retenção.** Dados guardados até o fim do semestre 2026.2 e apagados em seguida (confirmar com
    o grupo antes de publicar).
13. **Pré-requisito.** Node.js LTS (20 ou 22) instalado na máquina.
