# Plano 3.1: Vitrine — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o site público da Di Boni mostra o catálogo (página inicial, seções, busca e página do produto) com "Tem na loja" ou "Esgotado" tirado do mesmo estoque do balcão, ainda sem sacola nem compra, e sem aparecer no Google.

**Architecture:** um grupo de rotas novo `src/app/(loja)` ocupa `/`; o painel continua igual. O visitante não lê tabela nenhuma: o banco ganha funções `vitrine_*` (`security definer`, `execute` para `anon` e `authenticated`) que devolvem só campos públicos e calculam a disponibilidade por uma função interna `saldo_vendavel_site`. As páginas leem por um cliente Supabase sem cookies; seções e dados da loja ficam em cache com etiqueta, e listas e produto são sempre consultados na hora (dentro de `<Suspense>`). O cadastro ganha as porções de granel, a descrição da seção e os dados da loja em Configurações.

**Tech Stack:** Next.js 16.4 (App Router, Cache Components), Supabase/Postgres (plpgsql, pgTAP, `unaccent`, `pg_trgm`), Tailwind, Vitest, Playwright.

**Spec:** [docs/superpowers/specs/2026-12-03-fase-3-loja-online-design.md](../specs/2026-12-03-fase-3-loja-online-design.md) (seções 7.1, 7.5 e 8)

## Global Constraints

- Ramo `fase-3-1-vitrine`, saindo do `main`; nada no `main` sem o OK do usuário. Dados reais nunca no banco de teste.
- Migrações novas, a partir de `20261203120000`; nada já aplicado muda. `src/lib/supabase/tipos.ts` à mão durante a tarefa e, se o CI acusar diferença, trocado pelo artefato `tipos-do-banco` (`gh run download <id> -n tipos-do-banco`).
- Aparece só produto com `situacao = 'ativo'` em `produtos_com_situacao`, variação ativa, forma ativa com `peso_variavel = false`.
- Disponível: saldo vendável ≥ fator da forma. Saldo vendável: soma dos saldos dos lotes; com `controla_validade`, só lotes com `validade >= hoje_sp() + configuracoes.dias_validade_minima_site` (padrão **30**).
- O site nunca mostra quantidade, só **Tem na loja** / **Esgotado**. Nenhuma função `vitrine_*` devolve custo, fornecedor, saldo, lote, NCM, CEST ou histórico.
- Até a 3.4: `robots.txt` com `Disallow: /` e metadados `robots: { index: false, follow: false }` em todo o grupo `(loja)`.
- Com `ENTRADA_DE_TESTE=1`: faixa "Site de teste: os produtos e preços não são reais".
- Visual (do Figma "Di Boni — Loja online"; não é preciso abrir o Figma): uva `#5b1f8e`, uva-funda `#3f1466`, magenta `#a62c93`, ameixa `#6e1a63`, sol `#ffc83d` (base `#d49c14`), tinta `#111a53`, tinta-suave `#4a5180`, sobre-uva `#efe3fa`, névoa `#f6f3fc`, lilás `#f1eaf9`, rosa-confeito `#fde3f1`, creme-sol `#fff4d6`, céu `#e8f4ff`, menta `#1db37a`, coral `#f2545b`, borda `#e3daf2`. Títulos em **Bagel Fat One**, o resto em **Rubik** (pelo `next/font/google`, que serve do próprio site). Sol só na ação principal; texto sobre menta sempre tinta; preço numa etiqueta (cantos 14 px à esquerda, 6 px à direita, furo de 8 px); pílulas com 999 px; cartões com 28 px; alvos ≥ 44 px.
- Textos novos em `src/lib/mensagens.ts`; telas: componente síncrono com `<Suspense>` em volta do assíncrono; ler `node_modules/next/dist/docs/` antes de usar `use cache`, `cacheTag`, `revalidateTag`, `robots`, `sitemap`.
- Testes de tela localizam por texto, papel e rótulo.

## Review Focus

1. **Visitante lendo as tabelas direto** com a chave pública (`select * from produtos`, `saldos`, `movimentacoes_custos`, `configuracoes`) → nada volta. Teste de banco na Task 2.
2. **Produto ativo sem nenhuma forma disponível** → aparece como Esgotado na lista e na página, nunca some. Teste de banco na Task 2 e de tela na Task 6.
3. **Busca com caracteres especiais** (`%`, `_`, aspas, emoji, 500 caracteres) → sem erro, tratada como texto. Teste de banco na Task 2.
4. **Endereço de produto com identificador que não existe, ou de produto inativado depois** → página "Produto não encontrado", não erro. Teste de tela na Task 6.
5. **Porção maior que o saldo** (250 g com 200 g em estoque) e **lote vencendo antes do mínimo** (29 dias com mínimo 30) → a porção fica esgotada; o lote não conta. Teste de banco na Task 2.

---

### Task 1: Cadastro para o site (porções, descrição da seção, dados da loja)

**Files:**
- Create: `supabase/migrations/20261203120000_vitrine_cadastro.sql`, `supabase/tests/database/32_vitrine_cadastro.test.sql`
- Modify: `src/app/(painel)/produtos/[id]/formas-venda.tsx`, `src/app/(painel)/produtos/[id]/acoes.ts`, `src/app/(painel)/categorias/acoes.ts`, `src/app/(painel)/categorias/arvore-categorias.tsx`, `src/app/(painel)/configuracoes/{acoes.ts,formulario-configuracoes.tsx,page.tsx}`, `src/lib/mensagens.ts`, `src/lib/supabase/tipos.ts`, `e2e/produtos.spec.ts`, `e2e/categorias.spec.ts`, `e2e/configuracoes.spec.ts`, `e2e/apoio/supabase.ts` (`restaurarConfiguracoes` zera os campos novos)

**Interfaces:**
- Produces:
  - `configuracoes.dias_validade_minima_site integer not null default 30 check (dias_validade_minima_site between 0 and 365)`, `configuracoes.loja_endereco text`, `loja_horario text`, `loja_contato text` (até 200 caracteres cada, nulos permitidos).
  - `categorias.descricao text not null default '' check (char_length(descricao) <= 300)`.
  - Porção = linha comum de `formas_venda` (`peso_variavel = false`, `fator` = gramas) numa variação de produto `tipo_venda = 'peso'`. Nenhuma regra nova de preço: `preco_da_linha` já cobra `preço × quantidade` com faixas.
  - `salvarDescricaoCategoria(id: string, descricao: string): Promise<ResultadoCategoria>` em `categorias/acoes.ts`.
  - Mensagem `MENSAGENS.conferirPorcoes = "O preço do kg mudou: confira o preço das porções."`

- [ ] **Step 1: Teste de banco** `32_vitrine_cadastro.test.sql` (`plan(7)`): padrão de `dias_validade_minima_site` é 30; 400 é recusado pelo `check`; a funcionária não altera configurações; descrição com 301 caracteres é recusada; produto por peso aceita forma `{nome: 'Porção de 100 g', fator: 100, preco_centavos: 490}` sem `peso_variavel`; `preco_da_linha` dessa porção com quantidade 2 devolve `(490, 980)`; mudar `tipo_venda` desse produto para `unidade` continua recusado (regra antiga intacta).
- [ ] **Step 2:** rodar `npx supabase test db` → falha nos campos que não existem.
- [ ] **Step 3: Migração** com as colunas acima (os `check` como escritos) e nada mais.
- [ ] **Step 4:** rodar os testes de banco → passam.
- [ ] **Step 5: Testes de tela:**
  - em `produtos.spec.ts`: na ficha de um produto por peso, a seção "Porções" adiciona "Porção de 100 g" com **Gramas** 100 e **Preço (R$)** 4,90; a porção aparece como "Porção de 100 g · R$ 4,90 · 100 g" e pode ser inativada; depois de salvar um novo preço do kg aparece "O preço do kg mudou: confira o preço das porções.";
  - em `categorias.spec.ts`: editar a descrição de "Confeitaria" e ver o texto salvo;
  - em `configuracoes.spec.ts`: salvar **Validade mínima para o site (dias)** = 45, **Endereço da loja**, **Horário de funcionamento** e **Telefone ou WhatsApp** e ver os valores de volta.
- [ ] **Step 6: Telas:**
  - `formas-venda.tsx`: no ramo `porPeso`, abaixo de `PrecoPorKg`, uma seção "Porções" que lista as formas sem `peso_variavel` com o componente `Forma` (mostrando "g" no lugar de "un.") e um `NovaForma` com o rótulo **Gramas** no campo `fator`. A ação é a `salvarFormaVenda` que já existe.
  - `salvarPrecoPorKg` devolve `sucesso: MENSAGENS.conferirPorcoes` quando a variação tem porção ativa.
  - Descrição da categoria editável na árvore (campo de texto e botão **Salvar descrição**).
  - Quatro campos novos em Configurações, só para o administrador.
  - Depois de salvar categoria ou configurações, `revalidateTag('vitrine-secoes')` e `revalidateTag('vitrine-loja')` (etiquetas da Task 3).
- [ ] **Step 7:** rodar `npm run typecheck && npm test` e os três arquivos de tela → passam.
- [ ] **Step 8: Commit** "Cadastro para o site: porções de granel, descrição da seção e dados da loja".

### Task 2: Catálogo público no banco

**Files:**
- Create: `supabase/migrations/20261203130000_vitrine_funcoes.sql`, `supabase/tests/database/33_vitrine.test.sql`
- Modify: `src/lib/supabase/tipos.ts`

**Interfaces:**
- Consumes: as colunas da Task 1.
- Produces (todas `stable`, `security definer`, `set search_path = ''`; `revoke execute ... from public`; as `vitrine_*` com `grant execute ... to anon, authenticated`):
  - `saldo_vendavel_site(p_variacao uuid) returns bigint`: sem grant para ninguém além do dono; a 3.2 usa a mesma regra para escolher os lotes (V8a).
  - `vitrine_secoes() returns table (id uuid, prefixo text, nome text, descricao text, pai_id uuid, ordem integer, produtos integer)`: só categorias com pelo menos um produto ativo nelas ou nas filhas; `prefixo` = 8 primeiros caracteres do `id`.
  - `vitrine_loja() returns table (endereco text, horario text, contato text)`.
  - `vitrine_produtos(p_secao uuid default null, p_termo text default null, p_so_disponiveis boolean default false, p_aptidoes text[] default '{}', p_ordem text default 'mais_pedidos', p_limite integer default 24, p_deslocamento integer default 0) returns table (id uuid, prefixo text, nome text, detalhe text, foto text, preco_centavos integer, disponivel boolean, total bigint)`:
    - `p_secao` inclui as subcategorias;
    - `p_aptidoes` ⊆ `{forno, freezer, microondas, alimento}`;
    - `p_ordem` ∈ `{mais_pedidos, menor_preco, maior_preco, nome}`, outro valor vira `mais_pedidos`;
    - `preco_centavos` e `detalhe` (nome da forma) vêm da forma mais barata disponível, ou da mais barata se nenhuma estiver;
    - `foto` = `caminho` da foto de menor `ordem`;
    - `total` = total sem limite (`count(*) over ()`);
    - **mais pedidos** = número de vendas não canceladas dos últimos 90 dias em que o produto aparece (contar vendas, e não somar quantidades, para gramas e unidades não se misturarem), desempate pelo `criado_em` mais novo;
    - **busca** (`p_termo`): sem acento e sem caixa (`unaccent`, `lower`) em nome do produto, nome da variação, `codigo_interno`, `codigo_barras` da variação e das formas; com `pg_trgm`, aceita semelhança ≥ 0,3 (`word_similarity`); `%` e `_` são texto.
  - `vitrine_produto(p_prefixo text) returns jsonb` (nulo se não houver produto ativo com esse prefixo): `{id, nome, descricao, tipo_venda, aptidoes: text[], trilha: [{prefixo, nome}], fotos: text[], variacoes: [{id, nome, atributos, codigo_interno, medidas: {comprimento_mm, largura_mm, altura_mm, capacidade_ml}, disponivel, formas: [{id, nome, fator, preco_centavos, disponivel, faixas: [{quantidade_minima, preco_centavos}]}]}], combina: [{prefixo, nome, foto, preco_centavos, disponivel}]}`.
  - `vitrine_parecidos(p_termo text) returns table (termo text)`: até 3 nomes de produto ativo mais parecidos (`similarity`), para "Confira a escrita".

- [ ] **Step 1: Teste de banco** `33_vitrine.test.sql`, com catálogo próprio:
  - Forminha FM-1 (unidade; Unidade R$ 0,20, Pacote com 100 R$ 15,00 com faixa a partir de 5 R$ 13,50; apta a forno e alimento; foto; categoria Confeitaria › Forminhas; NCM) com 150 un;
  - Granulado GR-1 (peso, controla validade; Granel R$ 40,00/kg; Porção de 100 g R$ 4,90; Porção de 250 g R$ 11,50) com lote de 200 g vencendo em 60 dias e lote de 1000 g vencendo em 29 dias;
  - Copo CP-1 ativo sem estoque;
  - Pote PT-1 sem foto (incompleto);
  - Caixa CX-1 inativa;
  - categoria Vazia sem produto;
  - duas vendas de Granulado-100 g e uma de Forminha nos últimos 90 dias, e três de Copo há 100 dias (data da venda ajustada direto na tabela).
  
  Asserções:
  - como `anon` (`set local role anon`): `select` em `produtos`, `saldos`, `movimentacoes_custos`, `configuracoes`, `lotes` dá erro de permissão ou zero linhas; `vitrine_secoes()` funciona;
  - `vitrine_secoes()` traz Confeitaria e Forminhas, não traz Vazia;
  - nenhuma coluna das funções se chama algo com `custo`, `saldo`, `lote`, `ncm` (`pg_get_function_result`);
  - `vitrine_produtos()` não traz Pote nem Caixa; traz Copo com `disponivel = false`;
  - Granulado: Porção de 100 g disponível, Porção de 250 g esgotada (só 200 g contam; o lote de 29 dias não conta), Granel não aparece;
  - com `dias_validade_minima_site = 20`, a Porção de 250 g fica disponível;
  - Pacote com 100 disponível com 150 un; com 99 un fica esgotado e a Unidade continua disponível;
  - ordem `mais_pedidos`: Granulado antes de Forminha, e Copo (venda velha) depois; `menor_preco`: Unidade da Forminha (R$ 0,20) primeiro;
  - `p_so_disponiveis = true` tira o Copo; `p_aptidoes = '{forno}'` traz só a Forminha;
  - busca: "granuado" acha Granulado; "FORMÍNHA" acha Forminha; o código de barras do Pacote acha Forminha; `'%'`, `'_'`, `''''`, um emoji e 500 letras não dão erro;
  - `vitrine_produto(prefixo da Forminha)` traz faixas, trilha Confeitaria › Forminhas e `aptidoes = {forno,alimento}`; prefixo inexistente e o prefixo da Caixa inativa → nulo;
  - `vitrine_parecidos('granuado')` traz "Granulado".
- [ ] **Step 2:** rodar → falha (funções inexistentes).
- [ ] **Step 3: Migração:** `create extension if not exists pg_trgm with schema extensions`; as funções acima; índice `gin` de trigrama sobre `extensions.unaccent(lower(nome))` de `produtos` se o `explain` mostrar varredura cara (opcional).
- [ ] **Step 4:** rodar → passa. Rodar o conjunto inteiro de testes de banco → nenhum teste antigo quebrou.
- [ ] **Step 5:** tipos à mão em `tipos.ts` (as cinco funções `vitrine_*`).
- [ ] **Step 6: Commit** "Catálogo público no banco: funções da vitrine sem expor custo nem saldo".

### Task 3: Casca da loja e página inicial

**Files:**
- Create:
  - `src/lib/supabase/publico.ts`, `src/lib/loja/vitrine.ts`, `src/lib/loja/endereco.ts` com `src/lib/loja/endereco.test.ts`;
  - `src/app/(loja)/layout.tsx`, `src/app/(loja)/page.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`;
  - `src/components/loja/{topo-loja.tsx,rodape-loja.tsx,faixa-confianca.tsx,etiqueta-preco.tsx,cartao-produto.tsx,baloes.tsx,secoes.tsx}`;
  - `e2e/loja-inicio.spec.ts`.
- Delete: `src/app/page.tsx` (o redirecionamento para `/entrar`).
- Modify: `src/app/globals.css` (cores da loja como variáveis, ver Global Constraints), `src/lib/mensagens.ts`.

**Interfaces:**
- Consumes: as funções da Task 2.
- Produces:
  - `criarClientePublico()` em `publico.ts`: `createClient<Database>(urlSupabase(), chavePublicavel(), { auth: { persistSession: false } })`, sem cookies; pode ser usado dentro de `use cache`.
  - Em `vitrine.ts`:
    - `secoes(): Promise<Secao[]>` com `'use cache'`, `cacheLife('hours')` e `cacheTag('vitrine-secoes')`;
    - `dadosDaLoja()` com `'use cache'` e `cacheTag('vitrine-loja')`;
    - `produtos(filtro: FiltroVitrine): Promise<{ itens: ProdutoNaLista[]; total: number }>`, sem cache (V9);
    - `produto(prefixo: string)`, sem cache;
    - `parecidos(termo: string)`;
    - `urlDaFoto(caminho: string)`, a URL pública do bucket `fotos-produtos`.
  - Em `endereco.ts`: `enderecoProduto(prefixo, nome) → "/produto/<slug>-<prefixo>"`, `enderecoSecao(prefixo, nome) → "/secao/<slug>-<prefixo>"`, `prefixoDoEndereco(parametro) → string | null` (os 8 últimos caracteres hexadecimais). O slug não tem acento, fica em minúsculas, com hífens, e tem no máximo 60 caracteres.
  - `ProdutoNaLista = { prefixo: string; nome: string; detalhe: string; foto: string | null; precoCentavos: number; disponivel: boolean; endereco: string }` (a linha de `vitrine_produtos` sem `total`, com o endereço montado).
  - `<EtiquetaPreco centavos tamanho="normal" | "grande" cor="branca" | "sol" />` e `<CartaoProduto produto={ProdutoNaLista} />`, este com a foto, o nome, o detalhe e a etiqueta; esgotado fica apagado, com "Esgotado". Sem botão de sacola (V25).

- [ ] **Step 1: Teste de unidade** `endereco.test.ts`: `enderecoProduto("a1b2c3d4", "Forminha de papel nº 4")` → `"/produto/forminha-de-papel-n-4-a1b2c3d4"`; `prefixoDoEndereco("forminha-de-papel-n-4-a1b2c3d4")` → `"a1b2c3d4"`; `prefixoDoEndereco("qualquer-coisa")` → `null`; nome de 200 letras → slug com no máximo 60 caracteres.
- [ ] **Step 2:** `npm test` falha → implementar `endereco.ts` → passa.
- [ ] **Step 3: Teste de tela** `loja-inicio.spec.ts` (produto completo criado pelos apoios de `e2e/apoio/supabase.ts`):
  - `/` mostra o título "Tudo para sua festa em um só lugar.", as seções com produto e "Os mais pedidos" com o produto;
  - a faixa "Site de teste: os produtos e preços não são reais" aparece;
  - "Passe na loja" mostra o endereço salvo em Configurações;
  - `/robots.txt` contém `Disallow: /`;
  - a página tem `<meta name="robots" content="noindex, nofollow">`;
  - `/entrar` continua abrindo a tela de entrar.
- [ ] **Step 4:** rodar → falha.
- [ ] **Step 5: Implementar:**
  - o layout `(loja)`, com Bagel Fat One por `next/font/google` (`variable: "--font-bagel"`), faixa de confiança, topo (marca, campo de busca que envia para `/busca`, links "Como funciona" e "Acompanhar pedido" ainda sem destino real na 3.1, então ficam fora), rodapé (links e lema), `metadata.robots` e a faixa de teste;
  - a página inicial, conforme V12–V14: vitrine roxa com até 3 produtos disponíveis dos mais pedidos em balões, seções, os mais pedidos (8), "Como funciona a retirada", "Passe na loja" (some se não houver endereço);
  - `robots.ts` e `sitemap.ts` (seções e produtos ativos).
  
  No celular, as seções rolam para o lado.
- [ ] **Step 6:** rodar o teste da Step 3 e os testes de tela inteiros (nenhum dependia de `/` ir para `/entrar`) → passam.
- [ ] **Step 7: Commit** "Loja: casca pública e página inicial, sem indexação".

### Task 4: Seção (lista com filtros)

**Files:**
- Create: `src/app/(loja)/secao/[endereco]/page.tsx`, `src/components/loja/{grade-produtos.tsx,filtros.tsx,gaveta-filtros.tsx}`, `e2e/loja-secao.spec.ts`
- Modify: `src/lib/mensagens.ts`

**Interfaces:**
- Consumes: `produtos(filtro)`, `secoes()`, `enderecoSecao`, `prefixoDoEndereco`, `CartaoProduto`.
- Produces:
  - `FiltroVitrine = { secao?: string; termo?: string; soDisponiveis: boolean; aptidoes: Aptidao[]; ordem: Ordem; quantos: number }`, lido da URL: `?so=1&apt=forno,alimento&ordem=menor_preco&mais=2`, onde `quantos = 24 × mais`;
  - `<GradeProdutos filtro />`, assíncrono, com o "Mostrar mais" como link para `mais+1` e o texto "Mostrando N de T produtos". A busca (Task 5) usa o mesmo componente.

- [ ] **Step 1: Teste de tela** `loja-secao.spec.ts`:
  - a seção "Confeitaria" lista a subcategoria "Forminhas" como pílula e os 3 produtos (1 esgotado aparece com "Esgotado");
  - ligar **Só o que tem na loja** tira o esgotado (o interruptor começa desligado, V16);
  - **Vai ao forno** filtra;
  - **Ordem: menor preço** põe o mais barato primeiro;
  - com 30 produtos, aparece "Mostrando 24 de 30 produtos", e **Mostrar mais produtos** mostra os 30;
  - em tela de celular (390×844), **Filtrar** abre a gaveta e **Ver N produtos** aplica;
  - `/secao/nao-existe-00000000` mostra "Seção não encontrada".
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3: Implementar** a página conforme V15–V18. O cabeçalho rosa tem nome, descrição e contagem. As cores de cada seção raiz ficam num mapa no código, por ordem: rosa-confeito, lilás, creme-sol, céu, e depois repete. Os filtros de aptidão só aparecem se algum produto da seção tiver a aptidão (calculado no servidor a partir da primeira página sem filtro). Seção inexistente chama `notFound()`, com `not-found.tsx` próprio do grupo `(loja)`. `generateMetadata` dá título "<seção> · Di Boni" e a descrição da seção (V26); a busca da Task 5 usa "Busca: <termo> · Di Boni".
- [ ] **Step 4:** rodar → passa.
- [ ] **Step 5: Commit** "Loja: seções com subcategorias, filtros, ordem e mostrar mais".

### Task 5: Busca (sugestões e sem resultado)

**Files:**
- Create: `src/app/(loja)/busca/page.tsx`, `src/app/(loja)/busca/sugestoes/route.ts`, `src/components/loja/{busca-com-sugestoes.tsx,sem-resultado.tsx}`, `e2e/loja-busca.spec.ts`
- Modify: `src/components/loja/topo-loja.tsx` (usa `BuscaComSugestoes`), `src/lib/mensagens.ts`

**Interfaces:**
- Consumes: `produtos({ termo, … })`, `parecidos`, `secoes`, `GradeProdutos`.
- Produces: `GET /busca/sugestoes?q=` → `{ produtos: ProdutoNaLista[] (até 3), secao: { nome, endereco } | null, total: number }`. Com menos de 2 letras devolve vazio. A resposta não vai para cache.

- [ ] **Step 1: Teste de tela** `loja-busca.spec.ts`:
  - digitar "form" no topo abre **Sugestões** com "Forminha de papel nº 4", o trecho digitado em destaque, o preço e "Ver os N resultados de “form”";
  - **ArrowDown** + **Enter** abre o produto; **Escape** fecha a caixa;
  - `/busca?q=granuado` mostra Granulado;
  - `/busca?q=vela número 7` mostra "Não achamos “vela número 7”", as dicas, as seções e "Enquanto isso, os mais pedidos";
  - `/busca?q=%25` não dá erro.
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3: Implementar** conforme V19–V22.
  - A caixa de sugestões espera 200 ms depois da última tecla e cancela a busca anterior.
  - É acessível: campo com papel `combobox` e lista com papel `listbox`.
  - "Use uma palavra só" sugere a palavra mais longa do termo.
  - "Confira a escrita" usa `vitrine_parecidos`.
  - "Procure pela seção" mostra as seções raiz.
  - "Fale com a loja" mostra o contato de Configurações e some se não houver contato.
- [ ] **Step 4:** rodar → passa.
- [ ] **Step 5: Commit** "Loja: busca com sugestões ao digitar e página sem resultado".

### Task 6: Página do produto

**Files:**
- Create: `src/app/(loja)/produto/[endereco]/page.tsx`, `src/components/loja/{galeria.tsx,escolhas-produto.tsx,faixas-preco.tsx,medidas.tsx}`, `e2e/loja-produto.spec.ts`
- Modify: `src/lib/mensagens.ts`

**Interfaces:**
- Consumes: `produto(prefixo)`, `EtiquetaPreco`, `CartaoProduto`, `enderecoProduto`, `venderTeste` (em `e2e/apoio/banco.ts`).
- Produces: `generateMetadata` (título "<nome> · Di Boni", descrição, imagem da primeira foto) e um `<script type="application/ld+json">` com `Product`, `Offer`, `price` e `availability` `InStock`/`OutOfStock`.

- [ ] **Step 1: Teste de tela** `loja-produto.spec.ts`:
  - a página da Forminha mostra a trilha Início › Confeitaria › Forminhas, "Código <código interno>" (lido com `codigoInternoDe`), os selos "Vai ao forno" e "Para alimentos", a etiqueta "R$ 15,00", "o pacote com 100", "R$ 0,15 cada forminha", a tabela "Leve mais, pague menos" com "5 ou mais" e "R$ 13,50 cada", **Cor** com as variações e "Tem na loja";
  - a variação sem estoque aparece riscada e **desabilitada**;
  - escolher **Unidade** troca a etiqueta para "R$ 0,20";
  - não há botão "Pôr na sacola" (V25);
  - **Combina com** mostra o produto compatível;
  - vender pelo balcão (`venderTeste`) todo o saldo do Copo e recarregar a página do Copo → "Esgotado" (V9);
  - endereço com prefixo `00000000` → "Produto não encontrado"; inativar a Forminha e abrir o endereço dela → "Produto não encontrado";
  - no granel: a porção esgotada aparece riscada, e sem "cada" por unidade (V11).
- [ ] **Step 2:** rodar → falha.
- [ ] **Step 3: Implementar** conforme V23–V25.
  - As escolhas ficam num componente cliente com o estado da variação e da forma. Começam na primeira variação disponível e, nela, na forma mais barata disponível.
  - O "cada" (V11) aparece só com `tipo_venda = 'unidade'` e `fator > 1`, arredondado para centavos.
  - As medidas aparecem só se cadastradas, em cm (mm ÷ 10, com vírgula) e ml.
  - No celular, "Sobre o produto" vem aberto e "Medidas" vem fechado (`<details>`).
- [ ] **Step 4:** rodar → passa.
- [ ] **Step 5: Commit** "Loja: página do produto com escolhas, faixas, esgotado e dados para o Google".

### Task 7: Manual, README e registro

**Files:**
- Create: `docs/manual/loja.md`, `docs/superpowers/plans/2026-12-03-fase-3-1-vitrine-registro.md`
- Modify: `README.md` (tabela Situação: fase 2 com 2.2 e 2.4 prontas; fase 3 "Em construção: 3.1 Vitrine pronta")

- [ ] **Step 1:** o manual `loja.md` para quem cuida do cadastro explica:
  - o que precisa para o produto aparecer no site (categoria, foto, NCM, forma de venda ativa);
  - porções de granel e conferir o preço delas quando o kg muda;
  - descrição da seção;
  - validade mínima e dados da loja em Configurações;
  - por que o site ainda não aparece no Google.
- [ ] **Step 2:** o registro com as evidências (CI de cada tarefa, vermelho e depois verde), as decisões tomadas fora do plano (`Ruling:`) e os pequenos pontos que ficaram para depois.
- [ ] **Step 3:** conferir visualmente, na pré-visualização da Vercel, a página inicial, uma seção, a busca e o produto no computador e no celular, contra a direção do Figma (cores, letras, etiqueta, balões). Corrigir o que destoar.
- [ ] **Step 4: Commit** "Manual da loja, README e registro da 3.1".
