-- Loja online (fase 3.2): tipos novos. O valor novo de tipo_movimentacao fica numa migração só dele,
-- porque um valor acrescentado a um enum só pode ser usado depois de gravado.

alter type public.tipo_movimentacao add value 'venda_site';

create type public.situacao_pedido as enum ('aguardando_pagamento', 'pago', 'devolvido');
