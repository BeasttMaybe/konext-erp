"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Briefcase,
  CalendarDays,
  DollarSign,
  Flag,
  Hammer,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  MoreHorizontal,
  Package,
  Settings,
  ShoppingCart,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissoes, useTemAlgumaPermissao } from "@/contextos/contexto-permissoes";
import type { Permissao } from "@/lib/auth/permissoes";
import {
  caminhoDoItem,
  filhosVisiveis,
  itemEstaAtivo,
  itensDaNavegacao,
} from "@/lib/navegacao/itens-navegacao";
import { usePerfilDaMoldura } from "@/contextos/contexto-perfil";

const ICONES: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  CRM: Users,
  PDV: ShoppingCart,
  Vendas: Briefcase,
  Estoque: Package,
  OS: Wrench,
  Financeiro: DollarSign,
  Agenda: CalendarDays,
  Metas: Flag,
  Marketing: Megaphone,
  Prefeitura: Landmark,
  Ferramentas: Hammer,
  Ajuda: LifeBuoy,
  Mais: MoreHorizontal,
};

const PERMISSOES_CONFIGURACOES = [
  "configuracoes.empresa",
  "configuracoes.sistema",
  "configuracoes.usuarios",
] as const;

/**
 * Rail de navegação (redesenho dez/2026, base OMIE): barra vertical estreita
 * (72px) de ícones, sempre navy (tokens --kx-shell-*), com o módulo ativo
 * destacado num bloco arredondado da cor de acento. Substitui a navegação em
 * texto no topo: aqui se escolhe o MÓDULO; as páginas dentro dele aparecem nas
 * abas de trabalho (ver abas-trabalho.tsx).
 *
 * Só desktop (>= lg); abaixo disso a navegação vive na gaveta (hambúrguer).
 * A fonte de itens/permissão/módulo é a mesma do resto do sistema
 * (itensDaNavegacao), então um módulo desligado some do rail sozinho.
 */
export function RailLateral() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { permissoes, modulos } = usePermissoes();
  const podeVerConfiguracoes = useTemAlgumaPermissao(PERMISSOES_CONFIGURACOES);
  const { logoUrl, nomeDaLoja } = usePerfilDaMoldura();

  const temAlgumaPermissao = (lista: readonly Permissao[]) =>
    lista.some((permissao) => permissoes.has(permissao));

  const itens = itensDaNavegacao(modulos);
  const dashboardAtivo = pathname === "/";

  return (
    <aside
      aria-label="Navegação principal"
      className="z-kx-barra-lateral hidden w-[72px] shrink-0 flex-col items-center gap-1.5 border-r border-kx-shell-borda bg-kx-shell-rail py-3.5 lg:flex"
    >
      {/* Marca da loja — leva ao Dashboard */}
      <Link
        href="/"
        aria-label={nomeDaLoja || "Início"}
        className="mb-1.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-kx-shell-acento text-lg font-extrabold text-kx-shell-acento-texto"
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo do tenant, fora do domínio otimizado pelo next/image.
          <img src={logoUrl} alt="" className="h-full w-full object-contain" />
        ) : (
          "K"
        )}
      </Link>

      <ItemRail
        href="/"
        label="Visão geral"
        ativo={dashboardAtivo}
        Icone={LayoutDashboard}
      />

      {itens.map((item) => {
        const filhos = filhosVisiveis(item, temAlgumaPermissao);
        if (item.filhos?.length && filhos.length === 0) return null;
        const ativo = itemEstaAtivo(item, pathname, searchParams);
        const caminho = caminhoDoItem(item, filhos);
        const Icone = ICONES[item.iconKey] ?? LayoutDashboard;
        return (
          <ItemRail key={item.path} href={caminho} label={item.label} ativo={ativo} Icone={Icone} />
        );
      })}

      <div className="flex-1" />

      {podeVerConfiguracoes && (
        <ItemRail
          href="/configuracoes"
          label="Configurações"
          ativo={pathname.startsWith("/configuracoes")}
          Icone={Settings}
        />
      )}
    </aside>
  );
}

function ItemRail({
  href,
  label,
  ativo,
  Icone,
}: {
  href: string;
  label: string;
  ativo: boolean;
  Icone: LucideIcon;
}) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors",
        ativo
          ? "bg-kx-shell-acento text-kx-shell-acento-texto"
          : "text-kx-shell-dim hover:bg-kx-shell-hover hover:text-kx-shell-texto"
      )}
    >
      <Icone className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}
