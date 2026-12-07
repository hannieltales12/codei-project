# Privacidade e dados de uso — Codei

O Codei registra como a trilha é usada para a fase de **Avaliação** (modelo ADDIE) da disciplina IMD0253 (UFRN/IMD). O registro é **anônimo** e só acontece com o **consentimento** do aluno.

## Texto do aviso (mostrado na primeira abertura)

> **Antes de começar: seus dados de uso**
>
> O Codei faz parte da disciplina IMD0253 (UFRN/IMD). Para avaliar e melhorar a trilha, o grupo gostaria de registrar como ela é usada.
>
> - **O que é registrado:** respostas do nivelamento, tentativas, erros, dicas pedidas, tempo em cada desafio e o texto das reflexões (minute paper) que você enviar.
> - **O que não é registrado:** nome, e-mail, matrícula ou qualquer dado que identifique você. O app usa um código aleatório, guardado só neste aparelho.
> - **Atenção:** não escreva dados pessoais nas reflexões, porque o texto é enviado.
> - **Quem vê e por quanto tempo:** só a equipe do grupo, para o trabalho da disciplina, até o fim do semestre 2026.2, quando serão apagados.
> - **Se recusar:** você usa a trilha normalmente. Nada é enviado; seu progresso fica só neste aparelho.
>
> Turma *(opcional, ex.: BTI 2026.2)*
>
> [Aceitar envio] [Recusar envio]
>
> Você pode mudar de ideia quando quiser no botão **Privacidade**, no rodapé.

O texto está em `src/consentimento.js`. Se o grupo mudar o texto, atualize este arquivo também.

## Como funciona a escolha

| Situação | O que acontece |
|---|---|
| Ainda não decidiu (aviso aberto) | Nada é enviado. Os eventos ficam só na memória da página. |
| **Aceitou** | Os eventos (inclusive os de antes da escolha) entram na fila e são enviados. |
| **Recusou** | A telemetria não faz nada. A fila é apagada. Nenhum pedido sai para o servidor, nem o login anônimo. |
| Mudou de ideia (botão **Privacidade**) | A nova escolha vale daí em diante. Ao recusar, a fila pendente é apagada. |

Aceitar ou recusar não muda nada na trilha: conteúdo, XP, dicas e progresso funcionam igual.

Na primeira abertura, a escolha é obrigatória: a tecla Esc não fecha o aviso sem uma decisão. Os botões **Aceitar** e **Recusar** ficam lado a lado e sempre visíveis, com o mesmo tamanho.

## O que é coletado

### Tabela `sessao` (uma linha por abertura do app)

| Campo | Conteúdo |
|---|---|
| `id` | Código aleatório da abertura do app |
| `aluno_id` | Código aleatório do usuário anônimo do Supabase (veja "Identificação" abaixo) |
| `turma` | Texto livre e opcional digitado pelo aluno (até 40 caracteres) |
| `plataforma` | `web` (navegador) ou `pwa` (app instalado) |
| `versao_app` | Versão do Codei |
| `user_agent` | Identificação do navegador (até 400 caracteres), para saber o tipo de aparelho |
| `iniciada_em` | Data e hora da abertura |

### Tabela `evento` (uma linha por ação relevante)

| `tipo` | Quando | Dados extras |
|---|---|---|
| `app_aberto` | ao carregar | plataforma, versão |
| `nivelamento_iniciado` | começou a U0 | — |
| `nivelamento_resposta` | respondeu uma questão | número da questão, tema, alternativa escolhida, se acertou |
| `nivelamento_resultado` | terminou a U0 | acertos, nível sugerido, acertos por eixo, quantos "Ainda não sei" |
| `ponto_de_entrada` | escolheu por onde começar | sugerido, escolhido |
| `desafio_iniciado` | abriu um desafio | unidade, desafio, variação, se é treino |
| `tentativa` | clicou em Conferir | número da tentativa, se acertou, erros, dicas, itens errados |
| `dica_pedida` | pediu dica | nível da dica (1 ou 2) |
| `variacao_iniciada` | abriu uma variação | variação nova e anterior, erros |
| `desafio_concluido` | resolveu | tentativas, erros, dicas, tempo, se ficou dentro do critério |
| `minute_paper` | enviou ou pulou a reflexão | **texto digitado pelo aluno** (até 1000 caracteres) |
| `unidade_concluida` | fechou a unidade | concluídos, dentro de 2 tentativas, se atingiu 70% |
| `sessao_encerrada` | saiu do app | duração da sessão |

Cada evento guarda também a data e hora no aparelho (`ocorrido_em`) e no servidor (`recebido_em`).

### O que **não** é coletado

Nome, e-mail, matrícula, CPF, telefone, foto, localização, endereço IP (o app não grava; o Supabase pode manter IPs nos registros técnicos de acesso por poucos dias, como todo servidor) ou qualquer outro identificador direto.

## Identificação

- Na primeira vez que o aluno aceita, o app cria um **usuário anônimo** no Supabase. O código dele (`aluno_id`) é aleatório e não tem e-mail, nome nem senha.
- Esse código fica guardado no navegador (`localStorage`, chave `codei:auth`). Ele serve só para juntar as sessões do mesmo aparelho e medir o progresso de um mesmo aluno ao longo do tempo.
- **O banco não tem como ligar o código a uma pessoa.** Se o aluno limpar os dados do navegador ou trocar de aparelho, ele vira um código novo.
- A **turma** é opcional e serve só para separar os dados por turma. Recomende aos alunos que escrevam apenas o nome da turma, sem dados pessoais.
- O **texto do minute paper** é livre. O aviso pede que o aluno não escreva dados pessoais, mas o grupo deve revisar esses textos antes de publicá-los no relatório e remover qualquer dado pessoal que apareça.

## O que fica só no aparelho

| Chave no `localStorage` | Conteúdo |
|---|---|
| `codei:consentimento` | `aceito` ou `recusado` |
| `codei:turma` | turma digitada |
| `codei:auth` | sessão do usuário anônimo (só se aceitou) |
| `codei:fila` | eventos aguardando envio (só se aceitou; esvazia ao enviar) |
| `codei:progresso` | XP, desafios feitos, resultado do nivelamento e log da Ficha técnica (salvo com ou sem consentimento; nunca é enviado) |
| `codei:fs`, `codei:snd` | tamanho do texto e som (já existiam no piloto) |

## Segurança

- A chave do Supabase usada no app é a **pública**: ela fica visível no navegador, o que é esperado.
- Por isso o banco usa **RLS** (`supabase/02_policies.sql`): o app só consegue **inserir** linhas, e só em nome do próprio usuário anônimo. **Não existe permissão de leitura, alteração nem exclusão pelo app.** Isso foi testado contra o banco real (leitura recusada com HTTP 403).
- O banco valida o que recebe: tipos de evento permitidos, tamanho do texto da reflexão (até 1000 caracteres), tamanho dos dados extras e dos demais campos.
- A equipe consulta os dados pelo painel do Supabase, com a conta dona do projeto.
- A chave `service_role` e a senha do banco **nunca** vão para o código nem para o GitHub. O arquivo `.env` está no `.gitignore`.

## Retenção e exclusão

Os dados ficam guardados **até o fim do semestre 2026.2** e depois são apagados. Para apagar tudo, no **SQL Editor** do Supabase:

```sql
delete from sessao;   -- apaga também todos os eventos (on delete cascade)
```

Depois, em **Authentication → Users**, apague os usuários anônimos.

Para apagar só os dados de teste da equipe:

```sql
delete from sessao where turma = 'teste-dev';
```

**Pedido de exclusão de um aluno específico:** como o banco não sabe quem é quem, só dá para localizar os dados se o aluno informar o próprio código. O código aparece no aparelho dele: navegador → ferramentas de desenvolvedor → Application → Local Storage → `codei:auth` → `user_id`. Com o código em mãos:

```sql
delete from sessao where aluno_id = 'CÓDIGO-DO-ALUNO';
delete from evento where aluno_id = 'CÓDIGO-DO-ALUNO';
```
