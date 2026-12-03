import { cn } from "@/lib/utils";

export type TomKpi = "neutro" | "alerta" | "erro" | "sucesso";

export interface ItemKpi {
  rotulo: string;
  valor: string;
  nota?: string;
  tom?: TomKpi;
}

const TOM: Record<TomKpi, string> = {
  neutro: "text-kx-legenda",
  alerta: "text-kx-alerta-texto",
  erro: "text-kx-erro-texto",
  sucesso: "text-kx-sucesso-texto",
};

/** Faixa de mini-indicadores do padrão BI (superfície de vidro + token --kx-vidro). */
export function FaixaKpi({ itens }: { itens: ItemKpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
      {itens.map((item) => (
        <div
          key={item.rotulo}
          className="flex flex-col gap-0.5 rounded-kx-cartao border border-kx-painel-borda p-3"
          style={{ background: "var(--kx-vidro)" }}
        >
          <span className="text-[10px] uppercase tracking-wide text-kx-legenda">{item.rotulo}</span>
          <span className="text-lg font-extrabold tracking-tight text-kx-texto">{item.valor}</span>
          {item.nota ? <span className={cn("text-[10.5px]", TOM[item.tom ?? "neutro"])}>{item.nota}</span> : null}
        </div>
      ))}
    </div>
  );
}
