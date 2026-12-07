import Link from "next/link";
import { Plus } from "lucide-react";

import { obterConfiguracoes } from "@/app/actions/configuracoes";
import {
  obterFaturamentoHomeSeguro,
  obterPainelOperacionalHomeSeguro,
} from "@/app/actions/dashboard";
import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { temPermissao } from "@/lib/auth/permissoes";
import { primeirosPassosDaLoja } from "@/lib/primeiros-passos-da-loja";
import { KpisHome } from "@/components/dashboard/kpis-home";
import { CaixaHome } from "@/components/dashboard/caixa-home";
import { MovimentacoesHome } from "@/components/dashboard/movimentacoes-home";
import { PrimeirosPassos } from "@/components/dashboard/primeiros-passos";
import {
  ComposicaoVendas,
  FluxoCaixaBarras,
  RankingTecnicos,
} from "@/components/dashboard/paineis-home";

export const dynamic = "force-dynamic";

/**
 * Home operacional (redesenho dez/2026, paridade com o Claude Design): saudação
 * + Nova OS, 4 KPIs (Faturamento do mês, OS abertas, Ticket médio, A receber),
 * fluxo em barras + composição de vendas em rosca, e OS recentes + ranking de
 * técnicos. O período é o MÊS (Faturamento do mês). Sem `dashboard.financeiro`
 * a home nunca fica cinza: Faturamento/A receber/rosca/barras somem e os KPIs
 * viram operacionais.
 */
export default async function PaginaDashboard() {
  const contexto = await exigirContextoTenant();
  const temFinanceiro = temPermissao(contexto, "dashboard.financeiro");

  const [resultadoOperacional, resultadoFaturamento, configuracoes] = await Promise.all([
    obterPainelOperacionalHomeSeguro("mes"),
    temFinanceiro ? obterFaturamentoHomeSeguro("mes") : Promise.resolve(null),
    obterConfiguracoes(),
  ]);

  if (!resultadoOperacional.sucesso) {
    return (
      <div className="py-4">
        <div className="rounded-kx-cartao border border-border bg-card p-6">
          <h1 className="text-base font-medium text-foreground">Falha ao carregar o painel</h1>
          <p className="mt-2 text-sm text-muted-foreground">{resultadoOperacional.erro}</p>
        </div>
      </div>
    );
  }

  const passos = temPermissao(contexto, "configuracoes.empresa")
    ? await primeirosPassosDaLoja(contexto, configuracoes)
    : null;

  const painel = resultadoOperacional.dados;
  const faturamento = resultadoFaturamento?.sucesso ? resultadoFaturamento.dados : null;

  const quantidadeEtapa = (etapa: string) =>
    painel.fluxoEtapas.find((linha) => linha.etapa === etapa)?.quantidade ?? 0;
  const emOrcamento = quantidadeEtapa("ORCAMENTO");
  const emConserto = quantidadeEtapa("CONSERTO");

  const serie = faturamento?.serie ?? [];
  const serieBarras = serie.map((dia) => ({ rotulo: dia.dia, valor: dia.servicos + dia.produtos }));
  const servicosTotal = serie.reduce((soma, dia) => soma + dia.servicos, 0);
  const produtosTotal = serie.reduce((soma, dia) => soma + dia.produtos, 0);

  // A receber (próximos 7 dias) e vencidas — leitura direta, defensiva.
  let aReceber7Dias = 0;
  let vencidasQuantidade = 0;
  let vencidasValor = 0;
  if (temFinanceiro) {
    try {
      const agora = new Date();
      const em7Dias = new Date(agora.getTime() + 7 * 86_400_000);
      // Mesma noção de "em aberto" do módulo do dashboard (STATUS_CONTA_PENDENTE).
      const emAberto = ["PENDENTE", "ATRASADO", "RENEGOCIADO"] as const;
      const [receber, vencidas] = await Promise.all([
        contexto.prisma.contaReceber.aggregate({
          _sum: { valor: true },
          where: { status: { in: [...emAberto] }, dataVencimento: { gte: agora, lte: em7Dias } },
        }),
        contexto.prisma.contaReceber.aggregate({
          _sum: { valor: true },
          _count: true,
          where: { status: { in: [...emAberto] }, dataVencimento: { lt: agora } },
        }),
      ]);
      aReceber7Dias = Number(receber._sum.valor ?? 0);
      vencidasValor = Number(vencidas._sum.valor ?? 0);
      vencidasQuantidade = vencidas._count;
    } catch (erro) {
      console.error("[dashboard] a receber", erro instanceof Error ? erro.message : erro);
    }
  }

  // Ranking de técnicos por nº de OS nos últimos 30 dias — defensivo.
  let ranking: Array<{ nome: string; quantidade: number }> = [];
  try {
    const trintaDiasAtras = new Date(Date.now() - 30 * 86_400_000);
    const bruto = await contexto.prisma.tecnicoOS.groupBy({
      by: ["usuarioId"],
      where: { os: { excluidaEm: null, criadoEm: { gte: trintaDiasAtras } } },
      _count: { osId: true },
      orderBy: { _count: { osId: "desc" } },
      take: 4,
    });
    if (bruto.length > 0) {
      const usuarios = await contexto.prisma.usuario.findMany({
        where: { id: { in: bruto.map((linha) => linha.usuarioId) } },
        select: { id: true, nome: true },
      });
      const nomePorId = new Map(usuarios.map((usuario) => [usuario.id, usuario.nome]));
      ranking = bruto.map((linha) => ({
        nome: nomePorId.get(linha.usuarioId) ?? "Técnico",
        quantidade: linha._count.osId,
      }));
    }
  } catch (erro) {
    console.error("[dashboard] ranking", erro instanceof Error ? erro.message : erro);
  }

  const agora = new Date();
  const dataHoje = agora.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" });
  const mesAnteriorNome = new Date(agora.getFullYear(), agora.getMonth() - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
  });
  const primeiroNome = contexto.usuarioOperacional.nome?.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="space-y-[18px] py-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-kx-texto">
            Olá{primeiroNome ? `, ${primeiroNome}` : ""} 👋
          </h1>
          <p className="mt-1 text-[13px] text-kx-legenda">Resumo da loja — hoje, {dataHoje}</p>
        </div>
        <Link
          href="/os/nova"
          className="inline-flex items-center gap-2 rounded-kx-pilula px-5 py-2.5 text-[13px] font-bold text-kx-shell-acento-texto shadow-[0_8px_18px_-8px_var(--kx-primaria)] transition-opacity hover:opacity-90"
          style={{ background: "var(--kx-grad-azul)" }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova OS
        </Link>
      </div>

      {passos ? <PrimeirosPassos passos={passos} /> : null}

      <KpisHome
        temFinanceiro={temFinanceiro}
        faturamentoValor={faturamento?.comparativo.valor ?? null}
        faturamentoTrend={faturamento?.comparativo.variacaoPercentual ?? null}
        mesAnteriorNome={mesAnteriorNome}
        osAbertas={emOrcamento + emConserto}
        emOrcamento={emOrcamento}
        emConserto={emConserto}
        ticketMedioOS={painel.operacao.ticketMedioOS}
        aReceber7Dias={aReceber7Dias}
        vencidasQuantidade={vencidasQuantidade}
        vencidasValor={vencidasValor}
      />

      {temFinanceiro ? (
        <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <FluxoCaixaBarras serie={serieBarras} />
          <div className="flex min-w-0 flex-col gap-3.5">
            <ComposicaoVendas servicos={servicosTotal} produtos={produtosTotal} />
            <CaixaHome />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <MovimentacoesHome itens={painel.ultimasMovimentacoes} />
        <RankingTecnicos itens={ranking} />
      </div>
    </div>
  );
}
