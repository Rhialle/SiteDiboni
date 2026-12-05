import Link from "next/link"

import { urlDaFoto, type ProdutoNaLista } from "@/lib/loja/vitrine"

import { EtiquetaPreco } from "./etiqueta-preco"

const FUNDOS = ["bg-rosa-confeito", "bg-ceu", "bg-lilas", "bg-creme-sol"]

// Cartão da vitrine: foto, nome, embalagem e o preço na etiqueta. A sacola fica na página do produto.
export function CartaoProduto({ produto, indice = 0 }: { produto: ProdutoNaLista; indice?: number }) {
  const esgotado = !produto.disponivel
  return (
    <Link href={produto.endereco} className="group flex flex-col gap-2 rounded-[28px] outline-none focus-visible:ring-4 focus-visible:ring-magenta/30">
      <span
        className={`grid aspect-[4/3] place-items-center overflow-hidden rounded-[28px] ${esgotado ? "bg-nevoa" : FUNDOS[indice % FUNDOS.length]}`}
      >
        {produto.foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={urlDaFoto(produto.foto)}
            alt=""
            loading="lazy"
            className={`h-4/5 w-4/5 object-contain transition-transform duration-300 ease-suave group-hover:scale-105 ${esgotado ? "opacity-45" : ""}`}
          />
        ) : null}
      </span>
      <span className={`text-base leading-tight font-semibold sm:text-lg ${esgotado ? "text-tinta-suave" : "text-tinta"}`}>{produto.nome}</span>
      {produto.detalhe ? <span className="text-sm text-tinta-suave">{produto.detalhe}</span> : null}
      <span className="flex items-center justify-between gap-2">
        {esgotado ? (
          <>
            <EtiquetaPreco centavos={produto.precoCentavos} className="opacity-50" />
            <span className="rounded-full bg-lilas px-3 py-1 text-sm font-medium text-tinta-suave">Esgotado</span>
          </>
        ) : (
          <EtiquetaPreco centavos={produto.precoCentavos} />
        )}
      </span>
    </Link>
  )
}
