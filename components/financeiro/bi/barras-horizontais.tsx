import type { GradienteHeroi } from "./cartao-heroi";

const GRADIENTE: Record<GradienteHeroi, string> = {
  azul: "var(--kx-grad-azul)",
  verde: "var(--kx-grad-verde)",
  violeta: "var(--kx-grad-violeta)",
};

export interface ItemBarra {
  rotulo: string;
  valor: number;
  valorFormatado: string;
}

/** Barras horizontais do padrão BI (ex.: formas de recebimento, despesa por categoria). */
export function BarrasHorizontais({
  itens,
  cor = "azul",
  vazio = "Sem dados no período.",
}: {
  itens: ItemBarra[];
  cor?: GradienteHeroi;
  vazio?: string;
}) {
  if (itens.length === 0) {
    return <p className="py-6 text-center text-sm text-kx-legenda">{vazio}</p>;
  }
  const maximo = Math.max(1, ...itens.map((item) => item.valor));

  return (
    <div className="flex flex-col gap-2.5">
      {itens.map((item) => {
        const largura = Math.max(10, Math.round((item.valor / maximo) * 100));
        return (
          <div key={item.rotulo} className="flex items-center gap-2.5 text-xs">
            <span className="w-24 shrink-0 truncate text-kx-texto-2">{item.rotulo}</span>
            <span
              className="flex h-7 items-center rounded-kx-botao px-2.5 text-[11.5px] font-bold"
              style={{ width: `${largura}%`, background: GRADIENTE[cor], color: "rgba(255,255,255,0.96)" }}
            >
              {item.valorFormatado}
            </span>
          </div>
        );
      })}
    </div>
  );
}
