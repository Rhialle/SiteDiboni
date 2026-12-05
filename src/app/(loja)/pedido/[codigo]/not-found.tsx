import Link from "next/link"

export default function PedidoNaoEncontrado() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <h1 className="font-bagel text-4xl text-uva">Pedido não encontrado</h1>
      <p className="text-lg text-tinta-suave">Confira o endereço que você recebeu.</p>
      <Link href="/" className="flex min-h-11 items-center rounded-full bg-magenta px-6 font-bold text-white">
        Ir para a loja
      </Link>
    </div>
  )
}
