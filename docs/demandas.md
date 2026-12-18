# Demandas — Kevin v2 (Alinhamento com a metodologia Bebelingue)

> **Status deste documento:** aprovado como escopo. Cada demanda tem seu próprio
> status de implementação — leia o cabeçalho de cada uma antes de começar.
>
> **Última atualização:** 23/11/2026 — reunião de 22/11/2026 sobre o rumo do
> Kevin AI: lei do CNE/MEC, microfone fechado, regente treinado, roteiros à mão.
> Decisões D62–D69, que revisam partes do Épico A (ver a seção da reunião).
>
> **Anterior:** 10/11/2026 — reunião de validação com o Lucas Albertoni: o
> Kevin assume o lugar do professor de inglês. **Épico A** (Demandas 21–25) e
> decisões D55–D61.

---

## Sumário

- [0. Por que este documento existe](#0-por-que-este-documento-existe)
- [Glossário](#glossário) ← **leia antes de tudo**
- [Panorama das demandas](#panorama-das-demandas)
- [Demanda 1 — Remodelagem do banco de dados (currículo, catálogo e execução)](#demanda-1--remodelagem-do-banco-de-dados)
- [Demanda 2 — Papéis e permissões](#demanda-2--papéis-e-permissões)
- [Demanda 3 — Contexto do Kevin](#demanda-3--contexto-do-kevin)
- [Demanda 4 — Métricas de professor: execução](#demanda-4--métricas-de-professor-execução)
- [Demanda 5 — Class Feedback (qualitativo)](#demanda-5--class-feedback-qualitativo) ⚠️
- [Demanda 6 — Busca global de conteúdo](#demanda-6--busca-global-de-conteúdo)
- [Demanda 7 — Área da coordenação](#demanda-7--área-da-coordenação)
- [Demanda 8 — Configuração do comportamento do Kevin](#demanda-8--configuração-do-comportamento-do-kevin) 📌
- **[Demanda 15 — Série e TG como entidades](#demanda-15--série-e-tg-como-entidades-remodelagem-do-vínculo-escolacurrículo)** 🔴 (MVP)
- **[Demanda 16 — Relatório orientado ao professor](#demanda-16--relatório-orientado-ao-professor)** 🔴
- **[Demanda 17 — June ordenada entre a Unit 4 e a Unit 5](#demanda-17--june-ordenada-entre-a-unit-4-e-a-unit-5)** 🔴
- **[Demanda 18 — Subir para produção (Render + Neon)](#demanda-18--subir-para-produção-render--neon)** 🔵 (passo a passo)
- **[Demanda 20 — Kevin Playground](#demanda-20--kevin-playground)** 🟡
- **[Épico A — Kevin no lugar do professor de inglês](#épico-a--kevin-no-lugar-do-professor-de-inglês)** ✅ implementado · deploy aguarda ElevenLabs
  - [Demanda 21 — Kevin fala português com o professor](#demanda-21--kevin-fala-português-com-o-professor) · Must
  - [Demanda 22 — Sequência didática TEFL com repetição tripla](#demanda-22--sequência-didática-tefl-com-repetição-tripla) · Must
  - [Demanda 23 — Kevin responsivo: fim das falas gravadas](#demanda-23--kevin-responsivo-fim-das-falas-gravadas) · Must ⛔
  - [Demanda 24 — Botão Repetir](#demanda-24--botão-repetir) · Must
  - [Demanda 25 — Aula estruturada com os recursos do Playground](#demanda-25--aula-estruturada-com-os-recursos-do-playground) · Should
- **[Reunião de 22/11/2026 — rumo do Kevin AI](#reunião-de-22112026--rumo-do-kevin-ai)** 📋 registrada · nada implementado
- **[Demanda 28 — Arquitetura da fala: um diretor no servidor](#demanda-28--arquitetura-da-fala-um-diretor-no-servidor)** 📋 proposta · nada decidido
- [Decisões registradas](#decisões-registradas)
- [Considerado e adiado](#considerado-e-adiado)
- [Riscos aceitos](#riscos-aceitos)

---

## 0. Por que este documento existe

O banco de dados atual do Kevin foi modelado **antes** de conhecermos a
metodologia real da Bebelingue. Ele foi bom o suficiente para vender o produto —
e o produto **foi vendido**.

Agora a escola precisa popular o sistema com dados reais, e o Kevin precisa
funcionar como produto de verdade. O problema: a estrutura atual não representa
a metodologia que a escola efetivamente usa. Os documentos em `documento_escola/`
(Teacher's Guide real, formulário de Class Feedback preenchido, avaliação de
unidade) mostram uma metodologia muito mais estruturada do que o que existe hoje
no código.

**Este documento descreve a remodelagem completa** — banco, telas, papéis e o
que chega no prompt do Kevin — para que a estrutura reflita a realidade.

### Princípio que guia todas as decisões

> **O schema tem que ser autoexplicativo o suficiente para o coordenador da
> Bebelingue e o professor conseguirem preencher sozinhos, sem seed e sem
> treinamento técnico.**

Decidimos **não criar seed de dados**. Nada de pré-popular o catálogo de
atividades ou os TGs. Se um campo só faz sentido para quem leu este documento, o
campo está mal modelado — corrija o campo, não adicione documentação.

Consequência prática para o dev: `help_text` em **todo** campo, `verbose_name`
em português, e admin configurado com `fieldsets` que agrupem o formulário na
mesma ordem em que a informação aparece no TG em papel.

---

## Respostas do cliente — 23/07/2026

Recebidas por WhatsApp, antes da reunião. **Resolveram os riscos arquiteturais.**

| # | Pergunta | Resposta | Efeito |
|---|---|---|---|
| 1 | O TG é igual para todas as escolas? | **Sim.** Toda escola que usa Year 1 recebe o mesmo TG. Adaptação é "quase irrelevante" | ✅ **Confirma D1** — currículo global. Risco eliminado |
| 2 | Existe lista de regras dos jogos? | **Sim — "Games Bank"**, no início do TG | ✅ Não precisamos escrever ~27 regras. **Falta receber o arquivo** |
| 3 | E o BeBooklet? | **Também no início do TG** | ✅ Idem |
| 4 | O que é o "3x"? | Existem TGs **3x, 4x e 5x**. O de 4x **é o de 3x + uma Communication Class** | ⚠️ Mudou a modelagem — ver D19 |
| 5 | Como sabem que um professor está atrasado? | **RMP** (reunião mensal): o professor preenche um forms dizendo em que aula está. O código da aula revela o atraso. O previsto vem do **Yearly Plan Review**, montado por professor + coordenador no início do ano | 🔴 **Derrubou a suposição da Demanda 4** — ver D20 |

### O que ainda falta receber

- [ ] **TG completo** (não só a grade de março) — contém o Games Bank e o BeBooklet
- [ ] **Modelo de RMP** — solicitado
- [ ] **Modelo de Yearly Plan Review** — solicitado

> **Prioridade definida pelo cliente:** o foco é a **estrutura das aulas** e a
> parte que **o professor usa no dia a dia**. Yearly Plan e RMP entram depois,
> quando os arquivos chegarem — não bloqueiam nada.

---

## Glossário

Termos da Bebelingue que aparecem no código e nos documentos. **Não são
invenção nossa** — são o vocabulário do cliente, e devem ser preservados na UI.

| Termo | Significado |
|---|---|
| **Bebelingue** | A fornecedora. Vende metodologia, material didático e (agora) o Kevin para escolas. É a dona do currículo. |
| **Escola** | O cliente da Bebelingue (ex: Bernoulli, Paulo Freire). Contrata para implementar a metodologia. |
| **TG** (*Teacher's Guide*) | O roteiro pronto de aulas que a Bebelingue entrega ao professor. Organizado como uma grade **mês × semana × aula**. Ver `documento_escola/Modelo TG - Share With Friends Y5 (KEVIN AI).pdf`. |
| **BeCoordie** | Coordenador pedagógico da Bebelingue que assiste presencialmente à aula do professor e preenche o Class Feedback. |
| **Games Bank** | Seção no início do TG com as regras de cada jogo da metodologia (Simon Says, Hot Potato, Hangman…). É a fonte oficial para popular o catálogo de atividades. |
| **RMP** | Reunião mensal entre coordenador e professor. O professor informa em que aula está; o código da aula revela se há atraso. |
| **Yearly Plan Review** | Planejamento do ano, montado por professor + coordenador no início do ano letivo, com a organização mês a mês. É o "previsto" contra o qual se mede o atraso. |
| **3x / 4x / 5x** | Frequência semanal contratada pela escola. O TG de 4x **é o de 3x acrescido de uma Communication Class**; o de 5x, de mais uma. Não são currículos distintos. |
| **BeTips / BeComments** | Comentários escritos que o BeCoordie deixa no Class Feedback — elogios e ajustes sugeridos. |
| **Class Feedback** | Formulário de observação de aula preenchido pelo BeCoordie. Avalia o professor em 4 dimensões. |
| **Year** | Ano do currículo (Year 1 a Year 5). Corresponde ao ano escolar da turma. |
| **Unit** | Unidade pedagógica do material (Unit 1, Unit 2…). Agrupa conteúdo e é a base das avaliações. **Não é o eixo de navegação** — ver Decisão D2. |
| **Content Class** | Tipo de aula focado no Student's Book — vocabulário, gramática, reading, listening. |
| **Communication Class** | Tipo de aula focado em prática oral através de jogos (Simon Says, Four Corners…). Sem livro. |
| **Culture Class** | Tipo de aula com o *Integrated Activities Book* (CLIL) ou temática cultural/sazonal (ex: St. Patrick's Day). |
| **I Can Routine** | Ritual de fim de atividade: aluno marca a caixa "I can" no rodapé da página e escreve a data. Repete em quase toda Content Class. |
| **BeCalendar** | Rotina fixa de abertura de aula, trabalhando data e calendário em inglês. |
| **Songs Collection** | Rotina fixa de abertura — coletânea de músicas da metodologia. |
| **Sandwich Technique** | Técnica de ensino: diz a frase em inglês → diz em português → repete em inglês. Garante compreensão sem abandonar o idioma-alvo. |
| **Repetition Techniques** | Protocolo de repetição em escada: 3 grupos grandes → 3 grupos pequenos → 4 técnicas individuais. Sempre em nível de frase, nunca palavra solta. |
| **Warm Up / Development / Closure** | As três fases obrigatórias de toda aula. Warm Up ~10min, Development é o corpo, Closure é o fechamento com jogo de revisão. |
| **HW** | Homework (tarefa de casa). |
| **Extra Class** | Slot de aula sem roteiro definido no TG — usado como folga, reposição ou reforço. |

---

## Panorama das demandas

| # | Demanda | Status | Depende de |
|---|---|---|---|
| 1 | Remodelagem do banco de dados | ✅ Aprovada | — |
| 2 | Papéis e permissões | ✅ Aprovada | — |
| 3 | Contexto do Kevin | ✅ Aprovada | 1 |
| 4 | Métricas de professor — execução | ✅ Aprovada | 1 |
| 5 | Class Feedback (qualitativo) | ⚠️ **Escopo mapeado, implementação a definir com o cliente** | 1, 2 |
| 6 | Busca global de conteúdo | ✅ Aprovada | 1 |
| 7 | Área da coordenação | ✅ Aprovada (fase 2) | 1, 2 |
| 8 | Configuração do comportamento do Kevin | 📌 **Demanda futura** — registrada, não priorizada | 3, 7 |
| 9 | Animações novas do Kevin | ✅ **Feita** — motor novo integrado e validado | — |
| **10** | Retrabalho da animação | ✅ **Resolvida** — enquadramento + export_2 corrigido do animador | 9A |
| 11 | Ajustes do telão (música condicional, chat, concluir) | ✅ **Feita** | 1, 4 |
| 12 | Background por aula | ✅ **Feita** | 1, 9 |
| 13 | Seed só com currículo da Bebelingue | ✅ **Feita** | 1 |
| 14 | Suíte de testes automatizados | ✅ **Feita** — 30 testes | — |
| 20 | Kevin Playground (sessão sem aula cadastrada) | 🟡 **Em implementação** | 3, 8, 11 |

### Ordem sugerida de execução

```
Fase 1 (fundação)        →  Demanda 1 + Demanda 2
                            (migração destrutiva; fazer de uma vez)
                                    │
Fase 2 (valor imediato)  →  Demanda 3 + Demanda 4 + Demanda 6
                            (dependem só do schema novo; podem ir em paralelo)
                                    │
Fase 3 (usabilidade)     →  Demanda 7
                            (depois de ver a coordenação sofrendo no Django admin)
                                    │
Fase 4 (a definir)       →  Demanda 5
                            (só depois de reunião com o cliente)
```

---

## Demanda 1 — Remodelagem do banco de dados

**Status:** ✅ Aprovada
**Objetivo:** fazer a estrutura de currículo refletir o TG real da Bebelingue.

### 1.1 O problema, em concreto

O TG real (`documento_escola/Modelo TG - ... - March - 3x.csv`) é assim:

```
                CLASS 1              CLASS 2              CLASS 3
WEEK 1     (MAR W1C1) CONTENT   (MAR W1C2) CONTENT   (MAR W1C3) CULTURE
Homework   —                    "copiar Grammar..."  "Integrated Act. U1 ex.1-2"
WEEK 2     (MAR W2C1) CONTENT   (MAR W2C2) COMMUNIC. (MAR W2C3) CULTURE
...
WEEK 5     EXTRA CLASS          EXTRA CLASS          —
```

E cada célula tem esta anatomia:

```
(MAR W1C1) - CONTENT CLASS

WARM UP (10 MIN)
1) BeCalendar                                    ← rotina fixa, reutilizável
2) Songs Collection                              ← rotina fixa, reutilizável
3) HW Correction / Practice Game: Go and Touch   ← jogo do catálogo

DEVELOPMENT
1) Student's Book - U1L1 (P. 10-11)              ← recurso + páginas
   - Explore the picture from the page...        ← passos ordenados, texto livre
   - Introduce the target vocabulary, applying
     repetition techniques (3 big groups -> 3
     small groups -> 4 individual techniques)    ← técnica do catálogo
2) I Can Routine                                 ← rotina fixa, reutilizável

CLOSURE
1) Review Game: Hangman                          ← jogo do catálogo
2) Homework Assignment
```

**O que o modelo atual não comporta:**

| Realidade | Modelo de hoje | Problema |
|---|---|---|
| Aula endereçada por **mês** (`MAR W1C1`) | `unique_together (year, unit, week, class_num)`, código `Y5U1W1C1` | Mês não existe. Unit é usada como eixo de navegação, mas ela atravessa o mês |
| Aula tem **tipo** (Content/Communication/Culture) | não existe | Development muda completamente de forma conforme o tipo |
| Fases são **listas ordenadas de blocos** | 3 `TextField` de texto corrido | Kevin recebe prosa; não sabe o que é atividade nomeada |
| `Simon Says` é uma **atividade com regras** | `Conteudo(titulo, tipo, arquivo_url)` — modelo de arquivo de mídia | Jogo não tem arquivo, tem regra. Kevin recebe só a string e alucina o resto |
| Cada turma percorre o TG **no seu ritmo** | `ProgressoTurma(turma, aula, status)` | Guarda status, mas não data real nem quem deu a aula |
| Homework é **da semana** | `Homework(aula, ...)` | Aproximação aceitável, mas hoje não tem relação com o calendário |

### 1.2 Modelo de dados alvo

```
Escola (mantém)
  └── Turma
        ├── year            Year do currículo (1–5)
        ├── nome            "A", "B", "C"
        ├── qtd_alunos      NOVO — headcount. Substitui o modelo Aluno
        ├── aulas_por_semana NOVO — 2 ou 3 ("3x" do nome do TG)
        └── professor (FK)

── CURRÍCULO (global, da Bebelingue) ─────────────────────────

Aula                        ← o TG publicado. Professor NÃO edita
  ├── year                  1–5
  ├── mes                   1–12          ┐
  ├── semana                1–5           ├── CHAVE (unique_together)
  ├── numero_aula           1–3           ┘
  ├── codigo                Y5-MAR-W1C1   ← gerado no save()
  ├── tipo                  content | communication | culture | extra
  ├── unit                  atributo descritivo, NÃO é chave
  ├── lesson                atributo descritivo (ex: "U1L1")
  ├── frequencia_minima     3 | 4 | 5 — a aula aparece para turmas com
  │                         aulas_por_semana >= este valor. O TG de 4x é o
  │                         de 3x + 1 Communication Class (ver D19)
  ├── titulo
  ├── observacao            ex: "Sugestão: convidar alunos a vestir verde"
  ├── kickoff               opcional — mensagem que abre a aula (ver 3.3.1)
  └── BlocoAula × N         ← o roteiro, ordenado

BlocoAula                   ← um item numerado dentro de uma fase
  ├── aula (FK)
  ├── fase                  warm_up | development | closure
  ├── ordem                 1, 2, 3…
  ├── atividade (FK opcional → Atividade)   ← "Simon Says", "BeCalendar"
  ├── titulo                texto livre — usado quando não há atividade
  ├── instrucoes            os passos específicos DESTA aula
  └── referencia            ex: "Student's Book U1L1 (P. 10-11)"

Atividade                   ← o CATÁLOGO. É o que faz o Kevin "saber" a atividade
  ├── tipo                  jogo | tecnica | rotina | recurso
  ├── nome                  "Simon Says", "Sandwich Technique", "BeCalendar"
  ├── descricao             o que é / qual o objetivo pedagógico
  ├── como_conduzir         passo a passo — VAI PARA O KEVIN
  ├── objetivo_pedagogico   o que se pratica
  ├── materiais             flashcards, bola, quadro…
  ├── duracao_estimada      minutos (opcional)
  ├── arquivo_url           só para tipo=recurso (livro, áudio, vídeo)
  ├── tags                  busca livre (Demanda 6)
  ├── escola (FK, NULL)     NULL = catálogo oficial Bebelingue
  │                         preenchido = atividade local daquela escola
  └── criado_por (FK User)

Homework
  ├── aula (FK)
  └── descricao             texto livre, como vem no TG

── EXECUÇÃO (local, da turma) ────────────────────────────────

AulaTurma                   ← evolui o ProgressoTurma atual
  ├── turma (FK)
  ├── aula (FK)
  ├── status                nao_iniciada | em_andamento | concluida
  ├── data_realizada        NOVO — data real em que foi dada
  ├── professor (FK)        NOVO — quem deu (pode ser substituto)
  ├── presentes             NOVO — ATTENDANCE do Class Feedback
  └── observacoes           NOVO — anotação livre do professor
```

### 1.3 Histórias de usuário

> **Como coordenador da Bebelingue**, quero cadastrar o TG de um mês como uma
> grade de semanas × aulas, **por meio de** uma tela que espelhe o mesmo formato
> do arquivo que já uso, **para que** eu não precise traduzir mentalmente o meu
> material para o formato do sistema.

> **Como coordenador da Bebelingue**, quero cadastrar "Simon Says" uma única vez
> no catálogo **por meio de** um formulário de Atividade, **para que** eu possa
> reutilizá-la em dezenas de aulas sem redigitar as regras — e para que o Kevin
> saiba conduzi-la.

> **Como professor**, quero abrir a aula de hoje e ver o roteiro em blocos
> numerados **por meio da** tela da aula, **para que** eu saiba exatamente o que
> fazer e em que ordem, sem interpretar um texto corrido.

> **Como professor**, quero marcar a aula como dada informando a data real e
> quantos alunos estavam presentes, **por meio do** botão de conclusão,
> **para que** a coordenação saiba o ritmo real da minha turma.

> **Como diretor**, quero ver o progresso da turma mesmo quando ela atrasou em
> relação ao calendário, **por meio do** relatório de progresso, **para que**
> feriados e reposições não sejam lidos como abandono do currículo.

### 1.4 Regras de negócio

1. `Aula.codigo` é **gerado automaticamente** no `save()`, no formato
   `Y{year}-{MES}-W{semana}C{numero_aula}` (ex: `Y5-MAR-W1C1`). Mês em sigla de
   3 letras, em inglês maiúsculo, como no TG.
2. `unique_together = (year, mes, semana, numero_aula)`.
3. `Aula.tipo = extra` corresponde ao "EXTRA CLASS" do TG: aula sem roteiro
   obrigatório. Pode ter zero blocos.
4. `BlocoAula` **ou** aponta para uma `Atividade` **ou** tem `titulo` preenchido.
   Nunca os dois vazios — validar no `clean()`.
5. `Atividade.escola = NULL` significa catálogo oficial da Bebelingue. Só o
   coordenador cria com `escola = NULL`.
6. Professor só enxerga atividades com `escola = NULL` **ou**
   `escola = <sua escola>`. Nunca de outra escola.
7. `Atividade.arquivo_url` só é obrigatório para `tipo = recurso`.
8. `AulaTurma` é criada sob demanda: só existe depois que a turma interage com
   aquela aula. Ausência = não iniciada.
9. Uma `Aula` só pode ser editada pelo coordenador. Professor tem leitura.

### 1.5 Plano de migração

> ⚠️ **Migração destrutiva e aprovada.** O sistema está em protótipo, existe
> backup, e o cliente ainda não populou dados reais. Não é necessário preservar
> os dados de demo (`seed_demo`).

| Passo | Ação |
|---|---|
| 1 | Criar `Atividade`. Migrar `Conteudo` existente → `Atividade(tipo='recurso')`, preservando `titulo`, `descricao`, `arquivo_url`, `criado_por` |
| 2 | Criar `BlocoAula` |
| 3 | Alterar `Aula`: adicionar `mes`, `tipo`, `lesson`, `observacao`; trocar `unique_together`; regerar todos os `codigo` |
| 4 | **Não migrar** `warm_up`/`development`/`closure` automaticamente para blocos — o texto de demo não tem estrutura recuperável. Dropar os campos |
| 5 | Renomear `ProgressoTurma` → `AulaTurma`; adicionar `data_realizada`, `professor`, `presentes`, `observacoes` |
| 6 | Adicionar `Turma.qtd_alunos` e `Turma.aulas_por_semana` |
| 7 | **Dropar o modelo `Aluno`** e remover `/gestao/alunos/`, `aluno_form.html`, `aluno_list.html`. Ajustar dashboard do diretor (contar `qtd_alunos` em vez de registros) |
| 8 | Dropar `AulaConteudo` (substituído por `BlocoAula`) e o modelo `Conteudo` |
| 9 | Atualizar `seed_demo` para o schema novo — **dados de demonstração apenas**, não é seed de catálogo |

**Atenção para o dev:** `apps/escolas/professor_views.py` faz
`prefetch_related('alunos')` em pelo menos 4 lugares (linhas ~74, 91, 127, 285).
Todos quebram no passo 7.

### 1.6 Caso de teste do modelo — o roteiro da Aula 1

Existe um roteiro de aula **já escrito e validado** em `exemplo/server.py`
(commit `cc87c5b`). Ele foi redigido à mão, dentro de uma string Python, porque o
banco atual não comporta a estrutura. É o **melhor teste que temos**: se o modelo
novo não conseguir representá-lo, o modelo está errado.

Mapeamento alvo:

| No roteiro do protótipo | Vira no banco |
|---|---|
| `[ FASE 1: WARM UP ]` | `BlocoAula.fase = warm_up` |
| Ação 2 — jogo "True or False" (5 fatos, 3 verdadeiros / 2 falsos) | `Atividade(tipo=jogo, nome="True or False")` + `BlocoAula.instrucoes` com o detalhe desta aula |
| Ação 4 — apresentação com "My name's… / I'm X years old / I like…" | `BlocoAula.instrucoes` (específico desta aula) |
| `[ FASE 2: DEVELOPMENT ]` — "class deals" | `Atividade(tipo=rotina, nome="Class Deals")` |
| Ação 3 — "aplique a técnica de Instant Translation" | `Atividade(tipo=tecnica, nome="Instant Translation")` |
| Lista de combinados (*attend the classes, speak only English…*) | `BlocoAula.instrucoes` |
| `[ FASE 3: CLOSURE ]` — despedida | `BlocoAula.fase = closure` |
| "hoje é dia de se conhecerem" | `Aula.kickoff` |

**Três atividades novas para o catálogo** — não estavam no TG de março:
`True or False`, `Class Deals`, `Instant Translation`. Reforça a pergunta 3.1 da
pauta do cliente: a lista real de atividades é maior que a do TG.

> **Nota:** o roteiro do protótipo faz o Kevin dirigir-se às crianças e aguardar
> resposta delas. Ao portar, ajustar para o modelo de interação confirmado
> (Decisão D11): o professor é o interlocutor e media os momentos com a turma.

### 1.7 Critérios de aceite

- [ ] O roteiro da Aula 1 (seção 1.6) é representável no modelo novo, sem perda
- [ ] Coordenador cadastra um mês inteiro do TG (5 semanas × 3 aulas) pelo admin, sem escrever código
- [ ] Aula `Y5-MAR-W1C1` existe com 3 blocos em warm_up, 2 em development, 2 em closure
- [ ] "Simon Says" cadastrado uma vez aparece em 2+ aulas diferentes
- [ ] Professor da escola A não vê atividade local da escola B (testar via ORM e via UI)
- [ ] Professor marca aula como dada com data e presença; `AulaTurma` registra ambos
- [ ] Nenhuma referência a `Aluno` ou `Conteudo` sobra no código (`grep` limpo)
- [ ] `manage.py migrate` roda do zero sem erro

---

## Demanda 2 — Papéis e permissões

**Status:** ✅ Aprovada
**Objetivo:** criar o papel do coordenador Bebelingue e corrigir a nomenclatura do diretor.

### 2.1 O problema

O `User.Role` atual tem `admin`, `escola`, `professor`. Dois problemas:

1. O valor `escola` designa o **diretor da escola** — mas todo o resto do projeto
   (modelo `Diretor`, templates, `PRODUTO_KEVIN.md`) chama de "diretor".
   Incoerência já instalada, confunde quem chega agora.
2. **Não existe o coordenador da Bebelingue** — o papel que cadastra a
   metodologia, é dono do catálogo oficial e (na Demanda 5) observa aulas.
   Hoje ele só poderia operar como superuser, o que mistura papel de negócio com
   acesso técnico irrestrito.

### 2.2 Solução

```python
class Role(models.TextChoices):
    ADMIN       = 'admin',       'Administrador'
    COORDENADOR = 'coordenador', 'Coordenador Bebelingue'   # NOVO
    DIRETOR     = 'diretor',     'Diretor de Escola'        # era 'escola'
    PROFESSOR   = 'professor',   'Professor'
```

| Papel | Pertence a | Pode |
|---|---|---|
| `admin` | Bebelingue (técnico) | Tudo. Django admin irrestrito |
| `coordenador` | Bebelingue (pedagógico) | Cadastrar TG, catálogo oficial, escolas, professores. **Não** acessa configuração técnica (chaves de API, planos) |
| `diretor` | Escola cliente | Gerenciar professores e turmas **da sua escola**. Ver relatórios |
| `professor` | Escola cliente | Ver suas turmas e aulas, usar o Kevin, criar atividade **local** |

### 2.3 Histórias de usuário

> **Como coordenador da Bebelingue**, quero acessar o sistema com um papel
> próprio **por meio de** login normal, **para que** eu cadastre a metodologia
> sem precisar de credencial de superusuário.

> **Como Bebelingue**, quero que o coordenador não veja chaves de API nem
> configuração de plano, **por meio de** permissão granular, **para que** acesso
> pedagógico não implique acesso técnico.

### 2.4 Plano de migração

Migração de dados: `UPDATE accounts_user SET role='diretor' WHERE role='escola'`.

Ocorrências de `'escola'` como valor de role a corrigir (levantadas via grep):

- `apps/accounts/permissions.py:11` e `:21`
- `apps/accounts/mixins.py:18`
- `apps/accounts/middleware.py:26`
- `apps/accounts/template_views.py:27`
- `apps/accounts/migrations/0001_initial.py:32` (choices)

> ⚠️ Cuidado ao fazer find-and-replace: `escola` aparece muito mais vezes como
> **nome de FK** (`select_related('escola')`, `list_filter = ('escola',)`).
> Essas **não** devem ser tocadas. Só troque onde o contexto for `role`.

### 2.5 Critérios de aceite

- [ ] Login com `role='coordenador'` redireciona para área adequada
- [ ] Nenhum usuário com `role='escola'` no banco após a migração
- [ ] Coordenador consegue criar `Aula` e `Atividade` oficial
- [ ] Coordenador **não** consegue ver/editar `Plano` (chaves de API)
- [ ] Diretor continua vendo só a própria escola
- [ ] Middleware de redirecionamento cobre os 4 papéis

---

## Demanda 3 — Contexto do Kevin

**Status:** ✅ Aprovada
**Objetivo:** entregar ao Kevin a metodologia estruturada, para que ele conduza
atividades que conhece em vez de improvisar.

### 3.1 O problema

Hoje `Aula.get_contexto_completo()` concatena `warm_up + development + closure`
como texto corrido. Quando o TG diz "Game: Simon Says", o Kevin recebe a string
`"Simon Says"` e **inventa** como se joga — que pode não ser a versão da
Bebelingue, com o objetivo pedagógico da Bebelingue.

Este é o motivo central da remodelagem. É aqui que ela vira valor.

### 3.2 Quem conversa com o Kevin — modelo de interação

> Confirmado com o cliente. **O prompt deve refletir isto.**

O Kevin é projetado na tela/TV da sala. Quem conversa com ele é
**principalmente o professor**, por áudio, e ele atua como **mediador**:

```
Professor  ──fala com o Kevin──▶  Kevin responde
    │
    └── "agora vocês falam com o Kevin"  ──▶  Turma interage (momento aberto pelo professor)
    │
    └── encerra o momento e retoma a condução
```

**Regras que decorrem disso:**

1. O interlocutor padrão é o **professor**. O Kevin fala *com* ele, não *para* a
   turma, salvo quando o professor abre esse momento.
2. A turma participa em **momentos mediados** — quem abre e fecha é o professor.
3. A interação é **majoritariamente por áudio**. O texto é secundário.
4. O Kevin **não toma a iniciativa** de se dirigir às crianças.

> **Referência de implementação:** o protótipo em `exemplo/server.py` (commit
> `cc87c5b`) tem um roteiro de aula escrito à mão que já exercita esse fluxo —
> Kevin propõe um jogo, pede que a turma responda, e aguarda. Vale ler antes de
> escrever o prompt novo. Note que aquele roteiro está **hardcoded numa string
> Python** justamente porque o banco atual não comporta a estrutura — é o
> problema que a Demanda 1 resolve.

### 3.3 Solução

Reescrever a montagem do contexto para percorrer os `BlocoAula` em ordem e
**expandir a `Atividade`** de cada bloco a partir do catálogo:

```
=== AULA Y5-MAR-W1C1 ===
Year 5 | Unit 1 | Tipo: Content Class
Título: Share It! — Daily Routines

--- WARM UP ---
1. BeCalendar  [rotina]
   Como conduzir: <Atividade.como_conduzir>
2. Songs Collection  [rotina]
   Como conduzir: <Atividade.como_conduzir>
3. HW Correction / Practice Game: Go and Touch  [jogo]
   Objetivo: <Atividade.objetivo_pedagogico>
   Como conduzir: <Atividade.como_conduzir>
   Materiais: <Atividade.materiais>

--- DEVELOPMENT ---
1. Student's Book - U1L1 (P. 10-11)  [recurso]
   Instruções desta aula:
   - Explore the picture from the page, asking students questions about it
   - Introduce the target vocabulary, applying repetition techniques...
   Técnica referenciada: Repetition Techniques
   → <Atividade.como_conduzir>
...
```

### 3.3.1 Kickoff — a mensagem que abre a aula

O telão (ver `templates/professor/aula_detail.html`) tem uma tela de standby com
o botão **"Iniciar aula"**. Ao clicar, o sistema envia uma mensagem automática ao
Kevin — o professor não digita nada — e o Kevin já responde falando (TTS).

Hoje esse texto está **hardcoded** no template:

```js
window.KEVIN_KICKOFF = "Olá Kevin, o que vamos fazer hoje? Por onde começamos?";
```

**Deve passar a vir do banco, com precedência do específico para o genérico:**

| Ordem | Origem | Exemplo |
|---|---|---|
| 1º | `Aula.kickoff` (campo novo, opcional) | *"Kevin, hoje é nosso primeiro dia. Vamos nos conhecer?"* |
| 2º | Template por `Aula.tipo` | Content → *"Kevin, vamos começar. Por onde?"* · Communication → *"Kevin, hoje é dia de jogos. Qual o primeiro?"* |
| 3º | Fallback genérico | o texto atual |

**Por que com precedência:** obrigar o coordenador a escrever um kickoff em 150
aulas seria trabalho morto — na maioria delas o texto do tipo resolve. O campo
existe para as aulas que merecem abertura própria (primeira aula do ano, aula
sazonal, aula de revisão).

> 📌 Os textos dos níveis 2 e 3 são **calibráveis** — entram na Demanda 8.

Adicionar `kickoff` ao modelo `Aula` (Demanda 1, seção 1.2).

### 3.4 Regras

1. Expandir **apenas** as atividades que aparecem nos blocos **desta** aula.
   Nunca o catálogo inteiro — é API paga por token e diluiria o foco.
2. Ordem do contexto = ordem dos blocos. O Kevin deve conseguir responder
   "e agora?" seguindo a sequência.
3. Se `BlocoAula.atividade` for nulo, enviar só `titulo` + `instrucoes`.
4. `Aula.observacao` entra no contexto (ex: aviso de aula sazonal).
5. Homework da aula entra no fim.
6. **Interlocutor padrão = professor** (ver 3.2). Respostas curtas e acionáveis —
   ele está de pé na frente da turma.
7. **Idioma — Instant Translation.** Comportamento padrão: quando alguém
   responde em português, o Kevin **valida calorosamente em português e
   responde em inglês na sequência**, mantendo o foco no idioma-alvo. É a
   técnica da metodologia, não invenção nossa.

   > 📌 Implementar como **padrão configurável**, não hardcoded. A Demanda 8
   > transforma isto em parâmetro calibrável pelo gerente da Bebelingue. Escreva
   > o prompt de forma que essa regra seja um trecho isolado e substituível.

### 3.5 Liberdade para otimizar o prompt

> **O `SYSTEM_PROMPT_BASE` em `apps/chat/tasks.py:7` pode ser reescrito à
> vontade.** Não há compromisso com o texto atual.

Diretrizes:

- **Economia de token é requisito**, não otimização opcional. A chave de API é
  por plano e cada mensagem custa. Cortar redundância é trabalho válido.
- **Considerar placeholders e triggers** que ajudem o Kevin a raciocinar melhor:
  marcadores explícitos de fase atual, instruções sobre quando citar a técnica
  em vez de descrevê-la, formato de resposta esperado durante a aula (curto,
  acionável — o professor está de pé na frente de 20 crianças).
- Vale testar prompt com e sem expansão completa e comparar qualidade x custo.
- Documentar no PR qual formato foi escolhido e por quê.

### 3.6 Histórias de usuário

> **Como professor**, quero que o Kevin saiba conduzir o "Simon Says" da
> metodologia Bebelingue **por meio da** expansão automática do catálogo no
> contexto, **para que** ele não invente uma versão diferente da que a escola
> ensina.

> **Como professor**, quero perguntar "e agora?" durante a aula **por meio do**
> chat, **para que** o Kevin me responda com base na sequência real de blocos.

> **Como professor**, quero abrir um momento em que a turma fala com o Kevin
> **por meio do** microfone que eu controlo, **para que** eu conduza a interação
> sem perder o comando da aula.

### 3.7 Critérios de aceite

- [ ] Aula com bloco `Simon Says`: contexto contém o `como_conduzir` completo
- [ ] Catálogo inteiro **não** vai no contexto — só as atividades da aula
- [ ] Ordem dos blocos preservada no prompt
- [ ] Contagem de tokens do contexto medida e registrada no PR
- [ ] Kevin responde "e agora?" citando um bloco real da aula
- [ ] Kevin trata o professor como interlocutor padrão
- [ ] Regra de Instant Translation isolada num trecho substituível do prompt

---

## Demanda 4 — Métricas de professor (execução)

**Status:** ✅ Aprovada
**Objetivo:** medir a execução do currículo pelo professor. Métrica automática,
derivada do uso — custo próximo de zero depois da Demanda 1.

### 4.1 Contexto

Na reunião, o cliente foi explícito: **as métricas principais são do professor**,
não do aluno nem da turma. Existem duas naturezas de métrica de professor:

- **Execução** (esta demanda) — automática, o sistema já sabe.
- **Qualidade** (Demanda 5) — humana, alguém precisa observar a aula.

Hoje já existe `/gestao/relatorios/professores/` prometendo "desempenho por
professor", mas sem dado real por trás.

### 4.2 Métricas

Todas derivam de `AulaTurma`:

| Métrica | Cálculo |
|---|---|
| Aulas dadas no período | `count(AulaTurma where status=concluida)` |
| Aderência ao calendário | aulas dadas ÷ aulas previstas até hoje |
| Atraso médio | média de `data_realizada − data_prevista` |
| Presença média | média de `presentes ÷ Turma.qtd_alunos` |
| Uso do Kevin | conversas iniciadas ÷ aulas dadas |
| Aulas sem registro | aulas previstas cuja `AulaTurma` não existe |

> **Nota:** "data prevista" exige saber quando o mês letivo começa para aquela
> turma. Sugestão: campo `Turma.inicio_ano_letivo` + `aulas_por_semana` para
> derivar. Se ficar frágil na prática, tratar como demanda de refinamento.

### 4.3 Histórias de usuário

> **Como diretor**, quero ver quantas aulas cada professor deu no mês e se está
> em dia com o TG **por meio do** relatório de professores, **para que** eu
> identifique quem precisa de apoio antes de virar problema.

> **Como coordenador da Bebelingue**, quero comparar aderência ao currículo entre
> escolas **por meio de** um relatório consolidado, **para que** eu saiba onde a
> metodologia não está sendo seguida.

> **Como professor**, quero ver meu próprio progresso **por meio da** tela "Meu
> Progresso", **para que** eu saiba se estou no ritmo antes de alguém me cobrar.

### 4.4 Critérios de aceite

- [ ] Relatório mostra aulas dadas por professor no período
- [ ] Aderência calculada e exibida como %
- [ ] Diretor vê só professores da própria escola
- [ ] Coordenador vê todas as escolas
- [ ] Professor vê apenas os próprios números
- [ ] Turma que atrasou por feriado não aparece como abandono

---

## Demanda 5 — Class Feedback (qualitativo)

> ## ⚠️ ATENÇÃO — NÃO IMPLEMENTAR AINDA
>
> **O escopo abaixo está mapeado, mas a forma de implementação será discutida
> com o cliente.** Esta seção existe para registrar o que foi entendido do
> material, não para ser executada. Nenhuma linha de código deve ser escrita
> para esta demanda antes de nova rodada de alinhamento.
>
> **Motivo:** é avaliação de desempenho de funcionário — dado sensível,
> atravessa a fronteira Bebelingue ↔ escola-cliente, e envolve um papel
> (BeCoordie) cujo fluxo de trabalho ainda não conhecemos bem o suficiente.

### 5.1 O que foi entendido do material

Fonte: `documento_escola/GO_ADAPT JUNIOR - CLASS FEEDBACK - MODELO (1).docx`
(formulário em branco) e `04_13 - 4º Ano Tarde (Gabriela) - Paulo Freire NP.docx`
(caso real preenchido).

Um **BeCoordie** assiste presencialmente à aula e preenche um formulário com:

**Cabeçalho:** professor, escola, turma, presença, pontualidade (on time/late),
unit/lesson, data, class code, nome do BeCoordie.

**Checklist da rotina** — o que foi efetivamente cumprido em cada fase, com
campos livres de BeTips por fase. O checklist do Development varia conforme o
tipo de aula (Content / Communication / Culture / CLIL), espelhando a estrutura
que modelamos na Demanda 1.

**Quatro dimensões avaliadas**, cada uma em `Great / Good / Under development`,
com BeTips escritos:

1. Teacher's Active Presence
2. Class Management
3. Time Management
4. Use of English

**Gentle Reminders** — bloco fixo de lembretes da metodologia, igual em todo
formulário.

**Resumo em português para o coordenador/diretor da escola** — seção separada,
com aspectos positivos e ajustes sugeridos por dimensão. Note que este resumo
**atravessa** da Bebelingue para a escola-cliente.

### 5.2 Perguntas em aberto para a reunião com o cliente

1. O BeCoordie preenche **durante** a aula (mobile?) ou depois?
2. O professor avaliado **vê** o próprio feedback? Integral ou só o resumo?
3. O diretor da escola vê o feedback completo ou só o resumo em português?
4. Histórico de avaliações do professor fica visível para quem? Por quanto tempo?
5. O checklist de rotina deve ser **derivado** dos blocos da aula (Demanda 1) ou
   é uma lista fixa independente?
6. As 4 dimensões viram nota agregada/série histórica, ou são sempre pontuais?
7. Existe fluxo de resposta — o professor comenta o feedback recebido?
8. LGPD: avaliação de desempenho tem requisito de retenção/acesso a tratar?

### 5.3 História de usuário (rascunho, sujeito a mudança)

> **Como BeCoordie**, quero registrar a observação de uma aula **por meio de**
> um formulário estruturado, **para que** o professor receba devolutiva
> consistente e a escola acompanhe a qualidade da execução.

---

## Demanda 6 — Busca global de conteúdo

**Status:** ✅ Aprovada
**Objetivo:** eliminar o "Ctrl+F em PDF".

### 6.1 O problema (levantado pelo cliente na reunião)

Hoje o professor que precisa achar um conteúdo abre o PDF do material e faz
Ctrl+F. É lento, e só funciona se ele já souber em qual PDF procurar.

Dois casos de uso concretos:

1. **Busca por assunto** — "preciso de uma atividade sobre frutas".
2. **Cobrir buraco no TG** — a coordenação esqueceu de preencher uma aula, o
   professor sabe que existe conteúdo para aquilo, e quer encontrá-lo sozinho
   em vez de ficar bloqueado.

### 6.2 Solução

Tela de busca sobre a tabela `Atividade` (que unifica jogo, técnica, rotina e
recurso — por isso a Demanda 1 escolheu modelo único: a busca varre uma tabela
só, não faz union de quatro).

- Campo de busca livre sobre `nome`, `descricao`, `objetivo_pedagogico`, `tags`
- Filtro por `tipo` (jogo / técnica / rotina / recurso)
- Filtro por origem (oficial Bebelingue / da minha escola)
- Resultado mostra em quais aulas a atividade é usada
- Respeita o isolamento entre escolas (regra 1.4.6)

### 6.3 Histórias de usuário

> **Como professor**, quero buscar "fruits" e encontrar jogos, técnicas e páginas
> de livro relacionados **por meio de** uma busca única, **para que** eu pare de
> fazer Ctrl+F em PDF.

> **Como professor**, quero encontrar uma atividade adequada quando a aula do TG
> vier incompleta **por meio da** busca do catálogo, **para que** eu não fique
> bloqueado esperando a coordenação.

> **Como professor**, quero ver em quais aulas uma atividade aparece **por meio
> do** resultado da busca, **para que** eu entenda o contexto de uso dela.

### 6.4 Critérios de aceite

- [ ] Busca por termo retorna atividades de todos os 4 tipos
- [ ] Filtros de tipo e origem funcionam combinados
- [ ] Professor não vê atividade local de outra escola
- [ ] Resultado indica as aulas que usam a atividade
- [ ] Busca responde em tempo aceitável com catálogo de ~500 atividades
      (índice em `nome` e `tags`)

---

## Demanda 7 — Área da coordenação

**Status:** ✅ Implementada (24/07/2026) — grade, editor de blocos, catálogo,
duplicar Unit. Fora desta entrega: visão de aderência (depende da Demanda 4) e
cadastro de escolas/diretores/professores (segue no admin por ora).
**Objetivo:** dar ao coordenador da Bebelingue telas próprias, em vez do Django admin cru.

### 7.1 Contexto e sequenciamento

Na **fase 1**, o coordenador cadastra tudo pelo **Django admin bem configurado**
(`fieldsets`, `inlines`, `help_text`, `list_filter`). É o suficiente para
começar, e evita construir telas antes de saber onde dói.

Esta demanda constrói a área dedicada `/coordenacao/`, **depois** de observar o
coordenador usando o admin de verdade. A prioridade de cada tela deve ser
definida pelo atrito observado, não por suposição.

### 7.2 Escopo previsto

- **Grade do TG** — visualizar e editar o mês como grade semana × aula, no mesmo
  formato do arquivo que ele já usa. É a tela mais importante: hoje cadastrar
  uma aula com blocos ordenados no admin é desconfortável.
- **Editor de blocos** — arrastar, reordenar, escolher atividade do catálogo com
  autocomplete.
- **Gestão do catálogo** — CRUD de atividades oficiais, ver onde cada uma é usada
  antes de editar/remover.
- **Cadastro de escolas, diretores e professores.**
- **Visão consolidada de aderência** por escola (consome a Demanda 4).
- **Duplicar mês** — copiar a estrutura do mês anterior como ponto de partida.

### 7.3 Histórias de usuário

> **Como coordenador da Bebelingue**, quero cadastrar o TG do mês numa grade
> igual à do meu arquivo **por meio da** tela de grade, **para que** eu não
> traduza mentalmente entre dois formatos.

> **Como coordenador da Bebelingue**, quero reordenar os blocos de uma aula
> arrastando **por meio do** editor visual, **para que** montar o roteiro seja
> rápido.

> **Como coordenador da Bebelingue**, quero ver onde uma atividade é usada antes
> de editá-la **por meio da** tela do catálogo, **para que** eu não quebre aulas
> sem perceber.

### 7.4 Critérios de aceite

- [x] Coordenador cadastra uma Unit inteira sem abrir o Django admin
- [x] Grade exibe Unit × semana × aula como no TG original (a chave é a Unit,
      não o mês — ver D27; o mês virou faixa de contexto)
- [x] Blocos reordenáveis com persistência da ordem (autosave, D25)
- [x] Autocomplete de atividade no editor de blocos
- [x] Tela de atividade mostra as aulas que a referenciam
- [x] Duplicar Unit para uma Unit vazia (D7.2, "duplicar mês")

---

## Demanda 8 — Configuração do comportamento do Kevin

> ## 🚧 EM IMPLEMENTAÇÃO — priorizada em 15/10/2026
>
> Reativada a pedido do Paulo. Decisões em aberto resolvidas abaixo (ver 8.3).
> O escopo da v1 é editar os **3 blocos do prompt por TG**, pela área da
> coordenação. Histórico e preview ficam para v2.

**Objetivo:** permitir que o gerente da Bebelingue calibre o comportamento do
Kevin sem depender de deploy de código.

### 8.1 Por que existe

Ao escrever a Demanda 3, apareceram várias regras de comportamento que hoje só
existem hardcoded no `SYSTEM_PROMPT_BASE`. A primeira identificada foi a
**Instant Translation** (valida em português → responde em inglês). É o padrão
correto hoje, mas é uma **decisão pedagógica**, não técnica — e quem deve poder
mudá-la é a Bebelingue, não o desenvolvedor.

O mesmo raciocínio vale para outros parâmetros: se hoje "responda curto" está
fixo no código, mudar isso exige PR, review e deploy para uma decisão que é de
metodologia.

### 8.2 Escopo previsto

Parâmetros candidatos a virarem configuráveis:

- **Política de idioma** — Instant Translation (padrão) / só inglês / bilíngue
  livre. Possivelmente variando por Year (Year 1 tolera mais português que
  Year 5).
- **Tamanho e tom da resposta** — quão curto, quão animado.
- **Postura pedagógica** — o Kevin pode sugerir sair do roteiro? Pode concordar
  em pular uma fase? (ver "Considerado e adiado")
- **Comportamento nos momentos com a turma** — o quanto ele fala direto com as
  crianças quando o professor abre esse momento.
- **Textos de abertura** — a mensagem de kickoff da aula.

### 8.3 Decisões em aberto — RESOLVIDAS (15/10/2026, Paulo)

1. **Granularidade: por TG** (D43). Nem global nem por plano nem por Year solto:
   o prompt é um campo de cada `TG`. Como cada Year/frequência já é um TG
   próprio (D31), isso cobre naturalmente o "Year 1 tolera mais português que
   Year 5" — cada TG tem o seu. Todo TG **nasce com o prompt padrão** (campo em
   branco = herda o default do código; ver 8.6).
2. **Exclusivo da Bebelingue.** Só o `coordenador` edita; o diretor não vê o
   editor. O prompt é metodologia, não configuração da escola.
3. **Histórico fica para v2.** A v1 não audita quem mudou o quê.
4. **Preview fica para v2.** A v1 salva direto; o coordenador testa abrindo uma
   aula daquele TG como professor.

### 8.4-res Escopo da v1 (o que entra agora)

- Os **3 blocos** editáveis em campos separados (D44): **Papel**, **Idioma**
  (Instant Translation) e **Execução**. O roteiro da aula (warm up, atividades)
  **não** entra no editor — continua vindo do banco (`Aula → BlocoAula`).
- Botão **"editar prompt"** por TG na grade (`/coordenacao/tg/`).
- Em branco = herda o default. "Restaurar padrão" = limpar o campo.

### 8.6 Onde o prompt vive (D42)

- **Default** nos arquivos `apps/chat/prompts/{papel,idioma,execucao}.txt` —
  continuam dentro de `apps/chat/` (regra do CLAUDE.md). É o seed/fallback.
- **Valor vivo** nos campos do `TG` (`prompt_papel`, `prompt_idioma`,
  `prompt_execucao`). Campo vazio → usa o arquivo. `TG.get_system_prompt()`
  resolve isso; `_montar_contexto()` usa o do TG da aula em vez do
  `SYSTEM_PROMPT_BASE` fixo.

### 8.4 Histórias de usuário (rascunho)

> **Como gerente da Bebelingue**, quero ajustar a política de idioma do Kevin
> **por meio de** uma tela de configuração, **para que** eu adeque o
> comportamento à metodologia sem depender do time de desenvolvimento.

> **Como gerente da Bebelingue**, quero testar uma mudança de prompt antes de
> publicar **por meio de** um preview, **para que** eu não quebre a experiência
> de todas as escolas de uma vez.

### 8.5 Preparação necessária na Demanda 3

Para que esta demanda seja barata depois, a Demanda 3 já deve escrever o prompt
com as regras calibráveis em **trechos isolados e substituíveis** — não diluídas
no meio do texto. Ver regra 3.4.7.

---

## Demanda 9 — Animações novas do Kevin

**Status:** ✅ Aprovada — **executável em duas partes independentes**
**Objetivo:** integrar o motor de animação novo (`export_2`), com 3 modos novos,
a Mosca e cenários de fundo trocáveis.

### 9.0 Leia isto antes de começar

Esta demanda **se divide em duas partes que não dependem uma da outra**:

| Parte | O que é | Depende da Demanda 1? |
|---|---|---|
| **9A — Motor** | Trocar os arquivos, ligar os 3 modos novos, Mosca, botão de música | ❌ **Não.** Pode ser feita hoje |
| **9B — Cenários** | Campo `Aula.background` e troca automática por aula | ✅ Sim — o campo vive no modelo que a Demanda 1 reescreve |

> **Faça a 9A primeiro.** Ela entrega valor visível de imediato e não cria
> retrabalho. A 9B espera a fundação, senão o campo seria criado duas vezes.

**A boa notícia:** a API do motor novo é **retrocompatível**. `createKevinPuppet`,
`setMode` e `setAudioInput` mantêm a mesma assinatura. O adaptador
`static/js/kevin-puppet-integration.js` continua funcionando — inclusive o
`createTtsAudioInput`. **É substituição de arquivo, não reescrita.** As animações
que já existem continuam funcionando por construção.

### 9.1 O que chegou no `export_2`

| | Antes | Depois |
|---|---|---|
| Modos | 4 — `off`, `standby`, `thinking`, `speaking` | **7** — \+ `sleeping`, `musica`, `tchau` |
| Motor JS | 60 KB | 104 KB |
| SVG | 2,7 MB | 6,6 MB ⚠️ |
| Backgrounds | 1 (floresta) | **7** \+ vídeo de transição |
| Extras | — | **Mosca** · `setBackground()` |

**Os 3 modos novos:**

- **`sleeping`** — olhos fechados, cabeça pende, respiração no agachamento,
  letras "Z" subindo (CSS `.kevin-sleep-z`)
- **`musica`** — 4 fases: pega o ukulele, passa o braço atrás do tronco, acomoda,
  e entra em loop dedilhando com notas musicais subindo. Lipsync ativo
- **`tchau`** — gesto de disparo único: acena 3 vezes e **volta sozinho** para
  `off`

**A Mosca** — não é um modo. Roda **por cima de qualquer modo ativo**. Kevin
segue com os olhos e a cabeça; quando ela entra no alcance da boca, a língua
dispara para capturá-la. API: `startMosca()`, `dismissMosca()`, `isMoscaActive()`.

**Os 7 cenários** — `floresta`, `quarto`, `banheiro`, `escola-int`, `escola-ext`,
`hospital`, `hospital-int`. Troca com `setBackground(url)`, que anima uma
transição em vídeo e resolve a Promise ao terminar.

### 9.2 Comportamento decidido

#### Ociosidade — standby ⇄ mosca → dormindo

```
standby ──── a cada 40–90s ────▶ mosca (por cima do standby)
   │                               │
   │         captura ou dismiss ◀──┘
   │
   └──── ~5 min sem interação ────▶ sleeping
                                       │
              professor interage ──────┘  (corte seco, acorda na hora)
```

**Por que ~5 minutos:** durante a aula, silêncio é normal — o professor passa 10
minutos conduzindo um jogo sem falar com o Kevin. Dormir cedo demais significa o
assistente cochilando na frente de 20 crianças. Cinco minutos é longo o
suficiente para não pegar o professor no meio de uma atividade, e curto o
suficiente para a animação acontecer de verdade num intervalo.

**Por que 40–90s para a mosca:** frequente o bastante para dar vida a um telão
que fica ligado a aula inteira, rara o bastante para não virar ruído visual.

#### Interrupção — o professor fala e o Kevin está ocupado

| Estado | O que fazer |
|---|---|
| **Mosca ativa** | **Nada.** A mosca roda por cima de `thinking`/`speaking`. Kevin muda a postura e continua acompanhando com os olhos — é o comportamento padrão do motor |
| **`sleeping`** | Corte seco. `setMode("thinking")` direto. Acordar de susto é natural; o professor espera resposta, não coreografia |
| **`musica`** | Chamar `setMode("thinking")` e **deixar o motor animar a saída** (M4 → exit_m2 → exit_m1, devolvendo o ukulele). Leva alguns segundos, mas cortar no meio do movimento fica feio e não ganha tempo real |

> ⚠️ `setMode()` retorna imediatamente, mas ao sair da `musica` o efeito visual
> demora. Não assuma que o modo já trocou na tela quando a Promise resolve.

#### Música — em duas fases

**Fase 1 (agora):** botão manual no telão — "Kevin, canta!". O professor aciona
quando quiser. Não depende de nada.

**Fase 2 (após a Demanda 1):** o bloco `Songs Collection` do roteiro dispara
automaticamente, com o áudio vindo de `Atividade.arquivo_url`.

**Por que em duas fases:** `Songs Collection` aparece no Warm Up de **todas** as
12 aulas do TG de março — é rotina fixa da metodologia, e o gatilho natural é o
roteiro. Mas a animação de música é a mais elaborada que o animador entregou;
seria desperdício ela só existir depois da remodelagem inteira do banco.

> ⚠️ **Sobre o áudio:** o `Y5U1.mp3` em `documento_escola/` **não é uma música** —
> é a faixa de listening da prova (diálogos do Mr. Bloom). Serve para testar o
> lipsync, não como caso de uso real.
>
> ⚠️ **YouTube não funciona** para o lipsync: `createMediaElementSource` não
> alcança um iframe. O áudio precisa ser um arquivo em `<audio>`.

### 9.3 Onde cada arquivo vai morar

| Arquivo | Destino | Motivo |
|---|---|---|
| `kevin-puppet.js`, `.css` | ✅ Git | É código |
| `kevin-rigged.svg` | ✅ Git | Acoplado ao motor — o JS identifica as partes **pelos `id`** do SVG. Precisam versionar juntos |
| Backgrounds, vídeo de transição | ☁️ Storage externo (R2) | Conteúdo; crescem a cada entrega. `Aula.background` guarda a referência |
| `export_*.zip` | ❌ Nunca no Git | Já no `.gitignore` |

**Por que mídia fora do Git:** o Git guarda cada versão de binário integralmente,
para sempre — não faz delta como em texto. Três entregas do animador = ~60 MB
permanentes no histórico, mesmo deletando os arquivos depois.

### 9.4 Modelo de dados (parte 9B)

```
Aula
  └── background    choices: floresta | quarto | banheiro | escola-int
                             escola-ext | hospital | hospital-int
                    default: floresta
```

Cenário é **escolha pedagógica**, não decoração: casa com o vocabulário da aula.
"Daily routines" pede quarto/banheiro; "school objects" pede escola; "at the
doctor" pede hospital.

> ❓ **Pendente de validação com o cliente:** quem decide qual cenário para qual
> aula? São 7 cenários e ~100 aulas por Year. Provavelmente o coordenador
> escolhe ao cadastrar o TG, mas o mapeamento vocabulário → cenário é decisão
> pedagógica da Bebelingue.

### 9.5 Histórias de usuário

> **Como professor**, quero que o Kevin pareça vivo enquanto espero
> **por meio de** animações de ociosidade variadas, **para que** a tela projetada
> não pareça travada na frente da turma.

> **Como professor**, quero que o Kevin adormeça após muito tempo parado
> **por meio do** modo `sleeping`, **para que** eu perceba que ele está ocioso e
> a turma ache graça.

> **Como professor**, quero que o Kevin cante com o ukulele **por meio de** um
> botão no telão, **para que** o momento de música da aula tenha o personagem
> participando.

> **Como coordenador da Bebelingue**, quero definir o cenário de cada aula
> **por meio de** um campo no cadastro, **para que** o fundo combine com o
> vocabulário sendo ensinado.

### 9.6 Riscos

**R5 — Peso dos assets.** O SVG novo tem 6,6 MB (dobrou) e comprime mal — gzip
só chega a 5,1 MB. O Kevin **só aparece depois de baixar o arquivo inteiro**, e
ele é o elemento central da tela. Com um background, o primeiro carregamento
passa de ~8,6 MB.

**Decisão:** implementar com os assets como estão. O animador já foi alinhado
para que as próximas entregas venham mais leves (export do Illustrator com
precisão decimal reduzida e sem metadata de edição).

**Mitigações disponíveis:**
- `whitenoise` comprime automaticamente em produção
- Converter backgrounds para WebP: ~2 MB → ~300 KB cada
- Pré-carregar o background da próxima aula

> ⚠️ **Se rodar SVGO, use `cleanupIds: false`.** O motor identifica elementos
> pelos `id` (`Mão_Ukulele`, `Cabeça_`, `Prop_`). Minificar IDs quebra tudo.

### 9.7 Critérios de aceite

**Parte 9A — motor**

- [ ] Modos antigos (`standby`, `thinking`, `speaking`) continuam idênticos
- [ ] Lipsync do TTS continua funcionando (o adaptador atual não foi reescrito)
- [ ] `sleeping` entra após ~5 min sem interação, com as letras "Z"
- [ ] Mosca aparece a cada 40–90s durante o standby
- [ ] Digitar durante a mosca troca o modo **sem** interromper a mosca
- [ ] Acordar do `sleeping` é imediato
- [ ] Botão de música toca o ukulele com lipsync
- [ ] Sair da música devolve o ukulele antes de assumir o novo modo
- [ ] Nenhum erro de console ao alternar entre todos os 7 modos

**Parte 9B — cenários**

- [ ] `Aula.background` existe com os 7 cenários e default `floresta`
- [ ] O telão carrega o cenário da aula aberta
- [ ] Transição em vídeo roda ao trocar de cenário
- [ ] Backgrounds servidos do storage externo, não do Git

---

## Demanda 10 — Retrabalho da animação do Kevin (URGENTE)

> ## 🟡 PARCIALMENTE RESOLVIDA — enquadramento OK, esqueleto AINDA aparece
>
> **Parte 1 (resolvida, 23/07):** o Kevin ficava cortado pela barra de controles.
> Corrigido com faixa segura inferior no `.kevin-puppet-host` (`--controls-safe`).
> Kevin agora aparece inteiro. Validado em desktop e mobile.
>
> **Parte 2 (PENDENTE):** o cliente reportou (com screenshot no modo música) que o
> **esqueleto continua desenhado por cima do Kevin** — as linhas e círculos das
> juntas (ombros, cotovelos, joelhos, pulsos) ficam visíveis. Isto NÃO era efeito
> do corte; é um bug real do export_2. Ver 10.5 para a causa e a correção exata.
>
> Decisões do cliente: mosca/língua ficam como o animador entregou; animação de
> entrada da floresta fica com o animador (não feita aqui).

**Objetivo:** deixar a animação do Kevin no mínimo tão boa quanto era antes do
export_2, corrigindo os defeitos abaixo.

### 10.1 Defeitos observados (teste real, com screenshot)

| # | Defeito | Diagnóstico inicial |
|---|---|---|
| A | **Esqueleto exposto** — linhas tracejadas marcando corpo, braços e juntas | O motor tem `bonesGroup` que deveria ficar oculto (o README garante isso). Está sendo desenhado. Ver `initDefaultVisibility` e o CSS do puppet |
| B | **4 mãos** — o Kevin aparece com mãos a mais | Variantes de mão (`Mão_Ukulele`, `Mão_tchau`) não estão sendo escondidas quando não usadas |
| C | **Mosca aparece na abertura** — "o vilão" já está lá ao abrir a aula | A mosca deveria surgir só em ociosidade (40-90s). Está iniciando junto. Bug na condição de start |
| D | **Língua mal implementada / dispara toda hora** | Os frames da língua (`lingua_frame_*`) estão ruins; o intervalo de captura é curto demais. Precisa demorar muito mais entre disparos |
| E | **Não dá para ver a mosca direito** | Relacionado a C/D — a animação da mosca está confusa |
| F | **Música não faz nada** ao clicar | `setMode('musica')` provavelmente retorna `false` (sem permissão de áudio / sem gesture). Precisa funcionar mesmo sem faixa de áudio |
| G | **Sem animação de entrada** — a floresta não "abre" para revelar o Kevin | **Não existe no motor.** É feature nova, não regressão — ver 10.3 |

### 10.2 História de usuário

> **Como professor**, quero abrir a aula e ver o Kevin bem desenhado e parado,
> **sem** esqueleto à mostra, mãos extras ou mosca, **para que** eu não me
> envergonhe na frente da turma.

### 10.3 Abordagem sugerida

1. **Primeiro: fazer o motor novo parecer o antigo em standby** — esqueleto
   oculto (A), uma mão só por lado (B), sem mosca na abertura (C), sem ukulele
   ao abrir. Um Kevin parado e correto vale mais que um cheio de features quebradas.
2. **Ajustar a mosca (C, D, E):** só em ociosidade real, intervalo bem maior
   entre disparos de língua, frames revisados. Se não ficar bom rápido, **cortar
   a mosca** — ela é enfeite, não requisito.
3. **Corrigir a música (F):** garantir que `setMode('musica')` funcione; tratar o
   retorno `false` e destravar o áudio antes.
4. **Animação de entrada (G):** NOVA — a floresta/cenário "abre" (cortina, fade
   ou zoom) revelando o Kevin quando a aula inicia. Escopo próprio; não bloqueia
   o resto.
5. **Plano B explícito:** se após o retrabalho a animação ainda estiver ruim,
   **reverter para o motor anterior** (está no histórico do Git, commit anterior
   ao 9A). O cliente foi claro: o antigo é melhor que o atual quebrado.

### 10.4 Critérios de aceite

- [x] Ao abrir a aula: Kevin **inteiro** (não cortado pela barra) — feito
- [ ] 🔴 **Esqueleto (bones) nunca visível em nenhum modo** — PENDENTE, ver 10.5
- [x] Botão de música toca a animação do ukulele (visível após o fix de enquadramento)
- [ ] Mosca/língua: manter como o animador entregou (decisão do cliente)
- [ ] Animação de entrada: responsabilidade do animador (não aqui)

### 10.5 🔴 PENDENTE — esconder o esqueleto (bones)

**Sintoma:** o cliente enviou screenshot (modo música) com as linhas e círculos
das juntas — ombros, cotovelos, joelhos, pulsos, pelve — desenhados por cima do
Kevin.

**Causa raiz (investigada):** o motor (`kevin-puppet.js`, `initDefaultVisibility`,
~linha 1389) esconde **apenas `Pulso_bone1`**. Mas o SVG tem **22 elementos de
bone** (`Ombro_bone`, `Cotovelo_core_bone`, `Joelho`, `Biceps_bone`,
`Right_pelvis_Bone`…), agrupados sob 5 grupos-pai:
`Bones_Body`, `Bones_Left_Arm`, `Bones_Right_Arm`, `Bones_Right_leg`,
`Bones_Right_leg1`. O motor não esconde esses grupos. O README do export_2
prometia "esqueleto sempre oculto" — o export **não cumpre**.

**Fato que torna a correção segura:** os bones são `<circle>`/`<line>` com a
**classe `st36`**, dentro dos grupos `Bones_*`. São puramente decorativos —
separados do mesh do corpo. Escondê-los **não afeta** o desenho do Kevin.

**Correção recomendada (CSS — 1 regra, não toca o motor):**

```css
/* Esconde o esqueleto de referência que o export_2 deixou visível.
   Os bones são class="st36" dentro dos grupos Bones_*. */
#kevin-rig-mount [id^="Bones_"],
#kevin-rig-mount .st36 {
  display: none !important;
}
```

Colocar em `static/css/style.css` (junto do bloco do telão) ou em
`kevin-puppet.css`. Preferir CSS a mexer no motor, para não quebrar na próxima
entrega do animador.

> ⚠️ **Validar que `st36` é só bone.** Antes de aplicar, confirmar no SVG que a
> classe `st36` não é usada por nenhuma parte visível do corpo (a inspeção
> inicial mostrou só circle/line de junta). Se houver risco, usar apenas o
> seletor `[id^="Bones_"]`, que é 100% seguro (são os grupos-pai do esqueleto).

**Alternativa (JS):** ampliar `initDefaultVisibility` para esconder os grupos
`Bones_*`. Mais invasivo; some se o animador reexportar. CSS é preferível.

**Pedir ao animador (paralelo):** que o próximo export **não inclua os bones**
como elementos renderizáveis (ou os marque `display:none` na origem). Isso
elimina o problema na fonte.

**Critério de aceite:** em nenhum modo (standby, música, dormindo, pensando)
aparece qualquer linha/círculo de junta sobre o Kevin.

---

## Demanda 11 — Ajustes do telão (aula)

**Status:** ✅ Aprovada
**Objetivo:** corrigir comportamentos e visual dos controles da tela da aula.

### 11.1 Botão de música condicional

Hoje o botão de música aparece em toda aula. **Deve aparecer só quando a aula
tem música** (um bloco/atividade de música no roteiro). Sem música na aula, sem
botão.

> Implementação: a view já tem os blocos da aula; expor ao template se existe
> atividade de tipo música/rotina de canção, e renderizar o botão condicionalmente.

### 11.2 Botão de abrir chat — visual

O botão de abrir o chat (FAB) **está feio**. Rever o visual para combinar com o
resto do telão.

### 11.3 Concluir aula → popup de dados + sair

Hoje "Concluir" **reinicia a aula** (bug) e não coleta dados. O correto:

1. Clicar em **Concluir** abre um **popup/modal** pedindo os dados da aula:
   - **Quantos alunos foram** (presença)
   - Outras informações necessárias para analisar o desempenho do professor
     (a definir — ligado à Demanda 4 / métricas)
2. Após preencher e confirmar, marca a aula como concluída **e leva o professor
   para fora — de volta à tela de aulas da turma** (não fica na aula).

> Isto conecta com D22 (concluir = 1 clique, presença opcional): revisar. O
> cliente agora quer **coletar presença na conclusão** via popup, não deixar
> totalmente opcional. Presença vira parte do fluxo de conclusão.

### 11.4 Histórias de usuário

> **Como professor**, quero que o botão de música só apareça quando a aula tem
> música, **para que** a interface não ofereça o que não faz sentido.

> **Como professor**, quero que ao concluir a aula o sistema me pergunte quantos
> alunos vieram e me leve de volta à lista de aulas, **para que** o registro de
> desempenho fique completo e eu siga para a próxima.

### 11.5 Critérios de aceite

- [ ] Botão de música só aparece em aulas com música
- [ ] FAB do chat com visual revisado
- [ ] Concluir abre popup de presença + dados; não reinicia a aula
- [ ] Após concluir, redireciona para a lista de aulas da turma

---

## Demanda 12 — Background por aula não está funcionando

**Status:** ✅ Aprovada
**Objetivo:** fazer o cenário de fundo mudar de fato conforme a aula (Demanda 9B).

### 12.1 O problema

Testado: a primeira aula, a aula em andamento e a de St. Patrick's Day
**mostraram todas o mesmo fundo**. Ao entrar numa aula "fora da escola", o
background não mudou.

O campo `Aula.background` existe e o template passa `window.KEVIN_BACKGROUND`,
mas o motor **não está consumindo** esse valor — provavelmente ainda usa o
`backgroundUrl` fixo do `KEVIN_RIG_CONFIG`, e os assets de cenário nem foram
ligados (estão fora do Git, destino R2).

### 12.2 Solução

- A integração deve ler `window.KEVIN_BACKGROUND` e chamar `setBackground()` com
  a URL do cenário correspondente ao carregar a aula.
- Mapear a chave (`quarto`, `escola-ext`…) para a URL do asset.
- Enquanto os assets não estão no R2, servir localmente de `assets/backgrounds/`.

> Esta é a parte 9B da Demanda 9, que ficou pendente. Ver Demanda 9, seção 9.4.

### 12.3 Critérios de aceite

- [ ] Aulas com `background` diferente mostram fundos diferentes
- [ ] Trocar de aula troca o cenário
- [ ] (Quando houver R2) assets servidos do storage externo

---

## Demanda 13 — Seed só com currículo da Bebelingue

**Status:** ✅ Aprovada
**Objetivo:** o seed de demonstração não deve ter aulas criadas por escolas.

### 13.1 O problema

O `seed_demo` cria uma atividade **local de escola** ("Quiz do Bernoulli") para
demonstrar o isolamento. O cliente pediu para **remover** isso: o seed deve ter
**apenas conteúdo oficial da Bebelingue**. Currículo e catálogo são da
Bebelingue; escola não cria aula.

### 13.2 Solução

- Remover a atividade local "Quiz do Bernoulli" do `seed_demo`.
- Todo o catálogo do seed fica com `escola=None` (oficial).
- Ajustar o roteiro de apresentação (`ROTEIRO_APRESENTACAO.md`) que mencionava o
  Quiz do Bernoulli — o passo de "atividade local" sai ou vira menção verbal.

> **Nota:** a *capacidade* de o professor criar atividade local continua no
> sistema (Decisão D6) — o que muda é só o dado de demonstração, que não deve
> exibir isso.

### 13.3 Critérios de aceite

- [ ] `seed_demo` não cria nenhuma atividade com `escola` preenchida
- [ ] Roteiro de apresentação atualizado

---

## Demanda 14 — Suíte de testes automatizados

**Status:** ✅ Implementada
**Objetivo:** cobrir as funcionalidades das demandas com testes que rodam sem
depender de navegador nem de chave de IA.

### 14.1 O que existe

Testes com `django.test.TestCase` (sem dependência nova — roda com `manage.py
test`). **30 testes**, distribuídos:

| Arquivo | Cobre |
|---|---|
| `apps/curriculo/tests.py` | Código da aula (Y5-MAR-W1C1), catálogo + isolamento, contexto do Kevin expandindo atividades, kickoff, `tem_musica`, blocos, frequência 3x/4x, execução |
| `apps/accounts/tests.py` | Os 4 papéis, `escola`→`diretor`, redirect por papel, coordenador no admin sem loop, professor barrado |
| `apps/escolas/tests.py` | Busca no catálogo com isolamento, conclusão com presença + redirect para a lista, telão carrega com background |

### 14.2 Como rodar

```bash
# tudo
docker compose exec web python manage.py test

# um app
docker compose exec web python manage.py test apps.curriculo

# um teste específico
docker compose exec web python manage.py test apps.escolas.tests.ConclusaoAulaTest
```

### 14.3 O que NÃO cobre (e por quê)

- **Animação do Kevin** — é visual, roda no browser. Validada manualmente com
  Playwright (screenshots), não em teste unitário.
- **Chamadas reais de IA/TTS/STT** — dependem de chave paga. O fluxo de chat é
  testado até o ponto de montar o contexto.

### 14.4 Critérios de aceite

- [x] `manage.py test` roda verde, sem dependência externa
- [x] Cobre modelo, permissões, isolamento, frequência, busca, conclusão
- [x] Documentado como rodar

---

## Demanda 15 — Série e TG como entidades (remodelagem do vínculo escola↔currículo)

**Status:** ✅ Implementada (30/07/2026) — entidades `TG` e `Serie`, migração do
Y5, grade da coordenação por TG, admin, seeds. Campos depreciados
(`frequencia_minima`, `aulas_por_semana`) removidos; form de turma passa a pedir
a Série. Confirmado com o cliente: escola tem N séries, cada série tem 1 TG.
**Origem:** reunião 30/07/2026. Decisões D31, D32, D36.
**Objetivo:** modelar como a escola escolhe qual cronograma cada segmento segue,
substituindo o vínculo frágil de hoje (`Turma.year` + `Turma.aulas_por_semana`).

### 15.1 O problema, em concreto

Hoje a `Aula` é global por `year` + `frequencia_minima`, e a `Turma` puxa as
aulas filtrando por esses dois campos. A reunião mostrou que a realidade é outra:

- A escola organiza os alunos em **segmentos com nome próprio** — a Mila disse
  que cada escola batiza do seu jeito ("não é sempre 'Fundamental'"). Uma escola
  usa 3x no Infantil, 4x no Fundamental, 5x nos Adolescentes.
- **3x, 4x e 5x são cronogramas diferentes** (não um derivado do outro — D29).
- Quem monta o cronograma é a **Bebelingue** (currículo global, D1); a escola só
  **escolhe qual usar** para cada segmento.

### 15.2 Modelo alvo

```
Bebelingue                         Escola (cliente)
──────────                         ────────────────
TG  (global, nomeado)  ◄────────── Serie  (nome livre)  ──1─N── Turma
  "TG 3x — Year 5"                   "Fundamental"
  frequencia: 3                       year: 5
  1─N Aula                            tg: → TG 3x Year 5
```

- **`TG`** (nova entidade, da Bebelingue):
  - `nome` — ex: "TG 3x — Year 5". É o que o coordenador lê ao escolher.
  - `year` — a que Year se aplica.
  - `frequencia` — 3, 4 ou 5. **Sai de `Aula.frequencia_minima`** (D31).
  - `1─N Aula` — as aulas passam a apontar para um `TG`, não para `year` solto.
- **`Serie`** (nova entidade, da escola):
  - `escola` (FK), `nome` (livre, ex: "Fundamental"), `year`.
  - `tg` (FK para TG) — qual cronograma esta série segue. **É o coordenador
    (Mila) quem preenche**, numa aba de escola → série → escolher TG.
- **`Turma`** passa a ter `serie` (FK). Herda o TG pela série. `Turma.year` e
  `Turma.aulas_por_semana` **saem** (vêm da série/TG agora).

### 15.3 Fluxo de uso (o que a reunião descreveu)

1. **Diretor** cadastra a escola no plano Premium e cria uma **Série** ("Fundamental").
2. **Coordenador (Mila)** monta o **TG padrão** de 3x para o Year 5 (na grade da
   Demanda 7, agora vinculada a um TG).
3. **Coordenador** entra em *Escolas → Bernoulli → Fundamental* e **escolhe o TG**
   que essa série usa.
4. A **turma 5B** (da série Fundamental) passa a seguir aquele TG.

### 15.4 Migração

- Criar `TG` e `Serie`. Migrar os dados atuais: as aulas de Y5 viram um `TG 3x
  Year 5`; a turma 5A/5B ganham uma série apontando para ele.
- `Aula.frequencia_minima` → derivada do `TG.frequencia` (remover o campo depois).
- `Turma.aulas_do_curriculo()` passa a ser `self.serie.tg.aulas.all()`.
- Atualizar a grade da coordenação (Demanda 7) para editar aulas **de um TG**.

### 15.5 Escopo do MVP (D36)

Modelar tudo, mas **popular só o Year 5**: um TG 3x Year 5, uma série, uma turma.
Não travar em Infantil/Fundamental/Adolescente — a estrutura suporta, os dados
vêm depois.

### 15.6 Critérios de aceite

- [ ] Existem entidades `TG` (Bebelingue) e `Serie` (escola)
- [ ] Coordenador cria um TG nomeado e monta as aulas dele
- [ ] Coordenador vincula uma série de uma escola a um TG
- [ ] Turma segue o TG da sua série; `aulas_do_curriculo` reflete isso
- [ ] Migração converte os dados de Y5 atuais sem perda
- [ ] `Aula.frequencia_minima` removido; frequência vem do TG

---

## Demanda 16 — Relatório orientado ao professor

**Status:** ✅ Implementada (30/07/2026) — em `/coordenacao/relatorio/` (todas as
escolas) e `/gestao/relatorios/professores/` (a do diretor). Filtro mês atual /
mês passado / ano; posição acumulada no TG. O "previsto" (Early Plan) fica para
quando o cliente enviar o modelo.
**Origem:** reunião 30/07/2026. Decisão D33. Substitui o foco da Demanda 4.
**Objetivo:** inverter o relatório — a métrica principal é do **professor**, não
da turma, com filtro temporal.

### 16.1 O problema

O relatório atual (`/gestao/relatorios/`) é centrado na turma. A Mila foi
explícita: **"a métrica que importa é a do professor"**. A turma aparece, mas
aninhada sob o professor.

### 16.2 Modelo alvo da tela

```
Professor João Santos                          [ mês atual ▼ ]
├─ Turma 5B — Fundamental
│    posição no plano: Unit 2, Semana 3  ·  previsto (Early Plan): Unit 3
│    ▓▓▓▓▓░░░░░  52% do TG
└─ (outras turmas do professor…)
```

- **Agrupa por professor**; cada turma dele é uma linha com **onde está no TG**
  vs. **onde deveria estar** (o previsto vem do Early Plan).
- **Filtro temporal** (D33): **mês atual / mês passado / ano**. O coordenador
  quer ver a posição hoje, no mês anterior, ou o acumulado do ano.

### 16.3 De onde vem o "previsto"

O **Early Plan** (o que chamávamos Yearly Plan Review) define os marcos de
conclusão de unidade. Ainda **não recebemos o modelo** — enquanto não vier, o
previsto pode ser um campo manual por turma, ou ficar em branco.

### 16.4 Critérios de aceite

- [ ] Relatório agrupa por professor, turma aninhada
- [ ] Cada turma mostra posição no TG (unit/semana) vs. previsto
- [ ] Filtro mês atual / mês passado / ano funciona
- [ ] Quem vê: coordenador Bebelingue (todas as escolas) e diretor (a sua)

> **Depende da Demanda 15** (a posição no TG precisa do vínculo série→TG) e do
> **Early Plan** (para o "previsto"). Sem o Early Plan, entrega a posição real e
> deixa o previsto manual/vazio.

---

## Demanda 17 — Posição da June Unit

**Status:** ✅ Resolvida por decisão (D34) — **nada a implementar**.

A reunião cogitou June entre U4 e U5, mas a decisão final (D34, 30/07) é
**manter June no fim do ano**. O modelo já faz isso (`ORDEM_UNITS['JU'] = 9`).
As aulas de June são tarefas, não aula de sala — ordená-las no fim é o mais
simples e não quebra a ordenação de `ordem_unit`.

---

## Demanda 18 — Subir para produção (Render + Neon)

**Status:** 🔵 Código pronto — falta executar o passo a passo (é trabalho de
infra: criar contas, colar credenciais). O código não muda; o que segue é o
roteiro do que **você** faz nos painéis.
**Objetivo:** colocar o Kevin no ar para a Mila (coordenadora) popular os dados.

### 18.1 A arquitetura da subida

```
  GitHub (repo kevin, branch main)
        │  deploy automático
        ▼
  Render (web service, Docker)  ──DATABASE_URL──►  Neon (Postgres serverless)
        │
        └─ arquivos estáticos: WhiteNoise (já configurado)
           mídia (áudios/backgrounds): Cloudflare R2 (passo opcional, adiante)
```

- **Render** roda o container (o `Dockerfile` + `render.yaml` já prontos).
- **Neon** é o banco (Postgres gerenciado, plano free que não expira).
- **Chat em modo síncrono** nesta primeira subida — sem Redis/Celery ainda.

### 18.2 O que já está pronto no código (não precisa mexer)

- `Dockerfile` com `collectstatic` e `gunicorn`
- `render.yaml` declarando o web service e as env vars
- `settings.py` lê `DATABASE_URL` (com SSL, que o Neon exige) e liga o
  hardening (HTTPS, HSTS, cookies) sozinho com `DEBUG=False`
- WhiteNoise servindo os estáticos

### 18.3 PASSO A PASSO

> Ordem pensada para falhar cedo e barato. Faça na sequência.

**Passo 1 — Criar o banco no Neon**

1. Entre em **https://neon.tech** e crie conta (pode ser com o GitHub).
2. **Create project** → nome `kevin` (ou o que preferir). Região: escolha a
   mais próxima (ex: AWS US East).
3. Ao criar, o Neon mostra a **Connection String**. Copie a versão
   **"Pooled connection"** (recomendada para serverless). Ela é assim:
   ```
   postgres://<user>:<senha>@ep-xxxx-pooler.<região>.aws.neon.tech/<db>?sslmode=require
   ```
4. **Guarde essa string** — é o `DATABASE_URL` que você cola no Render no
   Passo 3. Confira que ela termina com `?sslmode=require`.

> O Neon já cria um banco padrão (`neondb`). Pode usar esse — não precisa
> criar um chamado `bebelingue`.

**Passo 2 — Conectar o Render ao repositório**

1. Entre em **https://render.com** e crie conta com o **GitHub**.
2. Autorize o Render a ver o repositório `PauloHenriqueL/kevin`.
3. **New +** → **Blueprint**. Selecione o repo `kevin` e a branch `main`.
4. O Render lê o `render.yaml` e propõe criar o serviço `kevin`. **Não crie
   ainda** se ele pedir as env vars marcadas `sync: false` — preencha-as agora
   (Passo 3) ou logo após criar, em Environment.

**Passo 3 — Preencher as variáveis de ambiente no Render**

No painel do serviço → **Environment**, preencha as que estão `sync: false`:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | a Connection String do Neon (Passo 1.3) |
| `ALLOWED_HOSTS` | o domínio do Render, ex: `kevin.onrender.com` |
| `CSRF_TRUSTED_ORIGINS` | `https://kevin.onrender.com` (com https://) |
| `ANTHROPIC_API_KEY` | opcional — só se quiser IA real já |
| `OPENAI_API_KEY` | opcional |
| `ELEVENLABS_API_KEY` | opcional |

As que **não** precisa preencher (o Render cuida):
- `DEBUG=False` (já no yaml)
- `SECRET_KEY` (o Render gera sozinho)

> ⚠️ O domínio só se define quando o serviço é criado. Se `ALLOWED_HOSTS` ficar
> com o nome errado, o site dá **Bad Request (400)**. Depois de criado, veja o
> domínio real no topo do painel e ajuste as duas vars (`ALLOWED_HOSTS` e
> `CSRF_TRUSTED_ORIGINS`), depois **Manual Deploy → Deploy latest commit**.

**Passo 4 — Primeiro deploy e migração**

1. **Create** / **Apply** o blueprint. O Render faz o build do Docker
   (~3-5 min na primeira vez).
2. O `preDeployCommand` do `render.yaml` roda `migrate` sozinho — o banco do
   Neon recebe as tabelas.
3. Quando o log mostrar `gunicorn ... Listening at 0.0.0.0`, o site está no ar.
4. Abra `https://<seu-domínio>.onrender.com/login/`. Se o CSS e o Kevin
   aparecem, **o deploy funcionou** (é a falha nº 1 de quem sobe Django — aqui
   já está resolvida pelo WhiteNoise).

**Passo 5 — Popular o banco (dados iniciais)**

O banco sobe vazio. Para a Mila entrar, precisa ao menos dos usuários e de um
TG. Use o **Shell** do Render (aba **Shell** do serviço) e rode:

```bash
# cria admin, coordenador (coord/coord123), escola, série, TG e as aulas de demo
python manage.py seed_demo
# popula o catálogo com o Games Bank do TG
python manage.py importar_catalogo_tg "documento_escola/Y5 3x Part 1 .pdf" --sobrescrever
```

> Se preferir começar do zero (sem dados de demo), rode só
> `python manage.py createsuperuser` e cadastre tudo pelo `/admin/`.

**Passo 6 — Entregar para a Mila**

- Mande a URL `https://<domínio>.onrender.com/` e o login dela
  (`coord` / `coord123`, se usou o seed — **troque a senha** no `/admin/`).
- Ela usa `/coordenacao/` para montar o TG e o catálogo.

### 18.4 Passos opcionais (depois, quando precisar)

**Cloudflare R2 — mídia (áudios e backgrounds)**

Hoje os áudios de demo estão em `static/audio/` (vão no WhiteNoise). Quando
houver muita mídia (backgrounds do animador), migre para o R2:
1. Cloudflare → **R2** → criar bucket `kevin-media`.
2. Subir os arquivos pela interface, copiar as URLs públicas.
3. Gravar essas URLs no `arquivo_url` da atividade / `Aula.background`.
   (Preferir R2 a S3: 10 GB grátis e sem cobrança de egress.)

**Redis + Celery — chat assíncrono**

Só quando o volume justificar (dois serviços a mais). Enquanto isso, o chat
funciona em modo síncrono.

**Plano pago**

O free do Render **hiberna após 15 min** (leva ~30s para acordar) — bom para
teste, ruim para demo ao vivo. Para uso real, subir o web para o plano
**Starter** (~$7/mês). O Neon free costuma bastar por bastante tempo.

### 18.5 Critérios de aceite

- [ ] Banco Neon criado, `DATABASE_URL` em mãos (com `?sslmode=require`)
- [ ] Serviço no Render criado a partir do `render.yaml`
- [ ] Env vars preenchidas (DATABASE_URL, ALLOWED_HOSTS, CSRF_TRUSTED_ORIGINS)
- [ ] Deploy verde; `/login/` abre com CSS e o Kevin
- [ ] Banco populado (seed ou superuser)
- [ ] Mila tem a URL e o login

### 18.6 Se der errado — os 3 erros mais comuns

| Sintoma | Causa | Correção |
|---|---|---|
| **Bad Request (400)** | `ALLOWED_HOSTS` sem o domínio real | Ajustar a var e redeploy |
| **CSRF verification failed** ao logar | Falta `CSRF_TRUSTED_ORIGINS` com `https://` | Ajustar a var |
| **connection refused / SSL** no banco | `DATABASE_URL` sem `?sslmode=require` | Usar a Connection String completa do Neon |

---

## Demanda 19 — Assets do Kevin: bucket agora, cadastro depois

**Status:** 🟡 Etapa 1 em execução; etapa 2 registrada, não iniciada.

Os 29 MB de mídia do Kevin (cenários, vídeos, áudios, quadro-negro, imagens de
vocabulário) estão no `.gitignore` — não vão para o GitHub, logo não entram na
imagem do Render. Em produção o Kevin abre sem cenário, sem trilha e sem
animação de entrada.

**O problema de fundo** não é só "subir arquivo". Hoje, adicionar um cenário
novo exige **três** mudanças de código e um deploy: copiar o arquivo, registrar
a chave em `BACKGROUND_CHOICES` (`apps/curriculo/models.py`) e adicionar a linha
em `KEVIN_BACKGROUNDS` (`templates/professor/aula_detail.html`). Cenário é
**conteúdo**, não código — não deveria custar um deploy.

**A decisão (D41):** separar os assets por acoplamento ao motor, não tratá-los
como um bloco só.

| Grupo | Muda quando | Onde vive |
|---|---|---|
| Backgrounds, imagens de vocabulário | a cada aula nova — sempre | Banco + upload no admin (etapa 2) |
| Vídeos de entrada/transição, áudios do motor, quadro-negro | quando o animador reescreve o motor — raro | Configuração no template (etapa 1) |

O critério: o `celebrate.mp3` só existe porque o motor tem um modo `celebrate`.
Se o Vitor mudar o motor, os dois mudam juntos — mesma lógica que já manda
versionar o `kevin-rigged.svg` junto do `kevin-puppet.js`. Um cenário de padaria
não tem relação nenhuma com o motor.

### Etapa 1 — bucket + configuração (destrava produção)

1. Criar credenciais de storage no Neon (`storage:read` + `storage:write`) e
   pôr as 4 vars no `.env`: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
   `AWS_ENDPOINT_URL_S3`, `AWS_REGION`
2. Subir os 28 arquivos preservando a estrutura de pastas
3. Descobrir o formato da URL pública (a documentação do Neon não diz) e
   validar com `curl` anônimo
4. Ligar as URLs no `KEVIN_RIG_CONFIG` — o motor aceita override de tudo
   (`backgroundUrl`, `entradaVideoUrl`, `transitionVideoUrl`,
   `backsoundMusicUrl`, `celebrateAudioUrl`, `snoreAudioUrl`,
   `teachingBoardUrl`, `vocabularyItems`), então **nenhuma linha do
   `kevin-puppet.js` muda**

### Etapa 2 — cadastro pelo admin (mata o deploy por conteúdo)

1. `django-storages` + `boto3`, com o bucket como storage de mídia
2. Modelo `Cenario` (nome, arquivo, descrição) com upload no admin
3. `Aula.background` deixa de ser `CharField` com `BACKGROUND_CHOICES` e vira
   FK para `Cenario` — **migração de dados**, não só de schema
4. `KEVIN_BACKGROUNDS` passa a sair do banco
5. Mesmo tratamento para as imagens de vocabulário
6. Remover o passo "registrar a chave em `BACKGROUND_CHOICES`" do ritual de
   instalação de export no `CLAUDE.md`

**Por que nesta ordem:** a etapa 2 atrasaria produção em dias e mexe em dados
(`CharField` → FK não é reversível de graça). A etapa 1 não piora nada: hoje
cenário novo já exige deploy.

---

## Demanda 20 — Kevin Playground

**Status:** 🟡 Em implementação. Pedido do Arthur (20/10/2026).

Uma aba **Playground** na área do professor: sessão com o Kevin **sem aula
cadastrada**. O Kevin abre com uma fala fixa perguntando o tema do dia; a
primeira resposta do Teacher vira o contexto da sessão. A partir daí ele conduz
com a mesma personalidade e metodologia, usando os recursos que já existem
(Pay Attention, celebrate, música, jogos do catálogo, quadro, cenários) e dois
novos: **Everybody Whisper** e **No Portuguese Allowed**.

**Não muda:** a aula estruturada (`aula_detail`). No modo aula a única
ferramenta oferecida à IA continua sendo `celebrar_acerto`. Sessão de
Playground não gera `AulaTurma` nem mexe em progresso.

### Peças

| Camada | O que entra |
|---|---|
| Modelo | `Conversa.modo/turma/contexto/estado`; `Mensagem.tipo='evento'` e `Mensagem.acoes`; 4 campos `playground_*` no `TG` |
| Prompt | `apps/chat/prompts/playground_*.txt` (default) + override por TG; montagem em `_montar_contexto_playground()` |
| IA | Registro de ferramentas em `apps/chat/ferramentas.py`; laço de tool-calling nos dois providers, devolvendo `(texto, acoes)` |
| Professor | `/professor/playground/` (lista de turmas) → sessão no formato do telão |
| Coordenação | "Editar Kevin (Playground)" por TG, ao lado do "Editar prompt do Kevin" |
| TTS | `estilo='sussurro'` → ElevenLabs `eleven_v3` com a tag `[whispers]`, só na síntese |

### Ferramentas do Playground

`mostrar_no_quadro`, `trocar_cenario`, `tocar_musica`, `iniciar_jogo`,
`encerrar_jogo`, `pay_attention`, `everybody_whisper`, `no_portuguese_allowed`,
além de `celebrar_acerto` (que vale nos dois modos). Nenhuma delas toca fala
gravada do motor: `pay_attention` é o gesto, e a frase sai pela ElevenLabs (D54). Música e jogo são
resolvidos **no catálogo** (`Atividade`) — o Kevin nunca inventa regra de jogo
(regra 8) nem vê atividade local de outra escola (D6). A descrição técnica de
cada ferramenta diz **o que** ela faz; o **quando** usar é pedagogia e fica no
prompt, que a coordenação edita.

### Critérios de aceite

- [ ] Aba Playground só para o professor, listando as turmas dele
- [ ] Toda sessão começa com a mesma fala de abertura, sem chamada à IA
- [ ] A primeira resposta do Teacher fica fixada e o Kevin se mantém no tema
- [ ] Música pedida pelo nome toca a faixa do catálogo com o Kevin no ukulele; ao terminar, ele retoma o tema
- [ ] Jogo pedido pelo nome é conduzido pelas regras do catálogo
- [ ] Atenção pelo botão e por decisão do Kevin, sempre com a voz da ElevenLabs
- [ ] Nenhuma fala gravada (MP3 do motor) no Playground — uma voz só
- [ ] Whisper e Só inglês: overlay legível do fundo da sala, ligando/desligando pelo Kevin ou pelo botão; voz sussurrada no Whisper
- [ ] Palavra nova aparece no quadro; cenário muda quando combina com o tema
- [ ] Encerrar: o Kevin se despede e volta para a lista; nenhum progresso de TG muda
- [ ] Editor do Playground por TG com 4 campos, valendo na próxima sessão
- [ ] Aula estruturada exatamente como antes (suíte passando, sem ferramenta nova no modo aula)

### Fora da v1

Extração estruturada do contexto (tema/vocabulário/gramática em campos) e
histórico de temas por turma; pose "shh" e efeitos sonoros do animador;
imagens de quadro além das 14 de vocabulário (depende da Demanda 19, etapa 2);
voz em tempo real (Nível B, D45); `cache_control` explícito no Anthropic
(produção usa OpenAI, cujo cache de prefixo é automático — o contexto já é
montado do estável para o volátil).

### Riscos

- **Transcrição com muitas crianças falando** é ruidosa. O prompt manda
  comemorar a participação em vez de corrigir pela transcrição.
- **VAD x cochicho:** durante o Whisper o modo ao vivo pode não detectar a fala
  baixa das crianças. Avisar no treinamento; o botão Falar continua valendo.
- **Catálogo de músicas sem `arquivo_url`** em produção: o Kevin diz que não
  tem a música. A experiência depende de a coordenação cadastrar as faixas.
- **Prompt editado sem os nomes das ferramentas:** o contrato técnico não
  quebra, mas o Kevin deixa de saber quando usar o recurso. O editor avisa.

---

## Épico A — Kevin no lugar do professor de inglês

**Status:** ✅ Implementado em 11/11/2026 (5 commits, um por etapa; 134 testes
passando; validado no browser). **Deploy travado** até o Plano apontar para o
ElevenLabs com chave válida (ver Demanda 23). Os textos de prompt são
provisórios até o Lucas validar. Resumo técnico no `CLAUDE.md`. Fonte: reunião de
validação Paulo Henrique Lima × Lucas Albertoni (notas do Gemini) + pedido do
Paulo no mesmo dia.

### A.1 A decisão que puxa todas as outras

Até aqui o Kevin foi desenhado como **assistente do professor de inglês**: o
professor conduz, fala com o Kevin e abre momentos para a turma (D11, regra 15
do `CLAUDE.md`). A reunião mudou o cenário: **o professor de inglês sai da sala
e o Kevin assume o papel dele.** Quem fica é o **professor regente**, que **não
fala inglês** (D55).

Daí vêm as demandas do épico:

- com o regente, o Kevin fala **português** (Demanda 21);
- com a turma, ensina inglês por uma **sequência didática**, sem despejar inglês direto (Demanda 22);
- o Kevin precisa **ouvir** a turma antes de avançar, e fala gravada disparada sem escuta não serve mais (Demanda 23);
- o regente precisa de um jeito simples de pedir reforço sem falar inglês (Demanda 24);
- a aula normal ganha os recursos que já existem no Playground (Demanda 25).

### A.2 Verificado em produção (10/11/2026, logado como `maria`)

| O que | Resultado | Demanda |
|---|---|---|
| Professor pergunta em português: "Kevin, o que vamos fazer agora com a turma?" | Kevin responde em **inglês**: *"Hello, Teacher! Let's start with a quick Hello song. Can you play it, please?"* | 21 |
| Abertura da aula `Y5-WUW1C1` | Tocam **5 falas gravadas em sequência**, sem esperar a turma: `hi-kids` → `todos-dizem-hi-kevin` → `como-estao-se-sentindo` → `agora-em-inglês` → `how-are-you-feeling` | 22, 23 |
| Voz sintetizada (respostas) | OpenAI TTS, voz **`nova` (feminina)**. O ElevenLabs com a voz do Kevin (`ULGe8LE8nicX7u7kcwBn`) responde **401**: o campo de chave do Plano guarda a chave usada pelo OpenAI | 23 |
| Botões do telão | Aula: **3** (Falar, Conversa ao vivo, Atenção). Playground: **6** (os mesmos + Whisper, Só inglês, Música). Rótulos quase ilegíveis sobre o cenário | 25 |
| Prompts por TG | Nenhum dos 3 TGs tem bloco customizado: roda o padrão de `apps/chat/prompts/` | 21, 22 |
| Roteiro da aula `Y5-WUW1C1` | **Vazio** (sem título e sem blocos). O Kevin improvisa ("Hello song") | — conteúdo |

### A.3 Conferência das notas da reunião

| Ponto | Situação |
|---|---|
| "metodologia Tefelhar" | Erro de transcrição de **TEFL** |
| "áudios produzidos por Torch" | Provável erro de transcrição; não muda o escopo |
| Mensagem do Paulo: "o Kevin não deve falar em inglês" / "para conversar com o professor ele deve falar em inglês" | As duas frases se contradizem e a segunda contradiz a reunião. **Confirmado pelo Paulo (11/11/2026): vale a reunião**, ou seja, português com o professor e inglês com a turma (D56) |
| Botão de repetição ativo por 2 minutos | Consta só nas notas; mantido (D59) |
| Aula normal igual ao Playground | Vem do pedido do Paulo, **não** dos próximos passos combinados com o Lucas |

### A.4 Backlog do épico

| # | Demanda | Prioridade | Esforço | Depende de |
|---|---|---|---|---|
| 21 | Kevin fala português com o professor | Must | P | texto validado pelo Lucas |
| 22 | Sequência didática TEFL com repetição tripla | Must | P | 21 (mesmo texto) |
| 23 | Kevin responsivo: fim das falas gravadas | Must | M | ⛔ chave válida do ElevenLabs |
| 24 | Botão Repetir | Must | M | 22 (registro da palavra ensinada) |
| 25 | Aula estruturada com os recursos do Playground | Should | G | 23 |

Esforço é estimativa de engenharia, sem validação: **P** até 1 dia, **M** 2 a 3
dias, **G** uma semana ou mais.

### A.5 Plano de entrega

Combinado na reunião: mudanças pequenas, cada uma testada pelo Lucas antes da
próxima.

| Entrega | Conteúdo | Checkpoint |
|---|---|---|
| 0 | Prompts atuais enviados ao Lucas | Lucas devolve correções + 2 ou 3 diálogos-modelo escritos por ele |
| 1 | Demandas 21 + 22 (só texto de prompt) | Lucas testa no Playground |
| 2 | Chave do ElevenLabs + Demanda 23 | Lucas testa abertura e Atenção sem gravação |
| 3 | Demanda 24 no Playground (onde o quadro já existe) | Lucas testa o Repetir |
| 4 | Demanda 25: aula com os recursos do Playground, inclusive Repetir | Validação final, depois apresentação ao Renato |

**Pronto, para cada entrega:** texto validado pelo Lucas · suíte passando ·
Playwright com screenshot conferido · deploy feito · **Lucas avisado** (próximo
passo da reunião).

### A.6 Riscos

- **O modelo volta para o inglês** em conversa longa, mesmo com a regra nova.
  Mitigação: roteiro fixo de teste (10 falas típicas do regente) rodado antes de
  cada entrega; os diálogos-modelo do Lucas entram no prompt como exemplo.
- **Escuta ruidosa:** com muitas crianças falando, a transcrição erra e o Kevin
  pode "ouvir" resposta que não veio. O prompt já manda comemorar a participação
  em vez de corrigir pela transcrição.
- **Aula sem roteiro:** o Kevin improvisa. Não é deste épico, mas a validação
  com o Lucas precisa de uma aula cadastrada de ponta a ponta.

---

## Demanda 21 — Kevin fala português com o professor

**Status:** ✅ Implementada (11/11/2026); prompts aguardam validação do Lucas. Épico A · **Must** · esforço P.

> **Como** professor regente que não fala inglês, **quero** que o Kevin fale
> comigo em português, **para** entender o que ele está fazendo e conduzir a
> turma junto com ele.

**Regra (D56):** tudo o que o Kevin diz **ao professor** (combinados,
instruções, pedidos, respostas às perguntas dele) é em **português**. O inglês
fica só no que é dirigido **à turma**, dentro da sequência da Demanda 22.

### Critérios de aceite

- [ ] Na aula e no Playground, quando o professor fala com o Kevin (em qualquer língua), o Kevin responde em português
- [ ] Pedidos ao professor ("pode tocar a música?", "vamos fazer uma atividade com a turma") saem em português
- [ ] A fala de abertura do Playground, hoje *"Hello, Teacher! Hello, kids!…"*, se dirige ao professor em português
- [ ] O tratamento do professor é definido (hoje o prompt manda chamar de "Teacher")
- [ ] Teste de produção da seção A.2 refeito: a mesma pergunta recebe resposta em português

### Notas técnicas

- Só texto de prompt: blocos `papel` e `idioma` da aula e do Playground, em
  `apps/chat/prompts/`. Como nenhum TG customizou blocos, o novo padrão vale
  para os 3 TGs sem migração de dados.
- A Instant Translation ("valida em português, responde em inglês") sai do
  bloco de idioma.

### Contradiz

Regra 16 do `CLAUDE.md` e o bloco de idioma da D13. Ver D56.

---

## Demanda 22 — Sequência didática TEFL com repetição tripla

**Status:** ✅ Implementada (11/11/2026); prompts aguardam validação do Lucas. Épico A · **Must** · esforço P.

> **Como** coordenação pedagógica, **quero** que o Kevin ensine cada termo em
> inglês numa sequência fixa, **para** que a turma saiba o que responder antes
> de ser cobrada em inglês.

**A sequência (D57):**

1. O Kevin avisa a turma em português: *"Turma, vou perguntar em português e quero que vocês respondam em português."*
2. Pergunta em português e **espera** a resposta.
3. Com a resposta em português, diz *"Agora em inglês, turma!"* e apresenta o termo em inglês.
4. **Repetição:** a turma repete o termo **duas vezes** com o Kevin (texto do Lucas, 12/11/2026; o registro original dizia três).
5. Só então o Kevin cobra a resposta em inglês.

Exemplo, com o problema visto em produção: em vez de abrir com *"How are you
feeling?"*, o Kevin pergunta *"Como vocês estão se sentindo hoje?"*, valida
"feliz", ensina *happy*, repete três vezes, e só depois pergunta em inglês.

### Critérios de aceite

- [ ] Toda palavra ou expressão nova segue os 5 passos, na ordem
- [ ] A repetição (duas vezes) acontece sempre que um termo é apresentado, não só na primeira vez
- [ ] Depois de cada termo, o Kevin pergunta ao professor se pode passar ao próximo
- [ ] O Kevin espera a resposta entre os passos (com escuta real depende da Demanda 23)
- [ ] Lucas valida a sequência numa aula de teste (sugestão: objetos da sala de aula, já testada no Playground)

### Notas técnicas

- Prompt: bloco `execucao` da aula e do Playground. O exemplo atual
  (*"Isso! Dog. Repeat with me: dog!"*) dá lugar ao novo padrão.
- Proposta: o termo apresentado vai para o quadro. Serve de apoio visual e de
  **registro da palavra ensinada**, que o botão Repetir usa (Demanda 24).

### Perguntas em aberto

- ~~Repetição tripla é a turma repetindo três vezes depois do Kevin, ou o Kevin dizendo três vezes?~~ Respondido pelo texto do Lucas (12/11/2026): a turma repete **duas vezes**.
- Quando a turma já domina o termo, a sequência pode encurtar?

---

## Demanda 23 — Kevin responsivo: fim das falas gravadas

**Status:** ✅ Implementada (11/11/2026); prompts aguardam validação do Lucas. Épico A · **Must** · esforço M.
⛔ **Bloqueada** pela chave do ElevenLabs (ver pré-requisito).

> **Como** turma, **quero** que o Kevin espere a gente responder antes de
> seguir, **para** que valha a pena participar.

**Problema (verificado em produção):** ao iniciar a aula, o Kevin toca 5 falas
gravadas em sequência (`playOpenClass`, D46) e o botão Atenção dispara outra
sequência gravada (`playPayAttention`). Nenhuma espera a turma: as crianças
percebem que o Kevin não escuta e param de responder. O Playground já resolveu
isso (D54).

**O que muda (D58):** a aula segue o modelo do Playground. Abertura sem Open
class gravado, Atenção como gesto + frase da IA, celebrate sem o *"yeah, you
got it"*, despedida pela voz sintetizada. Toda fala sai em tempo real pela voz
do Kevin no ElevenLabs, e ele só avança depois de ouvir a resposta.

### Critérios de aceite

- [ ] Nenhuma fala gravada (MP3) na aula: uma voz só, a do Kevin
- [ ] Abertura: o Kevin cumprimenta e espera a resposta da turma antes de seguir
- [ ] Atenção: gesto + frase dita pelo Kevin, e ele espera a turma
- [ ] A voz feminina (`nova`) não aparece em momento nenhum

### Pré-requisito ⛔

Hoje a voz sintetizada é a `nova` (feminina) do OpenAI porque o ElevenLabs
responde 401. **Se esta demanda entrar antes de trocar a chave, a aula inteira
passa a falar com a voz feminina** — pior que hoje. Precisa: chave `sk_…` do
ElevenLabs no Plano, `tts_provider = elevenlabs`, `tts_modelo` vazio (o valor
`nova` é nome de voz do OpenAI e o ElevenLabs recusa como modelo).

### Notas técnicas

- Frontend: levar para a aula o caminho de fala que hoje fica atrás de
  `MODO_PLAYGROUND` (D54).
- Escuta: depende do modo ao vivo (VAD) ligado na aula.
- Some a dívida da D46 (falas resolvidas relativas ao `.js`).

### Respondido

- **O ronco fica** (D61). É efeito sonoro: toca num player próprio e não
  passa pelo volume das falas gravadas (`voiceVolume`).

---

## Demanda 24 — Botão Repetir

**Status:** ✅ Implementada (11/11/2026); prompts aguardam validação do Lucas. Épico A · **Must** · esforço M.

> **Como** professor regente, **quero** um botão que faz o Kevin repetir a
> última palavra ensinada, **para** reforçar o vocabulário sem falar inglês nem
> dar comando de voz.

**Regra (D59):** o botão só fica ativo nos **2 minutos** seguintes ao ensino de
uma palavra nova. Ao clicar, o Kevin **reintroduz** a palavra. Exemplo: ensinou
*book*; o professor aperta Repetir; o Kevin diz *"Book! Repeat after me: book,
book, book!"*.

### Critérios de aceite

- [ ] Botão "Repetir" no telão, ao lado de Atenção (Playground primeiro; aula com a Demanda 25)
- [ ] Desativado se nenhuma palavra foi ensinada nos últimos 2 minutos
- [ ] Repete exatamente a última palavra ensinada, nunca outra
- [ ] A reintrodução pergunta "How do you say … in English?" com a palavra registrada e pede duas repetições (texto do Lucas, 12/11/2026)
- [ ] A janela de 2 minutos reinicia a cada palavra nova

### Notas técnicas

- **Guard rail (levantado pelo Paulo na reunião):** "a última palavra" não pode
  ser deduzida do histórico pela IA, porque o histórico é ambíguo. O Kevin
  registra a palavra **no momento em que ensina**, com `mostrar_no_quadro` ou
  uma ferramenta nova `ensinar_palavra`, gravando
  `Conversa.estado['ultima_palavra'] = {texto, em}`. O botão lê esse estado.
- **Decidido (Paulo, 11/11/2026): a IA conduz a reintrodução** (D59
  revisada). O guard rail fica no servidor. A palavra vem do registro
  `estado['ultima_palavra']`, gravado por `mostrar_no_quadro` no momento do
  ensino, e vai escrita no evento. Um endpoint próprio
  (`conversas/<pk>/repetir/`) recusa o pedido quando não há palavra ou quando a
  janela de 2 minutos já passou.

---

## Demanda 25 — Aula estruturada com os recursos do Playground

**Status:** ✅ Implementada (11/11/2026); prompts aguardam validação do Lucas. Épico A · **Should** · esforço G.
Pedido do Paulo; não consta dos próximos passos combinados com o Lucas.

> **Como** professor regente, **quero** na aula normal os mesmos botões e
> animações do Playground, **para** ter a mesma experiência nos dois modos.

**Diferença hoje (verificada em produção):** aula com 3 botões; Playground com
6, além de quadro-negro, troca de cenário, jogos do catálogo e overlays de
Whisper / Só inglês. No backend, a aula só oferece a ferramenta
`celebrar_acerto` à IA.

### Critérios de aceite

- [ ] Telão da aula com os botões do Playground, mais o Repetir (Demanda 24)
- [ ] Quadro-negro, overlays e animações funcionando na aula
- [ ] O Kevin usa as ferramentas sem sair do roteiro cadastrado
- [ ] Rótulos dos botões legíveis sobre qualquer cenário (hoje quase somem)
- [ ] Aula em que nenhum recurso é acionado continua igual: suíte + Playwright

### Contradiz

A regra da Demanda 20 de que a aula estruturada não ganha caminho novo, a
D51 (no modo aula só existe `celebrar_acerto`) e o teste
`test_conversa_de_aula_continua_so_com_celebrar`, que precisa ser trocado de
propósito. Ver D60.

### Perguntas respondidas (D61, 11/11/2026)

O Paulo pediu para "seguir a reunião". Como o Kevin passa a conduzir a aula, os
recursos ficam todos disponíveis, sempre a serviço do roteiro:

- **Cenário:** começa no `Aula.background`. O Kevin só troca quando o cenário combinar claramente com a atividade.
- **Música:** um botão Música igual ao do Playground (catálogo), com "Música desta aula" em primeiro quando a aula tiver música própria.
- **Jogos e músicas:** primeiro os do roteiro; os do catálogo quando o professor pedir.
- **Só inglês:** vale só para a turma. Com o professor, sempre português.
- **Listening:** o botão continua como está.

### Notas técnicas

- O telão já é montado por partials compartilhados (`kevin_palco`,
  `kevin_scripts`, `kevin_config`). O trabalho é tirar de `MODO_PLAYGROUND` o
  que vale nos dois modos e liberar as ferramentas para `modo='aula'` em
  `apps/chat/ferramentas.py`.
- O bloco `execucao` da aula ganha a seção de recursos, adaptada ao roteiro.
- É a demanda com maior risco de regressão do épico: a aula é o produto
  principal.

---

## Reunião de 22/11/2026 — rumo do Kevin AI

**Status:** 📋 Registrada. **Nada implementado ainda.** As decisões D62–D69
revisam partes do Épico A (já no ar); a mudança no código espera os roteiros
da equipe pedagógica e a autorização do Paulo.

**Fonte:** `Reunião Kevin AI 22-11-26.pdf` (Tactiq, 2h44, 6 falantes sem
nome; fica fora do Git). A transcrição é ruidosa e os timestamps do resumo
automático do PDF não batem com a transcrição: este registro segue a
transcrição.

### R.1 O que foi decidido

| Tema | Decisão | Ref. |
|---|---|---|
| Escuta | **Microfone fechado.** A criança não fala com o Kevin; o professor é o único interlocutor e repassa a resposta da turma. Push-to-talk pelo celular do professor (QR code abre o navegador) primeiro; botão físico depois | D62 |
| Público | **Fica o Fundamental 1** (1º ao 5º ano). Mudar para os anos finais foi considerado e rejeitado | D63 |
| Papel do regente | **Regente treinado.** O Kevin supõe que ele conhece a metodologia e explica só quando perguntado | D64 |
| Fala do Kevin | Comando em **português, como proposta** ("vamos jogar batata quente"); inglês só no vocabulário e nas palavras-chave (hello song, circle time); a **última coisa dita é a frase a repetir** | D65 |
| Correção | **Quem ensina e corrige é o Kevin**, inclusive a atividade do livro ("Kevin, mostra como fica o 1"). A regente facilita | D66 |
| Imagens | **Banco pré-produzido** com as fotos reais dos flashcards do material; nada de gerar imagem na hora | D67 |
| Conteúdo | **Roteiros escritos à mão**, sem IA, no formato `Professor: / Kevin: / Aluno:`. Material de referência: **B Junior, 3º ano** | D68 |
| Pronúncia | "Tudo em português" descartado. Teste A/B: **tudo em inglês × multilíngue com marcação** das palavras em inglês no texto. A opção com ferramenta (o modelo decide o idioma) fica para depois | D69 |
| Modo | Aprofundar a **aula estruturada** (o Kevin conduz); o Playground não é a prioridade | — |
| Reuniões | Checkpoint presencial a cada 1–3 meses, com entregáveis definidos antes; no meio, comunicação com prazo e um responsável por frente | — |

### R.2 A lei: resolução CNE/MEC sobre IA na educação (em vigor desde 12/11/2026)

- Educação infantil: nenhuma IA com a criança.
- **1º ao 5º ano:** só em atividade *planejada, conduzida e mediada* pelo
  profissional de educação. Vedado o acesso direto, autônomo, individual ou não
  supervisionado, e a *"interação dos estudantes com sistemas de IA generativa
  ou conversacional, ainda que sob supervisão"*.
- 6º ao 9º: uso supervisionado. Ensino médio: regras gerais.
- Proibido em qualquer escola: treinar IA com dados dos alunos, nota de redação
  só pela IA, punir por detector de IA, ler emoção de aluno ou professor.
- Prazo para políticas, práticas e contratos com edtechs: **novembro de 2027**.

**Leitura do grupo:** o caput descreve o que o Kevin faz (professor operando,
aula planejada). A zona cinzenta é o parágrafo da "interação"; o §5
(tecnologia assistiva e acessibilidade) seria outra salvaguarda. Para o uso
com professor operando, a lei não diferencia o 5º do 9º ano. A D62 (microfone
fechado) é a resposta prática. **Falta o parecer jurídico** (Lucas e Allan).

### R.3 Latência e custo

- A latência foi apontada como o maior problema da experiência. A **GPT Live
  API** (lançada dias antes) deve reduzi-la; o grupo quer ainda uma pausa de
  ~2 s, para o Kevin não atropelar.
- Custo estimado com baixa latência: **US$3 a 5 por hora de uso**, cobrando só
  o tempo em que o Kevin fala (~R$25–30 por aula). O raciocínio custa quase
  nada; o caro é a voz personalizada e o texto↔voz rápido. A tendência é cair.
- Longo prazo, se escalar: voz própria (voice actor, ~2 h de áudio) levaria o
  custo de ~US$2/h para ~US$0,50/h.
- O Live troca o motor, não a voz: a voz continua no ElevenLabs.

### R.4 Metodologia descrita na reunião (insumo para os roteiros)

- **Warm-up padronizado:** roda, música e jogo. O Kevin propõe; o regente
  executa; se não souber o jogo, pergunta ao Kevin.
- **Development** por tipo de aula (content, culture, communication). Por baixo
  aparecem dois formatos: **o Kevin mostra → o aluno faz** (introdução de
  vocabulário, sempre dentro de frase: *"It's a nose"*) e **o aluno faz → o
  Kevin confere** (prática, livro, batata quente com imagem no quadro e
  *"What's this?"*).
- **Repetição:** 3 vezes com a turma toda, com variações (batendo palma, como
  um leão, cochichando), depois small groups (*only the boys*, *only the
  girls*), depois 4 alunos individuais. **Diverge da D57** (duas vezes, texto do
  Lucas): ver R.6.

### R.5 Impacto no que está no ar

| O que existe hoje | O que muda | Onde |
|---|---|---|
| Regra 15 e D55: o Kevin pergunta à turma, chama alguém e espera a resposta dela | A turma não fala com o Kevin (D62). Ele pode propor coisas à turma, mas a resposta chega pelo professor | `CLAUDE.md`, prompts `papel`/`execucao` |
| D58 e Demanda 23: o Kevin espera **ouvir** a turma antes de avançar; modo ao vivo (VAD) na aula | Com microfone fechado, quem avança é o professor (push-to-talk). Revisar o botão Conversa ao vivo | `kevin_chat.js` (`liveMode`), D58 |
| `execucao.txt`: o Kevin pergunta direto à turma ("Kids, qual é a parte do corpo…?") e comenta que "muitas crianças falam ao mesmo tempo" | Reescrever supondo que a resposta vem do professor | `apps/chat/prompts/execucao.txt` |
| O Kevin explica cada passo ao regente | Supõe regente treinado; explica só se perguntado (D64) | `papel.txt`, `execucao.txt` |
| D57: a turma repete duas vezes | Em aberto (R.6) | `execucao.txt` |
| TG do Y5 como referência de conteúdo | B Junior, 3º ano (D68) | conteúdo / coordenação |
| Whisper → IA → ElevenLabs | Pode virar GPT Live + ElevenLabs, conforme o teste | `apps/chat/providers/` |

### R.6 Em aberto

- **Repetição:** duas vezes (D57, texto do Lucas) ou o esquema 3× turma +
  grupos + individuais descrito na reunião? Confirmar com a equipe pedagógica
  antes de mexer no prompt.
- **Parecer jurídico** sobre a resolução (Lucas e Allan).
- **Plano de treinamento do regente:** formato e dono não definidos.
- **Animação:** lista de movimentos essenciais, com prioridade de 1 a 4, para o
  Vitor. Virar de lado ou de costas exige redesenhar boa parte das 150+ camadas.
- **Kevin para escola bilíngue ou curso livre:** adiado.
- **Imagem que aparece ao balançar o celular:** ideia, sem decisão.

### R.7 Próximos passos

| O quê | Quem | Quando |
|---|---|---|
| Roteiros à mão (4–5 fragmentos ou aulas inteiras, de tipos bem diferentes, sem estrutura imposta). A equipe técnica extrai as categorias depois | Equipe pedagógica (contato: Mila) | Envio em ~10 dias (sugestão: 04/12/2026). **Prioridade máxima** |
| Parecer jurídico | Lucas e Allan | Semana de 23/11/2026 |
| Teste da GPT Live API | Equipe técnica | — |
| Teste A/B de pronúncia (D69) | Equipe técnica | — |
| Banco de vocabulário e imagens | Equipe pedagógica | Depois dos roteiros |
| Data da próxima reunião | Todos | WhatsApp |

---

## Demanda 26 — Controle da aula pelo celular (D62)

**Status:** ✅ Implementada em 23/11/2026 no branch `claude/kevin-ai-meeting-summary-d377b4`;
validada no localhost (testes + Playwright). **Não está no ar.**

> **Como** professor regente, **quero** controlar a aula pelo meu celular,
> apertando um botão para falar com o Kevin, **para** que o microfone só
> abra quando eu quiser (microfone fechado, D62) e eu possa andar pela sala.

**Como funciona:**

- O telão ganha o botão **Celular** (e um atalho na tela de espera, para
  parear antes de começar). Ele mostra um QR com um link assinado.
- O celular abre o link **sem login**: o token (conversa + chave do controle,
  vale 8 h) é a credencial. Gerar QR novo troca a chave e derruba o link antigo.
- Botão de falar: **segurar** = fala enquanto segura; **toque curto** = abre, e
  outro toque envia. O botão fica amarelo ("abrindo") até o telão confirmar que
  o microfone abriu, e só então vermelho ("fale agora"): entre o toque e a
  confirmação passa meio segundo, e quem falasse na hora perderia o começo.
- Também no celular: Começar/Iniciar aula, Atenção, Repetir, Parar, Whisper e
  Só inglês. O celular mostra o que o telão está fazendo (ouvindo, pensando,
  falando, música).
- O microfone que grava é o **do telão** (o celular não grava nada): evita a
  permissão de microfone no celular, que trava em iPhone.
- **Push-to-talk sem esperar silêncio:** quem fecha a fala é o professor. O
  modo atual espera 2,5 s de silêncio antes de enviar; pelo celular, não.

**Técnica:** fila de comandos na tabela `ControleRemoto` (migration
`chat.0004`, já aplicada no Neon), polling do telão a cada ~350 ms e do
celular a cada ~0,9 s. Sem Redis/Channels em produção e com o gunicorn
síncrono, conexão longa (SSE, long polling) prenderia um dos 3 workers. QR
gerado no servidor com `segno` (nova dependência, Python puro).

**Fora desta entrega:** o microfone do celular (opção discutida na reunião) e
o botão físico.

## Demanda 27 — Teste do GPT Live (D69) e diagnóstico da latência

**Status:** 🧪 Implementado **como teste**, ligado pela URL (`?live=1`) no
branch acima; o modo tradicional continua o padrão. Medições na seção
"Latência — diagnóstico de 23/11/2026" abaixo.

**Como ligar:** abrir a aula ou o Playground com
`?live=1&voz=openai` (voz da OpenAI) ou `?live=1&voz=kevin` (voz do Kevin,
ElevenLabs). Opcional: `&modelo=gpt-realtime-2.1-mini`, `&voz_openai=cedar`.

**Como funciona:** o navegador do telão fala direto com a OpenAI por WebRTC
(token efêmero de `/v1/realtime/client_secrets`, modelo `gpt-realtime-2.1`).
O nosso servidor só emite o token, executa as ferramentas do Kevin (mesmo
código, `ferramentas.executar`) e grava a transcrição no histórico. Na voz do
Kevin, o modelo responde em texto e cada pedaço vai para o WebSocket de
streaming da ElevenLabs (`eleven_flash_v2_5`, PCM 24 kHz, token de uso único).
Microfone fechado: sem detecção de turno no servidor; o botão de falar fecha
o turno. "Conversa ao vivo" liga a detecção do servidor, para comparar.

**Ainda não coberto:** sussurro (Whisper) na voz do Kevin ao vivo; o teste
A/B de pronúncia da D69 (precisa de ouvido humano: gravar as duas vozes e
mandar para a equipe).

### Latência — diagnóstico de 23/11/2026

"Latência" = do fim da fala do professor até o Kevin começar a falar.
Playwright (Chromium headless, microfone falso tocando WAV), 3 turnos por
cenário, **localhost** (Docker → Neon em Ohio). Medianas (mín–máx):

| Cenário | Até o 1º áudio | Etapas (acumulado) |
|---|---|---|
| Tradicional, botão do telão (como está no ar: fecha após 2,5 s de silêncio) | **12,2 s** (11,4–13,3) | STT 5,4 s → IA 10,2 s → TTS 12,2 s |
| Tradicional, push-to-talk pelo celular | **9,1 s** (8,1–9,9) | STT 1,8 s → IA 7,4 s → TTS 9,1 s |
| GPT Live, voz OpenAI, pelo celular | **1,5 s** (0,8–1,8) | 1º texto 1,3 s |
| GPT Live, voz do Kevin (ElevenLabs flash), pelo celular | **1,6 s** (1,1–1,9) | 1º texto 1,2 s |

Provedores medidos direto (sem o app), medianas: Whisper 1,4 s;
`gpt-5.6-terra` 2,2 s sem streaming (1º token em 1,2 s com streaming);
ElevenLabs `multilingual_v2` 1,3 s para o MP3 inteiro, 0,5 s até o 1º áudio em
`/stream`, 0,3 s com `eleven_flash_v2_5`.

**Causa raiz:** a arquitetura do modo tradicional, não o Render. Cada turno é
espera de silêncio (2,5 s) + três requisições em série, nenhuma em streaming
(Whisper → IA → MP3 inteiro da ElevenLabs), e uma 2ª rodada de IA quando uma
ferramenta precisa de resposta. O protótipo do Live que rodou bem localmente
falava direto com a OpenAI por WebRTC — e nunca foi para o Render (o Render
roda o commit `552a54a`, só o modo tradicional).

**Render (Ohio, Starter 0,5 CPU / 512 MB):** CPU máxima medida 0,002 de 0,5;
memória 310–330 MB de 512; sem OOM nem reinício; mesma região do Neon.
Rede Brasil → Render: TCP ~25 ms (borda da Cloudflare), ~0,3 s até o 1º byte
por requisição. O fluxo autenticado no Render **não foi medido** (precisa de
login de produção ou deploy deste branch); a estimativa pelos componentes é
~8,5 s no modo atual e ~6 s com push-to-talk. No Live, o áudio não passa pelo
Render.

### Grok como terceiro motor (09/12/2026), em teste

Um colega mostrou um comparativo em que o Grok começa a falar antes do
GPT-Live-1 (0,81 s contra 1,34 s), mas acerta um pouco menos em tarefas de
agente (71,6% contra 74,5% no τ-Voice). Custa US$ 0,08 por minuto de conexão.
A tela de espera ganhou **Versão Grok (teste)** (`?live=1&motor=grok`,
`&voz_grok=<id>` para trocar a voz). A conexão é por WebSocket
(`wss://api.x.ai/v1/realtime`), com o áudio em PCM 24 kHz no próprio socket.
O prompt, as ferramentas e o histórico são os mesmos. A chave fica em
`GROK_API_KEY`, no ambiente, e não no Plano. Protocolo conferido direto no
navegador: `mostrar_no_quadro` foi chamada e o 1º áudio chegou em ~0,6 s após
o pedido de texto. **Falta** o teste com microfone no app, clonar a voz do
Kevin no Grok (depende do direito de uso da voz) e cadastrar a chave no Render.

### Botão Roteiro no Playground (09/12/2026), em teste

A Bebelingue mandou os modelos de aula (`documento_escola/Kevin AI - modelos de
aula.docx`): Warm up → Content (vocabulário, gramática, reading, listening,
writing, CLIL, festival) → Communication → Closure. O professor confirma cada
passo, e há 7 rodadas de repetição por termo (todos, palmas, baixinho, meninos,
meninas, cabelo comprido, 4 individuais). O Paulo pediu para **simular no
Playground** antes de levar ao sistema todo: o botão **Roteiro** grava
`estado.roteiro` e acrescenta `apps/chat/prompts/playground_roteiro.txt` ao
prompt. O Roteiro roda **sempre no GPT Live com a voz do Kevin** (pedido do
Paulo): ligado em outra versão, a página recarrega em `?live=1&voz=kevin&roteiro=1`
e o Kevin abre o warm up. Já no Live, as instruções trocam sem reconectar
(`live/instrucoes/`). **As 7 rodadas contradizem a D57** (repete duas vezes) e
fecham a dúvida da D65. Isso só vale no Playground com o botão ligado; a decisão
para o sistema todo fica para depois do teste. A voz do Kevin clonada no Grok
está bloqueada: a API respondeu "Custom voices are not enabled for this team".

**Local é mais lento que produção** neste app: o `runserver` abre conexão nova
com o Neon (Ohio) a cada requisição — 1,2 s de conexão + ~0,18 s por query.
Por isso a fila do celular leva ~1,2 s por busca no local; no Render, na mesma
região do banco, deve ficar em ~0,2–0,3 s.

## Demanda 28 — Arquitetura da fala: um diretor no servidor

**Status:** 🧪 **Etapa 1 implementada em 18/12/2026**, a pedido do Paulo
(`apps/chat/diretor.py`, `apps/chat/prompts/comandos.py`, endpoint
`conversas/<id>/comando/`). Testes OK e botões de fala fixa conferidos no
navegador local; **falta testar com voz real, no modo ao vivo e no celular.**
As falas fixas são provisórias. Etapas 2 a 4 e as escolhas da seção "Decisões
em aberto" continuam esperando.

> **Como** professor regente, **quero** que o Kevin reaja na hora e sempre do
> mesmo jeito quando aperto um botão ou confirmo um passo, **para** que a aula
> flua sem eu esperar nem corrigir o Kevin na frente da turma.

### Diagnóstico (lido no código em 18/12/2026)

Ninguém no backend decide quando o Kevin fala. Todo gatilho vira um texto em
linguagem natural entregue à IA, que decide tudo de novo.

| # | Problema | Onde |
|---|---|---|
| 1 | Botão vira mensagem falsa de usuário: `PATCH estado/` e depois um evento em texto, que custa um turno inteiro de IA. O botão Atenção pede à IA que chame `pay_attention` em vez de fazer o gesto | `kevin_chat.js` (`enviarEvento`), `AtualizarEstadoView` |
| 2 | Prompt fora de `apps/chat/`: os textos dos eventos estão no JS e numa view. Contradiz a regra de fonte única | `kevin_chat.js` linhas 1257, 1291, 1320, 1382, 1427; `views.py` (`RepetirPalavraView`) |
| 3 | Dois orquestradores: o laço de ferramentas roda no servidor no modo tradicional e no navegador no ao vivo. Regras diferentes: no tradicional o botão espera a vez, no ao vivo interrompe a fala | `providers/ia.py`; `kevin_live.js` |
| 4 | O progresso da aula (bloco, termo, rodada) só existe na memória da IA. Origem do "anuncia e não faz", do pular rodada e do conflito duas vezes × 7 rodadas | `Conversa.estado` não guarda o passo |
| 5 | Fala e ação são soltas: texto + lista de `acoes`, com a ordem (música depois, resto antes) fixa no JS | `pgResponder`, `executarFerramenta` |
| 6 | Latência estrutural do tradicional (9–12 s contra 1,6 s no Live, medido em 23/11). O histórico vai inteiro a cada turno, sem teto. No ao vivo, o ESTADO DA SALA das instruções só é atualizado no botão Roteiro | `_montar_historico`; `live.instrucoes` |
| 7 | `Conversa.estado` é regravado inteiro por ferramentas e pelo `PATCH`: dois gatilhos próximos podem se apagar | `_salvar_estado`, `AtualizarEstadoView` |

### Proposta

O servidor decide **o quê** e **quando**; o navegador executa o **como**
(transporte de áudio). O áudio continua indo direto do navegador para
OpenAI/ElevenLabs: não exige Redis, Channels nem conexão longa no Render.

1. **Uma entrada só.** Os quatro gatilhos (fala do professor, botão, evento da
   sala, avanço do roteiro) entram como **comando tipado**, por exemplo
   `{"tipo": "whisper", "ativo": true}`. O celular já usa esse contrato
   (`COMANDOS` em `controle.py`); o telão passa a usar o mesmo.
2. **Política por comando, declarada no backend.** Cada comando diz o efeito no
   estado, o tipo de resposta e o que fazer se o Kevin estiver falando
   (interrompe, entra na fila ou é descartado).

   | Resposta | Exemplos | IA |
   |---|---|---|
   | Silêncio | limpar o quadro, parar | não |
   | Fala fixa (modelo com lacunas) | atenção, liga/desliga Whisper, Repetir, rodadas de repetição, abertura | não: direto ao TTS |
   | Fala gerada | pergunta aberta do professor, correção, improviso | sim |

3. **A resposta é uma pauta ordenada**, no lugar de texto + ações soltas:

   ```json
   [{"gesto": "pay_attention"},
    {"fala": "Nariz em inglês é", "idioma": "pt"},
    {"quadro": "nose"},
    {"fala": "Nose!", "idioma": "en"},
    {"espera": "professor"}]
   ```

   O campo `idioma` é o "multilíngue com marcação" do teste da D69.
4. **O roteiro vira máquina de estados** em `Conversa.estado` (bloco, passo,
   termo, rodada). A IA recebe só o passo atual. O formato
   `Professor: / Kevin: / Aluno:` da D68 já descreve isso.

### Sobre as alternativas levantadas

| Ideia | Avaliação |
|---|---|
| Mais function tools | Não como regra: hoje a IA decide demais, e cada ferramenta com `precisa_continuar` custa uma segunda rodada. Uma só a acrescentar: `concluir_passo`, chamada quando o professor confirma por voz, que devolve a instrução do próximo passo |
| Mensagem em JSON com função específica | Sim: é o núcleo (comando tipado na entrada, pauta na saída) |
| Guardrails | Em código, não com uma segunda IA. Validar depois da geração obriga a esperar o texto inteiro e acaba com o streaming; preferir restringir por construção |
| Saída estruturada no ao vivo | Dúvida real: fala em JSON pode quebrar o streaming de texto para a ElevenLabs. Testar antes de decidir |

### Etapas sugeridas

1. Comandos tipados, tabela de política e fala fixa. Tira os prompts do JS. Não
   muda o texto dos prompts nem o comportamento pedagógico.
2. Máquina de estados do roteiro. **Depende dos roteiros da D68.**
3. Pauta ordenada com `idioma`. Depende do teste de streaming acima.
4. Live com a voz do Kevin como padrão, tradicional como reserva.

### Critérios de aceite (etapa 1)

- Nenhum texto de evento para a IA no JS nem em view: todos em `apps/chat/`.
- Botão com resposta de silêncio ou fala fixa não chama a IA.
- O mesmo botão se comporta igual no modo tradicional e no ao vivo, inclusive
  quando o Kevin está falando.
- Dois comandos seguidos não perdem alteração de estado.

### Decisões em aberto (do Paulo)

- Autorizar a etapa 1, que altera o telão.
- Quais botões respondem com fala fixa e com que texto (pedagogia: equipe da
  Bebelingue).
- Tornar o Live o padrão (etapa 4) e o destino do modo tradicional.
- Contradiz, se aprovada: a parte da D51 em que a IA decide o uso de toda
  ferramenta, e o desenho da D59 em que o Repetir passa pela IA.

---

## Decisões registradas

Decisões tomadas na sessão de alinhamento. **Não reabrir sem discussão** — cada
uma tem consequência em cascata sobre as demais.

| # | Decisão | Alternativa rejeitada | Motivo |
|---|---|---|---|
| **D1** | Currículo **global** (Bebelingue) + execução **local** (turma) | Currículo por escola, editável | A metodologia é o produto que a Bebelingue vende. Editável por escola = perda de padronização e vazamento de propriedade intelectual |
| **D2** | Chave da aula = `Year + Mês + Semana + Aula`; `unit` vira atributo | Manter `Year+Unit+Week+Class` | O TG real é indexado por mês (`MAR W1C1`). Unit atravessa o mês; usá-la como chave não espelha o material do cliente |
| **D3** | Duas tabelas: `Aula` (TG) + `AulaTurma` (execução) | Uma tabela só | Data real, professor e presença são da turma, não da aula. Sem isso, "quantas aulas o professor deu em abril" é irrespondível |
| **D4** | Fase → `BlocoAula` ordenado, com FK opcional pro catálogo | Manter 3 `TextField`; ou tipar forte por tipo de aula | Texto livre não deixa o Kevin conhecer a atividade. Tipagem forte por tipo engessa — a aula de St. Patrick's não cabe em molde |
| **D5** | `Atividade` unificada com campo `tipo` | Modelos separados (`Jogo`, `Tecnica`, …) | Busca global (D6) sobre uma tabela só; `BlocoAula` aponta para uma FK só. Custo: campos nulos por tipo — aceitável |
| **D6** | Catálogo oficial (coordenador) + local por escola (professor) | Comunitário global; ou só coordenador | Protege a metodologia proprietária sem transformar o professor em espectador |
| **D7** | **Sem seed.** Schema autoexplicativo | Pré-popular catálogo e TGs | Se o cliente não consegue preencher sozinho, o modelo está errado. Seed mascararia o problema |
| **D8** | Modelo `Aluno` **apagado**; `Turma.qtd_alunos` + `AulaTurma.presentes` | Manter `Aluno`; ou deprecar sem apagar | A escola não mede aluno. O dado que eles coletam é ATTENDANCE por aula. Protótipo com backup — hard delete liberado |
| **D9** | Role `escola` → `diretor`; novo role `coordenador` | Coordenador como superuser | Papel pedagógico não deve implicar acesso técnico irrestrito |
| **D10** | Contexto do Kevin = blocos + atividades **daquela aula** | Catálogo inteiro; ou só texto sem expandir | Resolve o caso "Kevin conhece o Simon Says" sem inflar token. API é paga por token |
| **D11** | **Professor é o interlocutor principal**; a turma participa em momentos que ele abre e fecha | Kevin dirigido à turma; ou Kevin exclusivo do professor | É como a aula acontece de verdade: o professor conduz por áudio e media a interação das crianças |
| **D12** | O prompt do Kevin vive **só** em `apps/chat/` | Espalhado em protótipos (`exemplo/server.py`) | Duas fontes de verdade divergem em silêncio. `exemplo/` é protótipo descartável, não referência |
| **D13** | Regras pedagógicas do prompt (idioma, tom) são **configuráveis**, não hardcoded | Fixas no código | São decisão de metodologia, não de engenharia. Mudar não deve exigir deploy — ver Demanda 8 |
| **D14** | Cenário de fundo é escolhido **por aula** (`Aula.background`) | Por Unit; por bloco; ou fixo | Cenário é pedagógico — casa com o vocabulário. Por Unit desperdiça a granularidade dos 7 cenários; por bloco cobra caro no cadastro |
| **D15** | Mosca a cada 40–90s · dorme após ~5 min | Mais agressivo (2 min) ou mais discreto (10 min) | Silêncio de 10 min é normal durante a aula. Dormir cedo = assistente cochilando na frente da turma |
| **D16** | Interrupção: corte seco no `sleeping`; `musica` respeita a saída animada | Cortar tudo; ou sempre esperar | O motor já anima a saída da música sozinho. Atraso deliberado é professor parado na frente da turma |
| **D17** | Música em 2 fases: botão manual agora, automático pelo roteiro depois | Só manual; ou esperar a Demanda 1 | A animação mais elaborada do animador não deve esperar a remodelagem inteira do banco |
| **D18** | Código do puppet no Git; mídia em storage externo (R2) | Tudo no Git; ou tudo externo | Git guarda binário integralmente para sempre. O SVG fica porque é acoplado aos `id` que o motor usa |
| **D19** | Frequência via `Aula.frequencia_minima` (3/4/5), cadastro único | Três TGs completos por Year/mês; ou tabela separada de extras | Cliente confirmou: o TG de 4x **é** o de 3x + uma Communication. Cadastro triplicado obrigaria a replicar toda correção 3× |
| **D20** | Yearly Plan no sistema + retrato automático; RMP segue como reunião | Só o retrato; ou digitalizar o RMP inteiro | O "previsto" é **acordado**, não calculado — vem do Yearly Plan. O sistema elimina a digitação manual do forms, mas não substitui a conversa |
| **D21** | Navegação: card "próxima aula" + grade do mês | Lista cronológica; só o card; ou calendário | Com ~100 aulas por Year, o professor às 14h quer a aula de hoje em 1 clique — sem perder a opção de voltar ou adiantar |
| **D22** | Concluir aula = 1 clique; data e professor automáticos; presença opcional | Sem campo algum; ou formulário obrigatório | Melhor 100% de aulas marcadas com 30% de presença do que 40% de tudo. Data e professor o sistema já sabe |
| **D23** | `/coordenacao/` é o caminho **exclusivo** do coordenador; Django admin só para `admin` técnico | Admin como escape para casos raros | Se o coordenador precisa cair no admin, a tela falhou. Consequência: todo CRUD que ele usa entra no escopo, inclusive os cantos chatos |
| **D24** | Redesign visual restrito à área nova; `/gestao/` e `/professor/` intactos | Repaginar o sistema todo | Aquelas telas já foram validadas e demonstradas. O visual da coordenação vira o padrão candidato, propagado depois em commit separado |
| **D25** | Reordenar blocos em **vanilla JS** com **autosave** via fetch | Lib de drag-and-drop; ou botão "Salvar" | Mantém a convenção do projeto (sem bundler, sem dependência nova). Autosave é o que se espera de arrastar |
| **D26** | Visão de aderência **fora** da Demanda 7 | Entregar junto | Depende da Demanda 4, travada esperando Yearly Plan Review e RMP do cliente |
| **D27** | **Chave da aula volta a ser `Year + Unit + Semana + Aula`** (`U1W1C1`) — **revoga a D2** | Manter mês como chave | O TG real entregue em 24/07/2026 endereça por Unit: o código impresso é `U1W1C1`, e o mês aparece só como faixa lateral. A D2 foi tomada sobre o CSV de março, uma amostra de um mês só, que dava a impressão de que o mês era o eixo. Com o TG completo em mãos, não é |
| **D28** | `CLIL` entra como tipo de aula | Encaixar em `content` | O TG usa CLIL em ~30 das 128 aulas do Y5 3x. É uma natureza de aula da metodologia (Content and Language Integrated Learning), não uma variação de Content |
| **D29** | 3x e 5x são **TGs distintos**; o **4x** é que é o 3x + uma Communication. **Complementa a D19, não a revoga** | `frequencia_minima` sobre um cadastro único cobrindo 3x/4x/5x | Confirmado com o cliente (24/07/2026): o eixo da frequência tem **duas coisas diferentes**. (a) 4x = 3x + uma Communication Class. (b) 5x é um **TG próprio**, não um 3x turbinado. **Resolvido pela D31** (entidade TG) — cada frequência vira um TG nomeado, e a série da escola aponta para o TG certo |
| **D30** | O catálogo é **importado** do TG, não digitado | Manter D7 (sem seed) para o catálogo | A D7 protege contra inventar dados. Aqui a fonte é o documento oficial do cliente — a seção "GAMES FOR THE WHOLE YEAR", com 87 jogos e regra completa. Importar é transcrever, não inventar. O TG segue cadastrado à mão pelo coordenador |
| **D31** | **`TG` vira entidade** (global da Bebelingue, nomeada, ex: "TG 3x Year 5"), dona da frequência. `Aula` pertence a um TG | `Aula` global por `year`+`frequencia_minima` | Reunião 30/07: a Mila esclareceu que 3x/4x/5x são cronogramas diferentes por segmento. Modelar cada um como um TG nomeado resolve a D29 sem `frequencia_minima` na Aula, e permite (futuro) TGs específicos por escola. O currículo segue **global** (D1): o TG é da Bebelingue, a escola só escolhe qual usar |
| **D32** | **`Serie` vira entidade da escola** (nome livre, ex: "Fundamental"), aponta para um TG. `Turma` pertence a uma `Serie` | `Turma` com `year`+`aulas_por_semana` soltos | Reunião 30/07: cada escola dá o **próprio nome** aos segmentos ("não é sempre fundamental"). A série guarda esse nome e o vínculo com o TG. A turma herda o TG da série — é o que ela executa |
| **D33** | **Relatório é do professor**, com a turma aninhada e a posição dela no plano; filtro **mês / mês passado / ano** | Relatório centrado na turma (como está hoje) | Reunião 30/07: "a métrica que importa é a do professor, não a da turma". O relatório atual foca na turma — tem que inverter: Professor João → turma 5B → onde está no plano. O previsto vem do **Early Plan** (o "Yearly Plan Review") |
| **D34** | **June fica no fim do ano** (`ordem_unit` da JU = 9, como já está) | JU entre U4 e U5 | Reunião 30/07 sugeriu June depois da U4; revisto em 30/07 (Paulo): **fica no fim**. As aulas de June são tarefas, não aula de sala, e ordená-las no fim é mais simples (não quebra a ordenação inteira de `ordem_unit`). **Nada a implementar** — o modelo atual já faz isso |
| **D35** | **Listening = caixa de som + ondas sonoras** no personagem, sem lip-sync | Lip-sync do listening | Reunião 30/07: o Vitor propôs (e o time aceitou) representar o listening com ícone de caixa de som e ondas pulsantes, mais crível que sincronizar a fala para várias vozes. **Confirma a implementação já feita** (botão de listening só toca o áudio); falta o Vitor entregar as ondas sonoras |
| **D36** | **MVP: uma turma de Year 5.** Modelar Série+TG por completo, mas popular e testar só Y5 | Cobrir todas as séries no MVP | Reunião 30/07: o primeiro experimento é uma classe Y5. Não é para travar o MVP nas outras séries (Infantil, Fundamental, Adolescente) — a estrutura é modelada, mas os dados que a Mila sobe primeiro são só do Y5 |
| **D37** | **Banco em produção: Neon** (Postgres serverless), não o Postgres do Render | Postgres gerenciado do próprio Render | O free do Render expira em 90 dias; o do Neon não. O código já lê `DATABASE_URL`, então trocar o provedor é só colar outra URL — nenhuma mudança de código. `render.yaml` deixa de declarar o banco; a URL do Neon entra como env var. Ver Demanda 18 |
| **D38** | `celebrate` do Kevin dispara **quando a IA sinaliza um acerto do Teacher/turma no chat**, via **tool-calling** (`celebrar_acerto`, sem parâmetros) nos providers Anthropic/OpenAI — `Mensagem.celebrar` grava o sinal, o frontend dispara `setMode('celebrate')` | Heurística por palavra-chave no texto da resposta; ou deixar sem gatilho automático por enquanto | Reunião 07/09/2026 (export novo do animador trouxe o modo `celebrate`). Paulo escolheu tool-calling por ser mais robusto que procurar frase de elogio no texto. Custo aceito: 1 chamada extra à API quando o modelo chama a tool sem texto na mesma rodada (precisa da continuação pra não celebrar com mensagem vazia) |
| **D39** | **Esforço de raciocínio por Plano** (`Plano.ia_effort`), enviado como `reasoning_effort` só pelo provider OpenAI e só quando preenchido. Default `medium` | Fixar o effort no código; ou não ter o controle | Pedido do Paulo em 28/09/2026 para usar `gpt-5.6-terra`, que aceita `none`…`max`. Fica no Plano (e não global) porque o efeito é comercial: uma escola pode pagar por mais raciocínio. Default `medium`, não `max`, porque o Kevin responde com o professor esperando na frente da turma — effort alto vira latência visível e custo por resposta. Vazio = não envia o parâmetro, senão modelos sem suporte (gpt-4o) recusam a chamada. O Anthropic ignora: não expõe esse controle |
| **D40** | **Views em função também precisam de guarda de papel** — `role_required` em `apps/accounts/decorators.py`, espelhando os mixins | Confiar que estar sob `/coordenacao/` já protege | Bug encontrado em 28/09/2026 com o sistema já em produção: as cinco views em função de `coordenacao_views.py` não herdam o `CoordenadorRequiredMixin` e estavam sem decorator. Qualquer usuário autenticado podia editar o TG oficial, que é global. Confirmado em produção (professora recebia 403 na grade mas 200 no autocomplete). Levanta 403 em vez de redirecionar: os endpoints respondem a `fetch`, e um 302 chegaria ao JS como sucesso com HTML |
| **D41** | **Assets separados por acoplamento ao motor**: cenário e vocabulário viram cadastro no admin; vídeo, áudio e quadro-negro ficam em configuração | Tudo no admin; ou tudo em código | Ver Demanda 19. Cenário é conteúdo e muda a cada aula — não pode custar deploy. Os assets do motor mudam junto com o `kevin-puppet.js`, mesma razão que já mantém o `kevin-rigged.svg` versionado ao lado dele; cadastrá-los no admin criaria registro que ninguém edita e permitiria apagar por engano um arquivo de que o motor depende |
| **D42** | **Prompt do Kevin: default em arquivos `apps/chat/prompts/*.txt`, valor vivo nos campos do `TG`.** Campo vazio herda o arquivo | Manter as strings inline em `tasks.py`; ou um arquivo único | Pedido do Paulo (15/10/2026). Tira as strings de dentro de `tasks.py` sem violar a regra do CLAUDE.md (segue em `apps/chat/`). Arquivo como default + banco como override deixa o prompt editável sem deploy (Demanda 8) e ainda propaga melhorias do default para TGs que nunca foram editados |
| **D43** | **Prompt é por TG**, não global | Global para toda a Bebelingue; ou por Plano; ou por Year | Paulo (15/10/2026) na tela da grade. Cada frequência/Year já é um TG (D31), então "por TG" é a granularidade natural e cobre o caso de Year 1 tolerar mais português que Year 5. Resolve a decisão em aberto 8.3.1 |
| **D44** | **Editor expõe os 3 blocos separados** (Papel / Idioma / Execução), só para `coordenador` | Um campo de texto livre com o prompt inteiro; ou só o bloco de Idioma | Paulo (15/10/2026). Campos separados preservam a estrutura e dificultam quebrar o Kevin por engano (ex.: apagar a regra de "não ler o roteiro"). Diretor não vê — prompt é metodologia da Bebelingue |
| **D45** | **Voz em sala: turn-based (Nível A).** Clica no botão ao vivo, VAD detecta fim da fala, STT→IA→TTS síncronos, reabre o mic. **Não** migrar para streaming/realtime (Nível B) agora | Realtime estilo GPT/Gemini (OpenAI Realtime API, WebSocket, barge-in) | Paulo (15/10/2026). O pipeline do Nível A já existe (`live mode` em `kevin_chat.js`) e as 3 chaves estão em produção. O Nível B (barge-in, baixa latência) é outra arquitetura; só se justifica com uso real. Infra: **não** subir Redis/Celery agora — o código já chama `.delay()` e só o flag `CELERY_TASK_ALWAYS_EAGER=True` roda inline, então migrar depois é config, não refactor. Concorrência se ataca primeiro tunando o gunicorn (trabalho é I/O-bound) |
| **D46** | **Falas gravadas do export de 15/10/2026 ligadas assim:** abertura usa **`playOpenClass()`** (~22s: "hi kids", "todos dizem hi Kevin", "como estão se sentindo", "how are you feeling", com pausas de escuta) e o kickoff da IA vem depois; `celebrate` **fala** "yeah, you got it" e a resposta da IA só toca depois (`await playCelebrate()`); pose `listening` enquanto o professor grava pelo mic; botão **Atenção** no telão dispara `playPayAttention()`; `bye` ao concluir a aula. Tela de espera mostra o **1º frame da entrada** (cortina fechada) | Manter o aceno mudo (`tchau`); só o `hi` na abertura; celebrate sem fala (`celebrateVoiceUrl: null`); recursos só na API, sem gatilho | Decisão em 15/10/2026, na instalação do export. A abertura começou com `hi` e foi trocada por Open class no mesmo dia, depois de ver rodando. Se o professor interagir durante o Open class, a sequência é cancelada e o kickoff **não** roda por cima. **Dívida com o animador:** as falas de `playOpenClass`/`playPayAttention` são resolvidas relativas ao `.js` (`VOICE_DIR`), sem opção de URL — em produção, com a mídia no bucket, **a abertura e o botão Atenção ficam mudos** (404 nas falas) até o motor expor algo como `voiceBaseUrl`. Ver `DIARIO_EXPORT.md`, Entrada 10 |
| **D47** | Playground é um **modo da `Conversa`** (`modo='playground'`, `aula=NULL`, `turma` preenchida). Cada entrada cria uma sessão nova. Não gera `AulaTurma` | Modelo próprio de sessão; ou reaproveitar uma conversa por turma | Reaproveita chat, histórico, STT/TTS e telão sem tocar no fluxo da aula. Sessão nova evita o contexto de um dia vazar para o outro (Demanda 20) |
| **D48** | **Exceção à D11 restrita ao Playground**: o Kevin se dirige às crianças por iniciativa própria e chama a turma o tempo todo. Na aula estruturada a D11 continua valendo | Manter a D11 também no Playground | Pedido do produto (Arthur, 20/10/2026). Sem roteiro, o engajamento precisa vir do Kevin. É a regra 15 do `CLAUDE.md` mudando de propósito, só neste modo |
| **D49** | O contexto da sessão é a **primeira resposta do Teacher, gravada literalmente** em `Conversa.contexto` e injetada no system prompt | Extrair tema/vocabulário/gramática em campos estruturados | Simples e sem erro de extração. Extração estruturada fica para a v2 |
| **D50** | Prompt do Playground **por TG**, espelhando D42–D44: default em `apps/chat/prompts/playground_*.txt`, override em 4 campos do `TG` (abertura, papel, idioma, execução). Turma sem série/TG usa o default | Prompt global do Playground | Mesma granularidade e mesmo editor que a coordenação já conhece. "Year 1 tolera mais português que Year 5" continua coberto |
| **D51** | Ações do Kevin via **tool calling generalizado** (registro em `apps/chat/ferramentas.py`) gravadas em `Mensagem.acoes`. Música e jogo são resolvidos **no catálogo**, nunca inventados. Cada ferramenta declara em que modo vale; no modo aula só existe `celebrar_acerto` | Marcadores no texto da resposta; ou ferramentas também na aula | Generaliza a D38. Mantém a regra 8 (não inventar regra de jogo) e a D6 (atividade local só da própria escola). Declarar o modo na ferramenta é o que garante que a aula não muda |
| **D52** | Everybody Whisper e No Portuguese Allowed: estado em `Conversa.estado`, sinalização por **overlay HTML/CSS** e voz sussurrada via **ElevenLabs `eleven_v3` + tag `[whispers]`**, aplicada só na síntese | Esperar pose/efeito do animador; ou guardar a tag no texto | O overlay não depende de entrega do animador. A tag nunca chega ao texto salvo nem à tela. Outros providers de TTS ignoram o estilo; o frontend baixa o volume como reforço |
| **D53** | A **fala de abertura do Playground é fixa**, não gerada pela IA: sintetizada pelo TTS e gravada como primeira mensagem do Kevin | Gerar a abertura pela IA | O pedido é "sempre o mesmo texto". Fixa também elimina uma chamada à IA e a latência no momento mais visível da sessão |
| **D54** | **No Playground o Kevin fala SÓ pela ElevenLabs**, sintetizada em tempo real. Nada das falas gravadas do motor: sem Open class na 1ª resposta, Pay attention vira só o gesto (aceno em silêncio) + a frase da IA na voz da ElevenLabs — o botão Atenção vira evento para a IA, celebrate sem o "yeah, you got it" (gesto, confete e efeito continuam) e despedida por TTS no lugar do "bye" gravado | Reaproveitar as sequências gravadas do motor (o que o guia da Demanda 20 previa) | Teste em produção (Arthur, 20/10/2026): os MP3 do motor têm OUTRA voz e entravam no meio das respostas — duas vozes "embaralhadas" na mesma sessão. A voz do Kevin é a da ElevenLabs. **A aula estruturada ainda usa as falas gravadas (D46)** — não mudou aqui |
| **D55** | **O Kevin assume o lugar do professor de inglês.** Quem fica na sala é o professor regente, que não fala inglês | Kevin como assistente do professor de inglês (D11) | Reunião com Lucas Albertoni (10/11/2026). A aula observada que motivou o modelo anterior era de um professor de inglês, que será substituído. Revisa a D11 e a regra 15 do `CLAUDE.md`: na aula, o Kevin passa a se dirigir à turma, como já fazia no Playground (D48). Épico A |
| **D56** | **Português com o professor, inglês só com a turma**, dentro da sequência didática | Instant Translation (valida em português, responde em inglês); ou tudo em inglês | O regente não entende inglês: instrução em inglês para ele inviabiliza a aula. Verificado em produção: pergunta em português recebia resposta em inglês. Revisa a regra 16 do `CLAUDE.md` e o bloco de idioma (D13). Demanda 21 |
| **D57** | **Sequência TEFL obrigatória:** pergunta em português que leva a turma à palavra → termo em inglês → a turma **repete duas vezes** → o Kevin diz em que língua quer a resposta → pergunta e espera → pede ao professor para passar ao próximo termo. *(Revisada em 12/11/2026 com o texto do Lucas: era "repetição tripla")* | Perguntar direto em inglês ("How are you feeling?") | Sem a ponte em português a turma não sabe o que responder. Metodologia TEFL, apontada pelo Lucas. Demanda 22 |
| **D58** | **Fim das falas gravadas na aula.** Toda fala do Kevin sai pela voz sintetizada do ElevenLabs e ele espera a resposta da turma para avançar. Estende a D54 à aula | Manter Open class e Pay attention gravados (D46) | Fala disparada sem escuta ensina a turma a não responder. **Revoga a D46.** Exige chave válida do ElevenLabs, que hoje responde 401. Demanda 23 |
| **D59** | **Botão Repetir condicional:** ativo só nos 2 minutos seguintes ao ensino de uma palavra nova. A **IA conduz** a reintrodução, mas a palavra é a registrada no momento do ensino (`estado['ultima_palavra']`, gravado por `mostrar_no_quadro`) e vai escrita no evento. A janela é validada no servidor | Botão sempre ativo, com a palavra deduzida do histórico; ou frase fixa sem IA | O histórico é ambíguo e a IA pode resgatar o termo errado (guard rail levantado pelo Paulo). Registro explícito + janela curta eliminam a ambiguidade. **Revisada em 11/11/2026:** o Paulo preferiu a IA conduzindo, por soar mais natural que uma frase fixa. Demanda 24 |
| **D60** | **A aula estruturada ganha os recursos do Playground** (botões, quadro, overlays, animações, ferramentas) | Manter a aula só com `celebrar_acerto` (D51) | Pedido do Paulo (10/11/2026): o Playground ficou melhor e a aula precisa da mesma experiência. Revoga a restrição da Demanda 20/D51 e o teste que a protege. Demanda 25 |
| **D61** | **Recursos na aula a serviço do roteiro.** O cenário começa no `Aula.background` e só troca quando combinar com a atividade. Um botão Música de catálogo, com a música da aula em primeiro. Jogos e músicas do roteiro primeiro; catálogo quando o professor pedir. Só inglês vale só para a turma. Listening e ronco ficam | Kevin livre como no Playground; ou aula sem recursos novos | O Paulo pediu para "seguir a reunião" (11/11/2026): o Kevin conduz a aula, mas o roteiro cadastrado continua sendo a fonte da aula (regra 4). Responde as perguntas em aberto da Demanda 25 |
| **D62** | **Microfone fechado: a turma não fala com o Kevin.** O professor é o único interlocutor e repassa a resposta das crianças. Push-to-talk pelo celular do professor (QR code + navegador) primeiro; botão físico depois | Microfone aberto captando a sala; ou microfone no celular apontado para a criança | Resolução CNE/MEC (12/11/2026): nos anos iniciais é vedada a interação do aluno com IA conversacional, mesmo supervisionada. De quebra elimina o ruído da sala. Botão físico custa 4–6 h por unidade. **Revisa a D55, a D58 e a regra 15 do `CLAUDE.md`** na parte em que o Kevin ouve a turma. Reunião de 22/11/2026 |
| **D63** | **O público continua sendo o Fundamental 1** (1º ao 5º ano) | MVP nos anos finais (6º ano em diante), para fugir da discussão legal | Nos anos finais o professor de inglês é obrigatório (dor menor) e um personagem infantil não pega com adolescente. Para o uso com professor operando, a lei não diferencia o 5º do 9º ano. Pendente: parecer jurídico. Reunião de 22/11/2026 |
| **D64** | **Regente treinado.** O Kevin supõe que o professor conhece a metodologia (roda, jogos, técnicas) e só explica quando ele pergunta | O Kevin treinar o professor ao vivo, explicando cada passo | O treinamento do regente vira peça central do produto e da venda ("os professores serão treinados"). Explicação a cada passo cansa o regente e alonga a aula. Reunião de 22/11/2026 |
| **D65** | **Comando em português, como proposta à turma**; inglês só no vocabulário e nas palavras-chave; **a última coisa que o Kevin diz é a frase a repetir** | Instrução dirigida ao professor ("Professor, peça à turma que…") | É assim que o professor de inglês faria. Terminar na frase em inglês dá à turma o modelo certo para repetir. Complementa a D56. Reunião de 22/11/2026 |
| **D66** | **Quem ensina e corrige é o Kevin**, inclusive a atividade do livro; a regente facilita | A regente corrigindo pelo livro do professor | O regente não sabe pronunciar nem conferir a resposta em inglês. Reunião de 22/11/2026 |
| **D67** | **Banco de imagens pré-produzido**, com as fotos reais dos flashcards do material (~20 palavras por unidade, ~160 por livro) | Gerar imagem por IA na hora (~R$0,25 e 8–18 s por imagem) | A criança associa melhor quando vê sempre a mesma imagem; a equipe pedagógica usa foto real de propósito. Não é gargalo. Reunião de 22/11/2026 |
| **D68** | **Roteiros escritos à mão pela equipe pedagógica**, sem IA, no formato `Professor: / Kevin: / Aluno:`, em fragmentos de tipos bem diferentes e sem estrutura imposta. A equipe técnica extrai as categorias. Material de referência: **B Junior, 3º ano** | Gerar os roteiros com IA a partir do TG; ou escrever direto num molde de categorias | Exemplos humanos e distantes entre si geram categorias melhores; IA gerando em série repete o padrão. A falta de um resultado final claro travou a rodada anterior. Reunião de 22/11/2026 |
| **D69** | **Pronúncia: teste A/B entre tudo em inglês e multilíngue com marcação** das palavras em inglês no texto. "Tudo em português" descartado; a opção em que o modelo decide o idioma e chama uma ferramenta fica para depois | Manter como está (a voz decide o idioma de cada frase sozinha) | A voz pronuncia em português a palavra inglesa no meio de frase em português. A opção com ferramenta acerta sempre, mas soma latência. Reunião de 22/11/2026 |

> **Nota sobre D27 e D29:** ambas nascem da leitura dos TGs completos do Y5
> (3x e 5x, recebidos em 24/07/2026). A D19 (4x = 3x + uma Communication)
> continua correta; a D29 acrescentou que o 5x é um TG distinto. A **reunião de
> 30/07/2026 fechou a modelagem** (D31–D36): o TG vira entidade nomeada, a série
> da escola aponta para o TG, e a Aula deixa de carregar `frequencia_minima`.

> **Decisões da reunião de 30/07/2026** (transcrição em `docs/reunião/30-06.md`):
> D31–D36 acima. Em resumo: **TG** e **Série** viram entidades (o TG é global e
> nomeado, a série é da escola e aponta para um TG); **relatório é do professor**
> com filtro mês/ano; **June** ordena entre U4 e U5; **listening** com caixa de
> som (sem lip-sync); **MVP** numa turma Y5. As demandas 15–17 detalham a
> implementação.

---

## Considerado e adiado

**Versionamento do TG.** `AulaTurma` apontaria para a *versão* do TG vigente
quando a aula foi dada. Resolveria o risco R1. Adiado por custo x benefício no
momento — reabrir quando a Bebelingue precisar revisar TGs de anos anteriores
mantendo histórico fiel.

**Aluno nominal e avaliações.** O material inclui a avaliação de unidade
(`Y5 - test U1.docx` + gabarito + áudio), com questões tagueadas por
`Vocabulary / level 1`, `Ability: circle`, `CLIL / level 1`. É um produto
inteiro — banco de questões, correção, notas por aluno. Fora de escopo porque a
escola declarou não medir aluno. Reintroduzir `Aluno` depois é migração aditiva,
barata. Reabrir se o cliente pedir boletim ou relatório para pais.

**Kevin com consciência de posição na aula.** O Kevin saber em qual bloco a aula
está *neste momento*, e não só a sequência completa. Exige rastreio em tempo real
na UI. Reabrir depois que a Demanda 3 estiver em uso e soubermos se o professor
sente falta.

---

## Riscos aceitos

**R1 — Revisão de TG reescreve o passado.** Sem versionamento (D3), se a
Bebelingue editar a aula `Y5-MAR-W1C1`, o roteiro muda também para turmas que já
a deram. Relatórios históricos passam a referenciar um roteiro diferente do que
foi executado. **Aceito conscientemente.** Mitigação: orientar a coordenação a
criar aula nova em vez de editar aula já dada em larga escala.

**R2 — Migração destrutiva.** Os roteiros em texto livre dos dados de demo se
perdem (passo 1.5.4). Aceito: é protótipo, existe backup, o cliente ainda não
populou dados reais.

**R3 — Catálogo vazio no dia 1.** Consequência direta de D7 (sem seed). A
primeira aula cadastrada exige criar as atividades antes. Aceito: é o teste real
de que o schema é autoexplicativo. Mitigação: acompanhar o primeiro cadastro do
coordenador de perto e tratar o atrito observado como bug de modelagem.

**R4 — Custo de token cresce com a expansão do catálogo.** Aulas com muitos
blocos geram contexto maior que o de hoje. Mitigação na Demanda 3: medir tokens,
otimizar o prompt, e reavaliar se aula com muitos blocos estourar o orçamento.

**Correção do Roteiro (09/12/2026), depois do 1º teste em sala (sessão 41):** o
Kevin largou o BeCalendar, ensinou "cat" com "repitam duas vezes" e parou depois
de anunciar "vamos reforçar rapidinho". Causa: o Roteiro era somado ao bloco de
execução do Playground, e o "repetir duas vezes" vencia as 7 rodadas. Agora o
Roteiro **substitui** o bloco de execução (papel e idioma continuam), traz os
próprios RECURSOS e manda toda fala terminar numa instrução ou pergunta
concreta; se não entender o professor, pede para repetir sem mudar de etapa.
Ainda aberto: com o Roteiro, o CONTEXTO DA AULA DE HOJE continua sendo a 1ª fala
do professor.
