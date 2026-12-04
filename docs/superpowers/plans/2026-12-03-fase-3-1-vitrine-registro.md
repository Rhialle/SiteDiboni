# Plano 3.1 (vitrine): registro da execução

Registro gravado durante a execução do [plano 3.1](2026-12-03-fase-3-1-vitrine.md): evidências de teste, decisões tomadas fora do plano (`Ruling:`), a revisão final e o que ficou para depois (`minor (deferred)`).

## Resultado

Ramo `fase-3-1-vitrine`.

- **Migrações novas:**
  - `20261203120000_vitrine_cadastro`: validade mínima e dados da loja em `configuracoes`, `categorias.descricao`, `formas_venda.porcao` e as regras de forma por tipo de venda;
  - `20261203130000_vitrine_funcoes`: `saldo_vendavel_site`, `vitrine_formas`, `vitrine_secoes`, `vitrine_loja`, `vitrine_produtos`, `vitrine_parecidos`, `vitrine_produto` e a extensão `pg_trgm`.
- **Telas novas do site** (grupo `(loja)`):
  - página inicial;
  - `/secao/…`;
  - `/busca`, com sugestões em `/busca/sugestoes`;
  - `/produto/…`;
  - `robots.txt` e `sitemap.xml`.
- **Painel:** porções na ficha do produto por peso, descrição da seção em Categorias e a parte Loja online em Configurações.
- **Manual:** `docs/manual/loja.md`.

## Evidências

- **Task 1 (cadastro):** RED no CI 47225430406 (coluna inexistente; testes de tela novos) → GREEN no 47228094234 (banco 602, tela 157, unidade 191). A etapa de tipos acusou só a ordem dos campos.
- **Task 2 (catálogo público):** RED no CI 47228237151 (`vitrine_produto` não existe) → GREEN no …
- **Tasks 3 a 6 (telas da loja):** RED no CI … (os testes de tela da loja, sem as páginas) → GREEN no …

## Decisões tomadas fora do plano

- **Porções:** a forma de venda ganha a coluna `porcao`, e a regra do banco passa a aceitar porção só em produto por peso. A ficha usa a ação nova `salvarPorcao`. O banco recusava toda forma que não fosse granel em produto por peso, e o teste antigo da aba desatualizada depende dessa trava. Custo se errado: nenhum.
- **Sem cache:** as leituras da vitrine não usam cache; seções e dados da loja também são lidos na hora. A planilha e os testes mudam o catálogo direto no banco, e um cache de horas mostraria seções velhas. Custo se errado: uma consulta a mais por página; dá para pôr cache com etiqueta depois.
- **Um ciclo de CI para as Tasks 3 a 6:** os testes de tela das Tarefas 3 a 6 foram enviados juntos (vermelho) e o código num segundo envio (verde). Cada ciclo leva cerca de 10 minutos, e cada tarefa continua com o seu commit.
- **Busca com sugestões desde a casca:** o campo de busca simples previsto na Task 3 foi descartado.
- **"Cada unidade":** o preço de cada unidade aparece como "R$ 0,15 cada unidade", e não "cada forminha". O sistema não sabe o nome da unidade de cada produto.
- **"Use uma palavra só":** sugere a primeira palavra com 3 letras ou mais ("vela número 7" → "vela"), e não a mais longa.
- **Busca tolerante:** a semelhança mínima é 0,5 (`word_similarity`), só para termos com 4 letras ou mais. Abaixo disso a busca acha coisas demais.
- **Mais pedidos:** contam o número de vendas em que o produto apareceu, e não a quantidade somada, para gramas e unidades não se misturarem.
- **`destaque.ts`:** o trecho buscado em destaque foi escrito antes do teste dele, e o teste passou de primeira.
