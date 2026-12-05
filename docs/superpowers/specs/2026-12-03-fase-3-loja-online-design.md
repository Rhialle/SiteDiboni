# Fase 3: Loja online e retirada

- **Data:** 2026-12-03
- **Situação:** aprovada em 2026-12-03
- **Visão geral do projeto:** [README](../../../README.md) · **Base:** [fase 1](2026-10-21-fase-1-base-design.md) e [fase 2](2026-11-22-fase-2-balcao-design.md)
- **Telas:** arquivo do Figma "Di Boni — Loja online" (https://www.figma.com/design/UBMibXJYe77Tot5i0ab5Gs)

## 1. Objetivo

Abrir a Di Boni na internet: o cliente vê os produtos, escolhe, paga no site (Pix ou cartão) e retira na loja. O site usa **o mesmo estoque do balcão**, então o que aparece como disponível existe na prateleira. O site também é a vitrine da loja: quem não conhece a Di Boni encontra os produtos pelo Google e pelo Instagram.

## 2. Para quem e por quê (conversa com o usuário)

- **Os três públicos:** quem já compra na loja (monta o pedido em casa e só passa para pegar), cliente novo (acha a loja pelo Google ou por indicação) e a vitrine em si (mostrar o que a loja tem).
- **A loja não entrega.** Todo pedido é retirado no balcão.
- **Pagamento antecipado:** o cliente paga no site, antes de retirar.
- A maquininha da loja é **Sipag (Sicoob)**. A Sicoob não oferece de forma clara cobrança online ligada a um site; por isso o site recebe por uma **empresa de pagamento online**.

## 3. Decisões do usuário

| Decisão | Quando |
|---|---|
| O site serve aos três públicos: cliente da loja, cliente novo e vitrine ("os três") | conversa da fase 3, nov./2026 |
| Pagamento **antecipado** no site | conversa da fase 3 |
| Receber por uma **empresa de pagamento online** (caminho 2), e não pelo Pix direto da Sicoob | conversa da fase 3 |
| O fluxo da retirada proposto pelo Claude (seção 7.3), incluindo e-mails, botões Pronto e Retirado, atraso de 7 dias e devolução só por decisão do administrador ("gostei, vamos fazer isso") | conversa da fase 3 |
| Granel no site em **porções fixas** | conversa da fase 3 |
| **Caminho 1**: o site dentro do mesmo sistema e do mesmo banco | conversa da fase 3 |
| Site **muito bonito**, com estudo de cores e de design; telas desenhadas **no Figma**, sem maquetes em HTML | 2026-11-29 |
| Preço das porções de granel **digitado à mão** | 2026-12-03 |
| Direção visual: mistura de **"Balões"** (topo roxo, produtos em balões) com **"Vitrine com etiqueta"** (preço numa etiqueta, como na prateleira) | 2026-11-29 |
| Cartão de crédito só **à vista**, sem parcelamento | 2026-12-04 |
| Pedido do site **sem valor mínimo** | 2026-12-04 |
| As regras da 3.2 propostas pelo Claude (seção 14) ("pode criar") | 2026-12-04 |
| Faltou um produto na hora de separar: **devolve só o que faltou** e o cliente leva o resto | 2026-12-05 |
| As regras da 3.3 propostas pelo Claude (seção 16) ("pode criar") | 2026-12-05 |

As escolhas do Claude que o usuário não corrigiu estão marcadas "(escolha do Claude)" no texto, e a lista está na seção 13.

## 4. Partes da fase 3

| Parte | Entrega |
|---|---|
| **3.1 Vitrine** | página inicial, seções, busca, página do produto, disponível e esgotado, validade mínima, preparação para o Google. Ainda sem sacola nem compra. |
| **3.2 Sacola e pagamento** | sacola, dados do cliente sem conta, Mercado Pago em modo de teste (Pix e cartão), estoque saindo no pagamento, telas de pedido pago, pagamento não aprovado e esperando o Pix |
| **3.3 Pedidos e retirada** | tela Pedidos no painel e avisos no Início, separar, Pronto para retirar, Retirado, atrasados, cancelar e devolver, devolução automática, e-mails, página "Acompanhar pedido" |
| **3.4 Abrir ao público** | política de privacidade, endereço próprio do site, conta real no Mercado Pago, banco de produção, liberar o Google |

Cada parte tem o seu plano. Esta especificação detalha a **3.1** (seção 8), a **3.2** (seção 14), a **3.3** (seção 16) e a **3.4** (seção 18).

## 5. Fora da fase 3

| Fica para depois | Onde |
|---|---|
| Entrega em casa | não previsto |
| Conta de cliente com senha, histórico de compras | não previsto (o cliente acompanha pelo link do e-mail) |
| Aviso automático por WhatsApp | depois; cobra por mensagem e exige cadastro na Meta |
| Nota fiscal das vendas do site | depende do contador (pendência da fase 1); fase 4 ou antes |
| Preço diferente por tipo de cliente | não previsto, salvo pedido da loja |
| Pix direto pela Sicoob | segunda forma de pagamento, se a cooperativa oferecer com taxa melhor |
| Cupom de desconto, frete, avaliações de clientes | não previsto |

## 6. Caminhos considerados

1. **Escolhido (pelo usuário): o site dentro do mesmo sistema.** As páginas públicas ficam no mesmo projeto Next.js e no mesmo banco do painel. O estoque é um só de verdade: a compra do site usa as mesmas regras de banco que já impedem vender a mesma unidade duas vezes no balcão (trava de saldos, estoque nunca negativo). Uma publicação só na Vercel, sem custo novo. Troca: o painel e o site dividem o mesmo projeto, então uma falha numa publicação afeta os dois.
2. **Um site separado, ligado ao mesmo banco.** Isola o público do painel, mas duplica produtos, preços e estoque em código, e são dois projetos para publicar e manter.
3. **Plataforma pronta (Nuvemshop, Shopify) sincronizada com o nosso estoque.** Vitrine bonita rápido, mas tem mensalidade e o estoque passa a existir em dois lugares; um atraso na sincronização vende o que acabou, contra o princípio do projeto.

## 7. Regras da fase inteira

### 7.1 Um estoque só

- **G1.** O site mostra e vende o estoque do sistema, o mesmo do balcão. Não há estoque separado nem reserva para o site.
- **G2.** O site nunca mostra a quantidade exata em estoque, só **Tem na loja** ou **Esgotado** (escolha do Claude: o número muda a cada venda do balcão e expõe o volume da loja).

### 7.2 Pagamento (3.2)

- **G3.** Empresa de pagamento: **Mercado Pago** (escolha do Claude: muitos clientes já têm conta e confiam nele, recebe Pix e cartão, tem modo de teste gratuito). O cartão é digitado na página do Mercado Pago: o site nunca vê nem guarda o número do cartão.
- **G4.** Pix e cartão de crédito. A construção e os testes usam o **modo de teste** do Mercado Pago; a conta real só entra na 3.4.
- **G5.** Antes de mandar o cliente ao pagamento, o site **confere o estoque**. Se dois clientes disputarem a última unidade, o pagamento que chegar depois é **devolvido automaticamente**, com o e-mail "Não deu para separar" (o valor inteiro do pedido). O estoque nunca fica negativo.
- **G6.** Os produtos **saem do estoque na hora em que o pagamento é aprovado**, como uma venda.

### 7.3 Pedidos e retirada (3.3)

- **G7.** Pedido pago aparece na tela nova **Pedidos** do painel e no **Início**.
- **G8.** E-mail ao cliente quando o pagamento é aprovado e quando o pedido fica pronto.
- **G9.** A equipe separa e marca **Pronto para retirar**; no balcão, confere o número e o nome e marca **Retirado**.
- **G10.** Depois de **7 dias** pronto e não retirado, o pedido fica **Atrasado** para o administrador. **Cancelar e devolver** é sempre decisão do administrador: a devolução sai pelo Mercado Pago e os produtos voltam ao estoque. Nada é cancelado sozinho (a única devolução automática é a da regra G5).
- **G11.** Página **Acompanhar pedido** sem senha, pelo link do e-mail ou pelo número do pedido com o e-mail da compra.

### 7.4 Cliente e dados pessoais (3.2 e 3.4)

- **G12.** Sem conta e sem senha. Na compra, o cliente informa **nome, e-mail, celular e CPF** (o Mercado Pago pede o CPF) (escolha do Claude).
- **G13.** Pela LGPD, o site guarda só o necessário para o pedido e tem a página **Política de privacidade**, com aceite na compra.
- **G14.** Dados reais de clientes só no banco de produção. O site só abre ao público com o banco de produção (3.4).

### 7.5 Visual

- **G15.** As telas do Figma são a referência visual: cores da marca com papel fixo (uva no topo, sol só na ação principal, magenta em pôr na sacola, tinta no texto e nos preços, menta só nas boas notícias), títulos em **Bagel Fat One**, o resto em **Rubik**, preço em etiqueta.
- **G16.** Texto sobre o verde menta é sempre escuro (tinta): branco no menta não passa no contraste.
- **G17.** Celular primeiro: botões e campos com pelo menos 44 px, ação principal fixa embaixo da tela no celular.

## 8. Regras da 3.1 Vitrine

### 8.1 Endereços

- **V1.** O site ocupa o endereço raiz. Hoje `/` manda para `/entrar`; passa a ser a página inicial da loja. O painel continua nos endereços de hoje (`/inicio`, `/balcao`, `/produtos`…) e a equipe entra por `/entrar`.
- **V2.** Páginas da 3.1 (nomes finais ficam para quem constrói, desde que não colidam com o painel):
  - página inicial: `/`;
  - seção: `/secao/<nome-da-categoria>` e subcategorias dentro dela;
  - produto: `/produto/<nome-do-produto>-<identificador curto>` (escolha do Claude: legível para o Google e estável se o nome mudar, porque o identificador é que manda);
  - busca: `/busca?q=…`.

### 8.2 O que aparece

- **V3.** Aparecem só os produtos **ativos** (situação `ativo` em `produtos_com_situacao`: categoria, foto, NCM e uma variação ativa com forma de venda ativa). Incompleto ou inativo não aparece.
- **V4.** De cada produto aparecem as **variações ativas** e as **formas de venda ativas que não são granel pesado na hora** (`peso_variavel = false`). O granel entra pelas porções fixas cadastradas como formas (ex.: "Porção de 100 g", fator 100).
- **V4a. Cadastro das porções (entra na 3.1).** Hoje a ficha do produto vendido por peso só edita o "Granel" (preço do kg). A 3.1 acrescenta, na mesma ficha, as **porções**: nome, gramas e preço, ativar e desativar. O **preço da porção é digitado à mão** (decisão do usuário, 2026-12-03): a loja arredonda e pode cobrar a embalagem; quando o preço do kg muda, a ficha lembra de conferir as porções. A porção é uma forma de venda comum, então aparece também no balcão, onde a funcionária pode vender a porção já embalada ou pesar no granel como hoje (escolha do Claude: não precisa de marcação "só no site").
- **V5.** **Seções** são as categorias de primeiro nível, na ordem do cadastro; as **subcategorias** são as filhas. Seção sem nenhum produto ativo não aparece.

### 8.3 Disponível e esgotado

- **V6.** Uma forma de venda está **disponível** quando o saldo vendável da variação é pelo menos o fator da forma (ex.: Pacote com 100 precisa de 100 unidades; Porção de 250 g precisa de 250 g).
- **V7.** **Saldo vendável:** a soma dos saldos dos lotes da variação. No produto que controla validade, só contam os lotes com validade a pelo menos **N dias** de hoje, com N em Configurações, **30** de padrão (validade mínima para venda online). Lote vencido ou perto de vencer continua no balcão, que tem as regras dele.
- **V8.** Variação sem nenhuma forma disponível fica **Esgotada**; produto com todas as variações esgotadas fica **Esgotado**. Esgotado **continua aparecendo**, apagado e sem ação de compra, para o cliente saber que a loja trabalha com ele e para o Google.
- **V8a. De que lote sai a venda do site (3.2).** A venda do site tira do estoque pelo vencimento, como o balcão, mas **só dos lotes que contam para o site** (V7). Assim o que o site disse que tinha é o que sai, e o cliente nunca leva produto perto de vencer. Por isso a conta do saldo vendável da 3.1 fica num lugar só do banco, para a 3.2 usar a mesma regra ao separar os lotes (escolha do Claude).
- **V9.** O que o site mostra de disponibilidade é sempre atual: uma venda no balcão reflete no site em segundos, não em horas, mesmo que o resto da página esteja em cache.

### 8.4 Preço

- **V10.** O preço de cada forma vem do cadastro. As **faixas de preço por quantidade** aparecem na página do produto como "Leve mais, pague menos" (ex.: 1 a 4 pacotes R$ 15,00 cada; 5 a 9, R$ 13,50; 10 ou mais, R$ 12,90).
- **V11.** Em produto vendido por unidade com fator maior que 1, aparece também o preço de cada unidade ("R$ 0,15 cada forminha"). Em porções de granel, não.

### 8.5 Página inicial

- **V12.** Topo com marca, busca e (a partir da 3.2) sacola; faixa de confiança ("Pague com Pix ou cartão · Retire separado na loja · Avisamos por e-mail"); vitrine roxa com o lema da loja ("Tudo para sua festa em um só lugar") e produtos em balões com o preço na etiqueta; as seções; **Os mais pedidos**; "Como funciona a retirada"; "Passe na loja" (endereço, horário, Instagram); rodapé.
- **V13.** **Os mais pedidos:** os 8 produtos disponíveis que mais saíram em vendas nos últimos 90 dias (balcão e, depois, site). Sem vendas suficientes, completa com os produtos ativos mais novos (escolha do Claude).
- **V14.** Endereço, horário e contato da loja vêm de **Configurações** (campos novos), para a loja mudar sem programar.

### 8.6 Seção (lista)

- **V15.** Cabeçalho com nome e descrição da seção, subcategorias em pílulas, filtros e ordem, grade de produtos. A **descrição da seção** é um campo novo e opcional da categoria, editado na tela Categorias; sem descrição, o cabeçalho mostra só o nome e a contagem. A cor de fundo de cada seção e os desenhos do cabeçalho ficam no código, seguindo o Figma, sem cadastro (escolha do Claude).
- **V16.** Filtros: **Só o que tem na loja** (desligado por padrão, para o esgotado aparecer, conforme V8) e as aptidões do produto (vai ao forno, para alimentos, freezer, micro-ondas), só as que existem nos produtos da seção.
- **V17.** Ordem: mais pedidos (padrão), menor preço, maior preço, de A a Z. O preço de comparação é o da menor forma disponível.
- **V18.** A lista carrega em blocos com **"Mostrar mais produtos"** ("Mostrando 8 de 31"), em vez de páginas numeradas. No celular, filtros e ordem abrem numa gaveta que sobe de baixo, com "Ver N produtos".

### 8.7 Busca

- **V19.** Procura no nome do produto, no nome da variação, no código interno e no código de barras.
- **V20.** **Tolerante a erro de digitação** (ex.: "granuado" acha granulado) e sem diferença entre maiúsculas, minúsculas e acentos (escolha do Claude, com custo: precisa de busca por semelhança no banco).
- **V21.** **Sugestões ao digitar:** até 3 produtos (foto, nome com o trecho digitado em destaque, preço, esgotado apagado), a seção mais provável e "Ver os N resultados". Funciona com o teclado (setas, Enter, Esc).
- **V22.** **Sem resultado:** nunca beco sem saída. Mostra "Não achamos “…”", sugere uma palavra só, buscas parecidas (pela V20) e as seções; oferece falar com a loja; e mostra os mais pedidos.

### 8.8 Página do produto

- **V23.** Fotos (até 8, a primeira grande), nome, código interno, selos das aptidões, preço na etiqueta com a forma ("o pacote com 100"), faixas de preço, escolha de variação (pelos atributos, ex.: Cor) e de forma (Embalagem ou Porção), disponibilidade, quadro da retirada, descrição, medidas (comprimento, largura, altura, capacidade, quando cadastradas) e **Combina com** (as compatibilidades do cadastro).
- **V24.** Variação ou forma esgotada aparece riscada e não pode ser escolhida.
- **V25.** Na 3.1 a página **não tem** quantidade nem "Pôr na sacola"; eles entram na 3.2. Até lá, a área de compra mostra só a disponibilidade e o quadro da retirada.

### 8.9 Google e compartilhamento

- **V26.** Cada página tem título e descrição próprios, imagem para compartilhar (a foto do produto ou a vitrine) e dados de produto que o Google entende (nome, preço, disponibilidade).
- **V27.** Mapa do site (`sitemap.xml`) com seções e produtos ativos.
- **V28.** **Até a 3.4, o site pede ao Google para não indexar** (em todo ambiente). Abrir para o Google é um passo da 3.4, junto com o domínio próprio.

### 8.10 Segurança e desempenho

- **V29.** O site lê o catálogo **sem login**, mas só pelo que foi feito para ele: funções ou visões no banco que devolvem apenas os campos públicos (nome, descrição, preço, faixas, variações, fotos, aptidões, medidas, compatibilidades, disponível ou esgotado). **Custo, fornecedor, saldo exato, lote, NCM, CEST e histórico nunca saem.** As tabelas continuam fechadas para quem não está logado.
- **V30.** As fotos vêm do bucket público `fotos-produtos` que já existe.
- **V31.** As páginas do catálogo podem ficar em cache; a disponibilidade segue a V9.

### 8.11 Modo de teste

- **V32.** Com `ENTRADA_DE_TESTE=1`, o site mostra a faixa "Site de teste: os produtos e preços não são reais", e nunca é indexado.

## 9. Restrições

- Todo dado novo no banco nasce por migração nova; o que já está no banco de teste muda por migração nova, sem editar a antiga.
- Telas: componente síncrono com `<Suspense>` em volta do assíncrono; textos em `src/lib/mensagens.ts`; Next.js 16 (ler `node_modules/next/dist/docs/` antes de usar uma API).
- Dados reais da loja nunca no banco de teste; o repositório é público.
- As fontes Bagel Fat One e Rubik servidas pelo próprio site.
- Playwright localiza por texto, papel e rótulo; mudar texto visível exige ajustar os testes.

## 10. Riscos

| Risco | Como fica |
|---|---|
| Expor dados internos (custo, saldo) a quem não está logado | V29: acesso público só pelas funções feitas para o site, com teste de banco que confere que um visitante não lê as tabelas |
| O site mostrar disponível o que acabou no balcão | V9 e, na compra, a conferência da G5 |
| O Google indexar o site de teste ou antes da hora | V28 e V32 |
| Painel e site no mesmo projeto: um erro derruba os dois | testes de tela dos dois em todo envio, como hoje |
| Fotos reais ainda não existem | o site funciona com as fotos cadastradas; as telas do Figma usam desenhos no lugar |

## 11. O que fica para quem constrói

- Os nomes exatos dos endereços (V2), desde que não colidam com o painel.
- Como montar o acesso público (V29): funções `security definer` com `grant` para o papel anônimo, ou visões; e como testar isso no pgTAP.
- Como fazer a busca tolerante (V20): por exemplo, a extensão de semelhança do Postgres; o limite de semelhança.
- Como separar o que fica em cache do que é sempre atual (V9, V31) com o Cache Components.
- O desenho dos campos novos de Configurações (validade mínima do site, endereço, horário, contato) e onde ficam na tela de Configurações.
- Como gerar o identificador curto do produto no endereço (V2).
- Como trazer o desenho do Figma para o código (tokens de cor, componentes). As cores, as letras e as regras visuais estão na seção 7.5 e no quadro "Base da marca" do Figma; o plano do Figma (Starter) limita as chamadas do conector, então quem constrói lê as telas da 3.1 uma vez, guarda as medidas e não depende de voltar ao Figma a cada tarefa.

## 12. Como saber que deu certo (3.1)

- **Banco (pgTAP):** um visitante sem login não lê nenhuma tabela; as funções do site não devolvem custo nem saldo; produto incompleto ou inativo não aparece; forma granel pesada na hora não aparece; disponível e esgotado pelo fator da forma; lote com validade abaixo do mínimo não conta; mudar o mínimo em Configurações muda o resultado; busca acha com erro de digitação, sem acento e pelo código de barras.
- **Tela (Playwright):** a página inicial mostra seções e mais pedidos; a seção filtra e ordena; a busca sugere ao digitar e trata o sem resultado; a página do produto mostra faixas, escolhas e esgotado riscado; uma venda no balcão do último item deixa o produto Esgotado no site; o site de teste mostra a faixa e não é indexado.
- **Visual:** a página inicial, a seção, a busca e o produto conferidos contra o Figma, no computador e no celular.

## 13. Escolhas do Claude, para conferir

1. O site mostra só "Tem na loja" ou "Esgotado", nunca a quantidade (G2).
2. Mercado Pago como empresa de pagamento (G3).
3. Sem conta: nome, e-mail, celular e CPF na compra (G12).
4. Validade mínima de 30 dias para o site, mudável em Configurações (V7).
5. Esgotado continua visível; o filtro "Só o que tem na loja" vem desligado (V8, V16).
6. Os mais pedidos pelas vendas dos últimos 90 dias (V13).
7. Busca tolerante a erro de digitação (V20).
8. Endereço do produto com nome e identificador curto (V2).
9. Na 3.1 ainda não há sacola: a página do produto mostra só a disponibilidade (V25).
10. Até a 3.4, nada é indexado pelo Google (V28).
11. O cadastro das porções entra na 3.1, e a porção aparece também no balcão (V4a).
12. A venda do site sai só dos lotes que contam para o site (V8a).
13. A descrição da seção é um campo novo e opcional; cores e desenhos das seções ficam no código (V15).

## 14. Regras da 3.2 Sacola e pagamento

Detalhadas em 2026-12-04. As decisões do usuário estão na seção 3; o resto é proposta do Claude que o usuário aprovou ("pode criar"). Telas de referência no Figma, página "Produto e compra": Sacola, Seus dados e pagamento, Pedido confirmado, Pagamento não aprovado e Esperando o Pix.

### 14.1 Sacola

- **S1.** A página do produto ganha a **quantidade** (de 1 a 999) e o botão **Pôr na sacola** (magenta, G15) para a forma escolhida, se ela estiver disponível. Forma esgotada não tem o botão. O topo do site mostra a sacola com o número de itens.
- **S2.** Sem conta, a sacola fica **guardada no navegador** do cliente (forma e quantidade). Preço e disponibilidade são lidos do banco cada vez que a sacola aparece, nunca do que ficou guardado.
- **S3.** Cada linha da sacola mostra a quantidade, o preço de cada um pela faixa (V10) e o total da linha. Se a forma tem uma faixa seguinte, aparece a dica "Leve mais N e cada um sai por R$ X".
- **S4.** Item que esgotou ou saiu do site fica marcado e **só pode ser tirado**. Quantidade maior do que a loja tem aparece como "Não temos essa quantidade agora", **sem dizer quanto tem** (G2). Enquanto houver um desses, a sacola não segue para o pagamento.

### 14.2 Seus dados

- **S5.** Sem conta (G12): **nome de quem vai retirar**, **e-mail**, **celular** (com DDD) e **CPF**, este conferido pelos dígitos. Mais a caixa de **aceite da política de privacidade** (G13). Na 3.2 a página `/privacidade` tem um texto provisório; o texto final entra na 3.4.
- **S6.** Os dados do cliente ficam só no pedido. Nenhum visitante lê pedidos: as tabelas ficam fechadas, como as do catálogo (V29).

### 14.3 Pagar

- **S7.** Ao pagar, o servidor **recalcula os preços no banco** (forma, faixas) e confere o **saldo vendável do site** (V7) de cada variação, somando as linhas da mesma variação. Se o total mudou desde a sacola, a sacola volta com os preços novos e o aviso "Os preços mudaram"; se falta produto, volta com a linha marcada (S4).
- **S8.** Com tudo certo, nasce o **pedido** "Aguardando pagamento", com número próprio (a partir de 1001, separado das vendas do balcão), um código secreto para a página do pedido e **validade de 30 minutos**. O preço fica o do momento em que o cliente clicou em pagar. O estoque **não é reservado** (G1).
- **S9.** O cliente vai para a **página do Mercado Pago** (Checkout Pro) e volta para a página do pedido. No Mercado Pago aparecem só **Pix** e **cartão de crédito à vista** (sem boleto, débito nem parcelas). O pedido vai como um item só ("Pedido nº 1046 na Di Boni") com o total, para não haver diferença de centavos.

### 14.4 Quando o Mercado Pago responde

- **S10.** O aviso do Mercado Pago chega num endereço do site. O site **confere a assinatura** do aviso e **pergunta ao Mercado Pago** pelo pagamento; nunca confia no que o aviso diz. A página de volta do cliente faz a mesma pergunta, para o pedido andar mesmo se o aviso atrasar.
- **S11.** **Aprovado**, do valor certo, para um pedido aguardando: os produtos **saem do estoque** pelo vencimento, **só dos lotes que contam para o site** (V8a), com o custo do momento, como uma venda; o pedido fica **Pago**, com a forma (Pix ou cartão) e a hora.
- **S12.** **Aprovado, mas falta produto** (alguém levou no balcão ou em outro pedido): nada sai do estoque, o pedido fica **Devolvido: não deu para separar** e o site pede ao Mercado Pago a **devolução do valor inteiro** (G5). O e-mail desse caso entra na 3.3.
- **S13.** O mesmo aviso repetido **não muda nada** (cada pagamento é tratado uma vez só). Um segundo pagamento aprovado para um pedido que já foi pago, ou um pagamento de valor diferente do pedido, é **devolvido**.
- **S14.** **Recusado:** o pedido continua aguardando enquanto vale, e o cliente pode **tentar de novo** no mesmo pedido. **Pendente** (Pix gerado e não pago): o pedido continua aguardando.
- **S15.** Passados os 30 minutos sem pagamento, o pedido aparece como **Não pago** e nada sai do estoque. Um Pix gerado antes e pago depois ainda é aceito, pelas regras S11 e S12.

### 14.5 Páginas de volta

- **S16.** A página do pedido (`/pedido/<código>`) mostra, conforme a situação:
  - **Pedido pago!** (número na etiqueta, o que comprou, como retirar, endereço e horário de Configurações). A sacola do navegador é esvaziada.
  - **Esperando o seu Pix:** confere o pagamento sozinha a cada poucos segundos, com "Abrir o Pix de novo" e "Pagar com cartão".
  - **O pagamento não foi aprovado:** "Tentar de novo com cartão" e "Pagar com Pix".
  - **Não pago** (venceu): "Montar a sacola de novo".
  - **Devolvido: não deu para separar.**
- **S17.** Até a 3.3, a página não promete e-mail ("Mandamos a confirmação" fica de fora) e não tem "Acompanhar meu pedido".

### 14.6 Loja, chaves e testes

- **S18.** Os **mais pedidos** (V13) passam a contar também os pedidos pagos do site.
- **S19.** No histórico do estoque, a saída aparece como venda do site, com o número do pedido e "Loja online" no lugar de quem fez. A tela Pedidos do painel é da 3.3.
- **S20.** As chaves do Mercado Pago (de teste até a 3.4) ficam só no servidor, em variáveis que **o usuário cola na Vercel**; o Claude nunca vê nem guarda chaves. Sem elas, o botão de pagar mostra "O pagamento online ainda não está ligado".
- **S21.** Os testes automáticos usam um **Mercado Pago de mentira**, que aprova, recusa, deixa pendente e devolve. O teste no modo de teste de verdade fica para quando as chaves estiverem na Vercel.

## 15. Como saber que deu certo (3.2)

- **Banco (pgTAP):** o pedido recalcula o preço e confere o saldo do site; a aprovação tira só dos lotes que contam para o site; aprovação sem saldo devolve e não mexe no estoque; o mesmo pagamento duas vezes não tira duas vezes; segundo pagamento e valor diferente são devolvidos; um visitante não lê pedidos nem chama as funções de pagamento.
- **Concorrência:** dois pedidos aprovados ao mesmo tempo para a última unidade: um fica pago, o outro devolvido, e o saldo nunca fica negativo.
- **Tela (Playwright, com o Mercado Pago de mentira):** pôr na sacola, mudar a quantidade, dica da faixa, item esgotado só sai; dados com CPF inválido; pagar e ver Pedido pago com o estoque baixado; recusado e tentar de novo; Pix pendente que depois aprova; preço que mudou; última unidade vendida no balcão antes da aprovação (devolvido).
- **Visual:** sacola, seus dados e as páginas de volta conferidas contra o Figma, no computador e no celular.

## 16. Regras da 3.3 Pedidos e retirada

Detalhadas em 2026-12-05. A decisão do usuário está na seção 3 (faltou um produto: devolve só o que faltou); o resto é proposta do Claude que o usuário aprovou ("pode cria"). Telas de referência no Figma: "Acompanhar pedido", "Procurar pedido", a "Faixa da situação" e os quatro e-mails (página "Produto e compra"); "Pedidos no painel" (lista, pedido para separar, cancelar e devolver, celular), no estilo do painel (DESIGN.md).

### 16.1 Situações do pedido pago

- **P1.** Depois de pago (S11), o pedido passa por: **Separando** → **Pronto para retirar** → **Retirado**. Fora do caminho: **Cancelado** (pelo administrador) e **Devolvido: não deu para separar** (S12, ou quando faltou tudo). **Atrasado** não é uma situação gravada: é o pronto há mais de **7 dias** sem retirada (G10).
- **P2.** Cada mudança guarda quem fez e quando, e aparece no **histórico** do pedido.

### 16.2 Tela Pedidos (painel)

- **P3.** Tela nova **Pedidos** no menu, com as abas **Para separar**, **Prontos**, **Atrasados** (em vermelho), **Retirados** e **Cancelados**, cada uma com o número de pedidos. Cada linha: número, nome de quem vai retirar, quantidade de itens, total, pago em, situação (selo) e a ação (Separar, Entregar ou Abrir).
- **P4.** No **Início**, o aviso "N pedido(s) do site para separar" para todos e "N pedido(s) atrasado(s)" para o administrador.
- **P5.** A funcionária e o administrador **separam** e **entregam**. **Faltou** e **Cancelar e devolver** são **só do administrador**.

### 16.3 Separar

- **P6.** A tela do pedido lista os produtos (foto, nome, variação, forma e quantidade) com uma **caixa de marcar** cada um e o progresso "N de M separados". As marcas ficam gravadas: outra pessoa pode continuar a separação.
- **P7.** **Pronto para retirar · avisar o cliente** só liga quando todos os itens estão marcados ou saíram por falta. Ao marcar pronto, o cliente recebe o e-mail "Pronto para retirar".
- **P8.** A lateral mostra **Quem vai retirar** (nome, celular e e-mail, só no painel), **Pagamento** (Pix ou cartão, valor, pago em) e o **Histórico**.

### 16.4 Faltou um produto

- **P9.** O administrador marca um item como **Faltou** (decisão do usuário). O Mercado Pago **devolve só o valor daquele item** (devolução parcial) e o cliente recebe o e-mail "Não deu para separar" explicando o que faltou e quanto volta.
- **P10.** As unidades que faltaram **não voltam ao estoque** (não estavam na prateleira): ficam registradas como **"Faltou no pedido do site"**, numa lista para o administrador conferir o estoque daquele produto (como as vendas sem saldo do balcão).
- **P11.** Se faltaram todos os itens, o pedido fica **Devolvido: não deu para separar**.

### 16.5 Entregar

- **P12.** No balcão, a funcionária confere o **número do pedido** e o **nome de quem vai retirar** e marca **Retirado**. Só pedido pronto (ou atrasado) pode ser entregue.

### 16.6 Cancelar e devolver

- **P13.** Só o administrador, com **motivo** obrigatório e uma confirmação que mostra o valor, o que acontece e o botão "Cancelar e devolver R$ X". Vale para pedido separando, pronto ou atrasado (não para retirado).
- **P14.** O valor **ainda não devolvido** volta pelo Mercado Pago; os produtos que saíram e não faltaram **voltam ao estoque nos mesmos lotes** de onde saíram (estorno das saídas); o cliente recebe o e-mail "Cancelado".
- **P15.** Nada é cancelado sozinho (G10). Uma devolução que falha fica pendente e é tentada de novo (como na 3.2), e o painel mostra "Devolução pendente".

### 16.7 E-mails

- **P16.** Saem pelo **Resend** (decisão da fase 1), com o remetente da loja: **Pedido pago** (no pagamento aprovado), **Pronto para retirar**, **Cancelado** e **Não deu para separar** (devolução automática da 3.2 e faltou um produto). Seguem o Figma: 600 px, Rubik com Arial de reserva, um botão só ("Acompanhar meu pedido"), o número do pedido e o que foi comprado.
- **P17.** Um e-mail que falha não impede a mudança do pedido: fica registrado e é tentado de novo. Cada e-mail sai uma vez só por pedido e tipo.
- **P18.** A chave do Resend fica só no servidor, numa variável que **o usuário cola na Vercel** (o Claude nunca vê). Enquanto o site não tem endereço próprio (3.4), o Resend só entrega para o e-mail do dono da conta. Sem a chave, os e-mails não saem e o painel avisa "E-mails desligados".
- **P19.** Os testes automáticos usam um **Resend de mentira**, que guarda os e-mails para o teste conferir.

### 16.8 Acompanhar pedido

- **P20.** A página do pedido (`/pedido/<código>`, link do e-mail) passa a mostrar a **faixa da situação** (Separando, Pronto, Atrasado, Retirado, Cancelado) e, no pronto, as instruções da retirada. **Procurar pedido** (`/pedido`): o cliente digita o **número** e o **e-mail da compra** e vai para a página do pedido; dados que não batem dão sempre a mesma resposta ("Não achamos um pedido com esse número e e-mail"), sem dizer qual dos dois está errado.
- **P21.** As páginas da 3.2 voltam a prometer o e-mail ("Mandamos a confirmação para …") e o "Acompanhar meu pedido".

## 17. Como saber que deu certo (3.3)

- **Banco (pgTAP):** só pedido pago entra em separação; pronto só com tudo marcado ou em falta; entregar só pronto; faltou e cancelar só pelo administrador; faltou registra a falta sem voltar ao estoque e manda devolver o valor do item; cancelar estorna as saídas nos mesmos lotes e manda devolver o que falta; atrasado depois de 7 dias; a procura pelo número com e-mail errado não acha; o visitante não lê pedidos.
- **Tela (Playwright, com o Mercado Pago e o Resend de mentira):** a lista com abas e o aviso no Início; separar marcando e o pronto que manda o e-mail; entregar; faltou um item com devolução parcial e o e-mail; cancelar e devolver com o estoque de volta; a página do cliente com a faixa da situação; procurar pedido.
- **Visual:** a tela Pedidos e o pedido para separar conferidos contra o Figma, no computador e no celular.

## 18. Regras da 3.4 Abrir ao público

Detalhadas em 2026-12-05. Decisão do usuário: a abertura espera ele poder pagar a **Vercel Pro** (o plano grátis da Vercel não permite uso comercial) e o **Supabase Pro** (o banco grátis pausa depois de uma semana com pouco uso e permite só 2 projetos). Por isso a 3.4 **deixa tudo pronto no código e no roteiro**, e a abertura é um passo do usuário. O resto é proposta do Claude aprovada ("pode criar"). A **nota fiscal das vendas do site** continua com o contador (seção 5) e entra no roteiro só como item a conferir antes de abrir.

### 18.1 Produção e modo de teste

- **A1.** Uma variável **`AMBIENTE=producao`** marca o site de verdade (na Vercel, só em Production do projeto da loja). Com ela, a **entrada de teste fica desligada de vez**, mesmo que `ENTRADA_DE_TESTE=1` tenha ficado esquecida, e a faixa "Site de teste" nunca aparece. Sem ela, tudo segue como hoje.

### 18.2 Google

- **A2.** Uma variável **`SITE_ABERTO=1`** libera o Google, e só tem efeito junto com `AMBIENTE=producao`. Com as duas, o `robots.txt` permite as páginas da loja (início, seções, produtos e privacidade), continua bloqueando o painel, a sacola, o pedido, a busca e as rotas internas, e aponta o `sitemap.xml`; as páginas da loja deixam de pedir "não indexar" (sacola, pedido e busca continuam pedindo). Sem as duas, nada é indexado, como hoje (V28).
- **A3.** O endereço do site vem de `NEXT_PUBLIC_SITE_URL`. Cada página de seção e de produto declara o seu **endereço oficial** (`canonical`), montado com o nome atual, para um endereço com outro nome antes do identificador não contar como outra página.
- **A4.** A página "não encontrada" que aparece depois de a página começar a ser enviada responde com o status 200, mas o Next.js põe "não indexar" nela (comportamento documentado do Next.js 16); isso basta para o Google.

### 18.3 Política de privacidade

- **A5.** O texto provisório dá lugar ao texto final, em linguagem simples, com: quem trata os dados (nome da loja, **razão social** e **CNPJ** de Configurações, e o contato); que dados e para quê (nome, e-mail, celular e CPF, para o pedido, o pagamento e a retirada); a base da LGPD (execução do pedido, a pedido do cliente); quem mais recebe (Mercado Pago, o serviço de e-mail e os serviços que hospedam o site e o banco); por quanto tempo (enquanto a lei exigir guardar o registro da venda); os direitos do cliente (ver, corrigir, apagar o que a lei permitir, saber com quem foi compartilhado) e como pedir; que o site não usa cookies de propaganda (a sacola fica só no navegador). Configurações ganha o campo **Razão social**. A data da última atualização aparece no texto. O roteiro lembra de pedir ao contador (ou a um advogado) que leia o texto antes de abrir.

### 18.4 Acertos para o dinheiro de verdade

- **A6.** A referência do pedido enviada ao Mercado Pago passa a ser o **código do pedido** (o código secreto), e não o número sequencial; um pagamento que não traz um código conhecido é ignorado. As referências numéricas antigas, do modo de teste, continuam aceitas.
- **A7.** As chaves que impedem devolver duas vezes ganham o **prefixo do banco** em uso, para o banco de teste e o de produção nunca se confundirem.
- **A8.** **Limite de tentativas:** "Acompanhar pedido" e "Pagar" aceitam até **10 tentativas a cada 10 minutos** por endereço de rede; passando disso, a tela diz "Muitas tentativas. Espere alguns minutos e tente de novo."

### 18.5 O dia da abertura

- **A9.** O manual **"Abrir o site ao público"** traz o roteiro, na ordem, com o que conferir em cada passo:
  1. Conferir com o contador a nota fiscal das vendas do site e o texto da política de privacidade.
  2. Contratar a Vercel Pro e o Supabase Pro; criar o banco de produção em **São Paulo** (`sa-east-1`).
  3. Pôr as chaves do banco de produção no GitHub e rodar "Aplicar banco na produção".
  4. Registrar o domínio no registro.br e ligá-lo à Vercel.
  5. Na Vercel (Production): chaves do banco de produção, `AMBIENTE=producao`, `NEXT_PUBLIC_SITE_URL` com o domínio, chave real do Mercado Pago e do Resend, `EMAIL_REMETENTE` com o domínio; apagar `ENTRADA_DE_TESTE`.
  6. Verificar o domínio no Resend; cadastrar o endereço de avisos no Mercado Pago real.
  7. Criar o primeiro administrador; preencher Configurações (razão social, CNPJ, endereço, horário, contato); cadastrar o catálogo real pela planilha e as fotos; dar entrada no estoque.
  8. Fazer uma **compra real de R$ 1,00** (um produto de teste), conferir o pedido, o e-mail e a baixa no estoque, e **cancelar e devolver** pelo painel.
  9. Só então `SITE_ABERTO=1`, publicar de novo e cadastrar o site no Google Search Console.

## 19. Como saber que deu certo (3.4)

- **Unitário:** com `AMBIENTE=producao`, a entrada de teste fica desligada mesmo com `ENTRADA_DE_TESTE=1`; o `robots` libera só com as duas variáveis e nunca libera o painel; o limite de tentativas conta e libera depois da janela.
- **Banco (pgTAP):** o pagamento acha o pedido pelo código; uma referência desconhecida é ignorada; o limite de tentativas recusa a 11ª em 10 minutos; o visitante não lê as tentativas.
- **Tela (Playwright):** a política mostra a razão social e o CNPJ de Configurações; Configurações salva a razão social; a página do produto tem o endereço oficial; o "Acompanhar pedido" recusa depois de 10 tentativas.
