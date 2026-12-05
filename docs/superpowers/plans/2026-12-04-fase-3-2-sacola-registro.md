# Plano 3.2 (sacola e pagamento): registro da execução

Registro gravado durante a execução do [plano 3.2](2026-12-04-fase-3-2-sacola.md). Traz as evidências de teste, as decisões tomadas fora do plano (`Ruling:`), a revisão final e o que ficou para depois (`minor (deferred)`).

## Resultado

Ramo `fase-3-2-sacola`.

- **Migrações novas:**
  - `20261204130000_pedidos_tipos`: tipo de movimentação `venda_site` e situação do pedido.
  - `20261204140000_pedidos`:
    - tabelas `pedidos`, `pedido_itens` e `pedido_pagamentos`, fechadas para o visitante;
    - funções `vitrine_sacola`, `criar_pedido`, `cpf_valido`, `retirar_fefo_site`, `registrar_pagamento_site`, `marcar_pagamento_devolvido` e `pedido_publico`;
    - os pedidos pagos passam a contar nos mais pedidos.
  - `20261204150000_pedidos_revisao`: `devolucao_pendente` na página do pedido e `devolucoes_pendentes`.
- **Telas do site:**
  - Pôr na sacola, na página do produto;
  - Sacola no topo;
  - `/sacola`;
  - `/sacola/dados`;
  - `/pedido/<código>`: pago, esperando o Pix, não aprovado, aguardando, venceu e não deu para separar;
  - `/privacidade`, com texto provisório.
- **Servidor:**
  - Mercado Pago pelo Checkout Pro: `src/lib/pagamento/mercado-pago.ts`;
  - pedido: `pedido.ts`;
  - processamento do pagamento e nova tentativa das devoluções: `processar.ts`;
  - aviso: `/api/mercado-pago/aviso`.
- **Painel:** o histórico do estoque mostra "Venda no site", feita pela "Loja online".
- **Testes:**
  - o Mercado Pago de mentira (`e2e/apoio/mercado-pago-falso.mjs`), que sobe junto com os testes de tela;
  - os testes de banco 35 e 36;
  - o teste de concorrência dos pedidos;
  - os testes de tela da sacola, do pagamento e do pedido.
- **Manual:** `docs/manual/loja.md`, seções 7 (compras pelo site) e 8 (ligar o Mercado Pago).

## Evidências

- **Task 1 (banco):** RED no CI 47412106770 ("function criar_pedido does not exist") → GREEN no 47414305705 (banco 683, `35_pedidos` 42/42). Os tipos gerados foram trocados pelo artefato.
- **Task 2 (Mercado Pago):** RED local (módulo inexistente) → GREEN 10/10. No CI 47414305705, os 172 testes de tela passaram com o falso subindo junto.
- **Task 3 (sacola):** RED no CI 47415055364 (5 testes novos falharam; o "esgotado sem Pôr na sacola" é proteção e já passava). Unitários: 7/7.
- **Tasks 4 e 5 (pagar e pedido):** RED no CI 47417293746 (os 4 testes de pagar e os 7 do pedido falharam sem o código). Unitários dos dados do cliente: 6/6.
- **Task 6 (concorrência):** dois pedidos aprovados ao mesmo tempo para a última unidade: um pago, o outro devolvido, saldo zero. Passou na primeira vez, como o plano previa.
- **Tasks 3 a 6:** GREEN no CI 47420348342 (banco 683, concorrência 17/17, telas 189).
- **Correções da revisão:** RED no CI 47422837601 → GREEN no CI 47423408878 (banco 688, telas 192).

## Decisões tomadas fora do plano

- **Contagem do teste de banco:** `35_pedidos` tem 42 verificações. O plano listava os casos sem contar.
- **Quantidade inválida:** na cotação da sacola, a linha vira "fora" (a tela nunca manda isso). Em `criar_pedido`, a resposta é "Informe uma quantidade de 1 a 999.".
- **Formato da assinatura do aviso:** segue o que se conhece da documentação do Mercado Pago (manifesto id, request-id e ts, em HMAC-SHA256). A página não foi lida inteira, então o formato é conferido no primeiro teste com as chaves de teste. Custo se estiver errado: o aviso real recebe 401, mas a página de volta segura o pedido.
- **Variáveis do Mercado Pago de mentira:** vão pela chave `env` do `webServer` do Playwright, sem mexer no `ci.yml`.
- **Endereço do site para a volta e os avisos:** `NEXT_PUBLIC_SITE_URL`; em produção, o endereço de produção; na prévia, `VERCEL_URL`. Na prévia, os avisos batem no login da Vercel, e a página de volta resolve.
- **Um ciclo de CI para os testes e outro para o código** nas Tasks 3 a 5, como na 3.1. Cada tarefa continua com o seu commit.
- **"Loja online" no histórico:** vem da tela (quem fez está vazio e o tipo é `venda_site`). A visão do extrato não mudou.
- **Teste de tela antigo da 3.1:** exigia que não houvesse "Pôr na sacola" (V25). Agora exige o botão, porque a S1 da 3.2 substitui a V25.
- **Teste unitário antigo da planilha:** o de "mais de 5.000 linhas" passa de 5 s só no computador local; no CI ele passa. Não foi mexido.
- **Assinatura sem janela de tempo** (revisão): o Mercado Pago reenvia o aviso com o `ts` original, e repetir um aviso não muda nada. Isso muda o item 3 do Review Focus ("ts velho → 401").
- **Pagamento aprovado fora de Pix e cartão** (por exemplo, com o saldo do Mercado Pago): vale como pago, e a página mostra "Pago pelo Mercado Pago" em vez de devolver. A preferência já exclui o que dá para excluir.
- **Conferência visual na prévia:** só da sacola vazia no computador, porque o banco de teste da nuvem não tem nenhum produto completo. As telas com produtos foram conferidas pelos testes de tela.
- **Recusados pela revisão (fora do plano):**
  - a sacola deixa estimar o saldo variando a quantidade, o que é inerente à S4;
  - não há limite de uso em pagar e cotar (fica para a 3.4);
  - estorno ou contestação depois de pago fica para a 3.3.

## Revisão final

Revisor independente (subagente opus) sobre a682d21..3c79f6f. Nada crítico. Segundo ele, o núcleo de dinheiro e estoque está correto:
- trava do pedido e dos saldos;
- cada pagamento tratado uma vez só;
- saída só dos lotes do site;
- devolução que pode ser repetida.

A leitura também está fechada para o visitante. Os 4 pontos importantes foram corrigidos, cada um com um teste:

1. **Janela de 10 minutos na assinatura:** podia recusar o reenvio de um aviso verdadeiro e matar a nova tentativa de uma devolução. A janela saiu, e o `ts` é aceito em segundos ou em milissegundos.
2. **Devolução que falha:** a página dizia "Devolvemos" e ninguém tentava de novo. Agora a página mostra "Estamos devolvendo…" enquanto a devolução não sai e tenta de novo toda vez que abre.
3. **Formas além de Pix e cartão:** a preferência passa a excluir a Linha de Crédito e as carteiras, e a página não diz mais "Pago com Pix" quando não foi Pix.
4. **O aviso assinado sozinho não tinha teste:** agora tem, inclusive com o mesmo aviso chegando duas vezes.

Pequenos, deixados para depois (`minor (deferred)`):

- Com o Mercado Pago fora do ar no "Pagar", o pedido fica criado sem pagamento, e cada novo clique cria outro (o número pula).
- Um erro na cotação da sacola não tem mensagem. A lista mostra "Produto", e em Seus dados o esqueleto fica girando.
- No campo de quantidade, "2,5" vira 25 e "1000" vira 100. Com a sacola cheia (50 formas), "Pôr na sacola" diz "Na sacola!" sem pôr.
- Em "Esperando o seu Pix", depois de vencido, "Pagar com cartão" recarrega a página sem mensagem.
- Cartão "em análise" aparece como "Esperando o seu Pix".
- Celular colado com +55 é recusado com "Informe o celular com DDD".
- `external_reference` é o número interno do pedido. Antes da 3.4, trocar pelo código (uuid), para não colidir com outra integração da mesma conta.
- "Retire em até 7 dias depois do aviso de pronto" promete um aviso que só chega na 3.3.
- Abrir um pedido pago antigo esvazia a sacola nova.
- Com mais de 50 linhas, `criar_pedido` responde com a mensagem de quantidade (a tela não chega a esse caso).

Antes da 3.4, com as chaves de teste: conferir o formato real do `x-signature`, se o Mercado Pago aceita excluir as formas listadas e se os avisos para o `notification_url` vêm assinados.
