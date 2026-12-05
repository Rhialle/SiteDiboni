"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { esvaziarSacola } from "@/components/loja/sacola-guardada"

// "Esperando o seu Pix" (S16): a página confere o pagamento sozinha a cada 5 segundos.
export function ConferirSozinho() {
  const router = useRouter()
  useEffect(() => {
    const intervalo = window.setInterval(() => router.refresh(), 5000)
    return () => window.clearInterval(intervalo)
  }, [router])
  return null
}

// Pedido pago: a sacola do navegador fica vazia (S16).
export function EsvaziarSacola() {
  useEffect(() => {
    esvaziarSacola()
  }, [])
  return null
}
