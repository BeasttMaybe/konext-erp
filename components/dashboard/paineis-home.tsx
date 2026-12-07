import { Painel } from "@/components/ui/painel";
import { CabecalhoCard } from "./cabecalho-card";
import { formatarNumero, formatarPercentual } from "@/components/ui/pagina";

/**
 * Painéis da home no layout do Claude Design (dez/2026): fluxo em barras,
 * composição de vendas em rosca e ranking de técnicos em barras. Todos
 * presentational — recebem dado já apurado na página.
 */

/** Barras do fluxo dos últimos dias. As alturas são relativas ao maior dia. */
export function FluxoCaixaBarras({ serie }: { serie: Array<{ rotulo: string; valor: number }> }) {
  const ultimos = serie.slice(-7);
  const maximo = Math.max(1, ...ultimos.map((d) => d.valor));

  return (
    <Painel className="min-w-0">
      <CabecalhoCard titulo="Fluxo de caixa · últimos dias" />
      <div className="flex items-end gap-3 px-kx-2 pb-kx-3 sm:gap-4">
        {ultimos.length === 0 ? (
          <div className="flex h-[150px] w-full items-center justify-center text-sm text-kx-legenda">
            Sem movimento no período.
          </div>
        ) : (
          ultimos.map((dia) => (
            <div key={dia.rotulo} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              {/* Trilho com altura DEFINIDA: sem isso o `height` em % da barra
                  não resolve (percentual precisa de altura concreta no pai). */}
              <div className="flex h-[150px] w-full items-end justify-center">
                <div
                  className="w-full max-w-[34px] rounded-t-kx-botao bg-kx-primaria"
                  style={{ height: `${Math.max(2, Math.round((dia.valor / maximo) * 100))}%` }}
                />
              </div>
              <span className="text-[11px] text-kx-legenda">{dia.rotulo}</span>
            </div>
          ))
        )}
      </div>
    </Painel>
  );
}

/** Rosca de composição de vendas: Serviços x Produtos no período. */
export function ComposicaoVendas({ servicos, produtos }: { servicos: number; produtos: number }) {
  const total = servicos + produtos;
  const pctServicos = total > 0 ? Math.round((servicos / total) * 100) : 0;
  const pctProdutos = total > 0 ? 100 - pctServicos : 0;

  return (
    <Painel className="min-w-0">
      <CabecalhoCard titulo="Composição de vendas" />
      <div className="flex items-center gap-5 px-kx-3 pb-kx-3">
        <div
          className="relative flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-full"
          style={{
            background:
              total > 0
                ? `conic-gradient(var(--kx-primaria) 0 ${pctServicos}%, var(--kx-sucesso) ${pctServicos}% 100%)`
                : "var(--kx-painel-borda)",
          }}
        >
          <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full bg-kx-painel">
            <span className="text-base font-extrabold tabular-nums text-kx-texto">
              {total > 0 ? formatarPercentual(pctServicos) : "—"}
            </span>
            <span className="text-[10px] text-kx-legenda">serviços</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <LinhaLegenda cor="var(--kx-primaria)" rotulo="Serviços" pct={pctServicos} />
          <LinhaLegenda cor="var(--kx-sucesso)" rotulo="Produtos" pct={pctProdutos} />
        </div>
      </div>
    </Painel>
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

/** Ranking de técnicos por nº de OS no período. */
export function RankingTecnicos({
  itens,
}: {
  itens: Array<{ nome: string; quantidade: number }>;
}) {
  const maximo = Math.max(1, ...itens.map((t) => t.quantidade));

  return (
    <Painel className="min-w-0">
      <CabecalhoCard titulo="Ranking de técnicos" />
      <div className="flex flex-col gap-4 px-kx-3 pb-kx-3">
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
                  className="h-2 rounded-kx-pilula bg-kx-primaria"
                  style={{ width: `${Math.max(6, Math.round((tecnico.quantidade / maximo) * 100))}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </Painel>
  );
}
