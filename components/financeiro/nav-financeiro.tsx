"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Seções que ficam sempre à mão (uso diário). */
const ABAS_PRINCIPAIS = [
  { href: "/financeiro", rotulo: "Visão geral" },
  { href: "/financeiro/receber", rotulo: "A receber" },
  { href: "/financeiro/pagar", rotulo: "A pagar" },
] as const;

/** Relatórios e análises ficam agrupados num menu só, pra enxugar a barra. */
const ABAS_RELATORIOS = [
  { href: "/financeiro/fluxo", rotulo: "Fluxo e relatórios" },
  { href: "/financeiro/dre", rotulo: "DRE" },
  { href: "/financeiro/notas-fiscais", rotulo: "Notas fiscais" },
] as const;

const ABA_CONFIG = { href: "/financeiro/configuracoes", rotulo: "Configurações" } as const;

const CLASSE_BASE =
  "flex h-9 shrink-0 items-center whitespace-nowrap rounded-kx-pilula px-4 text-sm font-semibold transition-colors";
const CLASSE_INATIVA = "border border-kx-painel-borda text-kx-texto-2 hover:text-kx-texto";
const ESTILO_ATIVO = { background: "var(--kx-grad-azul)", color: "rgba(255,255,255,0.96)" } as const;
const ESTILO_INATIVO = { background: "var(--kx-vidro)" } as const;

/**
 * Navegação do módulo Financeiro — padrão BI (pílulas; ativa com o gradiente da
 * marca). Enxugada (12/2026) a pedido do dono: as telas de relatório (Fluxo,
 * DRE, Notas fiscais) saíram da barra e entraram num menu "Relatórios", então
 * a barra mostra 5 itens em vez de 7. Nada some — só fica menos poluído.
 */
export function NavFinanceiro() {
  const pathname = usePathname();

  const ehAtiva = (href: string) =>
    href === "/financeiro" ? pathname === "/financeiro" : pathname.startsWith(href);
  const relatoriosAtivo = ABAS_RELATORIOS.some((aba) => pathname.startsWith(aba.href));

  const pilula = (href: string, rotulo: string) => {
    const ativa = ehAtiva(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={ativa ? "page" : undefined}
        className={cn(CLASSE_BASE, ativa ? "shadow-kx-cartao" : CLASSE_INATIVA)}
        style={ativa ? ESTILO_ATIVO : ESTILO_INATIVO}
      >
        {rotulo}
      </Link>
    );
  };

  return (
    <nav aria-label="Seções do financeiro" className="flex w-full flex-wrap gap-1.5">
      {ABAS_PRINCIPAIS.map((aba) => pilula(aba.href, aba.rotulo))}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-current={relatoriosAtivo ? "page" : undefined}
            className={cn(CLASSE_BASE, "gap-1", relatoriosAtivo ? "shadow-kx-cartao" : CLASSE_INATIVA)}
            style={relatoriosAtivo ? ESTILO_ATIVO : ESTILO_INATIVO}
          >
            Relatórios
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {ABAS_RELATORIOS.map((aba) => (
            <DropdownMenuItem key={aba.href} asChild>
              <Link href={aba.href}>{aba.rotulo}</Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {pilula(ABA_CONFIG.href, ABA_CONFIG.rotulo)}
    </nav>
  );
}
