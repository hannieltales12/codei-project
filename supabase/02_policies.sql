-- Codei — segurança (RLS).
-- A chave pública fica exposta no navegador; por isso o banco só aceita INSERIR,
-- e só em nome do próprio usuário anônimo. Ninguém lê nada pelo app.
-- A equipe consulta os dados pelo painel do Supabase (Table Editor / SQL Editor), como dona do projeto.

alter table public.sessao enable row level security;
alter table public.evento enable row level security;

-- Permissões mínimas: só INSERT, só para usuários autenticados (o login anônimo conta como autenticado).
revoke all on public.sessao from anon, authenticated;
revoke all on public.evento from anon, authenticated;
grant insert on public.sessao to authenticated;
grant insert on public.evento to authenticated;
grant usage on sequence public.evento_id_seq to authenticated;

drop policy if exists sessao_insere_propria on public.sessao;
create policy sessao_insere_propria on public.sessao
  for insert to authenticated
  with check (aluno_id = auth.uid());

drop policy if exists evento_insere_proprio on public.evento;
create policy evento_insere_proprio on public.evento
  for insert to authenticated
  with check (aluno_id = auth.uid());

-- Não há política de SELECT, UPDATE nem DELETE: essas operações ficam bloqueadas pelo app.
