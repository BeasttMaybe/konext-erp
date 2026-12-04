/**
 * DRE — Demonstração de Resultado do Exercício, no recorte de uma assistência
 * técnica. Função PURA: recebe os totais já apurados (em reais) e devolve a
 * cascata da DRE, centavo-exato. Nenhum acesso a banco aqui — é o que permite
 * testar a conta de verdade, sem depender do banco ao vivo.
 *
 * A CASCATA (cada linha é a anterior menos uma dedução):
 *
 *   Receita bruta                      (faturamento do período)
 *   (−) Impostos sobre vendas          (receita × alíquota — o Simples)
 *   (−) Taxas de cartão                (o que a maquininha desconta)
 *   (=) Receita líquida
 *   (−) Custo das peças (CMV)          (peça consumida em OS)
 *   (=) Lucro bruto
 *   (−) Despesas da loja               (aluguel, energia, salários, etc.)
 *   (=) Resultado do período           (lucro, ou prejuízo se negativo)
 *
 * Reconciliação (é o teste): resultado = receita − impostos − taxas − CMV −
 * despesas. Prejuízo (resultado < 0) é valor válido, não erro.
 *
 * Tudo entra em REAIS e é convertido pra centavos inteiros na borda
 * (`deDecimal`), somado/subtraído no módulo de dinheiro, e só volta pra reais
 * no fim (`paraMoeda`) — nunca faz aritmética de ponto flutuante com reais.
 */

import { aplicarPercentual, deDecimal, paraMoeda, subtrair } from "@/lib/dinheiro";

export interface EntradaDRE {
  /** Faturamento bruto do período, em reais. */
  receitaBruta: number;
  /** Alíquota de imposto sobre vendas, em pontos percentuais (ex.: 4 = 4%). */
  aliquotaPercentual: number;
  /** Taxas de cartão do período, em reais. */
  taxasCartao: number;
  /** Custo das peças consumidas em OS (CMV) no período, em reais. */
  custoPecas: number;
  /** Demais despesas pagas da loja no período, em reais. */
  despesasLoja: number;
}

export interface DRE {
  receitaBruta: number;
  impostos: number;
  taxasCartao: number;
  receitaLiquida: number;
  custoPecas: number;
  lucroBruto: number;
  despesasLoja: number;
  resultado: number;
  aliquotaPercentual: number;
  /** Lucro bruto ÷ receita bruta, arredondado a inteiro. 0 quando não há receita. */
  margemBrutaPercentual: number;
  /** Resultado ÷ receita bruta, arredondado a inteiro. 0 quando não há receita. */
  margemLiquidaPercentual: number;
}

export type PapelLinhaDRE = "receita" | "deducao" | "subtotal" | "resultado";

export interface LinhaDRE {
  rotulo: string;
  /** Valor em reais. Deduções vêm com o próprio valor positivo; `sinal` diz como exibir. */
  valor: number;
  sinal: "+" | "−" | "=";
  papel: PapelLinhaDRE;
  /** % da receita bruta que esta linha representa (para barra/contexto). 0 se sem receita. */
  percentualDaReceita: number;
}

function percentual(parteCentavos: number, baseCentavos: number): number {
  if (baseCentavos <= 0) return 0;
  return Math.round((parteCentavos / baseCentavos) * 100);
}

export function calcularDRE(entrada: EntradaDRE): DRE {
  const receitaCentavos = deDecimal(entrada.receitaBruta);
  const impostosCentavos = aplicarPercentual(receitaCentavos, entrada.aliquotaPercentual);
  const taxasCentavos = deDecimal(entrada.taxasCartao);
  const receitaLiquidaCentavos = subtrair(subtrair(receitaCentavos, impostosCentavos), taxasCentavos);
  const custoPecasCentavos = deDecimal(entrada.custoPecas);
  const lucroBrutoCentavos = subtrair(receitaLiquidaCentavos, custoPecasCentavos);
  const despesasLojaCentavos = deDecimal(entrada.despesasLoja);
  const resultadoCentavos = subtrair(lucroBrutoCentavos, despesasLojaCentavos);

  return {
    receitaBruta: paraMoeda(receitaCentavos),
    impostos: paraMoeda(impostosCentavos),
    taxasCartao: paraMoeda(taxasCentavos),
    receitaLiquida: paraMoeda(receitaLiquidaCentavos),
    custoPecas: paraMoeda(custoPecasCentavos),
    lucroBruto: paraMoeda(lucroBrutoCentavos),
    despesasLoja: paraMoeda(despesasLojaCentavos),
    resultado: paraMoeda(resultadoCentavos),
    aliquotaPercentual: entrada.aliquotaPercentual,
    margemBrutaPercentual: percentual(lucroBrutoCentavos, receitaCentavos),
    margemLiquidaPercentual: percentual(resultadoCentavos, receitaCentavos),
  };
}

/**
 * Monta as linhas da DRE na ordem de exibição, com o sinal de cada uma. Fica
 * aqui (e não na tela) pra ser testável e pra toda tela que mostrar a DRE
 * mostrar a mesma cascata, na mesma ordem.
 */
export function linhasDaDRE(dre: DRE): LinhaDRE[] {
  const receitaCentavos = deDecimal(dre.receitaBruta);
  const pct = (valorReais: number) => percentual(deDecimal(Math.abs(valorReais)), receitaCentavos);

  return [
    { rotulo: "Receita bruta", valor: dre.receitaBruta, sinal: "+", papel: "receita", percentualDaReceita: 100 },
    {
      rotulo: `Impostos sobre vendas (${dre.aliquotaPercentual}%)`,
      valor: dre.impostos,
      sinal: "−",
      papel: "deducao",
      percentualDaReceita: pct(dre.impostos),
    },
    { rotulo: "Taxas de cartão", valor: dre.taxasCartao, sinal: "−", papel: "deducao", percentualDaReceita: pct(dre.taxasCartao) },
    {
      rotulo: "Receita líquida",
      valor: dre.receitaLiquida,
      sinal: "=",
      papel: "subtotal",
      percentualDaReceita: pct(dre.receitaLiquida),
    },
    { rotulo: "Custo das peças (CMV)", valor: dre.custoPecas, sinal: "−", papel: "deducao", percentualDaReceita: pct(dre.custoPecas) },
    { rotulo: "Lucro bruto", valor: dre.lucroBruto, sinal: "=", papel: "subtotal", percentualDaReceita: pct(dre.lucroBruto) },
    {
      rotulo: "Despesas da loja",
      valor: dre.despesasLoja,
      sinal: "−",
      papel: "deducao",
      percentualDaReceita: pct(dre.despesasLoja),
    },
    { rotulo: "Resultado do período", valor: dre.resultado, sinal: "=", papel: "resultado", percentualDaReceita: pct(dre.resultado) },
  ];
}
