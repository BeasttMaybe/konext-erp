import { Suspense } from "react";
import { TrendingDown } from "lucide-react";
import {
  garantirHorizonteDasDespesasFixas,
  listarParcelasPagarFiltradas,
  obterResumoPagar,
} from "@/app/actions/financeiro-pagar";
import { NavFinanceiro } from "@/components/financeiro/nav-financeiro";
import { ConteudoPagar } from "./components/ConteudoPagar";
import { CartaoHeroi } from "@/components/financeiro/bi/cartao-heroi";
import { ResumoLateral } from "@/components/financeiro/bi/resumo-lateral";
import { FiltroPeriodoPagina } from "@/components/ui/filtro-periodo-pagina";
import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { temPermissao } from "@/lib/auth/permissoes";
import { AcessoNegado } from "@/components/ui/acesso-negado";

export const metadata = { title: "Contas a Pagar | TechOS" };

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function obterParam(params: Record<string, string | string[] | undefined>, chave: string): string | undefined {
  const valor = params[chave];
  return Array.isArray(valor) ? valor[0] : valor;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

/**
 * Contas a Pagar (Fase 3-2D, Parte 3) — referência:
 * docs/design/referencia-financeiro-pagar.html. "Categoria de Cliente"
 * sai daqui (não fazia sentido — despesa não tem cliente-devedor).
 *
 * Fase 2A-1 (`FiltroPeriodo`): o Select de mês + Input de ano + botão
 * "Todas as contas" deram lugar ao filtro de período compartilhado,
 * filtrando por `dataVencimento` (único campo de data que esta tela já
 * filtrava). "Todas as contas" não tem mais equivalente na UI — pra ver um
 * período amplo, o próprio "Período customizado" do `FiltroPeriodo` cobre
 * o caso (a capacidade de pular a janela inteira continua existindo na
 * action, `todoPeriodo`, mas só é usada internamente pelos indicadores "em
 * aberto" da Visão geral — ver `app/actions/financeiro-hub.ts`).
 */
export default async function FinanceiroPagarPage({ searchParams }: PageProps) {
  const contexto = await exigirContextoTenant();

  if (!temPermissao(contexto, "financeiro.ver")) {
    return <AcessoNegado />;
  }

  const params = await searchParams;

  const filtros = {
    inicio: obterParam(params, "inicio"),
    fim: obterParam(params, "fim"),
  };

  // Empurra o horizonte das despesas fixas ANTES de ler, senão a tela
  // mostraria a lista de antes de empurrar e o mês novo só apareceria na
  // próxima visita. Na maioria das vezes não faz nada — ver a função.
  await garantirHorizonteDasDespesasFixas();

  const [parcelas, resumo] = await Promise.all([
    listarParcelasPagarFiltradas(filtros),
    obterResumoPagar(filtros),
  ]);

  return (
    <div className="flex w-full flex-col gap-4 bg-kx-fundo p-4 pb-8 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-0.5">
        <span className="text-xs text-kx-legenda">Financeiro</span>
        <span className="text-[22px] font-extrabold tracking-tight text-kx-texto">Contas a Pagar</span>
      </div>

      <NavFinanceiro />

      <div className="grid shrink-0 grid-cols-1 gap-3 lg:grid-cols-[1fr_2fr]">
        <CartaoHeroi
          gradiente="violeta"
          titulo="Total no período"
          valor={formatarMoeda(resumo.totalPeriodo)}
          descricao="Despesas a pagar no período filtrado"
          icone={<TrendingDown />}
        />
        <ResumoLateral
          itens={[
            { rotulo: "Atrasado", nota: "vencidas e em aberto", valor: formatarMoeda(resumo.totalAtrasado), tom: "erro" },
            { rotulo: "Pendente", nota: "a vencer no período", valor: formatarMoeda(resumo.totalPendente), tom: "alerta" },
            { rotulo: "Vence hoje", nota: "para não atrasar", valor: formatarMoeda(resumo.venceHoje), tom: "alerta" },
          ]}
        />
      </div>

      <Suspense fallback={<div className="h-11 shrink-0 animate-pulse rounded-kx-botao bg-kx-superficie" />}>
        <FiltroPeriodoPagina
          campos={[{ valor: "vencimento", rotulo: "Vencimento" }]}
          fusoHorario={contexto.fusoHorario}
        />
      </Suspense>

      <ConteudoPagar parcelas={parcelas} />
    </div>
  );
}
