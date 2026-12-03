"use server";

import { Prisma } from "@prisma/client";

import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { exigirPermissao } from "@/lib/auth/permissoes";
import { obterReceitaTotalPadrao } from "@/lib/dashboard/regras-financeiras";
import { taxasDoPeriodo } from "@/lib/financeiro/taxas-do-periodo";
import { inicioDoMes, fimDoMes, FUSO_HORARIO_PADRAO } from "@/lib/datas";
import { deDecimal, paraMoeda, somar } from "@/lib/dinheiro";
import { categoriaDaDespesa } from "@/lib/dominio/financeiro/categoria-de-despesa";
import { calcularDRE, type DRE } from "@/lib/dominio/financeiro/dre";

type PrismaTenant = Awaited<ReturnType<typeof exigirContextoTenant>>["prisma"];

/**
 * DRE do mês corrente. Monta a entrada da função pura `calcularDRE` a partir de
 * fontes que o sistema JÁ apura e nas quais confia — nenhuma definição nova de
 * faturamento ou de despesa é inventada aqui:
 *
 * - receita bruta: `obterReceitaTotalPadrao` (a mesma do dashboard)
 * - taxas de cartão: `taxasDoPeriodo`
 * - CMV x despesas da loja: parcelas de despesa PAGAS no mês, separadas pelo
 *   mesmo classificador do filtro de Contas a Pagar (`categoriaDaDespesa`)
 * - alíquota: a configurada em Configurações do Financeiro
 *
 * A alíquota é lida de forma DEFENSIVA: se a coluna ainda não existe no banco
 * (migração da Fase 2 não aplicada), assume 0 em vez de quebrar — a DRE sai
 * sem a linha de imposto preenchida e a tela avisa pra configurar. Por isso a
 * DRE funciona sem depender de nenhuma migração.
 */

export interface DadosDRE {
  dre: DRE;
  /** Ex.: "dezembro de 2025". */
  periodoRotulo: string;
  /** false quando a alíquota é 0 (não configurada ou coluna ainda ausente) — a tela sugere configurar. */
  aliquotaConfigurada: boolean;
}

async function lerAliquotaPadrao(prisma: PrismaTenant): Promise<number> {
  try {
    const config = await prisma.configuracao.findFirst({
      select: { aliquotaImpostoPadraoPercentual: true },
    });
    return config ? Number(config.aliquotaImpostoPadraoPercentual) : 0;
  } catch (erro) {
    // Coluna ainda não existe (migração da Fase 2 não aplicada) → trata como 0.
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      (erro.code === "P2021" || erro.code === "P2022")
    ) {
      return 0;
    }
    throw erro;
  }
}

export async function obterDRE(): Promise<DadosDRE> {
  const contexto = await exigirContextoTenant();
  exigirPermissao(contexto, "financeiro.ver");
  const { prisma } = contexto;
  const fuso = contexto.fusoHorario ?? FUSO_HORARIO_PADRAO;

  const agora = new Date();
  const inicio = inicioDoMes(agora, fuso);
  const fim = fimDoMes(agora, fuso);

  const [receitaBruta, taxas, parcelasPagas, aliquota] = await Promise.all([
    obterReceitaTotalPadrao(inicio, fim, prisma),
    taxasDoPeriodo(prisma, inicio, fim),
    prisma.parcelaDespesa.findMany({
      where: { status: "PAGO", dataPagamento: { gte: inicio, lte: fim } },
      select: { valorPago: true, valor: true, despesa: { select: { fornecedor: true } } },
    }),
    lerAliquotaPadrao(prisma),
  ]);

  // Separa as despesas pagas em CMV (peça de OS) e despesas da loja, pelo mesmo
  // classificador do filtro de Contas a Pagar — assim os números reconciliam
  // com aquela tela.
  let custoPecasCentavos = 0;
  let despesasLojaCentavos = 0;
  for (const parcela of parcelasPagas) {
    const centavos = deDecimal(parcela.valorPago ?? parcela.valor ?? 0);
    if (categoriaDaDespesa(parcela.despesa?.fornecedor) === "PECA_OS") {
      custoPecasCentavos = somar(custoPecasCentavos, centavos);
    } else {
      despesasLojaCentavos = somar(despesasLojaCentavos, centavos);
    }
  }

  const dre = calcularDRE({
    receitaBruta,
    aliquotaPercentual: aliquota,
    taxasCartao: taxas.totalTaxa,
    custoPecas: paraMoeda(custoPecasCentavos),
    despesasLoja: paraMoeda(despesasLojaCentavos),
  });

  const periodoRotulo = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: fuso,
  }).format(agora);

  return { dre, periodoRotulo, aliquotaConfigurada: aliquota > 0 };
}
