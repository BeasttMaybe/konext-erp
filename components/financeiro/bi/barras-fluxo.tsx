import { cn } from "@/lib/utils";

export interface SemanaFluxo {
  rotulo: string;
  entradas: number;
  saidas: number;
  projetado: boolean;
}

/**
 * Barras de Entradas × Saídas por semana (padrão BI). Semanas projetadas
 * (ainda não aconteceram) aparecem esmaecidas — é um piso agendado, não
 * realizado. Desenhado no servidor.
 */
export function BarrasFluxo({ semanas }: { semanas: SemanaFluxo[] }) {
  if (semanas.length === 0) {
    return <p className="py-6 text-center text-sm text-kx-legenda">Sem movimento no período.</p>;
  }
  const maximo = Math.max(1, ...semanas.flatMap((s) => [s.entradas, s.saidas]));

  return (
    <div>
      <div className="flex h-32 items-end gap-2">
        {semanas.map((semana) => (
          <div key={semana.rotulo} className={cn("flex h-full flex-1 items-end justify-center gap-1", semana.projetado && "opacity-50")}>
            <span
              aria-hidden
              className="w-2.5 rounded-t-[2px]"
              style={{ height: `${Math.max(2, Math.round((semana.entradas / maximo) * 100))}%`, background: "var(--kx-serie-receita)" }}
            />
            <span
              aria-hidden
              className="w-2.5 rounded-t-[2px]"
              style={{ height: `${Math.max(2, Math.round((semana.saidas / maximo) * 100))}%`, background: "var(--kx-serie-saida)" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2">
        {semanas.map((semana) => (
          <span key={semana.rotulo} className="flex-1 truncate text-center text-[9px] text-kx-legenda">
            {semana.rotulo}
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex gap-4 text-[11px] text-kx-texto-2">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: "var(--kx-serie-receita)" }} />
          Entradas
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: "var(--kx-serie-saida)" }} />
          Saídas
        </span>
        <span className="flex items-center gap-1.5 text-kx-legenda">semanas claras = projeção</span>
      </div>
    </div>
  );
}
