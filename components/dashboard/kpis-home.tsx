import type { FaturamentoHome, LinhaFluxoEtapaHome, OperacaoDashboard } from "@/app/actions/dashboard";
import type { EtapaOS } from "@/lib/dominio/os/etapas";
import { formatarMoeda, formatarNumero, formatarPercentual } from "@/components/ui/pagina";

type KpisHomeProps = {
  temFinanceiro: boolean;
  faturamento: FaturamentoHome | null;
  fluxoEtapas: LinhaFluxoEtapaHome[];
  ticketMedioOS: number | null;
  prontasAguardandoRetirada: OperacaoDashboard["prontasAguardandoRetirada"];
  garantia: OperacaoDashboard["garantia"];
};

function quantidadePorEtapa(fluxoEtapas: LinhaFluxoEtapaHome[], etapa: EtapaOS): number {
  return fluxoEtapas.find((linha) => linha.etapa === etapa)?.quantidade ?? 0;
}

type CartaoKpi = {
  rotulo: string;
  valor: string;
  nota?: string;
  tomNota?: "legenda" | "sucesso" | "alerta";
  destaque?: boolean;
};

const CLASSE_NOTA: Record<NonNullable<CartaoKpi["tomNota"]>, string> = {
  legenda: "text-kx-legenda",
  sucesso: "text-kx-sucesso-texto",
  alerta: "text-kx-alerta",
};

/**
 * KPIs da home (redesenho dez/2026, paridade com o mockup aprovado): quatro
 * cartões iguais, lado a lado — rótulo em caixa-alta, número extrabold
 * tabular, nota curta embaixo. O primeiro (Faturamento) ganha um leve tom de
 * acento, como no mockup. Sem financeiro, os quatro viram métricas
 * operacionais; nenhuma informação se perde.
 */
export function KpisHome({
  temFinanceiro,
  faturamento,
  fluxoEtapas,
  ticketMedioOS,
  prontasAguardandoRetirada,
  garantia,
}: KpisHomeProps) {
  const emOrcamento = quantidadePorEtapa(fluxoEtapas, "ORCAMENTO");
  const emConserto = quantidadePorEtapa(fluxoEtapas, "CONSERTO");
  const osEmAndamento = emOrcamento + emConserto;
  const prontasForaPrazo = prontasAguardandoRetirada.quantidadeAcimaLimite > 0;

  const cartaoOs: CartaoKpi = {
    rotulo: "OS em andamento",
    valor: formatarNumero(osEmAndamento),
    nota: `${formatarNumero(emOrcamento)} em orçamento · ${formatarNumero(emConserto)} em conserto`,
  };
  const cartaoTicket: CartaoKpi = {
    rotulo: "Ticket médio",
    valor: ticketMedioOS === null ? "—" : formatarMoeda(ticketMedioOS),
    nota: "por OS no período",
  };
  const cartaoGarantias: CartaoKpi = {
    rotulo: "Garantias ativas",
    valor: formatarNumero(garantia.ativas),
    nota: `${formatarNumero(garantia.vencem7Dias)} vencem em 7 dias`,
  };
  const cartaoProntas: CartaoKpi = {
    rotulo: "Prontas para retirada",
    valor: formatarNumero(prontasAguardandoRetirada.quantidade),
    nota: prontasForaPrazo
      ? `${formatarNumero(prontasAguardandoRetirada.quantidadeAcimaLimite)} há +${prontasAguardandoRetirada.diasLimite}d aguardando`
      : "Nenhuma acima do prazo",
    tomNota: prontasForaPrazo ? "alerta" : "sucesso",
  };

  let cartoes: CartaoKpi[];
  if (temFinanceiro && faturamento) {
    const trend = faturamento.comparativo.variacaoPercentual;
    const nota = [
      trend === null ? null : `${trend >= 0 ? "+" : ""}${trend.toFixed(1)}% vs. mês anterior`,
      faturamento.margemLiquidaPercentual === null
        ? null
        : `margem ${formatarPercentual(faturamento.margemLiquidaPercentual)}`,
    ]
      .filter(Boolean)
      .join(" · ");
    cartoes = [
      {
        rotulo: "Faturamento do mês",
        valor: faturamento.comparativo.valor === null ? "—" : formatarMoeda(faturamento.comparativo.valor),
        nota: nota || undefined,
        tomNota: trend !== null && trend >= 0 ? "sucesso" : "legenda",
        destaque: true,
      },
      cartaoOs,
      cartaoTicket,
      cartaoGarantias,
    ];
  } else {
    cartoes = [cartaoOs, cartaoTicket, cartaoProntas, cartaoGarantias];
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cartoes.map((item) => (
        <div
          key={item.rotulo}
          className={`flex flex-col gap-1 rounded-kx-cartao border p-4 ${
            item.destaque ? "border-kx-primaria/30 bg-kx-primaria/5" : "border-kx-painel-borda bg-kx-painel"
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-kx-legenda">
            {item.rotulo}
          </span>
          <span className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums text-kx-texto sm:text-[26px]">
            {item.valor}
          </span>
          {item.nota ? (
            <span className={`text-xs ${CLASSE_NOTA[item.tomNota ?? "legenda"]}`}>{item.nota}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
