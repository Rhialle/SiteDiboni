"use client"

import { useState, useTransition } from "react"

import { MensagemDeErro } from "@/components/tela-de-acesso"
import { Button } from "@/components/ui/button"

import { conferirFalta } from "../[numero]/acoes"

export function ConferirFalta({ itemId }: { itemId: number }) {
  const [erro, setErro] = useState("")
  const [enviando, iniciar] = useTransition()
  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="outline" disabled={enviando} onClick={() => iniciar(async () => setErro((await conferirFalta(itemId)).erro))}>
        Conferido
      </Button>
      <MensagemDeErro>{erro}</MensagemDeErro>
    </div>
  )
}
