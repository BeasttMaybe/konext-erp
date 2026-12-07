import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatarMoeda, formatarNumero } from "@/components/ui/pagina";

type KpisHomeProps = {
  temFinanceiro: boolean;
  faturamentoValor: number | null;
  faturamentoTrend: number | null;
  mesAnteriorNome: string;
  osAbertas: number;
  emOrcamento: number;
  emConserto: number;
  ticketMedioOS: number | null;
  aReceber7Dias: number;
  vencidasQuantidade: number;
  vencidasValor: number;
};

/** Cartão com a cara exata do mockup (DashboardClaro): sombra suave, raio 16,
 *  padding 18. O primeiro KPI ganha um fundo gradiente azul claro + borda azul. */
const CARTAO_BASE =
  "rounded-kx-cartao border border-kx-painel-borda bg-kx-painel p-[18px] shadow-[0_1px_2px_rgba(16,32,60,0.05)]";
/** `.lbl` do mockup: 11px, 700, caixa-alta, tracking largo, cor dim. */
const ROTULO = "text-[11px] font-bold uppercase tracking-[0.08em] text-kx-legenda";

/** Número grande com os centavos menores e esmaecidos, como no mockup. */
function NumeroMoeda({ valor }: { valor: number }) {
  const texto = formatarMoeda(valor);
  const corte = texto.lastIndexOf(",");
  const reais = corte >= 0 ? texto.slice(0, corte) : texto;
  const centavos = corte >= 0 ? texto.slice(corte) : "";
  return (
    <div className="mt-[10px] text-[30px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-kx-texto">
      {reais}
      {centavos ? <span className="text-[18px] text-kx-legenda">{centavos}</span> : null}
    </div>
  );
}

/**
 * KPIs da home (redesenho dez/2026, paridade com DashboardClaro.dc.html): quatro
 * cartões — Faturamento do mês (gradiente + tendência), OS abertas, Ticket médio
 * e A receber (7 dias). Sem financeiro, Faturamento e A receber dão lugar a
 * métricas operacionais.
 */
export function KpisHome({
  temFinanceiro,
  faturamentoValor,
  faturamentoTrend,
  mesAnteriorNome,
  osAbertas,
  emOrcamento,
  emConserto,
  ticketMedioOS,
  aReceber7Dias,
  vencidasQuantidade,
  vencidasValor,
}: KpisHomeProps) {
  const notaOs = `${formatarNumero(emOrcamento)} em orçamento · ${formatarNumero(emConserto)} em conserto`;

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {/* Faturamento do mês — fundo gradiente azul claro + borda azul */}
      {temFinanceiro ? (
        <div
          className={`${CARTAO_BASE} border-kx-primaria/30`}
          style={{
            backgroundImage:
              "linear-gradient(150deg, color-mix(in srgb, var(--kx-primaria) 9%, var(--kx-painel)), color-mix(in srgb, var(--kx-primaria) 2%, var(--kx-painel)))",
          }}
        >
          <div className={ROTULO}>Faturamento do mês</div>
          {faturamentoValor === null ? (
            <div className="mt-[10px] text-[30px] font-extrabold tabular-nums text-kx-texto">—</div>
          ) : (
            <NumeroMoeda valor={faturamentoValor} />
          )}
          {faturamentoTrend !== null ? (
            <div
              className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                faturamentoTrend >= 0 ? "text-kx-sucesso-texto" : "text-kx-erro-texto"
              }`}
            >
              {faturamentoTrend >= 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {`${faturamentoTrend >= 0 ? "+" : ""}${faturamentoTrend.toLocaleString("pt-BR", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}% vs. ${mesAnteriorNome}`}
            </div>
          ) : null}
        </div>
      ) : (
        <CartaoKpi rotulo="Em orçamento" valorNumero={emOrcamento} nota="aguardando aprovação" />
      )}

      <CartaoKpi rotulo="OS abertas" valorNumero={osAbertas} nota={notaOs} />

      <CartaoKpi
        rotulo="Ticket médio"
        valorMoeda={ticketMedioOS === null ? undefined : ticketMedioOS}
        valorTexto={ticketMedioOS === null ? "—" : undefined}
        nota="por OS no período"
      />

      {temFinanceiro ? (
        <CartaoKpi
          rotulo="A receber (7 dias)"
          valorMoeda={aReceber7Dias}
          nota={
            vencidasQuantidade > 0
              ? `${formatarNumero(vencidasQuantidade)} vencida${vencidasQuantidade === 1 ? "" : "s"} · ${formatarMoeda(vencidasValor)}`
              : "nada vencido"
          }
          tomNota={vencidasQuantidade > 0 ? "alerta" : "dim"}
        />
      ) : (
        <CartaoKpi rotulo="Em conserto" valorNumero={emConserto} nota="na bancada" />
      )}
    </div>
  );
}

function CartaoKpi({
  rotulo,
  valorMoeda,
  valorNumero,
  valorTexto,
  nota,
  tomNota = "dim",
}: {
  rotulo: string;
  valorMoeda?: number;
  valorNumero?: number;
  valorTexto?: string;
  nota?: string;
  tomNota?: "dim" | "alerta";
}) {
  return (
    <div className={CARTAO_BASE}>
      <div className={ROTULO}>{rotulo}</div>
      {valorMoeda !== undefined ? (
        <NumeroMoeda valor={valorMoeda} />
      ) : (
        <div className="mt-[10px] text-[30px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-kx-texto">
          {valorTexto ?? formatarNumero(valorNumero ?? 0)}
        </div>
      )}
      {nota ? (
        <div className={`mt-2 text-xs ${tomNota === "alerta" ? "text-kx-alerta-texto" : "text-kx-legenda"}`}>
          {nota}
        </div>
      ) : null}
    </div>
  );
}
