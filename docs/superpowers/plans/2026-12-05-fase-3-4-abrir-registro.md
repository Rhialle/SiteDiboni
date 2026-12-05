# Plano 3.4 (abrir ao público, preparação): registro da execução

Registro gravado durante a execução do [plano 3.4](2026-12-05-fase-3-4-abrir.md): evidências de teste, decisões tomadas fora do plano (`Ruling:`), a revisão final e o que ficou para depois (`minor (deferred)`).

## Resultado

Ramo `fase-3-4-abrir`. A abertura em si fica para o usuário: o roteiro está em [`docs/manual/abrir-o-site.md`](../../manual/abrir-o-site.md).

**Produção e Google** (`src/lib/loja/publicacao.ts`):

- `AMBIENTE=producao` desliga a entrada de teste e a faixa de teste. Fora dos bancos de teste, o modo de teste também nunca liga.
- `SITE_ABERTO=1` libera o Google, mas só em produção.
- O `robots` libera só a loja.
- O site ganhou `metadataBase` e o endereço oficial do produto e da seção.
- A sacola, o pedido e a busca nunca são indexados.

**Política de privacidade final**, com a razão social (campo novo em Configurações) e o CNPJ. Migração `20261205150000_loja_razao_social`.

**Dinheiro de verdade:**

- A referência do pedido no Mercado Pago passa a ser o código do pedido. A referência numérica antiga só vale fora da produção.
- As chaves de idempotência levam o prefixo do banco.
- Limite de 10 tentativas a cada 10 minutos em "Pagar" e "Acompanhar pedido". O endereço de rede é guardado em HMAC.
- Migrações `20261205160000_tentativas` e `20261205170000_tentativas_revisao`.

**Manuais:**

- `abrir-o-site.md`: custos e os passos 1 a 9, com o passo 3a (fechar o cadastro do banco de produção) e "se der errado".
- `configuracao-dos-ambientes.md`: a tabela das variáveis.
- `loja.md`: seção 6.

## Evidências

- **Task 1:** RED no CI 47567104524 (endereço oficial) → GREEN no CI 47567124922 (tela 205). Unitários 7/7.
- **Task 2:** RED no CI 47567229639 (a coluna da razão social não existia) → GREEN no CI 47567539626 (tela 206).
- **Task 3:** RED no CI 47567631549 (5 unitários, `40_tentativas`, o teste de tela das 10 tentativas) → GREEN no CI 47567902238 (tela 207).
- **Revisão:** RED local e no CI 47571939530 (`40_tentativas` "outros endereços") → GREEN no CI 47572125059: banco PASS, 257 unitários, concorrência 19. A única falha de tela foi o teste antigo do código de barras de produtos, que estourou o tempo e foi rodado de novo.

## Decisões tomadas fora do plano

- **A busca** fica "não indexar, mas seguir os links", para o Google chegar aos produtos por ela. Na prática não muda nada, porque o `robots` bloqueia `/busca`.
- **`enderecoDoSite`** virou atalho para `enderecoDoSiteEmPublicacao`, sem mudar quem já usava.
- **`tipos.ts`** foi atualizado à mão durante as tarefas e trocado pelo artefato do CI.
- **O limite de tentativas** usa uma trava por ação e endereço. Se o banco falhar, a ação passa (não trava a venda) e o erro vai para o log.
- **A tabela de custos** do roteiro traz valores aproximados, com o aviso de conferir no dia.
- **O teste das 10 tentativas** passou a esperar a resposta de cada uma. Ele falhou uma vez porque o laço corria na frente das respostas.
- **Cadastro do banco de produção** (revisão): fechar o cadastro é um passo do roteiro, feito na tela do Supabase antes do passo 5. O botão "Aplicar banco na produção" só leva as migrações, não o `config.toml`.
- **Ficaram de fora da revisão,** por estarem fora do código ou já decididos:
  - o texto jurídico da política;
  - os preços;
  - o comportamento real da Vercel (`x-forwarded-for`, Promote, variáveis por ambiente);
  - as regras do Mercado Pago;
  - muitos clientes no mesmo endereço de rede;
  - o endereço oficial da seção.

## Revisão final

Revisor independente (subagente opus) sobre 75ebf2d..be1ebfc. O código cumpre os 5 pontos do Review Focus. O roteiro tinha um ponto crítico e havia 5 importantes, todos corrigidos:

1. **(Crítico)** O roteiro não fechava o cadastro do banco de produção. Qualquer pessoa poderia criar conta e virar funcionária, ou administradora, antes do dono. Agora há o passo 3a: cadastro desligado, senha mínima de 8, endereço do site e SMTP próprio.
2. Promover uma publicação anterior podia voltar com o banco de teste e o modo de teste ligado. Agora o roteiro manda promover só publicações feitas do dia da abertura em diante.
3. Uma variável compartilhada entre Production e Preview podia apontar as prévias (com o modo de teste) para o banco real. O roteiro agora manda separar por ambiente. Além disso, o modo de teste não liga em nenhum banco que não seja o de teste.
4. As tentativas ficavam guardadas para sempre, com um hash reversível. Agora as velhas saem a cada registro, e o endereço vai em HMAC com a chave secreta do servidor.
5. A referência numérica era aceita em produção, e o processamento da referência não tinha teste. Agora a numérica só vale fora da produção, com testes.

Pequenos, deixados para depois (`minor (deferred)`):

- Os links do roteiro para `/privacidade` quebram no GitHub.
- No passo 6.2, o segredo dos avisos só aparece depois de salvar o endereço. Também falta lembrar de ativar as credenciais de produção.
- O roteiro pressupõe que o ramo já está no `main` (passo 0).
- Um `NEXT_PUBLIC_SITE_URL` sem `https://` quebra o build.
- A política com CNPJ mas sem razão social omite o CNPJ.
- Lacunas da política para o contador ou o advogado conferirem:
  - os dados que vão ao Mercado Pago;
  - o serviço de e-mail fora do Brasil;
  - a base legal da guarda;
  - a ANPD;
  - como atender um pedido de correção ou de exclusão.
- Páginas bloqueadas no `robots` podem aparecer no Google só como endereço. Falta reforçar o "não indexar" no painel e em `/entrar`.
- O limite por endereço não segura IPv6 (agrupar por /64).
- Uma devolução parcial processada e não marcada antes da publicação seria repetida com a chave nova. Isso só acontece no banco de teste.
- O teste "sem razão social" tem o texto do carregamento igual ao texto final.
