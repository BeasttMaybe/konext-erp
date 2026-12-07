import { formatarMoedaCompacta, formatarNumero, formatarPercentual } from "@/components/ui/pagina";

/**
 * Painéis da home com a cara exata do mockup DashboardClaro.dc.html: card
 * branco com sombra suave e padding 18, título em `.lbl` (caixa-alta). Fluxo em
 * barras com valor em cima, composição em rosca e ranking de técnicos. Todos
 * presentational — recebem dado já apurado na página.
 */

const CARTAO =
  "min-w-0 rounded-kx-cartao border border-kx-painel-borda bg-kx-painel p-[18px] shadow-[0_1px_2px_rgba(16,32,60,0.05)]";
const ROTULO = "text-[11px] font-bold uppercase tracking-[0.08em] text-kx-legenda";
/** Gradiente azul da marca, guardado como token (sem hex solto na tela). */
const GRAD_AZUL = "var(--kx-grad-azul)";

function compactoK(valor: number): string {
  if (valor >= 1000) {
    return `${(valor / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return formatarNumero(Math.round(valor));
}

/** Barras do fluxo dos últimos dias, com o valor acima de cada barra. */
export function FluxoCaixaBarras({ serie }: { serie: Array<{ rotulo: string; valor: number }> }) {
  const ultimos = serie.slice(-7);
  const maximo = Math.max(1, ...ultimos.map((d) => d.valor));

  return (
    <div className={CARTAO}>
      <div className="flex items-center justify-between">
        <span className={ROTULO}>Fluxo de caixa · últimos 7 dias</span>
        <span className="text-xs text-kx-legenda">entradas</span>
      </div>
      <div className="mt-[18px] flex items-end gap-3.5 pb-1 sm:gap-4">
        {ultimos.length === 0 ? (
          <div className="flex h-[170px] w-full items-center justify-center text-sm text-kx-legenda">
            Sem movimento no período.
          </div>
        ) : (
          ultimos.map((dia) => (
            <div key={dia.rotulo} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className="text-[11px] tabular-nums text-kx-legenda">{compactoK(dia.valor)}</span>
              {/* Trilho com altura DEFINIDA: sem isso o `height` em % da barra
                  não resolve (percentual precisa de altura concreta no pai). */}
              <div className="flex h-[150px] w-full items-end justify-center">
                <div
                  className="w-full max-w-[34px]"
                  style={{
                    height: `${Math.max(2, Math.round((dia.valor / maximo) * 100))}%`,
                    background: GRAD_AZUL,
                    borderRadius: "8px 8px 3px 3px",
                  }}
                />
              </div>
              <span className="text-[11px] text-kx-legenda">{dia.rotulo}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** Rosca de composição de vendas: Serviços x Produtos no período, total no centro. */
export function ComposicaoVendas({ servicos, produtos }: { servicos: number; produtos: number }) {
  const total = servicos + produtos;
  const pctServicos = total > 0 ? Math.round((servicos / total) * 100) : 0;
  const pctProdutos = total > 0 ? 100 - pctServicos : 0;

  return (
    <div className={CARTAO}>
      <span className={ROTULO}>Composição de vendas</span>
      <div className="mt-4 flex items-center gap-[18px]">
        <div
          className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-full"
          style={{
            background:
              total > 0
                ? `conic-gradient(var(--kx-primaria) 0 ${pctServicos}%, var(--kx-conserto) ${pctServicos}% 100%)`
                : "var(--kx-superficie)",
          }}
        >
          <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full bg-kx-painel">
            <span className="text-[16px] font-extrabold tabular-nums text-kx-texto">
              {total > 0 ? formatarMoedaCompacta(total) : "—"}
            </span>
            <span className="text-[10px] text-kx-legenda">no mês</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <LinhaLegenda cor="var(--kx-primaria)" rotulo="Serviços" pct={pctServicos} />
          <LinhaLegenda cor="var(--kx-conserto)" rotulo="Produtos" pct={pctProdutos} />
        </div>
      </div>
    </div>
  );
}

function LinhaLegenda({ cor, rotulo, pct }: { cor: string; rotulo: string; pct: number }) {
  return (
    <div className="flex items-center gap-2 text-sm text-kx-texto">
      <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: cor }} />
      {rotulo}
      <b className="ml-auto tabular-nums">{formatarPercentual(pct)}</b>
    </div>
  );
}

/** Ranking de técnicos por nº de OS no período, barra em gradiente. */
export function RankingTecnicos({ itens }: { itens: Array<{ nome: string; quantidade: number }> }) {
  const maximo = Math.max(1, ...itens.map((t) => t.quantidade));

  return (
    <div className={CARTAO}>
      <span className={ROTULO}>Ranking de técnicos · mês</span>
      <div className="mt-4 flex flex-col gap-4">
        {itens.length === 0 ? (
          <p className="py-2 text-sm text-kx-legenda">Nenhuma OS atribuída a técnicos no período.</p>
        ) : (
          itens.map((tecnico) => (
            <div key={tecnico.nome} className="flex min-w-0 flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="truncate font-semibold text-kx-texto">{tecnico.nome}</span>
                <span className="tabular-nums text-kx-legenda">{formatarNumero(tecnico.quantidade)} OS</span>
              </div>
              <div className="h-2 rounded-kx-pilula bg-kx-superficie">
                <div
                  className="h-2 rounded-kx-pilula"
                  style={{
                    width: `${Math.max(6, Math.round((tecnico.quantidade / maximo) * 100))}%`,
                    background: "linear-gradient(90deg, var(--kx-primaria), var(--kx-conserto))",
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
