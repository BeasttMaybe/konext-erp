"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BarraSuperior } from "./barra-superior";
import { RailLateral } from "./rail-lateral";
import { AbasTrabalho } from "./abas-trabalho";
import { PaletaComando } from "./paleta-comando";

/**
 * Composição do shell (redesenho dez/2026, base OMIE, direção aprovada pelo
 * dono): rail de ícones navy à esquerda (só desktop) + coluna com barra
 * superior navy, abas de trabalho e o conteúdo CLARO. O shell é sempre navy
 * (tokens --kx-shell-*); só a área de conteúdo segue o tema (claro por padrão).
 *
 * No mobile o rail some e a navegação vai pra gaveta (hambúrguer na barra
 * superior). A rolagem acontece só dentro de `<main>`; o `min-h-0`/`min-w-0`
 * são obrigatórios pra o main encolher e deixar o `overflow` agir, e pra
 * conteúdo largo (tabela) rolar DENTRO dele em vez de empurrar o layout.
 */
export function ShellDashboard({ children }: { children: ReactNode }) {
  const [buscaAberta, setBuscaAberta] = useState(false);

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "k" && (evento.metaKey || evento.ctrlKey)) {
        evento.preventDefault();
        setBuscaAberta((atual) => !atual);
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, []);

  return (
    <div className="flex h-screen bg-kx-fundo">
      <RailLateral />
      <div className="flex min-w-0 flex-1 flex-col">
        <BarraSuperior onAbrirBusca={() => setBuscaAberta(true)} />
        <AbasTrabalho />
        <main className="min-h-0 flex-1 overflow-y-auto bg-kx-fundo">
          <div className="mx-auto w-full max-w-[1760px] px-4 py-4 sm:px-6 sm:py-5">{children}</div>
        </main>
      </div>
      <PaletaComando aberta={buscaAberta} onAbertaChange={setBuscaAberta} />
    </div>
  );
}
