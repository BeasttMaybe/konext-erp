import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { caminhoDeArea } from "@/lib/dominio/financeiro/mini-serie";

export type GradienteHeroi = "azul" | "verde" | "violeta";

const GRADIENTE: Record<GradienteHeroi, string> = {
  azul: "var(--kx-grad-azul)",
  verde: "var(--kx-grad-verde)",
  violeta: "var(--kx-grad-violeta)",
};

/**
 * Card-herói do padrão BI (Financeiro) — superfície com gradiente da marca, um
 * número grande, um selo opcional e um mini-gráfico (sparkline) desenhado no
 * servidor a partir de `serie`. Reutilizável no sistema todo.
 *
 * As cores de gradiente vêm de tokens (`--kx-grad-*`); os brancos de
 * brilho/texto ficam em rgba() inline (permitido pela regra de cor). Sem
 * z-index solto: o conteúdo é o último filho posicionado, então pinta sobre o
 * brilho e o sparkline sem precisar de camada numérica.
 */
export function CartaoHeroi({
  titulo,
  valor,
  selo,
  descricao,
  serie,
  gradiente,
  icone,
}: {
  titulo: string;
  valor: string;
  selo?: string;
  descricao?: ReactNode;
  serie?: number[];
  gradiente: GradienteHeroi;
  icone?: ReactNode;
}) {
  const temSparkline = serie !== undefined && serie.length > 1;
  const { linha, area } = temSparkline ? caminhoDeArea(serie!) : { linha: "", area: "" };

  return (
    <div
      className="relative flex min-h-[182px] flex-col overflow-hidden rounded-kx-cartao p-4 shadow-kx-flutuante"
      style={{ background: GRADIENTE[gradiente], color: "rgba(255,255,255,0.96)" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.18), rgba(255,255,255,0) 44%)" }}
      />
      {icone ? (
        <div aria-hidden className="pointer-events-none absolute right-3 top-3 opacity-20 [&_svg]:h-14 [&_svg]:w-14">
          {icone}
        </div>
      ) : null}
      {temSparkline ? (
        <svg
          viewBox="0 0 300 72"
          preserveAspectRatio="none"
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[70px] w-full"
        >
          <path d={area} fill="rgba(255,255,255,0.26)" />
          <path d={linha} fill="none" stroke="rgba(255,255,255,0.95)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      ) : null}

      <div className="relative">
        <div className="text-[13px] font-semibold" style={{ opacity: 0.95 }}>
          {titulo}
        </div>
        <div className="my-1.5 text-[32px] font-extrabold leading-none tracking-tight sm:text-[34px]">{valor}</div>
        {selo ? (
          <span
            className="inline-block rounded-kx-pilula px-2 py-0.5 text-[10.5px] font-bold"
            style={{ background: "rgba(255,255,255,0.2)" }}
          >
            {selo}
          </span>
        ) : null}
        {descricao ? (
          <div className={cn("text-[11.5px]", selo && "mt-1.5")} style={{ opacity: 0.85 }}>
            {descricao}
          </div>
        ) : null}
      </div>
    </div>
  );
}
