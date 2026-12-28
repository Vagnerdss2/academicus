import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Academicus — Pesquisa acadêmica por tema",
    template: "%s · Academicus",
  },
  description:
    "Busque artigos de revista e teses/dissertações em fontes acadêmicas com filtros de precisão e origem sempre visível.",
  applicationName: "Academicus",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
