import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Painel de "vidro" do padrão BI — superfície de agrupamento translúcida (token --kx-vidro). */
export function PainelBI({
  titulo,
  legenda,
  acessorio,
  children,
  className,
}: {
  titulo?: string;
  legenda?: string;
  acessorio?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-kx-cartao border border-kx-painel-borda p-4", className)}
      style={{ background: "var(--kx-vidro)" }}
    >
      {titulo ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-kx-texto">
            {titulo}
            {legenda ? <span className="ml-2 text-[11px] font-medium text-kx-legenda">{legenda}</span> : null}
          </h2>
          {acessorio}
        </div>
      ) : null}
      {children}
    </section>
  );
}
