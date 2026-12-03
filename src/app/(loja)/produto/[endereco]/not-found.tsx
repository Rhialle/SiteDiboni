import Link from "next/link"

export default function ProdutoNaoEncontrado() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20">
      <h1 className="font-bagel text-4xl text-uva">Produto não encontrado</h1>
      <p className="text-lg text-tinta-suave">Ele pode ter saído da loja ou mudado de endereço. Busque pelo nome no topo da página.</p>
      <Link href="/" className="min-h-12 rounded-full bg-sol px-6 py-3 font-semibold text-tinta shadow-[0_4px_0_var(--color-sol-base)]">
        Ir para a página inicial
      </Link>
    </div>
  )
}
