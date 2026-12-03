import { describe, expect, it } from "vitest";

import { caminhoDeArea, fatiasDeRosca } from "./mini-serie";

describe("caminhoDeArea", () => {
  it("lista vazia não quebra", () => {
    expect(caminhoDeArea([])).toEqual({ linha: "", area: "" });
  });

  it("um valor vira uma linha reta no meio", () => {
    const { linha, area } = caminhoDeArea([5], 300, 72);
    expect(linha).toBe("M0 36 L300 36");
    expect(area.endsWith("Z")).toBe(true);
  });

  it("começa no primeiro ponto e a área fecha no rodapé", () => {
    const { linha, area } = caminhoDeArea([1, 2, 3], 300, 72);
    expect(linha.startsWith("M0.0 ")).toBe(true);
    expect(area.startsWith(linha)).toBe(true);
    expect(area.endsWith("L300 72 L0 72 Z")).toBe(true);
  });

  it("o maior valor fica mais alto (y menor) que o menor", () => {
    // valores crescentes -> o último ponto (x=300) é o mais alto.
    const { linha } = caminhoDeArea([0, 10], 300, 72);
    // termina no x=300 com y do topo (margem+...), bem acima do rodapé 72.
    expect(linha).toContain("300.0");
    const ultimoY = Number(linha.trim().split(" ").pop());
    expect(ultimoY).toBeLessThan(36);
  });
});

describe("fatiasDeRosca", () => {
  it("total zero não gera fatias", () => {
    expect(fatiasDeRosca([0, 0]).fatias).toEqual([]);
  });

  it("ignora valores <= 0 e acumula o deslocamento", () => {
    const { fatias, circunferencia } = fatiasDeRosca([3, 0, 1], 52);
    expect(fatias).toHaveLength(2);
    expect(fatias[0]!.dashoffset).toBe("0.0");
    // a 2ª fatia (valor 1) começa onde a 1ª (valor 3) terminou: 3/4 da volta.
    const inicioSegunda = Number(fatias[1]!.dashoffset);
    expect(inicioSegunda).toBeCloseTo(-(circunferencia * 3) / 4, 1);
  });
});
