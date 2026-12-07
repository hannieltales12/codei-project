# Deploy do Codei — passo a passo

Guia para qualquer integrante do grupo publicar ou republicar o Codei sozinho. Tudo usa planos gratuitos, sem cartão.

| Peça | Serviço | Para quê |
|---|---|---|
| Código | GitHub — `hannieltales12/codei-project` | Guarda o código; cada push na `main` publica |
| Site | Vercel (plano Hobby) | Hospeda o app com HTTPS |
| Banco | Supabase (plano Free) — projeto `zvveogrkywyerbffurwo` | Recebe os dados de uso |

## Republicar depois de uma mudança (o caso comum)

1. Faça a mudança no código.
2. Rode os testes: `npm test`.
3. Envie para a `main`: `git add -A`, `git commit -m "o que mudou"`, `git push`.
4. O Vercel publica sozinho em 1 ou 2 minutos. Acompanhe em vercel.com → projeto `codei-project` → **Deployments**.
5. Os alunos recebem a versão nova na próxima vez que abrirem o app (o service worker atualiza sozinho).

Um push em **outro branch** gera uma **URL de prévia**, sem mexer no site oficial. Isso é útil para testar antes.

## Publicar do zero (primeira vez ou em outra conta)

### 1. Supabase

1. Em https://supabase.com, entre com o GitHub e crie um projeto (região São Paulo, `sa-east-1`). Guarde a senha do banco num lugar seguro.
2. **SQL Editor → New query**: cole e rode `supabase/01_schema.sql`, depois `supabase/02_policies.sql`. Mais tarde, na fase de avaliação, rode também `supabase/03_views.sql`.
3. **Authentication → Sign In / Providers**: ative **Allow anonymous sign-ins** e clique em **Save**.
4. **Project Settings → API**: copie a **Project URL** e a chave **anon / publishable**.
   **Nunca use a chave `service_role` no app nem a coloque no GitHub.**

### 2. Rodar na sua máquina

```
git clone https://github.com/hannieltales12/codei-project.git
cd codei-project
npm install
copy .env.example .env      # no Windows (no Mac/Linux: cp .env.example .env)
```

Preencha o `.env` com a URL e a chave do passo anterior. Depois:

```
npm run dev                         # http://localhost:5173
npx playwright install chromium     # só na primeira vez
npm test
```

### 3. Vercel

1. Em https://vercel.com, entre com o GitHub (plano **Hobby**).
2. **Add New → Project** → importe o repositório `codei-project`. Se ele não aparecer, clique em **Adjust GitHub App Permissions** e libere o repositório.
3. O Vercel detecta Vite sozinho (o `vercel.json` já define build `npm run build` e saída `dist`). Não mude nada.
4. Em **Environment Variables**, adicione as duas (para *Production*, *Preview* e *Development*):

   | Nome | Valor |
   |---|---|
   | `VITE_SUPABASE_URL` | a Project URL do Supabase |
   | `VITE_SUPABASE_ANON_KEY` | a chave anon / publishable |

5. Clique em **Deploy**. A URL pública aparece no fim (algo como `codei-project.vercel.app`).

> As variáveis `VITE_*` entram no código **na hora do build**. Se você mudar uma delas no Vercel, vá em **Deployments → ⋯ → Redeploy** para valer.

### 4. Conferir a publicação

- Abra a URL no computador e no celular. O aviso de privacidade aparece na primeira abertura.
- Aceite, digite a turma `teste-dev` e faça um desafio.
- No Supabase, **Table Editor → sessao**: a linha nova aparece com a `plataforma` certa (`web` no navegador; `pwa` se abriu pelo app instalado).
- Apague os testes depois: `delete from sessao where turma = 'teste-dev';`

## Exportar os dados para o relatório

Antes da primeira exportação, rode `supabase/03_views.sql` no SQL Editor. Ele pode ser rodado de novo sem problema.

As views trazem a coluna `turma`: a linha `(todas)` soma todo mundo, e as outras separam por turma. Os testes da equipe (turma `teste-dev`) ficam de fora.

| View | Para quê |
|---|---|
| `vw_desafio_resumo` | Quais desafios precisam de redesign (coluna `sinal`) |
| `vw_unidade_criterio_resumo` | Quantos alunos atingiram o critério de 70% em cada unidade |
| `vw_unidade_criterio` | O mesmo, aluno por aluno (código anônimo) |
| `vw_funil` | Quantos abriram, começaram, chegaram ao desafio-chefe e concluíram |
| `vw_tempo_unidade` | Tempo mediano por unidade x 50 minutos previstos |
| `vw_nivelamento_questao`, `vw_nivelamento_faixa` | Como foi o nivelamento |
| `vw_minute_paper` | Textos das reflexões (revise antes de publicar) |

### Opção A — script (todas as views de uma vez)

1. No Supabase: **Project Settings → API Keys → Secret keys → Create new secret key**. Copie a chave (`sb_secret_...`).
2. No `.env` da sua máquina, acrescente a linha `SUPABASE_SECRET_KEY=sb_secret_...`.
   **Nunca** coloque essa chave no GitHub, no Vercel nem no código: ela lê e apaga tudo. O `.env` já está no `.gitignore`, e o Vite não embute no site variáveis sem o prefixo `VITE_`.
3. Rode:
   ```
   node scripts/exportar_dados.mjs                           # todos os CSV em docs/dados/
   node scripts/exportar_dados.mjs --turma="BTI 2026.2"      # só uma turma
   node scripts/exportar_dados.mjs --formato=padrao          # vírgula como separador (Google Sheets, R, Python)
   ```
   Por padrão, os CSV usam `;` e vírgula decimal e abrem direto no Excel em português.

### Opção B — pelo painel (sem chave nenhuma)

1. No Supabase, abra **SQL Editor → New query**.
2. Rode, por exemplo, `select * from vw_desafio_resumo;`.
3. Acima do resultado, clique em **Export → Download CSV**. Repita para cada view.

Esse caminho usa o login da conta dona do projeto e não exige guardar nenhuma chave.

## Instalar no celular (para os alunos)

- **Android (Chrome):** abra a URL → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
- **iPhone (Safari):** abra a URL → botão Compartilhar → **Adicionar à Tela de Início**.

Depois de instalado, o app abre em tela cheia e funciona sem internet. Os dados de uso sobem quando a internet volta.

Não há versão para lojas nem APK: o PWA cobre Android e iPhone.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Nenhuma linha chega ao banco | Aluno recusou, ou login anônimo desligado | Confira o passo 1.3; teste aceitando o aviso |
| Console mostra `[telemetria] envio adiado` | Rede fora, ou o Supabase recusou | Normal offline; a fila sobe depois. Se persistir online, veja a mensagem |
| Erro 404 `Could not find the table` | SQL não foi rodado | Rode `01_schema.sql` e `02_policies.sql` |
| Site antigo mesmo após o deploy | Service worker da versão anterior | Feche e abra o app de novo (ou recarregue duas vezes) |
| Build falha no Vercel | Erro no código | Rode `npm run build` na sua máquina e corrija antes do push |
