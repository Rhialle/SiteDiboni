# Plano 3.3: Pedidos e retirada — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a loja vê os pedidos pagos do site numa tela Pedidos, separa, avisa o cliente e entrega no balcão; o administrador marca o que faltou (devolução só daquele item) e cancela e devolve; o cliente recebe os e-mails e acompanha o pedido sem senha.

**Architecture:**
- **Banco:** decide tudo, com trava do pedido e registro de quem fez, e põe os e-mails numa fila (`pedido_emails`).
- **Servidor:** manda os e-mails da fila pelo Resend e as devoluções (totais e parciais) pelo Mercado Pago. Os dois são tentados de novo quando alguém abre o pedido, no painel ou na página do cliente.
- **Painel:** a tela segue o padrão das outras: página síncrona com `<Suspense>`, `MolduraDeLista`/`MolduraDeFicha` e as ações no servidor.
- **Testes:** um Resend de mentira entra no mesmo servidor do Mercado Pago de mentira.

**Tech Stack:** Next.js 16.4 (App Router, Cache Components, Server Actions), Supabase/Postgres (plpgsql, pgTAP), Tailwind, Vitest, Playwright. Sem dependência nova: o Resend é chamado por `fetch`.

**Spec:** [docs/superpowers/specs/2026-12-03-fase-3-loja-online-design.md](../specs/2026-12-03-fase-3-loja-online-design.md) (seções 7.3, 14 e 16). Telas no Figma, página "Marca e painel": "Pedidos · Computador 1440", "Pedido 1046 para separar · Computador 1440", "Cancelar e devolver · Confirmação", "Pedido 1046 para separar · Celular 390"; na página "Produto e compra": "Acompanhar pedido", "Procurar pedido", "Faixa da situação" e os quatro e-mails.

## Global Constraints

- **Ramo e dados:**
  - Ramo `fase-3-3-pedidos`, saindo do `main`. Nada vai para o `main` sem o OK do usuário.
  - Dados reais nunca no banco de teste.
- **Migrações e tipos:**
  - Migrações novas a partir de `20261205120000`. Nada já aplicado muda.
  - `tipos.ts` é atualizado à mão; se o CI acusar diferença, use o artefato `tipos-do-banco`.
- **Situações do pedido:** o enum `situacao_pedido` ganha `pronto`, `retirado` e `cancelado`.
  - `pago` continua significando "separando".
  - **Atrasado** não é gravado: é `situacao = 'pronto'` com `pronto_em < now() - interval '7 days'`.
- **Quem pode o quê:**
  - Separar, marcar pronto e entregar: `eh_usuario_ativo()`.
  - Faltou, cancelar e conferir falta: `eh_administrador()`. Quem não pode recebe "Só o administrador pode fazer isso.".
  - O visitante não lê nenhuma tabela nova.
- **Estoque:**
  - Faltou não mexe no estoque: as unidades já saíram na venda e não estavam na prateleira.
  - Cancelar devolve ao estoque só as quantidades que não faltaram, nos mesmos lotes das saídas, com o tipo novo `devolucao_site` e o custo da saída original.
- **Devoluções em dinheiro:**
  - Faltou devolve o total do item.
  - Cancelar devolve o total do pedido menos o que já foi devolvido.
  - A devolução parcial vai ao Mercado Pago com `{ amount }` e `X-Idempotency-Key: devolucao-parcial-<id>`.
- **E-mails:**
  - Cada e-mail sai **uma vez** por (pedido, tipo, referência). Tipos: `pago`, `pronto`, `cancelado` e `nao_deu` (referência = id do item que faltou, ou `''` no pedido inteiro).
  - Um e-mail que falha não desfaz a ação.
  - Remetente: `EMAIL_REMETENTE`, com padrão `"Di Boni <onboarding@resend.dev>"`.
  - Chave em `RESEND_API_KEY`, só no servidor. `RESEND_API_URL` vale `https://api.resend.com` por padrão; nos testes, `http://localhost:3005`, com a chave `teste-falso`.
- **Visual:**
  - O painel segue o DESIGN.md: tabela de vidro, `Selo`, `MensagemDeSucesso`, botões de jogo, só Rubik.
  - Os selos da situação: magenta para separar, menta para pronto (texto tinta), coral para atrasado, neutro para retirado e cancelado.
  - Textos novos ficam em `src/lib/mensagens.ts`.
- **Testes de tela:** localizam por texto, papel e rótulo, e usam `.filter({ visible: true })` contra as cópias escondidas do Cache Components.

## Review Focus

1. **Cancelar um pedido que já tem item em falta:** devolve só o que ainda não foi devolvido, e o estoque volta só do que não faltou. Teste de banco na Task 1.
2. **Duas pessoas no mesmo pedido ao mesmo tempo** (uma entrega enquanto o administrador cancela): só uma ação vale, e a outra recebe a mensagem de que o pedido mudou. Teste de concorrência na Task 6.
3. **Resend fora do ar:** o pedido fica pronto assim mesmo, o e-mail fica pendente e sai uma vez só quando alguém abre o pedido de novo. Teste de tela na Task 4.
4. **Procurar pedido** com e-mail em maiúsculas e com espaços: acha. Com o número de outro pedido e o e-mail certo: não acha, com a mesma mensagem. Testes de banco na Task 1 e de tela na Task 5.
5. **Devolução parcial recusada pelo Mercado Pago:** o painel mostra "Devolução pendente" e tenta de novo ao abrir o pedido. Teste de tela na Task 4.

---

### Task 1: Pedidos no banco (separar, pronto, entregar, faltou, cancelar, e-mails)

**Files:**
- Create:
  - `supabase/migrations/20261205120000_pedidos_retirada_tipos.sql` (só os valores novos dos enums);
  - `supabase/migrations/20261205130000_pedidos_retirada.sql`;
  - `supabase/tests/database/37_pedidos_retirada.test.sql`.
- Modify:
  - `src/lib/supabase/tipos.ts`;
  - `e2e/apoio/banco.ts` e `concorrencia/apoio.ts` (as tabelas novas entram na limpeza, antes de `pedido_itens`).

**Interfaces:**
- **Enums:**
  - `situacao_pedido` + `pronto`, `retirado`, `cancelado`;
  - `tipo_movimentacao` + `devolucao_site`.
- **Colunas novas:**
  - `pedidos`: `pronto_em`, `pronto_por uuid`, `retirado_em`, `retirado_por uuid`, `cancelado_em`, `cancelado_por uuid`, `motivo_cancelamento text` (3 a 300 caracteres quando cancelado).
  - `pedido_itens`: `separado_em`, `separado_por uuid`, `faltou_em`, `faltou_por uuid`, `falta_conferida_em`, `falta_conferida_por uuid`.
- **Tabelas novas** (RLS ligado, `revoke all` de anon e authenticated):
  - `pedido_eventos (id, pedido_id, quando timestamptz default now(), usuario_id uuid null, texto text)`: o histórico.
  - `pedido_devolucoes (id bigint identity, pedido_id, pagamento_id text, valor_centavos integer > 0, motivo text, criado_em, devolvido_em)`: as devoluções parciais e as do cancelamento.
  - `pedido_emails (id bigint identity, pedido_id, tipo text check in ('pago','pronto','cancelado','nao_deu'), referencia text not null default '', criado_em, enviado_em, tentativas integer default 0, ultimo_erro text, unique (pedido_id, tipo, referencia))`.
- **Para usuário ativo** (`grant` a authenticated; `revoke` de anon):
  - `pedidos_do_painel(p_aba text) returns table (id bigint, numero bigint, cliente_nome text, itens integer, total_centavos integer, pago_em timestamptz, situacao text, atrasado boolean)`.
    - `p_aba` pode ser:
      - `separar`: `pago`;
      - `prontos`: `pronto` e não atrasado;
      - `atrasados`;
      - `retirados`;
      - `cancelados`: `cancelado` ou `devolvido`.
    - Ordem: o mais antigo primeiro, em separar, prontos e atrasados; o mais novo primeiro, no resto.
  - `contagens_pedidos() returns table (separar integer, prontos integer, atrasados integer)`.
  - `pedido_do_painel(p_numero bigint) returns jsonb`, com:
    - o pedido: `id`, `numero`, `situacao`, `atrasado`, `total_centavos`, `forma_pagamento`, `pago_em`, `pronto_em`;
    - quem retira: `cliente: {nome, email, celular}`;
    - `itens: [{id, nome, detalhe, foto, quantidade, total_centavos, separado, faltou}]`;
    - `historico: [{quando, quem, texto}]` (quem = nome do usuário, ou "Loja online");
    - `devolucao_pendente boolean`, `devolvido_centavos integer` e `email_pendente boolean`.
  - `marcar_separado(p_item bigint, p_separado boolean) returns void`: só com o pedido `pago`.
  - `marcar_pronto(p_pedido bigint) returns void`:
    - só `pago`, com todo item separado ou em falta;
    - grava `pronto` e o evento;
    - põe o e-mail `pronto` na fila.
  - `entregar_pedido(p_pedido bigint) returns void`: só `pronto` (atrasado incluído); grava `retirado` e o evento.
- **Só administrador:**
  - `marcar_falta(p_item bigint) returns void`:
    - só com o pedido `pago`;
    - grava a falta e cria `pedido_devolucoes` com o total do item;
    - põe na fila `nao_deu` com a referência do item;
    - se faltaram todos os itens, o pedido fica `devolvido` com `motivo_devolucao = 'Não deu para separar'`.
  - `cancelar_pedido(p_pedido bigint, p_motivo text) returns void`:
    - só `pago` ou `pronto`;
    - devolve ao estoque o que não faltou (Global Constraints);
    - cria a devolução do que falta devolver, se for maior que zero;
    - grava `cancelado` e põe o e-mail `cancelado` na fila.
  - `faltas_do_site() returns table (item_id bigint, numero bigint, produto text, detalhe text, quantidade bigint, faltou_em timestamptz)`: as faltas ainda não conferidas.
  - `conferir_falta(p_item bigint) returns void`.
- **Mensagens de erro** (também em `mensagens.ts`):
  - "O pedido mudou: atualize a página." (situação errada para a ação);
  - "Marque todos os produtos antes de avisar o cliente.";
  - "Informe o motivo do cancelamento.".
- **Só servidor** (`revoke` de authenticated e anon):
  - `devolucoes_a_fazer(p_pedido bigint) returns table (devolucao_id bigint, pagamento_id text, valor_centavos integer)`: as parciais não devolvidas, com o pagamento aprovado do pedido;
  - `marcar_devolucao_feita(p_devolucao bigint) returns void`;
  - `emails_pendentes(p_pedido bigint) returns table (id bigint, tipo text, referencia text, para text, nome text, numero bigint, codigo uuid, total_centavos integer, itens jsonb, detalhe jsonb)`. O `detalhe` traz o item que faltou e o valor devolvido, para `nao_deu`, e o motivo, para `cancelado`.
  - `marcar_email(p_email bigint, p_enviado boolean, p_erro text) returns void`.
- **Mudanças em funções que já existem:**
  - `registrar_pagamento_site`: `create or replace`, copiando a de `20261204140000_pedidos.sql`. Ao virar `pago`, põe `pago` na fila; ao virar `devolvido`, põe `nao_deu` com referência `''`.
  - `pedido_publico`: `create or replace`, copiando a de `20261204150000_pedidos_revisao.sql`.
    - `situacao` também pode ser `pronto`, `atrasado`, `retirado` e `cancelado`; `pago` continua `pago`.
    - Ganha `pronto_em` e `motivo_cancelamento`.
  - `vitrine_produtos` (mais pedidos): conta `situacao in ('pago', 'pronto', 'retirado')`.
  - `avisos_inicio`: `drop` e `create`, copiando a de `20261123160000_balcao_avisos.sql`, com as colunas `pedidos_separar integer` e `pedidos_atrasados integer` (esta é zero para quem não é administrador).
- **Para o visitante:** `procurar_pedido(p_numero bigint, p_email text) returns uuid`, que compara `lower(trim(p_email))` com `cliente_email`; `grant` a anon e authenticated.

- [ ] **Step 1: Teste de banco** `37_pedidos_retirada.test.sql`. Monte um pedido pago pelo caminho da 3.2 (`criar_pedido` e `registrar_pagamento_site`). Os casos:
  - **Pronto e entregar:**
    - funcionária: `marcar_pronto` com item não separado → "Marque todos os produtos antes de avisar o cliente.";
    - separa tudo, marca pronto → `pronto`, e a fila tem `pago` e `pronto`, uma vez cada;
    - `entregar_pedido` → `retirado`;
    - entregar de novo → "O pedido mudou: atualize a página.".
  - **Faltou:**
    - a funcionária não pode → "Só o administrador pode fazer isso.";
    - o administrador marca o item de R$ 9,90 → `pedido_devolucoes` tem 990, a fila tem `nao_deu` com a referência do item, e o saldo não muda;
    - depois, `marcar_pronto` aceita o item em falta como resolvido.
  - **Cancelar:**
    - pedido de 2 itens com 1 em falta; cancelar sem motivo → "Informe o motivo do cancelamento.";
    - com motivo → o saldo da variação que não faltou volta ao valor de antes da venda, com movimentação `devolucao_site` no mesmo lote; a soma das devoluções = total do pedido; a fila tem `cancelado`.
  - **Faltou tudo:** pedido de 1 item → `devolvido`.
  - **Atrasado:** `pronto_em` forçado para 8 dias atrás → aparece em `pedidos_do_painel('atrasados')` e `contagens_pedidos().atrasados = 1`; `pedido_publico` diz `atrasado`.
  - **Procurar pedido:** `procurar_pedido(numero, ' ANA@Exemplo.test ')` acha o código; com o número de outro pedido → `null`.
  - **Visitante:**
    - `anon` não lê `pedido_eventos`, `pedido_devolucoes` nem `pedido_emails`;
    - não executa `pedidos_do_painel`, `marcar_pronto`, `emails_pendentes` nem `devolucoes_a_fazer`;
    - executa `procurar_pedido`.
  - **Mais pedidos:** o pedido `retirado` continua contando.
- [ ] **Step 2:** enviar e ver o vermelho no "Testes do banco".
- [ ] **Step 3:** escrever as duas migrações.
- [ ] **Step 4:** enviar e ver o verde. Trocar `tipos.ts` pelo artefato.
- [ ] **Step 5: Commit** "Pedidos no banco: separar, pronto, entregar, faltou, cancelar e fila de e-mails".

### Task 2: E-mails (Resend) e devoluções parciais

**Files:**
- Create:
  - `src/lib/email/resend.ts` e `src/lib/email/resend.test.ts`;
  - `src/lib/email/modelos.ts` e `src/lib/email/modelos.test.ts`;
  - `src/lib/email/pedidos.ts`.
- Modify:
  - `src/lib/pagamento/mercado-pago.ts`, para que `devolverPagamento(id, valorCentavos?)` aceite valor parcial;
  - `src/lib/pagamento/mercado-pago.test.ts`;
  - `src/lib/pagamento/processar.ts`;
  - `e2e/apoio/mercado-pago-falso.mjs` (as rotas do Resend);
  - `playwright.config.ts` (`RESEND_API_URL=http://localhost:3005` e `RESEND_API_KEY=teste-falso` no `MERCADO_PAGO_DE_TESTE`, renomeado para `SERVICOS_DE_TESTE`);
  - `.env.example`.

**Interfaces:**
- `emailLigado(): boolean`: verdadeiro quando há `RESEND_API_KEY`.
- `enviarEmail(m: { para: string; assunto: string; html: string }): Promise<void>`:
  - POST `${RESEND_API_URL}/emails`, com `Authorization: Bearer` e corpo `{ from, to: [para], subject, html }`;
  - um erro HTTP lança `Error` com o status, nunca com a chave.
- `modeloEmail(e: EmailPendente, site: string): { assunto: string; html: string }`, com `EmailPendente` = as colunas de `emails_pendentes` em camelCase. Os assuntos:
  - `pago`: "Pedido nº 1046 pago: já estamos separando";
  - `pronto`: "Pedido nº 1046 pronto para retirar";
  - `cancelado`: "Pedido nº 1046 cancelado";
  - `nao_deu`: "Pedido nº 1046: não deu para separar".
  - O HTML tem 600 px, Rubik com Arial de reserva, e um botão só, "Acompanhar meu pedido", para `${site}/pedido/${codigo}`.
  - Todo texto vindo do banco passa por `escaparHtml`.
  - Quando há, entram o endereço e o horário da loja, vindos de `vitrine_loja`.
- `enviarEmailsDoPedido(pedidoId: number): Promise<{ enviados: number; falhas: number }>` em `email/pedidos.ts` (`server-only`):
  - lê `emails_pendentes` e manda cada um;
  - chama `marcar_email` com o resultado;
  - nunca lança;
  - sem a chave, não faz nada e devolve zeros.
- `concluirDevolucoes(codigo)`, em `processar.ts`, passa a fazer também as parciais: `devolucoes_a_fazer`, depois `devolverPagamento(pagamentoId, valorCentavos)`, depois `marcar_devolucao_feita`.
- Nova `atualizarPedido(pedidoId: number, codigo: string): Promise<void>`: devoluções primeiro, depois os e-mails. Erros são registrados e não lançam.
- `processarPagamento` chama `enviarEmailsDoPedido` depois de `pago` ou `devolver`.
- **Resend de mentira:**
  - `POST /emails` guarda `{ to, subject, html }` e devolve `{ id }`;
  - `GET /__teste/emails` lista o que foi guardado;
  - `POST /__teste/emails-falham` com `{ falhar }` faz o `POST /emails` responder 500;
  - `/__teste/limpar` também zera os e-mails;
  - a devolução aceita `amount`.

- [ ] **Step 1: Testes unitários:**
  - **`modelos.test`:**
    - o assunto de cada tipo;
    - o HTML de `pronto` tem o link `/pedido/<código>` e "Acompanhar meu pedido";
    - um nome com `<script>` sai escapado;
    - `nao_deu` com item mostra o nome do item e "R$ 9,90".
  - **`resend.test`** (`fetch` falso):
    - corpo e cabeçalhos;
    - um 500 lança sem a chave na mensagem.
  - **`mercado-pago.test`:** `devolverPagamento("99", 990)` manda `{ amount: 9.9 }` e a chave `devolucao-parcial-…` só quando é parcial. Ruling: a chave de idempotência parcial usa o id da `pedido_devolucoes`; a assinatura passa a ser `devolverPagamento(id: string, parcial?: { devolucaoId: number; valorCentavos: number })`.
- [ ] **Step 2:** `npm test` → falha.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npm test && npm run typecheck`, mais o lint dos caminhos → passa.
- [ ] **Step 5: Commit** "E-mails do pedido pelo Resend e devoluções parciais no Mercado Pago".

### Task 3: Tela Pedidos e avisos no Início

**Files:**
- Create:
  - `src/app/(painel)/pedidos/page.tsx`;
  - `src/components/painel/selo-pedido.tsx`;
  - `e2e/pedidos-painel.spec.ts`.
- Modify:
  - `src/app/(painel)/layout.tsx` (item "Pedidos" depois de "Vendas", ícone novo `pedidos` = `ShoppingBag` em `navegacao.ts`; o número de "Para separar" ao lado);
  - `src/lib/mensagens.ts` (`ContagensDoInicio` com `pedidos_separar` e `pedidos_atrasados`; `avisosDoInicio` com "N pedido(s) do site para separar" → `/pedidos` e "N pedido(s) atrasado(s)" → `/pedidos?aba=atrasados`);
  - `src/lib/mensagens.test.ts`;
  - `e2e/apoio/loja.ts` (`pedidoPagoTeste(…)`, que cria um pedido pago direto pelo banco: `criar_pedido` + `registrar_pagamento_site` como dono).

**Interfaces:**
- **Página `/pedidos?aba=separar|prontos|atrasados|retirados|cancelados`** (padrão `separar`):
  - título **Pedidos** e o texto "Pedidos pagos no site. Separe, avise o cliente e entregue no balcão.";
  - abas em pílulas com o número de cada uma (Atrasados em coral);
  - tabela de vidro com **Pedido**, **Quem retira**, **Itens**, **Total**, **Pago em**, **Situação** e **Ação**. A ação é **Separar** (separar), **Entregar** (prontos e atrasados) ou **Abrir** (as outras), e leva a `/pedidos/<número>`;
  - lista vazia: "Nenhum pedido aqui.";
  - nota: "Pronto há mais de 7 dias fica Atrasado. Cancelar e devolver é decisão do administrador.";
  - para o administrador, o link **Faltas para conferir (N)**, quando N > 0, para `/pedidos/faltas` (Task 4).
- `SeloPedido({ situacao, atrasado })` usa o `Selo` do painel com os rótulos "Para separar", "Pronto", "Atrasado", "Retirado", "Cancelado" e "Devolvido".

- [ ] **Step 1: Testes:**
  - **`mensagens.test`:** os dois avisos novos e os links.
  - **`pedidos-painel.spec`:**
    - com 2 pedidos pagos e 1 pronto há 8 dias, a funcionária vê as abas "Para separar 2", "Prontos 0" e "Atrasados 1", e as linhas com "Separar";
    - o Início mostra "2 pedido(s) do site para separar" e, para o administrador, "1 pedido(s) atrasado(s)";
    - o menu mostra **Pedidos**.
- [ ] **Step 2:** vermelho (local no unitário; CI na tela).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** verde.
- [ ] **Step 5: Commit** "Tela Pedidos com abas e avisos no Início".

### Task 4: O pedido no painel (separar, pronto, entregar, faltou, cancelar)

**Files:**
- Create:
  - `src/app/(painel)/pedidos/[numero]/page.tsx`, `acoes.ts`, `itens-para-separar.tsx`, `cancelar.tsx`;
  - `src/app/(painel)/pedidos/faltas/page.tsx`;
  - `e2e/pedido-painel.spec.ts`.
- Modify: `src/lib/mensagens.ts`.

**Interfaces:**
- **Página `/pedidos/[numero]`** (Figma "Pedido 1046 para separar"):
  - O `page` chama `atualizarPedido` antes de ler, para tentar de novo e-mails e devoluções pendentes.
  - **Cabeçalho:** caminho "Pedidos › Pedido nº N", o título "Pedido nº N", o selo e "Pago …".
  - **Cartão Produtos:**
    - progresso "N de M separados";
    - cada item com caixa de marcar ("Separado: <nome>"), foto, nome, detalhe e "Q ×";
    - para o administrador, o botão **Faltou**, com a confirmação "Faltou <nome>? O cliente recebe R$ X de volta." e os botões **Voltar** e **Confirmar falta**;
    - item em falta: riscado, com "Faltou · R$ X devolvidos" (ou "devolução pendente").
  - **Botões de ação:**
    - **Pronto para retirar · avisar o cliente** (sol): desligado enquanto falta marcar;
    - no pronto: **Entregar** (sol), com a confirmação "Confira o número do pedido e o nome de quem vai retirar: <nome>." e **Confirmar entrega**.
  - **Lateral:** **Quem vai retirar**, **Pagamento**, **Histórico** e o bloco tracejado **Só o administrador** com **Cancelar e devolver**. A confirmação (Figma) tem o campo **Motivo**, "O que acontece" e **Cancelar e devolver R$ X**.
  - **Avisos:** "Devolução pendente" quando `devolucao_pendente`; "E-mail ao cliente pendente" quando `email_pendente` ou quando o Resend está desligado ("E-mails desligados").
- **Ações** (`acoes.ts`): `marcarSeparado(item, separado)`, `marcarPronto(pedidoId)`, `entregar(pedidoId)`, `marcarFalta(item)` e `cancelar(pedidoId, motivo)`.
  - Cada uma chama a função do banco, depois `atualizarPedido`, depois `revalidatePath`.
  - Devolvem `{ erro }` com a mensagem do banco ou `{ sucesso }` ("Cliente avisado.", "Pedido entregue.", "Falta registrada.", "Pedido cancelado.").
- **Página `/pedidos/faltas`** (administrador): a tabela de `faltas_do_site`, com **Conferido**, e o texto "O produto faltou na prateleira: confira o estoque dele."

- [ ] **Step 1: Testes de tela** `pedido-painel.spec.ts`, com o Mercado Pago e o Resend de mentira:
  - **Separar e avisar:** a funcionária marca os 2 itens; o pronto liga; ao clicar, aparece "Cliente avisado.", o selo vira "Pronto", e o falso tem 1 e-mail "Pedido nº 1001 pronto para retirar" para `ana@exemplo.test`.
  - **Entregar:** confirmar → "Retirado", e o pedido vai para a aba Retirados.
  - **Faltou:** o administrador marca a falta do item de R$ 9,90 → "Faltou · R$ 9,90 devolvidos". O falso registra uma devolução com `amount` 9.9 e um e-mail "não deu para separar". `/pedidos/faltas` lista o item; **Conferido** tira o item da lista.
  - **Cancelar e devolver:** sem motivo → "Informe o motivo do cancelamento."; com motivo → "Cancelado", o saldo volta e o falso recebe a devolução e o e-mail "cancelado".
  - **Resend fora do ar:** marcar pronto com `emails-falham` ligado → "E-mail ao cliente pendente"; desligar e recarregar → o aviso some e o falso tem o e-mail uma vez só.
  - **Devolução parcial recusada:** `devolucoes-falham` ligado → "Devolução pendente"; desligar e recarregar → "R$ 9,90 devolvidos".
  - **Permissão:** a funcionária não vê **Faltou** nem **Cancelar e devolver**.
- [ ] **Step 2:** vermelho no CI.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** verde.
- [ ] **Step 5: Commit** "Pedido no painel: separar, pronto, entregar, faltou e cancelar e devolver".

### Task 5: Acompanhar e procurar pedido (cliente)

**Files:**
- Create:
  - `src/app/(loja)/pedido/page.tsx` e `acoes.ts` (procurar);
  - `src/components/loja/faixa-situacao.tsx`;
  - `e2e/loja-acompanhar.spec.ts`.
- Modify:
  - `src/app/(loja)/pedido/[codigo]/page.tsx`: as situações novas, a faixa e a chamada a `atualizarPedido` no lugar de `concluirDevolucoes`;
  - `src/lib/mensagens.ts`.

**Interfaces:**
- **Faixa da situação:** `FaixaSituacao({ situacao })` mostra as etapas **Pago → Separando → Pronto → Retirado**, com a atual em destaque (Figma "Faixa da situação"). Em `cancelado` e `devolvido`, mostra só o aviso da situação.
- **Página do pedido:**
  - `pago`: o que já existe, mais "Mandamos a confirmação para o seu e-mail." e a faixa em Separando;
  - `pronto` e `atrasado`: **Pronto para retirar!**, com o número na etiqueta, "Diga no balcão: o número e o nome de quem vai retirar", e o endereço e o horário;
  - `retirado`: **Pedido retirado** e "Obrigado por comprar na Di Boni!";
  - `cancelado`: **Pedido cancelado**, com o motivo e "Devolvemos R$ X pelo Mercado Pago." (ou "Estamos devolvendo…", se pendente).
  - Os textos da 3.2 voltam a prometer o e-mail (S21).
- **Página `/pedido`:**
  - título **Acompanhar pedido**;
  - campos **Número do pedido** e **E-mail da compra**, botão **Ver meu pedido**;
  - se `procurar_pedido` acha, `redirect` para `/pedido/<código>`; senão, "Não achamos um pedido com esse número e e-mail.".
- O rodapé da loja ganha o link **Acompanhar pedido**.

- [ ] **Step 1: Testes de tela** `loja-acompanhar.spec.ts`:
  - procurar com o número e o e-mail `" ANA@exemplo.test "` → abre o pedido;
  - com um número que não existe → "Não achamos um pedido com esse número e e-mail.";
  - pedido pronto → **Pronto para retirar!**, com a faixa em Pronto;
  - pedido retirado → **Pedido retirado**;
  - pedido cancelado → o motivo e "Devolvemos";
  - "Pedido pago!" mostra "Mandamos a confirmação".
- [ ] **Step 2:** vermelho no CI.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** verde.
- [ ] **Step 5: Commit** "Acompanhar e procurar pedido, com a faixa da situação".

### Task 6: Concorrência, manual e registro

**Files:**
- Create:
  - `concorrencia/retirada.test.ts`;
  - no fim, `docs/superpowers/plans/2026-12-05-fase-3-3-pedidos-registro.md`.
- Modify: `docs/manual/loja.md` (seção "Pedidos do site no painel" e "Ligar os e-mails (você faz)"), `README.md`.

- [ ] **Step 1: Concorrência:** pedido `pronto`. A aba A (funcionária) chama `entregar_pedido` e não confirma; a aba B (administrador) chama `cancelar_pedido`, espera a trava, e A confirma. Esperado: B recebe "O pedido mudou: atualize a página."; o pedido fica `retirado`; não há `devolucao_site`.
- [ ] **Step 2:** verde no CI.
- [ ] **Step 3: Manual:**
  - como separar, avisar, entregar, marcar falta e cancelar;
  - o que o cliente recebe;
  - a lista de faltas;
  - **Ligar os e-mails (você faz):**
    1. criar a conta no Resend;
    2. criar uma API Key;
    3. pôr `RESEND_API_KEY` na Vercel (Preview e Production) e publicar de novo;
    4. até a 3.4, os e-mails só chegam ao e-mail do dono da conta do Resend; depois, verificar o domínio próprio e trocar `EMAIL_REMETENTE`.
- [ ] **Step 4:** README: a 3.3 pronta no ramo.
- [ ] **Step 5: Commit** "Pedidos e retirada: teste de concorrência, manual e situação".
