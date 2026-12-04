import { describe, expect, it } from "vitest";

import { calcularDRE, linhasDaDRE, type EntradaDRE } from "./dre";

const BASE: EntradaDRE = {
  receitaBruta: 10000,
  aliquotaPercentual: 4,
  taxasCartao: 200,
  custoPecas: 3000,
  despesasLoja: 2500,
};

describe("calcularDRE", () => {
  it("monta a cascata com os valores certos no caso base", () => {
    const dre = calcularDRE(BASE);

    expect(dre.receitaBruta).toBeCloseTo(10000, 2);
    expect(dre.impostos).toBeCloseTo(400, 2); // 10000 x 4%
    expect(dre.taxasCartao).toBeCloseTo(200, 2);
    expect(dre.receitaLiquida).toBeCloseTo(9400, 2); // 10000 - 400 - 200
    expect(dre.custoPecas).toBeCloseTo(3000, 2);
    expect(dre.lucroBruto).toBeCloseTo(6400, 2); // 9400 - 3000
    expect(dre.despesasLoja).toBeCloseTo(2500, 2);
    expect(dre.resultado).toBeCloseTo(3900, 2); // 6400 - 2500
    expect(dre.margemBrutaPercentual).toBe(64);
    expect(dre.margemLiquidaPercentual).toBe(39);
  });

  it("reconcilia: resultado = receita − impostos − taxas − CMV − despesas", () => {
    const dre = calcularDRE(BASE);
    const esperado = dre.receitaBruta - dre.impostos - dre.taxasCartao - dre.custoPecas - dre.despesasLoja;
    expect(dre.resultado).toBeCloseTo(esperado, 2);
  });

  it("arredonda os impostos HALF-UP (centavo exato)", () => {
    // 100,33 x 4% = 4,0132 -> 4,01
    const dre = calcularDRE({ receitaBruta: 100.33, aliquotaPercentual: 4, taxasCartao: 0, custoPecas: 0, despesasLoja: 0 });
    expect(dre.impostos).toBeCloseTo(4.01, 2);
    expect(dre.receitaLiquida).toBeCloseTo(96.32, 2); // 100,33 - 4,01
  });

  it("aceita prejuízo (resultado negativo) sem quebrar", () => {
    const dre = calcularDRE({ receitaBruta: 1000, aliquotaPercentual: 4, taxasCartao: 0, custoPecas: 0, despesasLoja: 2000 });
    // receita líquida 960, lucro bruto 960, resultado 960 - 2000 = -1040
    expect(dre.resultado).toBeCloseTo(-1040, 2);
    expect(dre.margemLiquidaPercentual).toBe(-104);
  });

  it("não divide por zero quando não há receita", () => {
    const dre = calcularDRE({ receitaBruta: 0, aliquotaPercentual: 4, taxasCartao: 0, custoPecas: 0, despesasLoja: 500 });
    expect(dre.impostos).toBeCloseTo(0, 2);
    expect(dre.resultado).toBeCloseTo(-500, 2);
    expect(dre.margemBrutaPercentual).toBe(0);
    expect(dre.margemLiquidaPercentual).toBe(0);
  });

  it("sem alíquota, impostos são zero e a receita líquida bate com a bruta menos taxas", () => {
    const dre = calcularDRE({ ...BASE, aliquotaPercentual: 0 });
    expect(dre.impostos).toBeCloseTo(0, 2);
    expect(dre.receitaLiquida).toBeCloseTo(9800, 2); // 10000 - 0 - 200
  });
});

describe("linhasDaDRE", () => {
  it("devolve as 8 linhas na ordem da cascata, com os sinais certos", () => {
    const linhas = linhasDaDRE(calcularDRE(BASE));
    expect(linhas.map((l) => l.rotulo)).toEqual([
      "Receita bruta",
      "Impostos sobre vendas (4%)",
      "Taxas de cartão",
      "Receita líquida",
      "Custo das peças (CMV)",
      "Lucro bruto",
      "Despesas da loja",
      "Resultado do período",
    ]);
    expect(linhas.map((l) => l.sinal)).toEqual(["+", "−", "−", "=", "−", "=", "−", "="]);
    expect(linhas.map((l) => l.papel)).toEqual([
      "receita",
      "deducao",
      "deducao",
      "subtotal",
      "deducao",
      "subtotal",
      "deducao",
      "resultado",
    ]);
  });

  it("a receita bruta é sempre 100% dela mesma", () => {
    const linhas = linhasDaDRE(calcularDRE(BASE));
    expect(linhas[0]!.percentualDaReceita).toBe(100);
  });
});
