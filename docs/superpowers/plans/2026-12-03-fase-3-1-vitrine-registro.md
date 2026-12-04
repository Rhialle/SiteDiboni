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
- **Task 2 (catálogo público):** RED no CI 47228237151 (`vitrine_produto` não existe) → GREEN no 47235116185 (banco 634). Dois defeitos do próprio teste no caminho: o visitante recebe "permission denied" nas tabelas (melhor que zero linhas) e a mesma função aparecia cinco vezes no FROM sem apelido.
- **Tasks 3 a 6 (telas da loja):** RED no CI 47230301229 (os 15 testes de tela da loja falharam sem as páginas; os outros 157 passaram) → GREEN no 47237476090 (tudo verde). Defeitos dos próprios testes no caminho: título do produto casando com "Busca: “…”", "Tem na loja" casando com o interruptor, e o contato aparecendo duas vezes durante a transmissão.
- **Descrição da seção:** o teste recarregava antes de gravar, e não havia retorno na tela. Agora a descrição salva aparece debaixo da categoria (CI 47235235908 → 47237476090).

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

## Revisão final

Revisor independente (subagente, modelo mais capaz) sobre a09efd2..a42d0c2: nada crítico. A segurança foi confirmada: o visitante recebe "permission denied" nas tabelas, as funções internas não têm `execute` para o visitante, todas usam `search_path = ''` e nenhuma devolve custo, saldo, lote, NCM ou CEST. Os cinco pontos de atenção do plano funcionam. Os pontos importantes foram corrigidos, cada um com um teste que falhou primeiro:

1. **A planilha quebrava com porções** (a exportação levava a porção e a importação recusava o produto por peso). Agora a planilha ignora as porções: elas ficam fora da exportação e a importação não casa nem desativa porção. Teste: `34_porcoes_planilha_painel`.
2. **O preço da porção não podia ser mudado.** A ficha ganhou **Novo preço (R$)** e **Salvar preço** em cada porção. Teste de tela em `produtos.spec.ts`.
3. **"Mostrar mais" parava em 192.** O limite subiu para 1.200 (50 blocos), e o site busca de 200 em 200. Teste: `filtro.test.ts`.
4. **O saldo do catálogo inteiro era recalculado várias vezes por página.** Agora:
   - `vitrine_formas_de` calcula o saldo agrupado, de uma vez;
   - a página do produto lê só o produto e os que combinam com ele;
   - seções e produto são lidos uma vez por página (`cache`);
   - as aptidões vêm numa consulta só (`vitrine_aptidoes`);
   - o site ganhou uma página de erro própria.
   
   Teste: `33_vitrine` (as 32 verificações continuam e há 2 novas).
5. **"R$ 0,00 cada".** O preço de cada unidade agora mostra até 3 casas e some abaixo de R$ 0,001. Teste: `preco-unidade.test.ts`.
6. **(promovido de pequeno)** A lista do painel mostrava o preço da porção como se fosse o preço do kg. Teste: `34_porcoes_planilha_painel`.

Pequenos, deixados para depois (`minor (deferred)`):

- A gaveta de filtros não leva o foco para dentro, não prende o foco e não o devolve ao fechar.
- As sugestões da busca não fecham com Tab e mostram por um instante as do termo anterior.
- O interruptor e as aptidões são links: o Espaço não liga nem desliga. A lista de ordem continua aberta depois da escolha.
- "Não encontrado" responde com o status 200, e qualquer nome com o prefixo certo abre o produto. Resolver antes da 3.4, com endereço canônico.
- A página "não encontrada" geral manda o visitante do site para `/inicio`.
- A tabela de faixas mostra "1 a 1" quando a primeira faixa começa em 2.
- Os balões escondem o preço de quem usa leitor de tela.
- A página inicial e as seções não têm imagem de compartilhamento.
