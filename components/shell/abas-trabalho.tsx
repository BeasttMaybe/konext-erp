"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { usePermissoes } from "@/contextos/contexto-permissoes";
import type { Permissao } from "@/lib/auth/permissoes";
import {
  estaAtivo,
  filhosVisiveis,
  indiceFilhoAtivo,
  itemEstaAtivo,
  itensDaNavegacao,
} from "@/lib/navegacao/itens-navegacao";

/**
 * Abas de trabalho (redesenho dez/2026, base OMIE): logo abaixo da barra
 * superior, mostram as PÁGINAS do módulo escolhido no rail — a aba ativa com
 * sublinhado na cor de acento. O rail escolhe o módulo; aqui se navega dentro
 * dele, sem dropdown. Sempre navy (tokens --kx-shell-*).
 *
 * Quando a rota não cai em nenhum módulo (ex.: o Dashboard em "/"), a faixa
 * mostra só o rótulo "Visão geral" — nunca fica vazia nem some, pra a altura
 * do shell não "pular" ao trocar de tela.
 */
export function AbasTrabalho() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { permissoes, modulos } = usePermissoes();
  const temAlgumaPermissao = (lista: readonly Permissao[]) =>
    lista.some((permissao) => permissoes.has(permissao));

  const itens = itensDaNavegacao(modulos);
  const itemAtivo = itens.find((item) => itemEstaAtivo(item, pathname, searchParams));

  const filhos = itemAtivo ? filhosVisiveis(itemAtivo, temAlgumaPermissao) : [];
  const indiceAtivo = itemAtivo ? indiceFilhoAtivo(filhos, pathname, searchParams) : -1;

  const classeAba = (ativo: boolean) =>
    cn(
      "whitespace-nowrap px-3.5 py-2.5 text-[13px] transition-colors",
      ativo
        ? "border-b-[2.5px] border-kx-shell-acento font-bold text-kx-shell-texto"
        : "border-b-[2.5px] border-transparent font-medium text-kx-shell-dim hover:text-kx-shell-texto"
    );

  // No Dashboard ("/") não há módulo ativo; em vez do rótulo solto, mostramos as
  // abas de atalho do redesenho (Visão geral + acessos rápidos), como no mockup.
  if (pathname === "/") {
    const podeFinanceiro = temAlgumaPermissao(["financeiro.ver"]);
    return (
      <div className="flex h-11 shrink-0 items-end gap-1 overflow-x-auto border-b border-kx-shell-borda bg-kx-shell-topo px-3 lg:px-4">
        <span aria-current="page" className={classeAba(true)}>
          Visão geral
        </span>
        <Link href="/os" className={classeAba(false)}>
          Ordens de serviço
        </Link>
        {podeFinanceiro ? (
          <Link href="/financeiro/receber" className={classeAba(false)}>
            A receber
          </Link>
        ) : null}
        <Link
          href="/os/nova"
          title="Nova ordem de serviço"
          aria-label="Nova ordem de serviço"
          className="mb-1.5 ml-1 flex h-7 w-7 items-center justify-center rounded-kx-botao border border-dashed border-kx-shell-campo-borda text-kx-shell-dim transition-colors hover:text-kx-shell-texto"
        >
          +
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-11 shrink-0 items-end gap-1 overflow-x-auto border-b border-kx-shell-borda bg-kx-shell-topo px-3 lg:px-4">
      {filhos.length > 0 ? (
        filhos.map((filho, indice) => {
          const ativo = indice === indiceAtivo || estaAtivo(filho.path, pathname, searchParams);
          return (
            <Link
              key={filho.path}
              href={filho.path}
              aria-current={ativo ? "page" : undefined}
              className={cn(
                "whitespace-nowrap px-3.5 py-2.5 text-[13px] transition-colors",
                ativo
                  ? "border-b-[2.5px] border-kx-shell-acento font-bold text-kx-shell-texto"
                  : "border-b-[2.5px] border-transparent font-medium text-kx-shell-dim hover:text-kx-shell-texto"
              )}
            >
              {filho.label}
            </Link>
          );
        })
      ) : (
        <span className="border-b-[2.5px] border-kx-shell-acento px-3.5 py-2.5 text-[13px] font-bold text-kx-shell-texto">
          {itemAtivo?.label ?? "Visão geral"}
        </span>
      )}
    </div>
  );
}
