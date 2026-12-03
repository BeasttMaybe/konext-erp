import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Coins, Percent, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NavFinanceiro } from "@/components/financeiro/nav-financeiro";
import { CartaoHeroi } from "@/components/financeiro/bi/cartao-heroi";
import { FaixaKpi } from "@/components/financeiro/bi/faixa-kpi";
import { PainelBI } from "@/components/financeiro/bi/painel-bi";
import { BarrasFluxo } from "@/components/financeiro/bi/barras-fluxo";
import { BarrasHorizontais } from "@/components/financeiro/bi/barras-horizontais";
import { RoscaComposicao } from "@/components/financeiro/bi/rosca-composicao";
import { obterVisaoGeralFinanceiro } from "@/app/actions/financeiro-hub";
import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { temPermissao } from "@/lib/auth/permissoes";
import { AcessoNegado } from "@/components/ui/acesso-negado";

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

function formatarDiasAtraso(dias: number): string {
  if (dias <= 0) return "Vence em breve";
  if (dias === 1) return "1 dia em atraso";
  return `${dias} dias em atraso`;
}

/**
 * Visão geral do Financeiro — padrão BI (12/2026, aprovado no Claude Design).
 * Mesma fonte de dados de sempre (`obterVisaoGeralFinanceiro`), casca nova:
 * cards-herói com gradiente + sparkline, faixa de mini-KPIs, Entradas × Saídas,
 * formas de recebimento, despesa por categoria e a lista "Precisa de atenção".
 * A navegação (NavFinanceiro) mantém A Receber, A Pagar, Fluxo e Notas.
 */
export default async function FinanceiroPage() {
  const contexto = await exigirContextoTenant();

  if (!temPermissao(contexto, "financeiro.ver")) {
    return <AcessoNegado />;
  }

  const dados = await obterVisaoGeralFinanceiro();
  const { resultadoDoMes: resultado, receberEmAberto: receber, pagarEmAberto: pagar, saldoEmCaixa } = dados;

  const serieEntradas = dados.fluxoSemanal.map((s) => s.entradas);
  const serieResultado = dados.fluxoSemanal.map((s) => s.entradas - s.saidas);
  const margem = resultado.entradas > 0 ? Math.round((resultado.resultado / resultado.entradas) * 100) : 0;

  const totalSaidas = dados.saidasPorCategoria.reduce((soma, c) => soma + c.valor, 0);
  const categoriasOrdenadas = [...dados.saidasPorCategoria].sort((a, b) => b.valor - a.valor);
  const formasOrdenadas = [...dados.entradasPorForma]
    .sort((a, b) => b.valor - a.valor)
    .map((f) => ({ rotulo: f.nome, valor: f.valor, valorFormatado: formatarMoeda(f.valor) }));

  const kpis = [
    {
      rotulo: "Saldo em caixa",
      valor: formatarMoeda(saldoEmCaixa.valor),
      nota: saldoEmCaixa.caixaAberto ? "Caixa da loja (aberto)" : "Nenhum caixa aberto",
    },
    {
      rotulo: "A receber",
      valor: formatarMoeda(receber.total),
      nota: receber.atrasado > 0 ? `${formatarMoeda(receber.atrasado)} em atraso` : "Nada em atraso",
      tom: receber.atrasado > 0 ? ("alerta" as const) : ("neutro" as const),
    },
    {
      rotulo: "A pagar",
      valor: formatarMoeda(pagar.total),
      nota: pagar.atrasado > 0 ? `${formatarMoeda(pagar.atrasado)} em atraso` : "Nada em atraso",
      tom: pagar.atrasado > 0 ? ("erro" as const) : ("neutro" as const),
    },
    { rotulo: "Entradas do mês", valor: formatarMoeda(resultado.entradas) },
    { rotulo: "Saídas do mês", valor: formatarMoeda(resultado.saidas) },
  ];

  return (
    <div className="flex w-full flex-col gap-4 bg-kx-fundo p-4 pb-8 sm:p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-kx-legenda">Visão geral do mês</span>
          <span className="text-[22px] font-extrabold tracking-tight text-kx-texto">Financeiro</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-10 rounded-kx-botao px-4 text-sm font-bold">Novo lançamento</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href="/financeiro/receber">Nova conta a receber</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/financeiro/pagar">Nova despesa</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <NavFinanceiro />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <CartaoHeroi
          gradiente="azul"
          titulo="Faturamento do mês"
          valor={formatarMoeda(resultado.entradas)}
          descricao="Entradas realizadas no mês"
          serie={serieEntradas}
          icone={<TrendingUp />}
        />
        <CartaoHeroi
          gradiente="verde"
          titulo="Resultado do mês"
          valor={formatarMoeda(resultado.resultado)}
          selo={`margem ${margem}%`}
          descricao={`Entradas ${formatarMoeda(resultado.entradas)} · saídas ${formatarMoeda(resultado.saidas)}`}
          serie={serieResultado}
          icone={<Coins />}
        />
        <CartaoHeroi
          gradiente="violeta"
          titulo="Margem do mês"
          valor={`${margem}%`}
          descricao="Resultado ÷ entradas"
          serie={serieResultado}
          icone={<Percent />}
        />
      </div>

      <FaixaKpi itens={kpis} />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.4fr_1fr]">
        <PainelBI titulo="Entradas × saídas" legenda="semana a semana">
          <BarrasFluxo semanas={dados.fluxoSemanal} />
        </PainelBI>
        <PainelBI titulo="Formas de recebimento" legenda="este mês">
          <BarrasHorizontais itens={formasOrdenadas} cor="verde" vazio="Nenhuma venda este mês." />
        </PainelBI>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_1.1fr]">
        <PainelBI titulo="Despesa por categoria" legenda="pra onde o dinheiro foi">
          <RoscaComposicao
            itens={categoriasOrdenadas.map((c) => ({ rotulo: c.nome, valor: c.valor }))}
            centroValor={formatarMoeda(totalSaidas)}
            centroRotulo="saídas"
            vazio="Nenhuma saída paga este mês."
          />
        </PainelBI>

        <PainelBI
          titulo="Precisa de atenção"
          acessorio={
            dados.precisaDeAtencao.length > 0 ? (
              <span className="rounded-kx-pilula bg-kx-erro-fundo px-2.5 py-1 text-xs font-bold text-kx-erro-texto">
                {dados.precisaDeAtencao.length} {dados.precisaDeAtencao.length === 1 ? "item" : "itens"}
              </span>
            ) : undefined
          }
        >
          <div className="flex max-h-[360px] flex-col gap-1.5 overflow-y-auto">
            {dados.precisaDeAtencao.length === 0 ? (
              <p className="text-sm text-kx-legenda">Nada vencido ou vencendo nos próximos 7 dias.</p>
            ) : (
              dados.precisaDeAtencao.map((item) => (
                <Link
                  key={`${item.tipo}-${item.id}`}
                  href={item.tipo === "receber" ? "/financeiro/receber" : "/financeiro/pagar"}
                  className="flex items-center gap-3 rounded-kx-botao px-2.5 py-2 transition-colors hover:bg-kx-superficie"
                >
                  <span
                    className={
                      item.tipo === "receber"
                        ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-kx-botao bg-kx-sucesso-fundo text-kx-sucesso-texto"
                        : "flex h-8 w-8 shrink-0 items-center justify-center rounded-kx-botao bg-kx-erro-fundo text-kx-erro-texto"
                    }
                  >
                    {item.tipo === "receber" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-kx-texto">{item.titulo}</span>
                    <span className={`block text-xs ${item.diasAtraso > 0 ? "text-kx-erro" : "text-kx-legenda"}`}>
                      {formatarDiasAtraso(item.diasAtraso)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-extrabold tabular-nums text-kx-texto">{formatarMoeda(item.valor)}</span>
                </Link>
              ))
            )}
          </div>
        </PainelBI>
      </div>
    </div>
  );
}
