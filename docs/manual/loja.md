# Loja online: o que aparece no site

O site da Di Boni mostra o mesmo catálogo e o mesmo estoque do balcão. O cliente vê os produtos, busca, abre a página de cada um e, desde a etapa 3.2, **compra pelo site**: põe na sacola, paga com Pix ou cartão pelo Mercado Pago e retira no balcão. Desde a etapa 3.3, a loja separa e entrega os pedidos na tela **Pedidos** do painel, e o cliente recebe e-mails a cada passo. O site também **ainda não aparece no Google**: isso só é liberado quando a loja abrir o site ao público.

## 1. Para o produto aparecer no site

O site mostra só os produtos **ativos**. Na lista de **Produtos**, um produto ativo tem tudo isto:

- pelo menos uma **categoria**;
- pelo menos uma **foto**;
- o **NCM**;
- uma **variação ativa** com uma **forma de venda ativa**.

Produto **incompleto** (falta algum desses itens) ou **inativo** não aparece. A lista de Produtos mostra o que falta em cada um.

O granel pesado na hora (o preço do kg) **não aparece** no site, porque o cliente não tem como pesar. Para vender granel pelo site, cadastre **porções** (seção 2).

## 2. Porções de granel

Na ficha de um produto **vendido por peso**, abaixo do **Preço por kg**, fica a parte **Porções**: pacotes já pesados, com preço próprio, que aparecem no site e no balcão.

1. Em **Nome da porção**, escreva como o cliente vai ver (ex.: Porção de 100 g).
2. Em **Gramas**, o peso da porção (ex.: 100).
3. Em **Preço da porção (R$)**, o preço que a loja quer cobrar. Ele é **digitado à mão**: dá para arredondar e cobrar a embalagem.
4. Clique em **Adicionar porção**.

**Importante:** quando o **preço do kg** muda, o preço das porções **não muda sozinho**. Ao salvar um preço do kg novo, a ficha avisa: "O preço do kg mudou: confira o preço das porções."

Para tirar uma porção de venda, use **Inativar forma** dentro dela.

## 3. Tem na loja ou Esgotado

O site nunca mostra quantas unidades a loja tem, só **Tem na loja** ou **Esgotado**:

- Uma embalagem está disponível quando o estoque cobre a embalagem inteira. Exemplo: o **Pacote com 100** precisa de pelo menos 100 unidades; a **Porção de 250 g** precisa de pelo menos 250 g.
- Nos produtos com **validade**, o site só conta o estoque que ainda tem pelo menos a **validade mínima para o site** (seção 5). O resto continua à venda no balcão.
- O produto esgotado **continua aparecendo**, apagado, para o cliente saber que a loja trabalha com ele.
- Uma venda no balcão aparece no site na hora.

## 4. Seções do site

As seções do site são as **categorias** do primeiro nível (ex.: Confeitaria), e as subcategorias aparecem dentro delas. Seção sem nenhum produto ativo não aparece.

Para escrever a frase que aparece no alto da seção:

1. Abra **Categorias**.
2. Ao lado de uma categoria do primeiro nível, clique em **Descrição de …**.
3. Escreva até 300 caracteres e clique em **Salvar descrição**.

## 5. Configurações da loja online

Em **Configurações**, a parte **Loja online** tem:

- **Validade mínima para o site (dias):** começa em 30. O site só conta o estoque com pelo menos esses dias de validade.
- **Endereço da loja**, **Horário de funcionamento** e **Telefone ou WhatsApp:** aparecem no site, na parte **Passe na loja** e quando uma busca não encontra nada. Sem endereço, a parte Passe na loja não aparece.

## 6. Site de teste

Enquanto o sistema usa o banco de teste, o site mostra no alto a faixa **"Site de teste: os produtos e preços não são reais"**, e o Google não vê nada. A equipe continua entrando no painel por **/entrar** (o link **Área da equipe**, no rodapé do site).

No dia da abertura, duas variáveis na Vercel mudam isso sem mexer no código: `AMBIENTE=producao` (some a faixa e os botões de entrar sem senha) e, por último, `SITE_ABERTO=1` (o Google passa a ver a loja, nunca o painel nem os pedidos). O roteiro completo está em [Abrir o site ao público](abrir-o-site.md).

## 7. Compras pelo site

1. Na página do produto, o cliente escolhe a quantidade e clica em **Pôr na sacola**. A sacola fica guardada no navegador dele (não precisa de conta).
2. Na **sacola**, o preço já sai pela faixa ("Leve mais 1 e cada um sai por R$ 13,50"). Produto que acabou aparece como **Acabou na loja** e só pode ser tirado. Se o cliente pede mais do que a loja tem, aparece **"Não temos essa quantidade agora"**, sem dizer quanto tem.
3. Em **Seus dados e pagamento**, ele informa o nome de quem vai retirar, e-mail, celular e CPF, escolhe **Pix** ou **cartão de crédito** (só à vista) e aceita a política de privacidade.
4. Ao clicar em **Pagar**, o sistema confere de novo o preço e o estoque e cria o **pedido**, com número a partir de 1001. O pedido vale **30 minutos**. Nada sai do estoque ainda: não há reserva.
5. O cliente paga na página do **Mercado Pago** e volta para a página do pedido:
   - **Pedido pago!** Os produtos saem do estoque na hora, só dos lotes com a validade mínima do site.
   - **Esperando o seu Pix:** a página confere sozinha até o Pix cair.
   - **O pagamento não foi aprovado:** o cliente tenta de novo no mesmo pedido.
   - Passados os 30 minutos sem pagar, o pedido **venceu** e nada é cobrado.
6. **Se o produto acabou antes de o pagamento ser aprovado** (vendido no balcão, por exemplo), o sistema **devolve o valor inteiro sozinho** pelo Mercado Pago, e o pedido aparece como **Não deu para separar**. O estoque nunca fica negativo.

No **histórico do estoque**, a saída aparece como **Venda no site**, com o número do pedido, feita pela **Loja online**. Os pedidos pagos contam nos **mais pedidos** do site.

## 8. Ligar o Mercado Pago (você faz)

O sistema nunca vê nem guarda as chaves. Sem elas, o botão de pagar mostra "O pagamento online ainda não está ligado".

1. Entre em **mercadopago.com.br/developers** com uma conta do Mercado Pago (para os testes, pode ser a pessoal) e crie uma aplicação do tipo **Checkout Pro**.
2. Em **Credenciais de teste**, copie o **Access Token**. Em **Webhooks**, copie a **assinatura secreta**.
3. Na Vercel, em **Settings → Environment Variables** do projeto, crie `MERCADO_PAGO_ACCESS_TOKEN` (o Access Token) e `MERCADO_PAGO_WEBHOOK_SECRET` (a assinatura secreta), em **Preview** e **Production**, e publique de novo.
4. No Mercado Pago, em **Webhooks**, cadastre o endereço de avisos `https://<endereço do site>/api/mercado-pago/aviso`, com o evento **Pagamentos**.
5. Teste com as **contas de teste** e os **cartões de teste** do Mercado Pago: o nome do titular **APRO** aprova, **OTHE** recusa.

As chaves de verdade (não as de teste) só entram quando a loja abrir o site ao público (etapa 3.4).

## 9. Pedidos do site no painel

A tela **Pedidos** (no menu) mostra os pedidos pagos no site, em abas: **Para separar**, **Prontos**, **Atrasados**, **Retirados** e **Cancelados**. O **Início** avisa quantos pedidos esperam separação e, para o administrador, quantos estão atrasados.

1. **Separar:** abra o pedido e marque cada produto ao separar. A marca fica gravada: outra pessoa pode continuar.
2. **Avisar o cliente:** com tudo marcado, clique em **Pronto para retirar · avisar o cliente**. O cliente recebe o e-mail "Pronto para retirar".
3. **Entregar:** no balcão, confira o **número do pedido** e o **nome de quem vai retirar** e clique em **Entregar** e **Confirmar entrega**.
4. **Atrasado:** pronto há mais de 7 dias sem retirada. Nada é cancelado sozinho: o administrador decide.

**Só o administrador:**

- **Faltou:** se um produto não está na prateleira, clique em **Faltou** no item. O cliente recebe de volta só o valor daquele item, pelo Mercado Pago, e um e-mail explicando; o resto do pedido segue. O item aparece em **Faltas para conferir**: confira o estoque daquele produto e clique em **Conferido**.
- **Cancelar e devolver:** informe o motivo. O valor que ainda não foi devolvido volta pelo Mercado Pago, os produtos voltam ao estoque nos mesmos lotes (menos o que faltou) e o cliente recebe o e-mail de cancelado.

Se o Mercado Pago ou o serviço de e-mails estiver fora do ar, o pedido muda assim mesmo: a tela mostra "Devolução pendente" ou "E-mail ao cliente pendente", e o sistema tenta de novo toda vez que o pedido é aberto. Cada e-mail sai uma vez só.

O cliente acompanha o pedido pelo link do e-mail ou em **Acompanhar pedido** (rodapé do site), com o número do pedido e o e-mail da compra.

## 10. Ligar os e-mails (você faz)

O sistema nunca vê nem guarda a chave. Sem ela, os e-mails não saem e o pedido no painel avisa "E-mails desligados".

1. Crie uma conta em **resend.com** (plano grátis).
2. Em **API Keys**, crie uma chave com permissão de envio.
3. Na Vercel, em **Settings → Environment Variables**, crie `RESEND_API_KEY` com a chave, em **Preview** e **Production**, e publique de novo.
4. Até o site ter endereço próprio (etapa 3.4), o Resend só entrega e-mails para o endereço do dono da conta: use esse e-mail nas compras de teste. Depois, verifique o domínio próprio no Resend e crie `EMAIL_REMETENTE` (por exemplo, `Di Boni <pedidos@seudominio.com.br>`).
