# Plano 3.3 (pedidos e retirada): registro da execução

Registro gravado durante a execução do [plano 3.3](2026-12-05-fase-3-3-pedidos.md). Traz as evidências de teste, as decisões tomadas fora do plano (`Ruling:`), a revisão final e o que ficou para depois (`minor (deferred)`).

## Resultado

Ramo `fase-3-3-pedidos`.

- **Migrações novas:**
  - `20261205120000_pedidos_retirada_tipos`: situações `pronto`, `retirado` e `cancelado`; tipo de movimentação `devolucao_site`.
  - `20261205130000_pedidos_retirada`:
    - separar, pronto, entregar, faltou, cancelar e devolver;
    - histórico, devoluções parciais e fila de e-mails;
    - faltas para conferir e procurar pedido;
    - avisos do Início;
    - versões novas de `registrar_pagamento_site`, `pedido_publico` e `vitrine_produtos`.
  - `20261205140000_pedidos_retirada_revisao`: correções da revisão final.
- **Painel:**
  - tela **Pedidos** com abas;
  - pedido para separar (separar, pronto, entregar, faltou, cancelar e devolver);
  - **Faltas para conferir**;
  - avisos no Início e item no menu.
- **Site:**
  - a página do pedido com a faixa da situação e as situações pronto, atrasado, retirado e cancelado;
  - o que faltou aparece riscado;
  - **Acompanhar pedido** (`/pedido`, número e e-mail), com link no rodapé.
- **E-mails:** pelo Resend (`src/lib/email/`), quatro modelos, numa fila com reserva e chave de idempotência. Os testes usam o Resend de mentira, no mesmo servidor do Mercado Pago de mentira.
- **Manual:** `docs/manual/loja.md`, seções 9 (pedidos no painel) e 10 (ligar os e-mails).

## Evidências

- **Task 1 (banco):** RED no CI 47547319123 (`marcar_separado` não existe). O pronto falhou no CI 47547622393 por uma regra da 3.2, que foi ajustada. GREEN no CI 47548911251 (banco 731).
- **Tasks 2 a 5:**
  - RED local nos unitários (modelos, Resend, devolução parcial, avisos).
  - Os 11 testes de tela novos falharam sem o código (CI 47551370146).
  - O código deu 8 falhas de teste ou de interação (CI 47551491726), corrigidas.
  - GREEN no CI 47553604982 (banco 731, concorrência 18, telas 203).
- **Revisão final:** RED no CI 47555432656 → GREEN no CI 47555865348 (banco 739, concorrência 19, unitários 245, telas 203). Os tipos foram trocados pelo artefato.

## Decisões tomadas fora do plano

- **O código do pedido no painel:** `pedido_do_painel` devolve o código do pedido para o servidor tentar de novo devoluções e e-mails. A tela não mostra.
- **A regra da 3.2 "pago_em só na situação pago":** virou de um sentido só. Pago, pronto, retirado e cancelado têm a data do pagamento; aguardando não tem; devolvido pode ter ou não. A migração ainda não tinha ido para o banco de teste, então foi corrigida nela mesma.
- **O teste de banco:** guarda os códigos numa tabela temporária antes de agir como funcionária ou administrador, porque quem está logado não lê as tabelas de pedidos.
- **A devolução da falta:** é gravada com o motivo `item:<id>`, para a tela saber se aquela devolução já saiu.
- **O menu sem número:** o item Pedidos não mostra quantos há para separar, porque isso exigiria uma consulta a mais em toda tela do painel. O número está no Início e nas abas.
- **As confirmações:** faltou, entregar e cancelar confirmam na própria tela, como no Figma, sem a janela do navegador.
- **A página do cliente:** acha o pedido pelo código para tentar de novo devoluções e e-mails, sem expor o número interno.
- **A marca de separado:** aparece na hora e é confirmada pelo servidor depois. A caixa desenhada é a caixa de verdade. Antes, o servidor controlava a caixa e o teste ficava marcando e desmarcando.
- **Os testes de cancelar e entregar:** conferem a situação nova, porque a mensagem de sucesso some com o formulário.
- **O limite de tempo** (revisão): as chamadas ao Mercado Pago e ao Resend desistem em 8 s, mas as telas continuam esperando a devolução e o e-mail, para mostrar o estado verdadeiro na hora. Custo: com o serviço pendurado, a tela pode demorar até cerca de 8 s por chamada antes de mostrar "pendente".
- **Recusados pela revisão:**
  - **Devolução parcial de Pix e prazo de idempotência:** são regras do Mercado Pago e do Resend, a conferir com as chaves de teste.
  - **Custo médio:** não é recalculado na volta ao estoque, como no cancelamento do balcão.

## Revisão final

Revisor independente (subagente opus) sobre 3e6ed3b..76ea9ae. Nada crítico. O revisor confirmou:
- a trava única do pedido;
- o cancelamento depois de uma falta, que devolve só o que resta e não devolve ao estoque o que faltou;
- a volta ao estoque nos mesmos lotes, com o custo da saída;
- as permissões e o escape dos e-mails.

Os 5 pontos importantes foram corrigidos, cada um com um teste que falhou antes:

1. **Duas faltas do mesmo item ao mesmo tempo devolviam o valor duas vezes.** Agora o item é lido depois da trava do pedido. Teste de concorrência "falta × falta".
2. **O mesmo e-mail podia sair duas vezes** (o aviso do Mercado Pago e a volta do cliente ao mesmo tempo). Agora cada e-mail é reservado antes de sair e vai com a chave de idempotência do Resend.
3. **Não havia limite de tempo nas chamadas ao Mercado Pago e ao Resend.** Agora há, de 8 s.
4. **As saídas e as voltas do site podiam ser estornadas pelo estoque,** deixando o estoque diferente do pedido. Agora o estorno recusa ("só sai pelo cancelamento do pedido"), e a tela não mostra o botão.
5. **O cliente não via o que faltou, e o "faltou tudo" tinha textos errados.** A página e o e-mail riscam o item, com "Faltou · R$ X devolvidos", e o "faltou tudo" tem texto próprio.

Pequenos, deixados para depois (`minor (deferred)`):

- O histórico do estoque mostra "devolucao_site" sem rótulo e sem quem fez.
- E-mails atrasados podem sair fora de hora. Por exemplo, um "pronto" que falhou sai depois do cancelamento. E, quando a chave do Resend for ligada, os "pago" e "pronto" antigos saem quando o pedido for aberto.
- A chave de idempotência das devoluções parciais é só o número local. Colidiria se o banco de teste e o de produção usassem o mesmo token do Mercado Pago.
- Um erro desconhecido nas ações do pedido aparece como "O pedido mudou: atualize a página.".
- A devolução pendente não guarda tentativas nem o último erro.
- O Acompanhar pedido não limita tentativas (números sequenciais com o e-mail conhecido).
- As abas Retirados e Cancelados não mostram o número, e as listas delas não têm limite.
- A tela Pedidos consulta as faltas também para a funcionária, e o erro vai para o log.
- As faltas para conferir não aparecem no Início.
- "Mandamos a confirmação para o seu e-mail" aparece mesmo com os e-mails desligados.
- O Mercado Pago de mentira aceita devolução de qualquer pagamento, sem limite de valor nem idempotência.
