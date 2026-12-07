import { TrendingUp } from "lucide-react";
import { formatarMoeda, formatarNumero, formatarPercentual } from "@/components/ui/pagina";

type KpisHomeProps = {
  temFinanceiro: boolean;
  faturamentoValor: number | null;
  faturamentoTrend: number | null;
  margemLiquidaPercentual: number | null;
  osAbertas: number;
  emOrcamento: number;
  emConserto: number;
  ticketMedioOS: number | null;
  vendasNoPeriodo: number;
  aReceber7Dias: number;
  vencidasQuantidade: number;
  vencidasValor: number;
};

/**
 * KPIs da home (redesenho dez/2026, paridade exata com o Claude Design): quatro
 * cartões iguais — Faturamento do mês, OS abertas, Ticket médio e A receber
 * (7 dias) —, rótulo em caixa-alta, número extrabold tabular, nota curta
 * embaixo. O primeiro ganha um leve tom de acento, como no mockup. Sem
 * financeiro, Faturamento e A receber saem e entram métricas operacionais.
 */
export function KpisHome({
  temFinanceiro,
  faturamentoValor,
  faturamentoTrend,
  margemLiquidaPercentual,
  osAbertas,
  emOrcamento,
  emConserto,
  ticketMedioOS,
  vendasNoPeriodo,
  aReceber7Dias,
  vencidasQuantidade,
  vencidasValor,
}: KpisHomeProps) {
  const notaOs = `${formatarNumero(emOrcamento)} em orçamento · ${formatarNumero(emConserto)} em conserto`;
  const notaTicket =
    vendasNoPeriodo > 0 ? `${formatarNumero(vendasNoPeriodo)} vendas no período` : "por OS no período";

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* Faturamento do mês — com leve acento */}
      {temFinanceiro ? (
        <div className="flex flex-col gap-1 rounded-kx-cartao border border-kx-primaria/30 bg-kx-primaria/5 p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-kx-legenda">
            Faturamento do mês
          </span>
          <span className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums text-kx-texto sm:text-[26px]">
            {faturamentoValor === null ? "—" : formatarMoeda(faturamentoValor)}
          </span>
          {faturamentoTrend !== null ? (
            <span
              className={`flex items-center gap-1 text-xs font-semibold ${
                faturamentoTrend >= 0 ? "text-kx-sucesso-texto" : "text-kx-alerta"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              {`${faturamentoTrend >= 0 ? "+" : ""}${formatarPercentual(faturamentoTrend)} vs. mês anterior`}
            </span>
          ) : margemLiquidaPercentual !== null ? (
            <span className="text-xs text-kx-legenda">
              margem {formatarPercentual(margemLiquidaPercentual)}
            </span>
          ) : null}
        </div>
      ) : (
        <CartaoKpi rotulo="Em orçamento" valor={formatarNumero(emOrcamento)} nota="aguardando aprovação" />
      )}

      <CartaoKpi rotulo="OS abertas" valor={formatarNumero(osAbertas)} nota={notaOs} />

      <CartaoKpi
        rotulo="Ticket médio"
        valor={ticketMedioOS === null ? "—" : formatarMoeda(ticketMedioOS)}
        nota={notaTicket}
      />

      {temFinanceiro ? (
        <CartaoKpi
          rotulo="A receber (7 dias)"
          valor={formatarMoeda(aReceber7Dias)}
          nota={
            vencidasQuantidade > 0
              ? `${formatarNumero(vencidasQuantidade)} vencida${vencidasQuantidade === 1 ? "" : "s"} · ${formatarMoeda(vencidasValor)}`
              : "nada vencido"
          }
          tomNota={vencidasQuantidade > 0 ? "alerta" : "legenda"}
        />
      ) : (
        <CartaoKpi
          rotulo="Prontas para retirada"
          valor={formatarNumero(emConserto)}
          nota="aguardando técnico"
        />
      )}
    </div>
  );
}

function CartaoKpi({
  rotulo,
  valor,
  nota,
  tomNota = "legenda",
}: {
  rotulo: string;
  valor: string;
  nota?: string;
  tomNota?: "legenda" | "alerta";
}) {
  return (
    <div className="flex flex-col gap-1 rounded-kx-cartao border border-kx-painel-borda bg-kx-painel p-4">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-kx-legenda">{rotulo}</span>
      <span className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums text-kx-texto sm:text-[26px]">
        {valor}
      </span>
      {nota ? (
        <span className={`text-xs ${tomNota === "alerta" ? "text-kx-alerta" : "text-kx-legenda"}`}>{nota}</span>
      ) : null}
    </div>
  );
}
