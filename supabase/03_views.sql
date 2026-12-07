-- Codei — views para a fase de Avaliação (ADDIE).
-- Rode no Supabase: SQL Editor > New query > cole este arquivo > Run. Pode rodar de novo sem erro.
--
-- SEGURANÇA: views em "public" ficam visíveis na API. Todas usam security_invoker = true (obedecem às
-- permissões de quem consulta; o app não tem SELECT) e têm o acesso revogado dos papéis anon e
-- authenticated no fim do arquivo. Só a equipe lê, pelo painel ou com a chave secreta.
--
-- Recortes: cada view analítica traz a coluna "turma". A linha com turma = '(todas)' soma todo mundo;
-- as demais separam por turma ('(sem turma)' = quem não preencheu).
-- Sessões com turma 'teste-dev' (testes da equipe) ficam de fora de todas as views.

-- ---------- Bases ----------

drop view if exists public.vw_minute_paper, public.vw_nivelamento_faixa, public.vw_nivelamento_questao,
  public.vw_tempo_unidade, public.vw_funil, public.vw_unidade_criterio_resumo, public.vw_unidade_criterio,
  public.vw_desafio_resumo, public.vw_evento_recorte, public.vw_evento cascade;

-- Eventos válidos com a turma da sessão.
create view public.vw_evento with (security_invoker = true) as
select e.*,
       coalesce(nullif(trim(s.turma), ''), '(sem turma)') as turma,
       s.plataforma
from public.evento e
join public.sessao s on s.id = e.sessao_id
where coalesce(s.turma, '') <> 'teste-dev';

-- Cada evento aparece duas vezes: no recorte '(todas)' e no recorte da sua turma.
create view public.vw_evento_recorte with (security_invoker = true) as
select '(todas)'::text as recorte, v.* from public.vw_evento v
union all
select v.turma as recorte, v.* from public.vw_evento v;

-- ---------- 1. Desafios: quais precisam de redesign ----------
-- Considera só a primeira conclusão de cada aluno (treino e variações de treino ficam de fora).
create view public.vw_desafio_resumo with (security_invoker = true) as
with ini as (
  select recorte, unidade, desafio, count(distinct aluno_id) as alunos_iniciaram
  from public.vw_evento_recorte
  where tipo = 'desafio_iniciado' and not treino
  group by 1, 2, 3
), con as (
  select distinct on (recorte, aluno_id, desafio)
         recorte, unidade, desafio, aluno_id, tentativa, dicas, tempo_ms,
         (dados->>'dentro_do_criterio')::boolean as dentro,
         coalesce((dados->>'variacoes')::int, 0) as variacoes
  from public.vw_evento_recorte
  where tipo = 'desafio_concluido' and not treino
  order by recorte, aluno_id, desafio, ocorrido_em
), agg as (
  select recorte, unidade, desafio,
         count(*) as alunos_concluiram,
         round(100.0 * count(*) filter (where dentro) / count(*), 1) as pct_ate_2_tentativas,
         round(avg(tentativa), 2) as media_tentativas,
         round(avg(dicas), 2) as media_dicas,
         round(100.0 * count(*) filter (where variacoes > 0) / count(*), 1) as pct_usaram_variacao,
         round((percentile_cont(0.5) within group (order by tempo_ms) / 1000)::numeric, 1) as tempo_mediano_s
  from con
  group by 1, 2, 3
)
select i.recorte as turma, i.unidade, i.desafio,
       i.alunos_iniciaram,
       coalesce(a.alunos_concluiram, 0) as alunos_concluiram,
       round(100.0 * coalesce(a.alunos_concluiram, 0) / nullif(i.alunos_iniciaram, 0), 1) as pct_concluiram,
       a.pct_ate_2_tentativas, a.media_tentativas, a.media_dicas, a.pct_usaram_variacao, a.tempo_mediano_s,
       case when a.alunos_concluiram is null then 'sem conclusões'
            when a.pct_ate_2_tentativas < 70 then 'revisar'
            else 'ok' end as sinal
from ini i
left join agg a using (recorte, unidade, desafio)
order by i.recorte <> '(todas)', i.recorte, i.unidade, i.desafio;

-- ---------- 2. Critério de domínio por aluno e unidade ----------
-- Critério: pelo menos 5 desafios acertados em até 2 tentativas (U1 tem 6 desafios; U2 e U3, 7).
-- atingiu_criterio = 5 ou mais dentro do critério. concluiu_unidade = fez todos os desafios.
-- O piloto só "libera" a unidade seguinte quando as duas coisas valem (liberou_proxima).
create view public.vw_unidade_criterio with (security_invoker = true) as
with con as (
  select distinct on (aluno_id, desafio)
         aluno_id, turma, unidade, desafio, (dados->>'dentro_do_criterio')::boolean as dentro
  from public.vw_evento
  where tipo = 'desafio_concluido' and not treino and unidade in ('U1', 'U2', 'U3')
  order by aluno_id, desafio, ocorrido_em
), tot(unidade, total) as (values ('U1', 6), ('U2', 7), ('U3', 7))
select c.aluno_id,
       max(c.turma) as turma,
       c.unidade,
       t.total as desafios_na_unidade,
       count(*) as concluidos,
       count(*) filter (where c.dentro) as dentro_do_criterio,
       count(*) = t.total as concluiu_unidade,
       count(*) filter (where c.dentro) >= 5 as atingiu_criterio,
       count(*) = t.total and count(*) filter (where c.dentro) >= 5 as liberou_proxima
from con c
join tot t using (unidade)
group by c.aluno_id, c.unidade, t.total
order by 2, 1, 3;

-- Resumo do critério por turma e unidade (a medida do objetivo de aprendizagem).
create view public.vw_unidade_criterio_resumo with (security_invoker = true) as
with r as (
  select '(todas)'::text as recorte, * from public.vw_unidade_criterio
  union all
  select turma as recorte, * from public.vw_unidade_criterio
)
select recorte as turma, unidade,
       count(*) as alunos_com_algum_desafio,
       count(*) filter (where concluiu_unidade) as alunos_concluiram,
       count(*) filter (where atingiu_criterio) as alunos_atingiram_criterio,
       round(100.0 * count(*) filter (where atingiu_criterio) / nullif(count(*) filter (where concluiu_unidade), 0), 1)
         as pct_atingiu_entre_quem_concluiu,
       round(avg(dentro_do_criterio) filter (where concluiu_unidade), 2) as media_dentro_do_criterio
from r
group by recorte, unidade
order by recorte <> '(todas)', recorte, unidade;

-- ---------- 3. Funil ----------
create view public.vw_funil with (security_invoker = true) as
with u(unidade, ordem, chefe) as (values ('U1', 1, '1.6'), ('U2', 2, '2.7'), ('U3', 3, '3.7'), ('GIT', 4, null)),
abriram as (
  select recorte, count(distinct aluno_id) as n from public.vw_evento_recorte where tipo = 'app_aberto' group by 1
), nivel as (
  select recorte, count(distinct aluno_id) as n from public.vw_evento_recorte where tipo = 'nivelamento_resultado' group by 1
), por_u as (
  select r.recorte, u.unidade, u.ordem,
         count(distinct r.aluno_id) filter (where r.tipo = 'desafio_iniciado' and not r.treino) as comecaram,
         count(distinct r.aluno_id) filter (where r.tipo = 'desafio_iniciado' and not r.treino and r.desafio = u.chefe) as chegaram_ao_chefe,
         count(distinct r.aluno_id) filter (where r.tipo = 'unidade_concluida') as concluiram,
         count(distinct r.aluno_id) filter (where r.tipo = 'unidade_concluida' and (r.dados->>'atingiu_70')::boolean) as atingiram_70
  from public.vw_evento_recorte r
  join u on u.unidade = r.unidade
  group by r.recorte, u.unidade, u.ordem
)
select p.recorte as turma, p.unidade,
       coalesce(a.n, 0) as abriram_o_app,
       coalesce(n.n, 0) as fizeram_nivelamento,
       p.comecaram, p.chegaram_ao_chefe, p.concluiram, p.atingiram_70,
       round(100.0 * p.concluiram / nullif(p.comecaram, 0), 1) as pct_concluiram
from por_u p
left join abriram a using (recorte)
left join nivel n using (recorte)
order by p.recorte <> '(todas)', p.recorte, p.ordem;

-- ---------- 4. Tempo por unidade (previsto: 50 minutos) ----------
-- tempo_ativo: soma do tempo de resolução dos desafios (da abertura ao acerto), por aluno.
-- tempo_corrido: do primeiro desafio iniciado até a unidade concluída (inclui leitura e pausas).
create view public.vw_tempo_unidade with (security_invoker = true) as
with ativo as (
  select recorte, aluno_id, unidade, sum(tempo_ms) as ms
  from (
    select distinct on (recorte, aluno_id, desafio) recorte, aluno_id, unidade, desafio, tempo_ms
    from public.vw_evento_recorte
    where tipo = 'desafio_concluido' and not treino
    order by recorte, aluno_id, desafio, ocorrido_em
  ) d
  group by 1, 2, 3
), corrido as (
  select recorte, aluno_id, unidade,
         extract(epoch from (
           min(ocorrido_em) filter (where tipo = 'unidade_concluida')
           - min(ocorrido_em) filter (where tipo = 'desafio_iniciado' and not treino)
         )) * 1000 as ms
  from public.vw_evento_recorte
  where unidade in ('U1', 'U2', 'U3', 'GIT')
  group by 1, 2, 3
)
select a.recorte as turma, a.unidade,
       count(*) as alunos,
       round((percentile_cont(0.5) within group (order by a.ms) / 60000)::numeric, 1) as tempo_ativo_mediano_min,
       count(c.ms) as alunos_que_concluiram,
       round((percentile_cont(0.5) within group (order by c.ms) / 60000)::numeric, 1) as tempo_corrido_mediano_min,
       50 as previsto_min,
       round(100.0 * count(*) filter (where c.ms <= 50 * 60000) / nullif(count(c.ms), 0), 1) as pct_concluiu_em_ate_50_min
from ativo a
left join corrido c using (recorte, aluno_id, unidade)
group by a.recorte, a.unidade
order by a.recorte <> '(todas)', a.recorte, a.unidade;

-- ---------- Extras: nivelamento e reflexões ----------

-- Acerto por questão do nivelamento (última resposta de cada aluno em cada questão).
create view public.vw_nivelamento_questao with (security_invoker = true) as
with ult as (
  select distinct on (recorte, aluno_id, (dados->>'questao'))
         recorte, aluno_id, (dados->>'questao')::int as questao, dados->>'tema' as tema,
         (dados->>'acertou')::boolean as acertou, dados->>'alternativa' as alternativa
  from public.vw_evento_recorte
  where tipo = 'nivelamento_resposta'
  order by recorte, aluno_id, (dados->>'questao'), ocorrido_em desc
)
select recorte as turma, questao, max(tema) as tema,
       count(*) as alunos,
       round(100.0 * count(*) filter (where acertou) / count(*), 1) as pct_acerto,
       round(100.0 * count(*) filter (where alternativa = 'nao_sei') / count(*), 1) as pct_ainda_nao_sei
from ult
group by recorte, questao
order by recorte <> '(todas)', recorte, questao;

-- Faixas do nivelamento: nível sugerido x ponto de entrada escolhido.
create view public.vw_nivelamento_faixa with (security_invoker = true) as
with res as (
  select distinct on (recorte, aluno_id) recorte, aluno_id,
         dados->>'nivel_sugerido' as sugerido, (dados->>'acertos')::int as acertos
  from public.vw_evento_recorte where tipo = 'nivelamento_resultado'
  order by recorte, aluno_id, ocorrido_em desc
), esc as (
  select distinct on (recorte, aluno_id) recorte, aluno_id, dados->>'escolhido' as escolhido
  from public.vw_evento_recorte where tipo = 'ponto_de_entrada'
  order by recorte, aluno_id, ocorrido_em desc
)
select r.recorte as turma, r.sugerido as nivel_sugerido,
       count(*) as alunos,
       round(avg(r.acertos), 2) as media_acertos,
       count(*) filter (where e.escolhido = r.sugerido) as seguiram_sugestao,
       count(*) filter (where e.escolhido is not null and e.escolhido <> r.sugerido) as escolheram_outro
from res r
left join esc e using (recorte, aluno_id)
group by r.recorte, r.sugerido
order by r.recorte <> '(todas)', r.recorte, r.sugerido;

-- Reflexões (minute paper) enviadas, para leitura qualitativa. Sem identificação do aluno.
-- Revise os textos antes de publicar no relatório (o aluno pode ter escrito dado pessoal).
create view public.vw_minute_paper with (security_invoker = true) as
select turma, unidade, desafio, dados->>'texto' as texto, ocorrido_em
from public.vw_evento
where tipo = 'minute_paper' and nullif(trim(dados->>'texto'), '') is not null
order by turma, desafio, ocorrido_em;

-- ---------- Acesso: só a equipe ----------
revoke all on public.vw_evento, public.vw_evento_recorte, public.vw_desafio_resumo, public.vw_unidade_criterio,
  public.vw_unidade_criterio_resumo, public.vw_funil, public.vw_tempo_unidade, public.vw_nivelamento_questao,
  public.vw_nivelamento_faixa, public.vw_minute_paper
from anon, authenticated;
