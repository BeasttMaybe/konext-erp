import { cn } from "@/lib/utils";

export type TomResumo = "neutro" | "alerta" | "erro" | "sucesso";

export interface ItemResumo {
  rotulo: string;
  valor: string;
  nota?: string;
  tom?: TomResumo;
}

const TOM: Record<TomResumo, string> = {
  neutro: "text-kx-texto",
  alerta: "text-kx-alerta-texto",
  erro: "text-kx-erro-texto",
  sucesso: "text-kx-sucesso-texto",
};

/**
 * Painel-resumo vertical do padrão BI — pensado pra ficar ao lado de um
 * CartaoHeroi: as linhas se distribuem (flex-1) pra preencher a altura do
 * herói, então o conjunto fica alinhado em vez de deixar vão embaixo.
 * Superfície de vidro (token --kx-vidro). Desenhado no servidor.
 */
export function ResumoLateral({ itens }: { itens: ItemResumo[] }) {
  return (
    <div
      className="flex flex-col overflow-hidden rounded-kx-cartao border border-kx-painel-borda"
      style={{ background: "var(--kx-vidro)" }}
    >
      {itens.map((item, indice) => (
        <div
          key={item.rotulo}
          className={cn(
            "flex flex-1 items-center justify-between gap-3 px-4 py-3",
            indice > 0 && "border-t border-kx-painel-borda"
          )}
        >
          <div className="flex flex-col">
            <span className="text-[11px] uppercase tracking-wide text-kx-legenda">{item.rotulo}</span>
            {item.nota ? <span className="text-[11px] text-kx-legenda">{item.nota}</span> : null}
          </div>
          <span className={cn("text-xl font-extrabold tabular-nums", TOM[item.tom ?? "neutro"])}>{item.valor}</span>
        </div>
      ))}
    </div>
  );
}
