import type { Metadata } from "next"
import { Suspense } from "react"

import { ListaSacola } from "./lista-sacola"

export const metadata: Metadata = {
  title: "Sua sacola",
  // Nunca no Google: só tem sentido para quem está comprando (A2).
  robots: { index: false, follow: false },
}

type Props = PageProps<"/sacola">

export default function PaginaSacola({ searchParams }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-bagel text-4xl text-uva sm:text-5xl">Sua sacola</h1>
      <Suspense fallback={<div className="h-64 rounded-[28px] bg-nevoa" />}>
        <ComAviso searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function ComAviso({ searchParams }: Pick<Props, "searchParams">) {
  const { aviso } = await searchParams
  return <ListaSacola aviso={typeof aviso === "string" ? aviso : null} />
}
