import { DollarSign } from "lucide-react";
import type { FaturamentoHome, LinhaFluxoEtapaHome, OperacaoDashboard } from "@/app/actions/dashboard";
import type { EtapaOS } from "@/lib/dominio/os/etapas";
import { CartaoHeroi } from "@/components/financeiro/bi/cartao-heroi";
import { ResumoLateral, type ItemResumo } from "@/components/financeiro/bi/resumo-lateral";
import { formatarMoeda, formatarNumero, formatarPercentual } from "@/components/ui/pagina";

type KpisHomeProps = {
  temFinanceiro: boolean;
  faturamento: FaturamentoHome | null;
  fluxoEtapas: LinhaFluxoEtapaHome[];
  prontasAguardandoRetirada: OperacaoDashboard["prontasAguardandoRetirada"];
  garantia: OperacaoDashboard["garantia"];
};

function quantidadePorEtapa(fluxoEtapas: LinhaFluxoEtapaHome[], etapa: EtapaOS): number {
  return fluxoEtapas.find((linha) => linha.etapa === etapa)?.quantidade ?? 0;
}

/**
 * KPIs da home no padrão Claude Design/BI (12/2026): quando há financeiro, o
 * Faturamento vira um cartão-herói com gradiente (tendência no selo, margem na
 * legenda) e os operacionais ficam num painel-resumo lateral alinhado — mesma
 * linguagem de Receber/Pagar. Sem financeiro, os operacionais viram uma faixa
 * de tiles. Nenhuma informação se perde.
 */
export function KpisHome({
  temFinanceiro,
  faturamento,
  fluxoEtapas,
  prontasAguardandoRetirada,
  garantia,
}: KpisHomeProps) {
  const emOrcamento = quantidadePorEtapa(fluxoEtapas, "ORCAMENTO");
  const emConserto = quantidadePorEtapa(fluxoEtapas, "CONSERTO");
  const osEmAndamento = emOrcamento + emConserto;

  const prontasForaPrazo = prontasAguardandoRetirada.quantidadeAcimaLimite > 0;

  const operacionais: ItemResumo[] = [
    {
      rotulo: "OS em andamento",
      valor: formatarNumero(osEmAndamento),
      nota: `${formatarNumero(emOrcamento)} em orçamento · ${formatarNumero(emConserto)} em conserto`,
    },
    {
      rotulo: "Prontas para retirada",
      valor: formatarNumero(prontasAguardandoRetirada.quantidade),
      nota: prontasForaPrazo
        ? `${formatarNumero(prontasAguardandoRetirada.quantidadeAcimaLimite)} há mais de ${prontasAguardandoRetirada.diasLimite}d aguardando`
        : "Nenhuma acima do prazo",
      tom: prontasForaPrazo ? "alerta" : "sucesso",
    },
    {
      rotulo: "Garantias ativas",
      valor: formatarNumero(garantia.ativas),
      nota: `${formatarNumero(garantia.vencem7Dias)} vencem em 7 dias`,
    },
  ];

  if (!temFinanceiro || !faturamento) {
    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
        {operacionais.map((item) => (
          <div
            key={item.rotulo}
            className="flex flex-col gap-0.5 rounded-kx-cartao border border-kx-painel-borda p-3"
            style={{ background: "var(--kx-vidro)" }}
          >
            <span className="text-[10px] uppercase tracking-wide text-kx-legenda">{item.rotulo}</span>
            <span className="text-lg font-extrabold tracking-tight text-kx-texto">{item.valor}</span>
            {item.nota ? <span className="text-[10.5px] text-kx-legenda">{item.nota}</span> : null}
          </div>
        ))}
      </div>
    );
  }

  const trend = faturamento.comparativo.variacaoPercentual;
  const selo = trend === null ? undefined : `${trend >= 0 ? "+" : ""}${trend.toFixed(1)}%`;
  const descricao = [
    trend === null ? null : "vs. mês anterior",
    faturamento.margemLiquidaPercentual === null
      ? null
      : `margem de ${formatarPercentual(faturamento.margemLiquidaPercentual)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_2fr]">
      <CartaoHeroi
        gradiente="azul"
        titulo="Faturamento"
        valor={faturamento.comparativo.valor === null ? "—" : formatarMoeda(faturamento.comparativo.valor)}
        selo={selo}
        descricao={descricao || undefined}
        icone={<DollarSign />}
      />
      <ResumoLateral itens={operacionais} />
    </div>
  );
}
