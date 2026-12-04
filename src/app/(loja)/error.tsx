"use client"

// Erro ao ler o catálogo (ex.: banco fora do ar): o visitante vê uma página da loja, não a do Next.
export default function ErroDaLoja({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 px-4 py-20">
      <h1 className="font-bagel text-4xl text-uva">Algo deu errado aqui</h1>
      <p className="text-lg text-tinta-suave">Não conseguimos mostrar esta página agora. Tente de novo em alguns segundos.</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-12 rounded-full bg-sol px-6 font-semibold text-tinta shadow-[0_4px_0_var(--color-sol-base)]"
      >
        Tentar de novo
      </button>
    </div>
  )
}
