# Abrir o site ao público

Este é o roteiro do dia em que a Di Boni passa a vender pelo site de verdade. O código já está pronto: tudo abaixo são passos em serviços de fora e variáveis na Vercel. Siga **na ordem**: cada passo diz o que fazer, onde clicar e como saber que deu certo.

O sistema nunca vê nem guarda senhas ou chaves. Você copia e cola cada uma direto no serviço.

## Antes de começar: custos

Valores aproximados, para conferir **na página de preços de cada serviço no dia**, porque mudam:

| Serviço | Para quê | Custo aproximado |
|---|---|---|
| Vercel **Pro** | hospedar o site (o plano grátis não permite uso comercial) | cerca de US$ 20 por mês |
| Supabase **Pro** | o banco de dados da loja (o grátis pausa depois de uma semana com pouco uso) | cerca de US$ 25 por mês |
| Domínio `.com.br` (registro.br) | o endereço do site | cerca de R$ 40 por ano |
| Resend (e-mails) | os avisos dos pedidos | grátis até 3.000 e-mails por mês |
| Mercado Pago | receber Pix e cartão | uma taxa por venda (veja a tabela do Mercado Pago) |

## 1. Conferir com o contador

- **O que fazer:** perguntar ao contador se as vendas pelo site precisam de nota fiscal (e qual) e pedir que ele leia a [política de privacidade](/privacidade). Se ele pedir mudanças no texto, peça ao Claude.
- **Como saber que deu certo:** você tem a resposta sobre a nota. Sem ela, **não abra**: vender sem a nota exigida é um risco para a loja.

## 2. Contratar os planos e criar o banco de produção

- **O que fazer:**
  1. Na Vercel, em **Settings → Billing**, mude o time para o plano **Pro**.
  2. No Supabase, crie uma **organização paga (Pro)** e, nela, um projeto novo chamado `diboni-producao`, na região **South America (São Paulo)**. Guarde a senha do banco no seu gerenciador de senhas.
- **Como saber que deu certo:** o projeto aparece no Supabase com a região São Paulo.

## 3. Aplicar o banco na produção

- **O que fazer:**
  1. No Supabase, copie o **Reference ID** do projeto (em **Project Settings → General**).
  2. No GitHub, em **Settings → Secrets and variables → Actions**, crie `SUPABASE_REF_PRODUCAO` com o Reference ID e `SUPABASE_ACCESS_TOKEN_PRODUCAO` com um token de acesso do Supabase (em **Account → Access Tokens**).
  3. Em **Actions**, abra **Aplicar banco na produção**, clique em **Run workflow** e escolha `main`.
- **Como saber que deu certo:** o fluxo termina verde. Se ficar vermelho, mande o print ao Claude.

## 3a. Fechar o cadastro e acertar o login do banco de produção

Um banco novo do Supabase nasce com o cadastro aberto: qualquer pessoa poderia criar uma conta e virar funcionária, ou até administradora, antes de você. **Faça este passo antes do passo 5.**

- **O que fazer:** no Supabase, no projeto `diboni-producao`:
  1. Em **Authentication → Sign In / Providers**, **desligue "Allow new users to sign up"**. As funcionárias entram só por convite, pela tela **Usuários** do painel.
  2. Ainda em **Sign In / Providers → Email**, ponha a senha mínima em **8** caracteres.
  3. Em **Authentication → URL Configuration**, ponha a **Site URL** = `https://` + o seu domínio, e em **Redirect URLs** acrescente `https://` + o seu domínio + `/**`.
  4. Em **Authentication → Emails → SMTP Settings**, ligue o SMTP próprio com o Resend (o Resend mostra os dados em **SMTP** depois de verificar o domínio, no passo 6). Sem isso, convites e "recuperar senha" não chegam.
- **Como saber que deu certo:** "Allow new users to sign up" aparece **desligado** e a Site URL mostra o seu domínio.

## 4. Registrar o domínio e ligar à Vercel

- **O que fazer:**
  1. No **registro.br**, registre o domínio da loja (com o CNPJ).
  2. Na Vercel, em **Settings → Domains**, adicione o domínio e siga as instruções de DNS que ela mostrar (você copia os valores para o registro.br).
- **Como saber que deu certo:** a Vercel mostra o domínio como **Valid Configuration**, e o endereço abre o site (ainda o de teste).

## 5. Variáveis da Vercel (Production)

- **Cuidado antes de mexer:** na Vercel, uma variável pode valer para **Production e Preview juntas**. Se ela aparecer com os dois marcados, **não edite o valor**: tire **Production** dela (as prévias continuam no banco de teste) e crie outra, com o mesmo nome, só para **Production**. Assim as prévias, que têm o modo de teste ligado, nunca apontam para o banco real.
- **O que fazer:** em **Settings → Environment Variables**, só em **Production**:
  - troque `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY` pelos do projeto de produção (em **Project Settings → API Keys** no Supabase);
  - crie `AMBIENTE` = `producao` e `NEXT_PUBLIC_SITE_URL` = `https://` + o seu domínio;
  - em `ENTRADA_DE_TESTE`, **desmarque Production** (ela continua nas prévias, com o banco de teste);
  - **não** crie `SITE_ABERTO` ainda.

  Depois, em **Deployments**, clique em **Redeploy** na última publicação.
- **Como saber que deu certo:** o site abre sem a faixa "Site de teste", e a tela **Entrar** não tem os botões de entrar sem senha. O site aparece vazio (o banco de produção ainda não tem produtos).

## 6. E-mails e Mercado Pago com o domínio

- **O que fazer:**
  1. No **Resend**, em **Domains**, adicione o domínio e copie os registros de DNS para o registro.br. Na Vercel (Production), crie `RESEND_API_KEY` e `EMAIL_REMETENTE` = `Di Boni <pedidos@seu-dominio>`.
  2. No **Mercado Pago**, com a conta da loja (no CNPJ), crie a aplicação **Checkout Pro** e copie o **Access Token de produção** e o **segredo dos avisos (Webhooks)**. Em **Webhooks**, cadastre `https://seu-dominio/api/mercado-pago/aviso` com o evento **Pagamentos**. Na Vercel (Production), troque `MERCADO_PAGO_ACCESS_TOKEN` e `MERCADO_PAGO_WEBHOOK_SECRET` pelos de produção.
  3. **Redeploy**.
- **Como saber que deu certo:** o Resend mostra o domínio como **Verified**; o Mercado Pago mostra o endereço de avisos cadastrado.

## 7. Dados reais da loja

- **O que fazer:**
  1. Entre no site em **/entrar** com o seu e-mail (o primeiro usuário do banco novo vira administrador; siga o [primeiro acesso](primeiro-acesso.md)).
  2. Em **Configurações**, preencha **CNPJ da loja**, **Razão social**, **Endereço da loja**, **Horário de funcionamento** e **Telefone ou WhatsApp**.
  3. Cadastre o catálogo pela [planilha](planilha-do-catalogo.md), ponha as fotos e dê entrada no estoque (notas fiscais ou entrada manual).
- **Como saber que deu certo:** a página inicial mostra as seções e os produtos com "Tem na loja"; a [política de privacidade](/privacidade) mostra a razão social e o CNPJ.

## 8. Compra real de R$ 1,00

- **O que fazer:**
  1. Crie um produto de teste de R$ 1,00 com estoque 1 (por exemplo, "Teste de abertura").
  2. Pelo site, compre com o seu próprio Pix.
  3. Confira:
     - a página **Pedido pago!**;
     - o e-mail de confirmação;
     - o pedido na tela **Pedidos**;
     - o estoque baixado.
  4. No painel, **Cancelar e devolver**, e confira o e-mail e o dinheiro de volta.
  5. Inative o produto de teste.
- **Como saber que deu certo:** tudo acima aconteceu. Se algo falhou, **não siga**: mande ao Claude o número do pedido e o que apareceu.

## 9. Liberar o Google

- **O que fazer:**
  1. Na Vercel (Production), crie `SITE_ABERTO` = `1` e faça **Redeploy**.
  2. No **Google Search Console**, adicione o domínio (ele pede um registro de DNS no registro.br) e envie o mapa do site: `https://seu-dominio/sitemap.xml`.
- **Como saber que deu certo:** `https://seu-dominio/robots.txt` mostra `Allow: /produto/` e o endereço do mapa do site. O Google leva alguns dias para começar a mostrar a loja.

## Se der errado

- **O Google está vendo algo que não devia:** apague `SITE_ABERTO` e faça **Redeploy**. O site continua vendendo; só o Google é bloqueado de novo.
- **Algo quebrou depois da abertura:** na Vercel, em **Deployments**, use **Promote to Production** numa publicação anterior que funcionava, **mas só uma feita depois do passo 5** (do dia da abertura em diante). Uma publicação mais antiga volta junto com o banco de teste e o modo de teste ligado. Na dúvida, não promova: chame o Claude.
- **Nunca** volte as variáveis do banco de Production para o banco de teste: os pedidos e os dados reais dos clientes ficariam no lugar errado.
