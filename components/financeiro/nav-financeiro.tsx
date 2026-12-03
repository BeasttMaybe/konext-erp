"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ABAS_FINANCEIRO = [
  { href: "/financeiro", rotulo: "Visão geral" },
  { href: "/financeiro/receber", rotulo: "A receber" },
  { href: "/financeiro/pagar", rotulo: "A pagar" },
  { href: "/financeiro/fluxo", rotulo: "Fluxo e relatórios" },
  { href: "/financeiro/dre", rotulo: "DRE" },
  { href: "/financeiro/notas-fiscais", rotulo: "Notas fiscais" },
  { href: "/financeiro/configuracoes", rotulo: "Configurações" },
] as const;

/**
 * Navegação única do módulo Financeiro — padrão BI (12/2026): pílulas, a ativa
 * com o gradiente da marca (token --kx-grad-azul), as demais em vidro
 * (--kx-vidro). As 5 seções seguem todas aqui, em toda tela do módulo.
 */
export function NavFinanceiro() {
  const pathname = usePathname();

  return (
    <nav aria-label="Seções do financeiro" className="flex w-full flex-wrap gap-1.5">
      {ABAS_FINANCEIRO.map((aba) => {
        const ativa = aba.href === "/financeiro" ? pathname === "/financeiro" : pathname.startsWith(aba.href);

        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            className={cn(
              "flex h-9 shrink-0 items-center whitespace-nowrap rounded-kx-pilula px-4 text-sm font-semibold transition-colors",
              ativa ? "shadow-kx-cartao" : "border border-kx-painel-borda text-kx-texto-2 hover:text-kx-texto"
            )}
            style={ativa ? { background: "var(--kx-grad-azul)", color: "rgba(255,255,255,0.96)" } : { background: "var(--kx-vidro)" }}
          >
            {aba.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
