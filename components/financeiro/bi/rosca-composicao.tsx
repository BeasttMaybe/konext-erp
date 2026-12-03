import { fatiasDeRosca } from "@/lib/dominio/financeiro/mini-serie";

const CORES = [
  "var(--kx-serie-receita)",
  "var(--kx-serie-lucro)",
  "var(--kx-serie-roxa)",
  "var(--kx-serie-ambar)",
  "var(--kx-serie-saida)",
];

export interface FatiaRosca {
  rotulo: string;
  valor: number;
}

/** Rosca (donut) de composição do padrão BI — desenhada no servidor. */
export function RoscaComposicao({
  itens,
  centroValor,
  centroRotulo,
  vazio = "Sem dados no período.",
}: {
  itens: FatiaRosca[];
  centroValor: string;
  centroRotulo: string;
  vazio?: string;
}) {
  const total = itens.reduce((soma, item) => soma + Math.max(0, item.valor), 0);
  if (total <= 0) {
    return <p className="py-6 text-center text-sm text-kx-legenda">{vazio}</p>;
  }
  const { fatias } = fatiasDeRosca(
    itens.map((item) => item.valor),
    52
  );

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-[132px] w-[132px] shrink-0">
        <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label="Composição">
          <circle cx="66" cy="66" r="52" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="18" />
          {fatias.map((fatia) => (
            <circle
              key={fatia.indice}
              cx="66"
              cy="66"
              r="52"
              fill="none"
              stroke={CORES[fatia.indice % CORES.length]}
              strokeWidth="18"
              strokeDasharray={fatia.dasharray}
              strokeDashoffset={fatia.dashoffset}
              transform="rotate(-90 66 66)"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <b className="text-lg font-extrabold text-kx-texto">{centroValor}</b>
          <span className="text-[10px] text-kx-legenda">{centroRotulo}</span>
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-2 text-xs">
        {itens.map((item, indice) => {
          const pct = Math.round((Math.max(0, item.valor) / total) * 100);
          return (
            <li key={item.rotulo} className="flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: CORES[indice % CORES.length] }} />
              <span className="min-w-0 truncate text-kx-texto-2">{item.rotulo}</span>
              <span className="ml-auto shrink-0 tabular-nums text-kx-legenda">{pct}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
