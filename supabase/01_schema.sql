-- Codei — esquema do registro de uso.
-- Rode no Supabase: painel > SQL Editor > New query > cole este arquivo > Run.
-- Pode rodar de novo sem erro (usa "if not exists").

-- Uma sessão por abertura do app em um dispositivo.
create table if not exists public.sessao (
  id            uuid primary key,                          -- gerado no dispositivo
  aluno_id      uuid not null,                             -- id do usuário anônimo do Supabase (auth.uid())
  turma         text check (turma is null or char_length(turma) <= 40),
  plataforma    text check (plataforma in ('web', 'pwa')),
  versao_app    text check (versao_app is null or char_length(versao_app) <= 20),
  user_agent    text check (user_agent is null or char_length(user_agent) <= 400),
  iniciada_em   timestamptz not null default now(),        -- relógio do dispositivo
  encerrada_em  timestamptz                                -- não preenchido pelo app; as views usam o evento sessao_encerrada
);

-- Um registro por ação relevante do aluno.
create table if not exists public.evento (
  id           bigserial primary key,
  uid_cliente  uuid not null unique,                       -- gerado no dispositivo; evita duplicar evento reenviado
  sessao_id    uuid not null references public.sessao(id) on delete cascade,
  aluno_id     uuid not null,
  ocorrido_em  timestamptz not null,                       -- relógio do dispositivo
  recebido_em  timestamptz not null default now(),
  tipo         text not null check (tipo in (
                 'app_aberto', 'nivelamento_iniciado', 'nivelamento_resposta', 'nivelamento_resultado',
                 'ponto_de_entrada', 'desafio_iniciado', 'tentativa', 'dica_pedida', 'variacao_iniciada',
                 'desafio_concluido', 'minute_paper', 'unidade_concluida', 'sessao_encerrada')),
  unidade      text check (unidade is null or unidade in ('U0', 'U1', 'U2', 'U3', 'GIT')),
  desafio      text check (desafio is null or char_length(desafio) <= 8),
  variacao     text check (variacao is null or char_length(variacao) <= 60),
  tentativa    int,
  erros        int,
  dicas        int,
  acertou      boolean,
  tempo_ms     int,
  treino       boolean not null default false,
  dados        jsonb check (
                 dados is null or (
                   pg_column_size(dados) <= 4096
                   and (dados->>'texto' is null or char_length(dados->>'texto') <= 1000)
                 ))
);

create index if not exists evento_aluno_ocorrido_idx on public.evento (aluno_id, ocorrido_em);
create index if not exists evento_desafio_idx on public.evento (desafio);
create index if not exists evento_tipo_idx on public.evento (tipo);
create index if not exists evento_sessao_idx on public.evento (sessao_id);
