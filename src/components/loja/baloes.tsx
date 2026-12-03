import Link from "next/link"

import { urlDaFoto, type ProdutoNaLista } from "@/lib/loja/vitrine"

import { EtiquetaPreco } from "./etiqueta-preco"

// Os produtos da vitrine dentro de balões, com o preço pendurado no fio (direção "Balões" do Figma).
const ESTILOS = [
  { cor: "bg-magenta", lugar: "left-[2%] top-[6%]", fio: "rotate-6", etiqueta: "rotate-6" },
  { cor: "bg-sol", lugar: "left-[34%] top-[18%]", fio: "", etiqueta: "-rotate-3" },
  { cor: "bg-lilas", lugar: "left-[65%] top-0", fio: "-rotate-6", etiqueta: "-rotate-6" },
]

export function Baloes({ produtos }: { produtos: ProdutoNaLista[] }) {
  return (
    <div className="relative mx-auto aspect-[6/5] w-full max-w-[560px]">
      {produtos.slice(0, 3).map((p, i) => {
        const e = ESTILOS[i]
        return (
          <Link
            key={p.prefixo}
            href={p.endereco}
            aria-label={p.nome}
            className={`group absolute flex w-[32%] flex-col items-center ${e.lugar} outline-none`}
          >
            <span
              className={`relative grid aspect-square w-full place-items-center rounded-full ${e.cor} shadow-[inset_-14px_-18px_0_rgb(17_26_83/0.10),inset_12px_12px_0_rgb(255_255_255/0.18),0_22px_40px_-14px_rgb(17_26_83/0.55)] transition-transform duration-500 ease-mola group-hover:-translate-y-2 group-focus-visible:ring-4 group-focus-visible:ring-sol`}
            >
              <span aria-hidden className="absolute top-[12%] left-[20%] h-[28%] w-[18%] rotate-[25deg] rounded-full bg-white/45" />
              {p.foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urlDaFoto(p.foto)} alt="" className="h-3/5 w-3/5 object-contain" />
              ) : null}
            </span>
            <span aria-hidden className={`h-20 w-px bg-white/55 sm:h-28 ${e.fio}`} />
            <EtiquetaPreco centavos={p.precoCentavos} cor={i === 1 ? "sol" : "branca"} className={e.etiqueta} />
          </Link>
        )
      })}
    </div>
  )
}
