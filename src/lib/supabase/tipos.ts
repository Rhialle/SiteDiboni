
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "caixa_movimentos": {
                  Row: {
                    "caixa_id": number,"em": string,"id": number,"motivo": string,"tipo": Database["public"]['Enums']["tipo_movimento_caixa"],"usuario_id": string,"valor_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "caixa_id": number,"em"?: string,"id"?: never,"motivo": string,"tipo": Database["public"]['Enums']["tipo_movimento_caixa"],"usuario_id": string,"valor_centavos": number
                  }
                  Update: {
                    "caixa_id"?: number,"em"?: string,"id"?: never,"motivo"?: string,"tipo"?: Database["public"]['Enums']["tipo_movimento_caixa"],"usuario_id"?: string,"valor_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "caixa_movimentos_caixa_id_fkey"
      columns: ["caixa_id"]
isOneToOne: false
      referencedRelation: "caixas"
      referencedColumns: ["id"]
    }
                  ]
                },"caixas": {
                  Row: {
                    "aberto_em": string,"aberto_por": string,"conferido_em": string | null,"conferido_por": string | null,"esperado_credito_centavos": number | null,"esperado_debito_centavos": number | null,"esperado_dinheiro_centavos": number | null,"esperado_pix_centavos": number | null,"fechado_em": string | null,"fechado_por": string | null,"id": number,"informado_credito_centavos": number | null,"informado_debito_centavos": number | null,"informado_dinheiro_centavos": number | null,"informado_pix_centavos": number | null,"situacao": Database["public"]['Enums']["situacao_caixa"],"troco_inicial_centavos": number,"linhas_do_fechamento": {
              "diferenca_centavos": number,"esperado_centavos": number,"forma": Database["public"]['Enums']["forma_pagamento"],"informado_centavos": number
            } | null
                  }
                  ComputedFields: "linhas_do_fechamento"
                  Insert: {
                    "aberto_em"?: string,"aberto_por": string,"conferido_em"?: string | null,"conferido_por"?: string | null,"esperado_credito_centavos"?: number | null,"esperado_debito_centavos"?: number | null,"esperado_dinheiro_centavos"?: number | null,"esperado_pix_centavos"?: number | null,"fechado_em"?: string | null,"fechado_por"?: string | null,"id"?: never,"informado_credito_centavos"?: number | null,"informado_debito_centavos"?: number | null,"informado_dinheiro_centavos"?: number | null,"informado_pix_centavos"?: number | null,"situacao"?: Database["public"]['Enums']["situacao_caixa"],"troco_inicial_centavos": number
                  }
                  Update: {
                    "aberto_em"?: string,"aberto_por"?: string,"conferido_em"?: string | null,"conferido_por"?: string | null,"esperado_credito_centavos"?: number | null,"esperado_debito_centavos"?: number | null,"esperado_dinheiro_centavos"?: number | null,"esperado_pix_centavos"?: number | null,"fechado_em"?: string | null,"fechado_por"?: string | null,"id"?: never,"informado_credito_centavos"?: number | null,"informado_debito_centavos"?: number | null,"informado_dinheiro_centavos"?: number | null,"informado_pix_centavos"?: number | null,"situacao"?: Database["public"]['Enums']["situacao_caixa"],"troco_inicial_centavos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"categorias": {
                  Row: {
                    "categoria_pai_id": string | null,"descricao": string,"id": string,"nome": string,"ordem": number
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria_pai_id"?: string | null,"descricao"?: string,"id"?: string,"nome": string,"ordem"?: number
                  }
                  Update: {
                    "categoria_pai_id"?: string | null,"descricao"?: string,"id"?: string,"nome"?: string,"ordem"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categorias_categoria_pai_id_fkey"
      columns: ["categoria_pai_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    }
                  ]
                },"compatibilidades": {
                  Row: {
                    "descricao": string,"id": string,"variacao_a_id": string,"variacao_b_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "descricao"?: string,"id"?: string,"variacao_a_id": string,"variacao_b_id": string
                  }
                  Update: {
                    "descricao"?: string,"id"?: string,"variacao_a_id"?: string,"variacao_b_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "compatibilidades_variacao_a_id_fkey"
      columns: ["variacao_a_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "compatibilidades_variacao_b_id_fkey"
      columns: ["variacao_b_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"configuracoes": {
                  Row: {
                    "atualizado_em": string,"cnpj_loja": string | null,"dias_alerta_validade": (number)[],"dias_validade_minima_site": number,"id": number,"largura_cupom_mm": number,"limite_ajuste_centavos": number,"limite_desconto_percentual": number,"loja_contato": string | null,"loja_endereco": string | null,"loja_horario": string | null,"loja_razao_social": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"cnpj_loja"?: string | null,"dias_alerta_validade"?: (number)[],"dias_validade_minima_site"?: number,"id"?: number,"largura_cupom_mm"?: number,"limite_ajuste_centavos"?: number,"limite_desconto_percentual"?: number,"loja_contato"?: string | null,"loja_endereco"?: string | null,"loja_horario"?: string | null,"loja_razao_social"?: string | null
                  }
                  Update: {
                    "atualizado_em"?: string,"cnpj_loja"?: string | null,"dias_alerta_validade"?: (number)[],"dias_validade_minima_site"?: number,"id"?: number,"largura_cupom_mm"?: number,"limite_ajuste_centavos"?: number,"limite_desconto_percentual"?: number,"loja_contato"?: string | null,"loja_endereco"?: string | null,"loja_horario"?: string | null,"loja_razao_social"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"custos_variacao": {
                  Row: {
                    "atualizado_em": string,"custo_medio": number,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"custo_medio": number,"variacao_id": string
                  }
                  Update: {
                    "atualizado_em"?: string,"custo_medio"?: number,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "custos_variacao_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: true
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"etiquetas": {
                  Row: {
                    "id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"nome": string
                  }
                  Update: {
                    "id"?: string,"nome"?: string
                  }
                  Relationships: [
                    
                  ]
                },"faixas_preco": {
                  Row: {
                    "forma_venda_id": string,"id": string,"preco_centavos": number,"quantidade_minima": number
                  }
                  ComputedFields: never
                  Insert: {
                    "forma_venda_id": string,"id"?: string,"preco_centavos": number,"quantidade_minima": number
                  }
                  Update: {
                    "forma_venda_id"?: string,"id"?: string,"preco_centavos"?: number,"quantidade_minima"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "faixas_preco_forma_venda_id_fkey"
      columns: ["forma_venda_id"]
isOneToOne: false
      referencedRelation: "formas_venda"
      referencedColumns: ["id"]
    }
                  ]
                },"formas_venda": {
                  Row: {
                    "ativa": boolean,"codigo_barras": string | null,"fator": number,"id": string,"nome": string,"peso_variavel": boolean,"porcao": boolean,"preco_centavos": number,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ativa"?: boolean,"codigo_barras"?: string | null,"fator": number,"id"?: string,"nome": string,"peso_variavel"?: boolean,"porcao"?: boolean,"preco_centavos": number,"variacao_id": string
                  }
                  Update: {
                    "ativa"?: boolean,"codigo_barras"?: string | null,"fator"?: number,"id"?: string,"nome"?: string,"peso_variavel"?: boolean,"porcao"?: boolean,"preco_centavos"?: number,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "formas_venda_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"fornecedor_itens": {
                  Row: {
                    "atualizado_em": string,"codigo_barras": string | null,"codigo_fornecedor": string,"descricao_fornecedor": string,"fator": number,"fornecedor_id": string,"id": string,"unidade_fornecedor": string,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"codigo_barras"?: string | null,"codigo_fornecedor": string,"descricao_fornecedor"?: string,"fator": number,"fornecedor_id": string,"id"?: string,"unidade_fornecedor": string,"variacao_id": string
                  }
                  Update: {
                    "atualizado_em"?: string,"codigo_barras"?: string | null,"codigo_fornecedor"?: string,"descricao_fornecedor"?: string,"fator"?: number,"fornecedor_id"?: string,"id"?: string,"unidade_fornecedor"?: string,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fornecedor_itens_fornecedor_id_fkey"
      columns: ["fornecedor_id"]
isOneToOne: false
      referencedRelation: "divergencias_fornecedor"
      referencedColumns: ["fornecedor_id"]
    },{
      foreignKeyName: "fornecedor_itens_fornecedor_id_fkey"
      columns: ["fornecedor_id"]
isOneToOne: false
      referencedRelation: "fornecedores"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fornecedor_itens_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"fornecedores": {
                  Row: {
                    "cnpj": string,"criado_em": string,"id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cnpj": string,"criado_em"?: string,"id"?: string,"nome": string
                  }
                  Update: {
                    "cnpj"?: string,"criado_em"?: string,"id"?: string,"nome"?: string
                  }
                  Relationships: [
                    
                  ]
                },"fotos": {
                  Row: {
                    "caminho": string,"criado_em": string,"id": string,"ordem": number,"produto_id": string,"variacao_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "caminho": string,"criado_em"?: string,"id"?: string,"ordem"?: number,"produto_id": string,"variacao_id"?: string | null
                  }
                  Update: {
                    "caminho"?: string,"criado_em"?: string,"id"?: string,"ordem"?: number,"produto_id"?: string,"variacao_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_com_situacao"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"historico_cadastro": {
                  Row: {
                    "campo": string,"em": string,"id": number,"registro_id": string | null,"tabela": string,"usuario_id": string | null,"valor_antigo": string | null,"valor_novo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "campo": string,"em"?: string,"id"?: never,"registro_id"?: string | null,"tabela": string,"usuario_id"?: string | null,"valor_antigo"?: string | null,"valor_novo"?: string | null
                  }
                  Update: {
                    "campo"?: string,"em"?: string,"id"?: never,"registro_id"?: string | null,"tabela"?: string,"usuario_id"?: string | null,"valor_antigo"?: string | null,"valor_novo"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"inventario_escopo": {
                  Row: {
                    "categoria_id": string | null,"inventario_id": number,"variacao_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria_id"?: string | null,"inventario_id": number,"variacao_id"?: string | null
                  }
                  Update: {
                    "categoria_id"?: string | null,"inventario_id"?: number,"variacao_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventario_escopo_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventario_escopo_inventario_id_fkey"
      columns: ["inventario_id"]
isOneToOne: false
      referencedRelation: "inventarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventario_escopo_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"inventario_itens": {
                  Row: {
                    "contado_em": string,"contado_por": string,"id": number,"inventario_id": number,"lote_id": string,"quantidade_contada": number,"saldo_no_momento": number,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contado_em"?: string,"contado_por": string,"id"?: never,"inventario_id": number,"lote_id": string,"quantidade_contada": number,"saldo_no_momento": number,"variacao_id": string
                  }
                  Update: {
                    "contado_em"?: string,"contado_por"?: string,"id"?: never,"inventario_id"?: number,"lote_id"?: string,"quantidade_contada"?: number,"saldo_no_momento"?: number,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventario_itens_inventario_id_fkey"
      columns: ["inventario_id"]
isOneToOne: false
      referencedRelation: "inventarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventario_itens_lote_id_fkey"
      columns: ["lote_id"]
isOneToOne: false
      referencedRelation: "lotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventario_itens_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"inventarios": {
                  Row: {
                    "aberto_em": string,"aberto_por": string,"decidido_em": string | null,"decidido_por": string | null,"descricao": string,"encerrado_em": string | null,"escopo": Database["public"]['Enums']["escopo_inventario"],"id": number,"situacao": Database["public"]['Enums']["situacao_inventario"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aberto_em"?: string,"aberto_por": string,"decidido_em"?: string | null,"decidido_por"?: string | null,"descricao": string,"encerrado_em"?: string | null,"escopo": Database["public"]['Enums']["escopo_inventario"],"id"?: never,"situacao"?: Database["public"]['Enums']["situacao_inventario"]
                  }
                  Update: {
                    "aberto_em"?: string,"aberto_por"?: string,"decidido_em"?: string | null,"decidido_por"?: string | null,"descricao"?: string,"encerrado_em"?: string | null,"escopo"?: Database["public"]['Enums']["escopo_inventario"],"id"?: never,"situacao"?: Database["public"]['Enums']["situacao_inventario"]
                  }
                  Relationships: [
                    
                  ]
                },"lotes": {
                  Row: {
                    "codigo": string,"criado_em": string,"id": string,"validade": string | null,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"criado_em"?: string,"id"?: string,"validade"?: string | null,"variacao_id": string
                  }
                  Update: {
                    "codigo"?: string,"criado_em"?: string,"id"?: string,"validade"?: string | null,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lotes_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"movimentacoes": {
                  Row: {
                    "aprovado_por": string | null,"criado_em": string,"estorno_de": number | null,"id": number,"lote_id": string,"motivo": string,"origem": string | null,"origem_id": string | null,"quantidade": number,"tipo": Database["public"]['Enums']["tipo_movimentacao"],"usuario_id": string,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aprovado_por"?: string | null,"criado_em"?: string,"estorno_de"?: number | null,"id"?: never,"lote_id": string,"motivo"?: string,"origem"?: string | null,"origem_id"?: string | null,"quantidade": number,"tipo": Database["public"]['Enums']["tipo_movimentacao"],"usuario_id": string,"variacao_id": string
                  }
                  Update: {
                    "aprovado_por"?: string | null,"criado_em"?: string,"estorno_de"?: number | null,"id"?: never,"lote_id"?: string,"motivo"?: string,"origem"?: string | null,"origem_id"?: string | null,"quantidade"?: number,"tipo"?: Database["public"]['Enums']["tipo_movimentacao"],"usuario_id"?: string,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimentacoes_estorno_de_fkey"
      columns: ["estorno_de"]
isOneToOne: true
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_estorno_de_fkey"
      columns: ["estorno_de"]
isOneToOne: true
      referencedRelation: "movimentacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_lote_id_fkey"
      columns: ["lote_id"]
isOneToOne: false
      referencedRelation: "lotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"movimentacoes_custos": {
                  Row: {
                    "custo_unitario": number,"movimentacao_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "custo_unitario": number,"movimentacao_id": number
                  }
                  Update: {
                    "custo_unitario"?: number,"movimentacao_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "movimentacoes_custos_movimentacao_id_fkey"
      columns: ["movimentacao_id"]
isOneToOne: true
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_custos_movimentacao_id_fkey"
      columns: ["movimentacao_id"]
isOneToOne: true
      referencedRelation: "movimentacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"notas_entrada": {
                  Row: {
                    "caminho_xml": string,"chave_acesso": string,"confirmada_em": string | null,"confirmada_por": string | null,"emitida_em": string,"fornecedor_id": string,"id": string,"importada_em": string,"importada_por": string,"numero": string,"serie": string,"situacao": Database["public"]['Enums']["situacao_nota"]
                  }
                  ComputedFields: never
                  Insert: {
                    "caminho_xml": string,"chave_acesso": string,"confirmada_em"?: string | null,"confirmada_por"?: string | null,"emitida_em": string,"fornecedor_id": string,"id"?: string,"importada_em"?: string,"importada_por": string,"numero": string,"serie": string,"situacao": Database["public"]['Enums']["situacao_nota"]
                  }
                  Update: {
                    "caminho_xml"?: string,"chave_acesso"?: string,"confirmada_em"?: string | null,"confirmada_por"?: string | null,"emitida_em"?: string,"fornecedor_id"?: string,"id"?: string,"importada_em"?: string,"importada_por"?: string,"numero"?: string,"serie"?: string,"situacao"?: Database["public"]['Enums']["situacao_nota"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "notas_entrada_fornecedor_id_fkey"
      columns: ["fornecedor_id"]
isOneToOne: false
      referencedRelation: "divergencias_fornecedor"
      referencedColumns: ["fornecedor_id"]
    },{
      foreignKeyName: "notas_entrada_fornecedor_id_fkey"
      columns: ["fornecedor_id"]
isOneToOne: false
      referencedRelation: "fornecedores"
      referencedColumns: ["id"]
    }
                  ]
                },"notas_entrada_item_lotes": {
                  Row: {
                    "codigo_lote": string | null,"id": string,"item_id": string,"quantidade_base": number,"validade": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo_lote"?: string | null,"id"?: string,"item_id": string,"quantidade_base": number,"validade"?: string | null
                  }
                  Update: {
                    "codigo_lote"?: string | null,"id"?: string,"item_id"?: string,"quantidade_base"?: number,"validade"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notas_entrada_item_lotes_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "notas_entrada_itens"
      referencedColumns: ["id"]
    }
                  ]
                },"notas_entrada_itens": {
                  Row: {
                    "codigo_barras": string | null,"codigo_fornecedor": string,"descricao": string,"fator": number | null,"id": string,"ncm": string | null,"nota_id": string,"numero_item": number,"quantidade_base_nota": number | null,"quantidade_base_recebida": number | null,"quantidade_nota": number,"rastro": NonNullable<Json>,"unidade": string,"variacao_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo_barras"?: string | null,"codigo_fornecedor": string,"descricao": string,"fator"?: number | null,"id"?: string,"ncm"?: string | null,"nota_id": string,"numero_item": number,"quantidade_base_nota"?: number | null,"quantidade_base_recebida"?: number | null,"quantidade_nota": number,"rastro"?: NonNullable<Json>,"unidade": string,"variacao_id"?: string | null
                  }
                  Update: {
                    "codigo_barras"?: string | null,"codigo_fornecedor"?: string,"descricao"?: string,"fator"?: number | null,"id"?: string,"ncm"?: string | null,"nota_id"?: string,"numero_item"?: number,"quantidade_base_nota"?: number | null,"quantidade_base_recebida"?: number | null,"quantidade_nota"?: number,"rastro"?: NonNullable<Json>,"unidade"?: string,"variacao_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notas_entrada_itens_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "divergencias_fornecedor"
      referencedColumns: ["nota_id"]
    },{
      foreignKeyName: "notas_entrada_itens_nota_id_fkey"
      columns: ["nota_id"]
isOneToOne: false
      referencedRelation: "notas_entrada"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notas_entrada_itens_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"notas_entrada_itens_valores": {
                  Row: {
                    "custo_total": number,"custo_unitario_base": number | null,"desconto": number,"frete": number,"icms_st": number,"ipi": number,"item_id": string,"outras_despesas": number,"seguro": number,"valor_produto": number
                  }
                  ComputedFields: never
                  Insert: {
                    "custo_total": number,"custo_unitario_base"?: number | null,"desconto"?: number,"frete"?: number,"icms_st"?: number,"ipi"?: number,"item_id": string,"outras_despesas"?: number,"seguro"?: number,"valor_produto"?: number
                  }
                  Update: {
                    "custo_total"?: number,"custo_unitario_base"?: number | null,"desconto"?: number,"frete"?: number,"icms_st"?: number,"ipi"?: number,"item_id"?: string,"outras_despesas"?: number,"seguro"?: number,"valor_produto"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "notas_entrada_itens_valores_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "notas_entrada_itens"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_devolucoes": {
                  Row: {
                    "criado_em": string,"devolvido_em": string | null,"id": number,"motivo": string,"pagamento_id": string,"pedido_id": number,"valor_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"devolvido_em"?: string | null,"id"?: never,"motivo": string,"pagamento_id": string,"pedido_id": number,"valor_centavos": number
                  }
                  Update: {
                    "criado_em"?: string,"devolvido_em"?: string | null,"id"?: never,"motivo"?: string,"pagamento_id"?: string,"pedido_id"?: number,"valor_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_devolucoes_pagamento_id_fkey"
      columns: ["pagamento_id"]
isOneToOne: false
      referencedRelation: "pedido_pagamentos"
      referencedColumns: ["pagamento_id"]
    },{
      foreignKeyName: "pedido_devolucoes_pedido_id_fkey"
      columns: ["pedido_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_emails": {
                  Row: {
                    "criado_em": string,"enviado_em": string | null,"id": number,"pedido_id": number,"referencia": string,"reservado_ate": string | null,"tentativas": number,"tipo": string,"ultimo_erro": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"enviado_em"?: string | null,"id"?: never,"pedido_id": number,"referencia"?: string,"reservado_ate"?: string | null,"tentativas"?: number,"tipo": string,"ultimo_erro"?: string | null
                  }
                  Update: {
                    "criado_em"?: string,"enviado_em"?: string | null,"id"?: never,"pedido_id"?: number,"referencia"?: string,"reservado_ate"?: string | null,"tentativas"?: number,"tipo"?: string,"ultimo_erro"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_emails_pedido_id_fkey"
      columns: ["pedido_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_eventos": {
                  Row: {
                    "id": number,"pedido_id": number,"quando": string,"texto": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"pedido_id": number,"quando"?: string,"texto": string,"usuario_id"?: string | null
                  }
                  Update: {
                    "id"?: never,"pedido_id"?: number,"quando"?: string,"texto"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_eventos_pedido_id_fkey"
      columns: ["pedido_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_itens": {
                  Row: {
                    "falta_conferida_em": string | null,"falta_conferida_por": string | null,"faltou_em": string | null,"faltou_por": string | null,"forma_venda_id": string,"id": number,"pedido_id": number,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"separado_em": string | null,"separado_por": string | null,"total_centavos": number,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "falta_conferida_em"?: string | null,"falta_conferida_por"?: string | null,"faltou_em"?: string | null,"faltou_por"?: string | null,"forma_venda_id": string,"id"?: never,"pedido_id": number,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"separado_em"?: string | null,"separado_por"?: string | null,"total_centavos": number,"variacao_id": string
                  }
                  Update: {
                    "falta_conferida_em"?: string | null,"falta_conferida_por"?: string | null,"faltou_em"?: string | null,"faltou_por"?: string | null,"forma_venda_id"?: string,"id"?: never,"pedido_id"?: number,"preco_unitario_centavos"?: number,"quantidade"?: number,"quantidade_base"?: number,"separado_em"?: string | null,"separado_por"?: string | null,"total_centavos"?: number,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_itens_forma_venda_id_fkey"
      columns: ["forma_venda_id"]
isOneToOne: false
      referencedRelation: "formas_venda"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pedido_itens_pedido_id_fkey"
      columns: ["pedido_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pedido_itens_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_pagamentos": {
                  Row: {
                    "atualizado_em": string,"devolver": boolean,"devolvido_em": string | null,"forma": Database["public"]['Enums']["forma_pagamento"] | null,"link_pix": string | null,"pagamento_id": string,"pedido_id": number,"status": string,"valor_centavos": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"devolver"?: boolean,"devolvido_em"?: string | null,"forma"?: Database["public"]['Enums']["forma_pagamento"] | null,"link_pix"?: string | null,"pagamento_id": string,"pedido_id": number,"status": string,"valor_centavos"?: number | null
                  }
                  Update: {
                    "atualizado_em"?: string,"devolver"?: boolean,"devolvido_em"?: string | null,"forma"?: Database["public"]['Enums']["forma_pagamento"] | null,"link_pix"?: string | null,"pagamento_id"?: string,"pedido_id"?: number,"status"?: string,"valor_centavos"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_pagamentos_pedido_id_fkey"
      columns: ["pedido_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id"]
    }
                  ]
                },"pedidos": {
                  Row: {
                    "aceitou_politica_em": string,"cancelado_em": string | null,"cancelado_por": string | null,"cliente_celular": string,"cliente_cpf": string,"cliente_email": string,"cliente_nome": string,"codigo": string,"criado_em": string,"devolvido_em": string | null,"expira_em": string,"forma_pagamento": Database["public"]['Enums']["forma_pagamento"] | null,"id": number,"motivo_cancelamento": string | null,"motivo_devolucao": string | null,"numero": number,"pago_em": string | null,"pronto_em": string | null,"pronto_por": string | null,"retirado_em": string | null,"retirado_por": string | null,"situacao": Database["public"]['Enums']["situacao_pedido"],"total_centavos": number,"pedido_atrasado": boolean | null
                  }
                  ComputedFields: "pedido_atrasado"
                  Insert: {
                    "aceitou_politica_em": string,"cancelado_em"?: string | null,"cancelado_por"?: string | null,"cliente_celular": string,"cliente_cpf": string,"cliente_email": string,"cliente_nome": string,"codigo"?: string,"criado_em"?: string,"devolvido_em"?: string | null,"expira_em": string,"forma_pagamento"?: Database["public"]['Enums']["forma_pagamento"] | null,"id"?: never,"motivo_cancelamento"?: string | null,"motivo_devolucao"?: string | null,"numero"?: number,"pago_em"?: string | null,"pronto_em"?: string | null,"pronto_por"?: string | null,"retirado_em"?: string | null,"retirado_por"?: string | null,"situacao"?: Database["public"]['Enums']["situacao_pedido"],"total_centavos": number
                  }
                  Update: {
                    "aceitou_politica_em"?: string,"cancelado_em"?: string | null,"cancelado_por"?: string | null,"cliente_celular"?: string,"cliente_cpf"?: string,"cliente_email"?: string,"cliente_nome"?: string,"codigo"?: string,"criado_em"?: string,"devolvido_em"?: string | null,"expira_em"?: string,"forma_pagamento"?: Database["public"]['Enums']["forma_pagamento"] | null,"id"?: never,"motivo_cancelamento"?: string | null,"motivo_devolucao"?: string | null,"numero"?: number,"pago_em"?: string | null,"pronto_em"?: string | null,"pronto_por"?: string | null,"retirado_em"?: string | null,"retirado_por"?: string | null,"situacao"?: Database["public"]['Enums']["situacao_pedido"],"total_centavos"?: number
                  }
                  Relationships: [
                    
                  ]
                },"produto_categorias": {
                  Row: {
                    "categoria_id": string,"produto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria_id": string,"produto_id": string
                  }
                  Update: {
                    "categoria_id"?: string,"produto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produto_categorias_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_categorias_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_categorias_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_categorias_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_com_situacao"
      referencedColumns: ["id"]
    }
                  ]
                },"produto_etiquetas": {
                  Row: {
                    "etiqueta_id": string,"produto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "etiqueta_id": string,"produto_id": string
                  }
                  Update: {
                    "etiqueta_id"?: string,"produto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produto_etiquetas_etiqueta_id_fkey"
      columns: ["etiqueta_id"]
isOneToOne: false
      referencedRelation: "etiquetas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_etiquetas_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "produto_etiquetas_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_etiquetas_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_com_situacao"
      referencedColumns: ["id"]
    }
                  ]
                },"produtos": {
                  Row: {
                    "apto_alimento": boolean,"apto_forno": boolean,"apto_freezer": boolean,"apto_microondas": boolean,"atualizado_em": string,"cest": string | null,"controla_validade": boolean,"criado_em": string,"descricao": string,"id": string,"inativo": boolean,"ncm": string | null,"nome": string,"origem_fiscal": number | null,"tipo_venda": Database["public"]['Enums']["tipo_venda"]
                  }
                  ComputedFields: never
                  Insert: {
                    "apto_alimento"?: boolean,"apto_forno"?: boolean,"apto_freezer"?: boolean,"apto_microondas"?: boolean,"atualizado_em"?: string,"cest"?: string | null,"controla_validade"?: boolean,"criado_em"?: string,"descricao"?: string,"id"?: string,"inativo"?: boolean,"ncm"?: string | null,"nome": string,"origem_fiscal"?: number | null,"tipo_venda": Database["public"]['Enums']["tipo_venda"]
                  }
                  Update: {
                    "apto_alimento"?: boolean,"apto_forno"?: boolean,"apto_freezer"?: boolean,"apto_microondas"?: boolean,"atualizado_em"?: string,"cest"?: string | null,"controla_validade"?: boolean,"criado_em"?: string,"descricao"?: string,"id"?: string,"inativo"?: boolean,"ncm"?: string | null,"nome"?: string,"origem_fiscal"?: number | null,"tipo_venda"?: Database["public"]['Enums']["tipo_venda"]
                  }
                  Relationships: [
                    
                  ]
                },"saldos": {
                  Row: {
                    "lote_id": string,"quantidade": number,"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "lote_id": string,"quantidade"?: number,"variacao_id": string
                  }
                  Update: {
                    "lote_id"?: string,"quantidade"?: number,"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saldos_lote_id_fkey"
      columns: ["lote_id"]
isOneToOne: true
      referencedRelation: "lotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saldos_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"solicitacoes_ajuste": {
                  Row: {
                    "decidido_em": string | null,"decidido_por": string | null,"id": number,"lote_id": string,"motivo": string,"quantidade": number,"situacao": Database["public"]['Enums']["situacao_solicitacao"],"solicitado_em": string,"solicitado_por": string,"tipo": Database["public"]['Enums']["tipo_movimentacao"],"variacao_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "decidido_em"?: string | null,"decidido_por"?: string | null,"id"?: never,"lote_id": string,"motivo": string,"quantidade": number,"situacao"?: Database["public"]['Enums']["situacao_solicitacao"],"solicitado_em"?: string,"solicitado_por": string,"tipo": Database["public"]['Enums']["tipo_movimentacao"],"variacao_id": string
                  }
                  Update: {
                    "decidido_em"?: string | null,"decidido_por"?: string | null,"id"?: never,"lote_id"?: string,"motivo"?: string,"quantidade"?: number,"situacao"?: Database["public"]['Enums']["situacao_solicitacao"],"solicitado_em"?: string,"solicitado_por"?: string,"tipo"?: Database["public"]['Enums']["tipo_movimentacao"],"variacao_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "solicitacoes_ajuste_lote_id_fkey"
      columns: ["lote_id"]
isOneToOne: false
      referencedRelation: "lotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "solicitacoes_ajuste_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"tentativas": {
                  Row: {
                    "acao": string,"chave": string,"id": number,"quando": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acao": string,"chave": string,"id"?: never,"quando"?: string
                  }
                  Update: {
                    "acao"?: string,"chave"?: string,"id"?: never,"quando"?: string
                  }
                  Relationships: [
                    
                  ]
                },"usuarios": {
                  Row: {
                    "ativo": boolean,"criado_em": string,"email": string,"id": string,"nome": string,"papel": Database["public"]['Enums']["papel_usuario"]
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"criado_em"?: string,"email": string,"id": string,"nome": string,"papel"?: Database["public"]['Enums']["papel_usuario"]
                  }
                  Update: {
                    "ativo"?: boolean,"criado_em"?: string,"email"?: string,"id"?: string,"nome"?: string,"papel"?: Database["public"]['Enums']["papel_usuario"]
                  }
                  Relationships: [
                    
                  ]
                },"variacoes": {
                  Row: {
                    "altura_mm": number | null,"ativa": boolean,"atributos": NonNullable<Json>,"capacidade_ml": number | null,"codigo_barras": string | null,"codigo_interno": string,"comprimento_mm": number | null,"criado_em": string,"estoque_minimo": number,"id": string,"largura_mm": number | null,"nome": string,"produto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "altura_mm"?: number | null,"ativa"?: boolean,"atributos"?: NonNullable<Json>,"capacidade_ml"?: number | null,"codigo_barras"?: string | null,"codigo_interno"?: string,"comprimento_mm"?: number | null,"criado_em"?: string,"estoque_minimo"?: number,"id"?: string,"largura_mm"?: number | null,"nome": string,"produto_id": string
                  }
                  Update: {
                    "altura_mm"?: number | null,"ativa"?: boolean,"atributos"?: NonNullable<Json>,"capacidade_ml"?: number | null,"codigo_barras"?: string | null,"codigo_interno"?: string,"comprimento_mm"?: number | null,"criado_em"?: string,"estoque_minimo"?: number,"id"?: string,"largura_mm"?: number | null,"nome"?: string,"produto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "variacoes_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["produto_id"]
    },{
      foreignKeyName: "variacoes_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "variacoes_produto_id_fkey"
      columns: ["produto_id"]
isOneToOne: false
      referencedRelation: "produtos_com_situacao"
      referencedColumns: ["id"]
    }
                  ]
                },"venda_devolucoes": {
                  Row: {
                    "forma_venda_id": string,"id": number,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"total_centavos": number,"variacao_id": string,"venda_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "forma_venda_id": string,"id"?: never,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"total_centavos": number,"variacao_id": string,"venda_id": number
                  }
                  Update: {
                    "forma_venda_id"?: string,"id"?: never,"preco_unitario_centavos"?: number,"quantidade"?: number,"quantidade_base"?: number,"total_centavos"?: number,"variacao_id"?: string,"venda_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "venda_devolucoes_forma_venda_id_fkey"
      columns: ["forma_venda_id"]
isOneToOne: false
      referencedRelation: "formas_venda"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_devolucoes_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_devolucoes_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"venda_itens": {
                  Row: {
                    "conferido_em": string | null,"conferido_por": string | null,"forma_venda_id": string,"id": number,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"quantidade_sem_saldo_base": number,"total_centavos": number,"variacao_id": string,"venda_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "conferido_em"?: string | null,"conferido_por"?: string | null,"forma_venda_id": string,"id"?: never,"preco_unitario_centavos": number,"quantidade": number,"quantidade_base": number,"quantidade_sem_saldo_base"?: number,"total_centavos": number,"variacao_id": string,"venda_id": number
                  }
                  Update: {
                    "conferido_em"?: string | null,"conferido_por"?: string | null,"forma_venda_id"?: string,"id"?: never,"preco_unitario_centavos"?: number,"quantidade"?: number,"quantidade_base"?: number,"quantidade_sem_saldo_base"?: number,"total_centavos"?: number,"variacao_id"?: string,"venda_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "venda_itens_forma_venda_id_fkey"
      columns: ["forma_venda_id"]
isOneToOne: false
      referencedRelation: "formas_venda"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_itens_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "venda_itens_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"venda_pagamentos": {
                  Row: {
                    "forma": Database["public"]['Enums']["forma_pagamento"],"id": number,"recebido_centavos": number | null,"troco_centavos": number,"valor_centavos": number,"venda_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "forma": Database["public"]['Enums']["forma_pagamento"],"id"?: never,"recebido_centavos"?: number | null,"troco_centavos"?: number,"valor_centavos": number,"venda_id": number
                  }
                  Update: {
                    "forma"?: Database["public"]['Enums']["forma_pagamento"],"id"?: never,"recebido_centavos"?: number | null,"troco_centavos"?: number,"valor_centavos"?: number,"venda_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "venda_pagamentos_venda_id_fkey"
      columns: ["venda_id"]
isOneToOne: false
      referencedRelation: "vendas"
      referencedColumns: ["id"]
    }
                  ]
                },"vendas": {
                  Row: {
                    "caixa_id": number,"cancelada_em": string | null,"cancelada_por": string | null,"chave": string | null,"desconto_centavos": number,"devolvido_centavos": number,"id": number,"motivo_cancelamento": string | null,"numero": number,"situacao": Database["public"]['Enums']["situacao_venda"],"subtotal_centavos": number,"total_centavos": number,"vendida_em": string,"vendida_por": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caixa_id": number,"cancelada_em"?: string | null,"cancelada_por"?: string | null,"chave"?: string | null,"desconto_centavos": number,"devolvido_centavos"?: number,"id"?: never,"motivo_cancelamento"?: string | null,"numero"?: number,"situacao"?: Database["public"]['Enums']["situacao_venda"],"subtotal_centavos": number,"total_centavos": number,"vendida_em"?: string,"vendida_por": string
                  }
                  Update: {
                    "caixa_id"?: number,"cancelada_em"?: string | null,"cancelada_por"?: string | null,"chave"?: string | null,"desconto_centavos"?: number,"devolvido_centavos"?: number,"id"?: never,"motivo_cancelamento"?: string | null,"numero"?: number,"situacao"?: Database["public"]['Enums']["situacao_venda"],"subtotal_centavos"?: number,"total_centavos"?: number,"vendida_em"?: string,"vendida_por"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendas_caixa_id_fkey"
      columns: ["caixa_id"]
isOneToOne: false
      referencedRelation: "caixas"
      referencedColumns: ["id"]
    }
                  ]
                },"verificacoes_integridade": {
                  Row: {
                    "divergencias": NonNullable<Json>,"executada_em": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "divergencias"?: NonNullable<Json>,"executada_em"?: string,"id"?: never
                  }
                  Update: {
                    "divergencias"?: NonNullable<Json>,"executada_em"?: string,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "divergencias_fornecedor": {
                  Row: {
                    "cnpj": string,"confirmada_em": string | null,"descricao": string,"diferenca": number | null,"emitida_em": string,"fornecedor": string,"fornecedor_id": string,"nota_id": string,"numero": string,"numero_item": number,"produto": string,"quantidade_base_nota": number | null,"quantidade_base_recebida": number | null,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"unidade": string,"variacao": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"extrato_movimentacoes": {
                  Row: {
                    "aprovado_por_nome": string | null,"codigo_interno": string,"criado_em": string,"estornada": boolean | null,"estorno_de": number | null,"id": number,"lote": string | null,"lote_id": string,"motivo": string,"origem": string | null,"origem_id": string | null,"produto": string,"produto_id": string,"quantidade": number,"tipo": Database["public"]['Enums']["tipo_movimentacao"],"tipo_venda": Database["public"]['Enums']["tipo_venda"],"usuario": string | null,"validade": string | null,"variacao": string,"variacao_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "movimentacoes_estorno_de_fkey"
      columns: ["estorno_de"]
isOneToOne: true
      referencedRelation: "extrato_movimentacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_estorno_de_fkey"
      columns: ["estorno_de"]
isOneToOne: true
      referencedRelation: "movimentacoes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_lote_id_fkey"
      columns: ["lote_id"]
isOneToOne: false
      referencedRelation: "lotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "movimentacoes_variacao_id_fkey"
      columns: ["variacao_id"]
isOneToOne: false
      referencedRelation: "variacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"produtos_com_situacao": {
                  Row: {
                    "apto_alimento": boolean,"apto_forno": boolean,"apto_freezer": boolean,"apto_microondas": boolean,"atualizado_em": string,"cest": string | null,"controla_validade": boolean,"criado_em": string,"descricao": string,"id": string,"inativo": boolean,"ncm": string | null,"nome": string,"origem_fiscal": number | null,"pendencias": (string)[] | null,"situacao": string | null,"tipo_venda": Database["public"]['Enums']["tipo_venda"]
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "abrir_caixa":
{ Args: { "p_troco_inicial_centavos": number }; Returns: number
                           },
"abrir_inventario":
{ Args: { "p_categorias": (string)[],"p_codigos": (string)[],"p_descricao": string,"p_escopo": Database["public"]['Enums']["escopo_inventario"] }; Returns: number
                           },
"alertas_estoque":
{ Args: Record<PropertyKey, never>; Returns: {
              "codigo_interno": string,"dias_para_vencer": number,"estoque_minimo": number,"faixa_dias": number,"lote": string,"lote_id": string,"produto": string,"produto_id": string,"saldo": number,"tipo": string,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"validade": string,"variacao": string,"variacao_id": string
            }[]
                           },
"alterar_categoria_em_massa":
{ Args: { "p_categoria": string,"p_incluir": boolean,"p_produtos": (string)[] }; Returns: number
                           },
"alterar_inativo_em_massa":
{ Args: { "p_inativo": boolean,"p_produtos": (string)[] }; Returns: number
                           },
"aplicar_ligacao_item":
{ Args: { "p_fator": number,"p_item": string,"p_variacao": string }; Returns: undefined
                           },
"aprovar_inventario":
{ Args: { "p_inventario": number }; Returns: number
                           },
"atualizar_produto":
{ Args: { "dados": Json,"p_produto": string }; Returns: undefined
                           },
"avisos_inicio":
{ Args: Record<PropertyKey, never>; Returns: {
              "abaixo_minimo": number,"caixa_aberto_desde": string,"caixas_com_diferenca": number,"conferencia_divergencias": number,"conferencia_em": string,"faixa_maior": number,"notas_aguardando": number,"pedidos_atrasados": number,"pedidos_separar": number,"solicitacoes_pendentes": number,"vencendo": number,"vencidos": number,"vendas_sem_saldo": number
            }[]
                           },
"buscar_estoque":
{ Args: { "p_deslocamento"?: number,"p_limite"?: number,"p_so_com_saldo"?: boolean,"p_termo"?: string }; Returns: {
              "codigo_interno": string,"controla_validade": boolean,"estoque_minimo": number,"produto": string,"produto_id": string,"proxima_validade": string,"saldo_disponivel": number,"saldo_total": number,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"total": number,"variacao": string,"variacao_id": string
            }[]
                           },
"buscar_para_venda":
{ Args: { "p_devolucao"?: boolean,"p_termo": string }; Returns: {
              "codigo_interno": string,"controla_validade": boolean,"disponivel": number,"forma_exata": string,"formas": Json,"produto": string,"so_vencido": boolean,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"variacao": string,"variacao_id": string
            }[]
                           },
"buscar_produtos":
{ Args: { "p_categoria"?: string,"p_controla_validade"?: boolean,"p_deslocamento"?: number,"p_etiqueta"?: string,"p_limite"?: number,"p_situacao"?: string,"p_termo"?: string,"p_tipo_venda"?: Database["public"]['Enums']["tipo_venda"] }; Returns: {
              "id": string,"menor_preco_centavos": number,"nome": string,"situacao": string,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"total": number,"variacoes": number
            }[]
                           },
"caixa_aberto":
{ Args: Record<PropertyKey, never>; Returns: {
              "aberto_em": string,"aberto_por": string,"id": number,"movimentos": Json,"troco_inicial_centavos": number,"vendas": number
            }[]
                           },
"caixas_fechados":
{ Args: Record<PropertyKey, never>; Returns: {
              "aberto_em": string,"com_diferenca": boolean,"conferido": boolean,"diferenca_dinheiro_centavos": number,"fechado_em": string,"fechado_por": string,"id": number
            }[]
                           },
"cancelar_inventario":
{ Args: { "p_inventario": number }; Returns: undefined
                           },
"cancelar_pedido":
{ Args: { "p_motivo": string,"p_pedido": number }; Returns: undefined
                           },
"cancelar_venda":
{ Args: { "p_motivo": string,"p_venda": number }; Returns: undefined
                           },
"catalogo_para_planilha":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"cnpj_valido":
{ Args: { "cnpj": string }; Returns: boolean
                           },
"conferir_caixa":
{ Args: { "p_caixa": number }; Returns: undefined
                           },
"conferir_falta":
{ Args: { "p_item": number }; Returns: undefined
                           },
"conferir_integridade_estoque":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"conferir_lotes_item":
{ Args: { "p_item": string }; Returns: undefined
                           },
"conferir_venda_sem_saldo":
{ Args: { "p_item": number }; Returns: undefined
                           },
"confirmar_nota":
{ Args: { "p_nota": string }; Returns: undefined
                           },
"contagens_pedidos":
{ Args: Record<PropertyKey, never>; Returns: {
              "atrasados": number,"prontos": number,"separar": number
            }[]
                           },
"contar_item":
{ Args: { "p_codigo_lote"?: string,"p_inventario": number,"p_lote": string,"p_quantidade": number,"p_validade"?: string,"p_variacao": string }; Returns: number
                           },
"cpf_valido":
{ Args: { "p_cpf": string }; Returns: boolean
                           },
"criar_pedido":
{ Args: { "p_cliente": Json,"p_itens": Json,"p_total_centavos": number }; Returns: {
              "codigo": string,"numero": number,"pedido_id": number
            }[]
                           },
"criar_produto":
{ Args: { "dados": Json }; Returns: string
                           },
"decidir_solicitacao":
{ Args: { "p_aprovar": boolean,"p_solicitacao": number }; Returns: undefined
                           },
"descartar_nota":
{ Args: { "p_nota": string }; Returns: undefined
                           },
"devolucoes_a_fazer":
{ Args: { "p_pedido": number }; Returns: {
              "devolucao_id": number,"pagamento_id": string,"valor_centavos": number
            }[]
                           },
"devolucoes_pendentes":
{ Args: { "p_codigo": string }; Returns: string[]
                           },
"eh_administrador":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"eh_usuario_ativo":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"emails_pendentes":
{ Args: { "p_pedido": number }; Returns: {
              "codigo": string,"detalhe": Json,"id": number,"itens": Json,"nome": string,"numero": number,"para": string,"referencia": string,"tipo": string,"total_centavos": number
            }[]
                           },
"encerrar_contagem":
{ Args: { "p_inventario": number }; Returns: undefined
                           },
"enfileirar_email":
{ Args: { "p_pedido": number,"p_referencia"?: string,"p_tipo": string }; Returns: undefined
                           },
"entrar_no_estoque":
{ Args: { "p_codigo_lote": string,"p_custo_unitario": number,"p_motivo": string,"p_origem"?: string,"p_origem_id"?: string,"p_quantidade": number,"p_tipo": Database["public"]['Enums']["tipo_movimentacao"],"p_usuario": string,"p_validade": string,"p_variacao": string }; Returns: number
                           },
"entregar_pedido":
{ Args: { "p_pedido": number }; Returns: undefined
                           },
"esperado_do_caixa":
{ Args: { "p_caixa": number }; Returns: {
              "esperado_centavos": number,"forma": Database["public"]['Enums']["forma_pagamento"]
            }[]
                           },
"estornar_movimentacao":
{ Args: { "p_motivo": string,"p_movimentacao": number }; Returns: number
                           },
"faltas_do_site":
{ Args: Record<PropertyKey, never>; Returns: {
              "detalhe": string,"faltou_em": string,"item_id": number,"numero": number,"produto": string,"quantidade": number
            }[]
                           },
"fechar_caixa":
{ Args: { "p_credito_centavos"?: number,"p_debito_centavos"?: number,"p_dinheiro_centavos": number,"p_pix_centavos"?: number }; Returns: {
              "diferenca_centavos": number,"esperado_centavos": number,"forma": Database["public"]['Enums']["forma_pagamento"],"informado_centavos": number
            }[]
                           },
"gerar_codigo_lote":
{ Args: { "p_prefixo": string,"p_variacao": string }; Returns: string
                           },
"gerar_grade":
{ Args: { "p_produto": string,"p_variacoes": Json }; Returns: number
                           },
"gtin_valido":
{ Args: { "codigo": string }; Returns: boolean
                           },
"hoje_sp":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"importar_nota":
{ Args: { "dados": Json }; Returns: string
                           },
"importar_planilha":
{ Args: { "dados": Json }; Returns: undefined
                           },
"itens_para_contar":
{ Args: { "p_busca": string,"p_inventario": number }; Returns: {
              "codigo_interno": string,"controla_validade": boolean,"lotes": Json,"produto": string,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"variacao": string,"variacao_id": string
            }[]
                           },
"ligar_item_nota":
{ Args: { "p_fator": number,"p_item": string,"p_variacao": string }; Returns: undefined
                           },
"linhas_do_fechamento":
{ Args: { "p_caixa": Omit<Database["public"]['Tables']["caixas"]['Row'], Database["public"]['Tables']["caixas"]['ComputedFields']> }; Returns: {
              "diferenca_centavos": number,"esperado_centavos": number,"forma": Database["public"]['Enums']["forma_pagamento"],"informado_centavos": number
            }[]
                           },
"lote_da_venda_sem_saldo":
{ Args: { "p_validade": string,"p_variacao": string }; Returns: string
                           },
"lote_geral":
{ Args: { "p_variacao": string }; Returns: string
                           },
"marcar_devolucao_feita":
{ Args: { "p_devolucao": number }; Returns: undefined
                           },
"marcar_email":
{ Args: { "p_email": number,"p_enviado": boolean,"p_erro": string }; Returns: undefined
                           },
"marcar_falta":
{ Args: { "p_item": number }; Returns: undefined
                           },
"marcar_pagamento_devolvido":
{ Args: { "p_pagamento": string }; Returns: undefined
                           },
"marcar_pronto":
{ Args: { "p_pedido": number }; Returns: undefined
                           },
"marcar_separado":
{ Args: { "p_item": number,"p_separado": boolean }; Returns: undefined
                           },
"movimentar_lote":
{ Args: { "p_aprovado_por"?: string,"p_estorno_de"?: number,"p_lote": string,"p_motivo": string,"p_origem"?: string,"p_origem_id"?: string,"p_quantidade": number,"p_tipo": Database["public"]['Enums']["tipo_movimentacao"],"p_usuario": string }; Returns: number
                           },
"normalizar_codigo_interno":
{ Args: { "codigo": string }; Returns: string
                           },
"pagamento_do_pedido":
{ Args: { "p_pedido": number }; Returns: string
                           },
"papel_atual":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["papel_usuario"]
                           },
"pedido_atrasado":
{ Args: { "p": Omit<Database["public"]['Tables']["pedidos"]['Row'], Database["public"]['Tables']["pedidos"]['ComputedFields']> }; Returns: boolean
                           },
"pedido_do_painel":
{ Args: { "p_numero": number }; Returns: Json
                           },
"pedido_evento":
{ Args: { "p_pedido": number,"p_texto": string }; Returns: undefined
                           },
"pedido_exigir_administrador":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"pedido_exigir_ativo":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"pedido_publico":
{ Args: { "p_codigo": string }; Returns: Json
                           },
"pedido_travar":
{ Args: { "p_pedido": number,"p_situacoes": (string)[] }; Returns: {
              "aceitou_politica_em": string,
"cancelado_em": string | null,
"cancelado_por": string | null,
"cliente_celular": string,
"cliente_cpf": string,
"cliente_email": string,
"cliente_nome": string,
"codigo": string,
"criado_em": string,
"devolvido_em": string | null,
"expira_em": string,
"forma_pagamento": Database["public"]['Enums']["forma_pagamento"] | null,
"id": number,
"motivo_cancelamento": string | null,
"motivo_devolucao": string | null,
"numero": number,
"pago_em": string | null,
"pronto_em": string | null,
"pronto_por": string | null,
"retirado_em": string | null,
"retirado_por": string | null,
"situacao": Database["public"]['Enums']["situacao_pedido"],
"total_centavos": number
            }
                          SetofOptions: {
        from: "*"
        to: "pedidos"
        isOneToOne: true
        isSetofReturn: false
      } },
"pedidos_do_painel":
{ Args: { "p_aba": string }; Returns: {
              "atrasado": boolean,"cliente_nome": string,"id": number,"itens": number,"numero": number,"pago_em": string,"situacao": string,"total_centavos": number
            }[]
                           },
"preco_da_devolucao":
{ Args: { "p_forma": string,"p_quantidade": number }; Returns: {
              "preco_unitario_centavos": number,"total_centavos": number
            }[]
                           },
"preco_da_linha":
{ Args: { "p_forma": string,"p_quantidade": number }; Returns: {
              "preco_unitario_centavos": number,"total_centavos": number
            }[]
                           },
"procurar_pedido":
{ Args: { "p_email": string,"p_numero": number }; Returns: string
                           },
"proximo_codigo_interno":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"quantidade_para_mensagem":
{ Args: { "p_quantidade": number }; Returns: string
                           },
"reabrir_contagem":
{ Args: { "p_inventario": number }; Returns: undefined
                           },
"reajustar_precos":
{ Args: { "p_percentual": number,"p_produtos": (string)[] }; Returns: number
                           },
"registrar_entrada_manual":
{ Args: { "p_codigo_lote"?: string,"p_custo_unitario": number,"p_motivo": string,"p_quantidade": number,"p_validade"?: string,"p_variacao": string }; Returns: number
                           },
"registrar_movimento_caixa":
{ Args: { "p_motivo": string,"p_tipo": Database["public"]['Enums']["tipo_movimento_caixa"],"p_valor_centavos": number }; Returns: number
                           },
"registrar_pagamento_site":
{ Args: { "p_link_pix"?: string,"p_pagamento": string,"p_pedido": number,"p_status": string,"p_tipo": string,"p_valor_centavos": number }; Returns: string
                           },
"registrar_perda_ou_ajuste":
{ Args: { "p_lote": string,"p_motivo": string,"p_quantidade": number,"p_tipo": Database["public"]['Enums']["tipo_movimentacao"],"p_variacao": string }; Returns: string
                           },
"registrar_tentativa":
{ Args: { "p_acao": string,"p_chave": string }; Returns: boolean
                           },
"registrar_venda":
{ Args: { "p_chave"?: string,"p_desconto_centavos": number,"p_devolvido_centavos"?: number,"p_devolvidos"?: Json,"p_itens": Json,"p_pagamentos": Json,"p_total_centavos": number }; Returns: {
              "numero": number,"troco_centavos": number,"venda_id": number
            }[]
                           },
"reservar_emails":
{ Args: { "p_pedido": number }; Returns: {
              "codigo": string,"detalhe": Json,"id": number,"itens": Json,"nome": string,"numero": number,"para": string,"referencia": string,"tipo": string,"total_centavos": number
            }[]
                           },
"resumo_fechamento":
{ Args: { "p_caixa": number }; Returns: {
              "diferenca_centavos": number,"esperado_centavos": number,"forma": Database["public"]['Enums']["forma_pagamento"],"informado_centavos": number
            }[]
                           },
"resumo_inventario":
{ Args: { "p_inventario": number }; Returns: {
              "com_diferenca": number,"itens_contados": number,"primeira_contagem": string,"ultima_contagem": string,"variacoes_contadas": number,"variacoes_no_escopo": number
            }[]
                           },
"retirar_fefo":
{ Args: { "p_motivo": string,"p_origem"?: string,"p_origem_id"?: string,"p_quantidade": number,"p_tipo": Database["public"]['Enums']["tipo_movimentacao"],"p_usuario": string,"p_variacao": string }; Returns: {
              "lote_id": string,"quantidade": number
            }[]
                           },
"retirar_fefo_site":
{ Args: { "p_motivo": string,"p_origem_id": string,"p_quantidade": number,"p_variacao": string }; Returns: undefined
                           },
"revisao_inventario":
{ Args: { "p_inventario": number }; Returns: {
              "codigo_lote": string,"contado": number,"contado_em": string,"contado_por": string,"diferenca": number,"lote_id": string,"produto": string,"saldo_no_momento": number,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"validade": string,"valor_centavos": number,"variacao": string
            }[]
                           },
"saldo_vendavel_site":
{ Args: { "p_variacao": string }; Returns: number
                           },
"salvar_recebimento_item":
{ Args: { "p_item": string,"p_lotes": Json,"p_quantidade_recebida": number }; Returns: undefined
                           },
"travar_caixa_aberto":
{ Args: Record<PropertyKey, never>; Returns: {
              "aberto_em": string,
"aberto_por": string,
"conferido_em": string | null,
"conferido_por": string | null,
"esperado_credito_centavos": number | null,
"esperado_debito_centavos": number | null,
"esperado_dinheiro_centavos": number | null,
"esperado_pix_centavos": number | null,
"fechado_em": string | null,
"fechado_por": string | null,
"id": number,
"informado_credito_centavos": number | null,
"informado_debito_centavos": number | null,
"informado_dinheiro_centavos": number | null,
"informado_pix_centavos": number | null,
"situacao": Database["public"]['Enums']["situacao_caixa"],
"troco_inicial_centavos": number
            }
                          SetofOptions: {
        from: "*"
        to: "caixas"
        isOneToOne: true
        isSetofReturn: false
      } },
"travar_inventario":
{ Args: { "p_inventario": number }; Returns: {
              "aberto_em": string,
"aberto_por": string,
"decidido_em": string | null,
"decidido_por": string | null,
"descricao": string,
"encerrado_em": string | null,
"escopo": Database["public"]['Enums']["escopo_inventario"],
"id": number,
"situacao": Database["public"]['Enums']["situacao_inventario"]
            }
                          SetofOptions: {
        from: "*"
        to: "inventarios"
        isOneToOne: true
        isSetofReturn: false
      } },
"travar_nota_aberta":
{ Args: { "p_nota": string }; Returns: {
              "caminho_xml": string,
"chave_acesso": string,
"confirmada_em": string | null,
"confirmada_por": string | null,
"emitida_em": string,
"fornecedor_id": string,
"id": string,
"importada_em": string,
"importada_por": string,
"numero": string,
"serie": string,
"situacao": Database["public"]['Enums']["situacao_nota"]
            }
                          SetofOptions: {
        from: "*"
        to: "notas_entrada"
        isOneToOne: true
        isSetofReturn: false
      } },
"travar_saldos":
{ Args: { "p_variacoes": (string)[] }; Returns: undefined
                           },
"validar_perda_ou_ajuste":
{ Args: { "p_lote": string,"p_motivo": string,"p_quantidade": number,"p_tipo": Database["public"]['Enums']["tipo_movimentacao"],"p_variacao": string }; Returns: string
                           },
"variacao_por_codigo":
{ Args: { "p_codigo": string }; Returns: string
                           },
"variacoes_do_inventario":
{ Args: { "p_inventario": number }; Returns: string[]
                           },
"variacoes_nao_contadas":
{ Args: { "p_inventario": number }; Returns: {
              "codigo_interno": string,"produto": string,"total": number,"variacao": string,"variacao_id": string
            }[]
                           },
"vendas_do_caixa":
{ Args: { "p_caixa": number }; Returns: number
                           },
"vendas_sem_saldo":
{ Args: Record<PropertyKey, never>; Returns: {
              "item_id": number,"numero": number,"produto": string,"quantidade_sem_saldo_base": number,"tipo_venda": Database["public"]['Enums']["tipo_venda"],"variacao": string,"vendida_em": string
            }[]
                           },
"vitrine_aptidoes":
{ Args: { "p_secao": string }; Returns: (string)[]
                           },
"vitrine_formas":
{ Args: Record<PropertyKey, never>; Returns: {
              "disponivel": boolean,"fator": number,"forma_id": string,"nome": string,"preco_centavos": number,"produto_id": string,"variacao_id": string
            }[]
                           },
"vitrine_formas_de":
{ Args: { "p_produtos": (string)[] }; Returns: {
              "disponivel": boolean,"fator": number,"forma_id": string,"nome": string,"preco_centavos": number,"produto_id": string,"variacao_id": string
            }[]
                           },
"vitrine_loja":
{ Args: Record<PropertyKey, never>; Returns: {
              "cnpj": string,"contato": string,"endereco": string,"horario": string,"razao_social": string
            }[]
                           },
"vitrine_normalizar":
{ Args: { "p_texto": string }; Returns: string
                           },
"vitrine_parecidos":
{ Args: { "p_termo": string }; Returns: {
              "termo": string
            }[]
                           },
"vitrine_produto":
{ Args: { "p_prefixo": string }; Returns: Json
                           },
"vitrine_produtos":
{ Args: { "p_aptidoes"?: (string)[],"p_deslocamento"?: number,"p_limite"?: number,"p_ordem"?: string,"p_secao"?: string,"p_so_disponiveis"?: boolean,"p_termo"?: string }; Returns: {
              "detalhe": string,"disponivel": boolean,"foto": string,"id": string,"nome": string,"preco_centavos": number,"prefixo": string,"total": number
            }[]
                           },
"vitrine_sacola":
{ Args: { "p_itens": Json }; Returns: {
              "detalhe": string,"forma_id": string,"foto": string,"nome": string,"ordem": number,"preco_unitario_centavos": number,"prefixo": string,"proxima_quantidade": number,"proximo_preco_centavos": number,"quantidade": number,"situacao": string,"total_centavos": number
            }[]
                           },
"vitrine_secoes":
{ Args: Record<PropertyKey, never>; Returns: {
              "descricao": string,"id": string,"nome": string,"ordem": number,"pai_id": string,"prefixo": string,"produtos": number
            }[]
                           }
          }
          Enums: {
            "escopo_inventario": "loja"|"categorias"|"variacoes","forma_pagamento": "dinheiro"|"cartao_credito"|"cartao_debito"|"pix","papel_usuario": "administrador"|"funcionario","situacao_caixa": "aberto"|"fechado","situacao_inventario": "aberto"|"em_revisao"|"aprovado"|"cancelado","situacao_nota": "em_revisao"|"aguardando_administrador"|"confirmada"|"descartada","situacao_pedido": "aguardando_pagamento"|"pago"|"devolvido"|"pronto"|"retirado"|"cancelado","situacao_solicitacao": "pendente"|"aprovada"|"recusada","situacao_venda": "concluida"|"cancelada","tipo_movimentacao": "entrada_nota"|"entrada_manual"|"ajuste_inventario"|"ajuste_manual"|"perda_vencimento"|"perda_avaria"|"quebra_pesagem"|"estorno"|"venda"|"entrada_venda_sem_saldo"|"entrada_troca"|"venda_site"|"devolucao_site","tipo_movimento_caixa": "retirada"|"reforco","tipo_venda": "unidade"|"peso"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "escopo_inventario": ["loja", "categorias", "variacoes"],"forma_pagamento": ["dinheiro", "cartao_credito", "cartao_debito", "pix"],"papel_usuario": ["administrador", "funcionario"],"situacao_caixa": ["aberto", "fechado"],"situacao_inventario": ["aberto", "em_revisao", "aprovado", "cancelado"],"situacao_nota": ["em_revisao", "aguardando_administrador", "confirmada", "descartada"],"situacao_pedido": ["aguardando_pagamento", "pago", "devolvido", "pronto", "retirado", "cancelado"],"situacao_solicitacao": ["pendente", "aprovada", "recusada"],"situacao_venda": ["concluida", "cancelada"],"tipo_movimentacao": ["entrada_nota", "entrada_manual", "ajuste_inventario", "ajuste_manual", "perda_vencimento", "perda_avaria", "quebra_pesagem", "estorno", "venda", "entrada_venda_sem_saldo", "entrada_troca", "venda_site", "devolucao_site"],"tipo_movimento_caixa": ["retirada", "reforco"],"tipo_venda": ["unidade", "peso"]
          }
        }
} as const
