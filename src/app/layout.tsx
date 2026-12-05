import type { Metadata } from "next";
import { Rubik } from "next/font/google";

import { EfeitosGlobais } from "@/components/festa/efeitos-globais";
import { enderecoDoSiteEmPublicacao } from "@/lib/loja/publicacao";

import "./globals.css";

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Os endereços oficiais (canonical) e as imagens de compartilhamento saem completos (A3).
  metadataBase: new URL(enderecoDoSiteEmPublicacao()),
  title: "Di Boni",
  description: "Sistema da loja Di Boni",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${rubik.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <EfeitosGlobais />
      </body>
    </html>
  );
}
