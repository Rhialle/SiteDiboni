-- Loja online (fase 3.3): valores novos dos enums, numa migração só deles (um valor novo de enum
-- só pode ser usado depois de gravado).

alter type public.situacao_pedido add value 'pronto';
alter type public.situacao_pedido add value 'retirado';
alter type public.situacao_pedido add value 'cancelado';
alter type public.tipo_movimentacao add value 'devolucao_site';
