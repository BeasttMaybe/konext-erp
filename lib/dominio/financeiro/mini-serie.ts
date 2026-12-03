/**
 * Mini-série (sparkline) do padrão BI do Financeiro.
 *
 * Caminho de área suave a partir de uma lista de valores, pra desenhar dentro
 * dos cards-herói. É puro e desenhado no servidor (sem recharts, sem client):
 * só matemática que vira dois caminhos SVG — a linha e a área preenchida.
 *
 * `viewBox` fixo (padrão 300×72) com `preserveAspectRatio="none"` no SVG, pra
 * o caminho esticar na largura do card. Suavização Catmull-Rom → Bézier (mesma
 * curva do mockup aprovado).
 */
export interface CaminhoDeArea {
  linha: string;
  area: string;
}

export function caminhoDeArea(valores: number[], largura = 300, altura = 72, margem = 6): CaminhoDeArea {
  if (valores.length === 0) return { linha: "", area: "" };
  if (valores.length === 1) {
    const y = altura / 2;
    const linha = `M0 ${y} L${largura} ${y}`;
    return { linha, area: `${linha} L${largura} ${altura} L0 ${altura} Z` };
  }

  const max = Math.max(...valores);
  const min = Math.min(...valores);
  const amplitude = max - min || 1;
  const alturaUtil = altura - margem * 2 - 12;

  const pontos = valores.map((valor, i) => {
    const x = (i * largura) / (valores.length - 1);
    const y = altura - margem - ((valor - min) / amplitude) * alturaUtil;
    return [x, y] as const;
  });

  let linha = `M${pontos[0]![0].toFixed(1)} ${pontos[0]![1].toFixed(1)}`;
  for (let i = 0; i < pontos.length - 1; i++) {
    const p0 = pontos[i - 1] ?? pontos[i]!;
    const p1 = pontos[i]!;
    const p2 = pontos[i + 1]!;
    const p3 = pontos[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    linha += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)},${c2x.toFixed(1)} ${c2y.toFixed(1)},${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }

  return { linha, area: `${linha} L${largura} ${altura} L0 ${altura} Z` };
}

/**
 * Fatias de uma rosca (donut) a partir de valores: devolve, por fatia, o
 * comprimento do traço e o deslocamento acumulado pra um <circle> com
 * `stroke-dasharray`/`stroke-dashoffset` (raio fixo). Puro, desenhado no
 * servidor. Fatias com valor <= 0 são ignoradas.
 */
export interface FatiaDeRosca {
  indice: number;
  dasharray: string;
  dashoffset: string;
}

export function fatiasDeRosca(valores: number[], raio = 52): { fatias: FatiaDeRosca[]; circunferencia: number } {
  const circunferencia = 2 * Math.PI * raio;
  const total = valores.reduce((soma, v) => soma + Math.max(0, v), 0);
  const fatias: FatiaDeRosca[] = [];
  if (total <= 0) return { fatias, circunferencia };

  let acumulado = 0;
  valores.forEach((valor, indice) => {
    const parte = Math.max(0, valor);
    if (parte <= 0) return;
    const comprimento = (circunferencia * parte) / total;
    fatias.push({
      indice,
      dasharray: `${comprimento.toFixed(1)} ${(circunferencia - comprimento).toFixed(1)}`,
      dashoffset: (-acumulado).toFixed(1),
    });
    acumulado += comprimento;
  });

  return { fatias, circunferencia };
}
