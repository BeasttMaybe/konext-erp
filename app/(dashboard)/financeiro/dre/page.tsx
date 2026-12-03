import Link from "next/link";
import { Coins, Scale, TrendingUp } from "lucide-react";

import { NavFinanceiro } from "@/components/financeiro/nav-financeiro";
import { CartaoHeroi } from "@/components/financeiro/bi/cartao-heroi";
import { PainelBI } from "@/components/financeiro/bi/painel-bi";
import { TabelaDRE } from "@/components/financeiro/dre/tabela-dre";
import { obterDRE } from "@/app/actions/financeiro-dre";
import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { temPermissao } from "@/lib/auth/permissoes";
import { AcessoNegado } from "@/components/ui/acesso-negado";

const formatarReais = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

/**
 * DRE — Demonstração de Resultado do mês corrente, no padrão BI. Lê de fontes
 * já confiáveis do sistema (ver app/actions/financeiro-dre.ts) e apresenta a
 * cascata até lucro/prejuízo. Funciona sem migração: a alíquota é lida de
 * forma defensiva; sem ela, a DRE mostra imposto zero e sugere configurar.
 */
export default async function FinanceiroDREPage() {
  const contexto = await exigirContextoTenant();

  if (!temPermissao(contexto, "financeiro.ver")) {
    return <AcessoNegado />;
  }

  const { dre, periodoRotulo, aliquotaConfigurada } = await obterDRE();

  return (
    <div className="flex w-full flex-col gap-4 bg-kx-fundo p-4 pb-8 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-0.5">
        <span className="text-xs capitalize text-kx-legenda">{periodoRotulo}</span>
        <span className="text-[22px] font-extrabold tracking-tight text-kx-texto">
          DRE — Demonstração de Resultado
        </span>
      </div>

      <NavFinanceiro />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <CartaoHeroi
          gradiente="azul"
          titulo="Receita bruta"
          valor={formatarReais(dre.receitaBruta)}
          descricao="Faturamento do mês"
          icone={<TrendingUp />}
        />
        <CartaoHeroi
          gradiente="verde"
          titulo="Lucro bruto"
          valor={formatarReais(dre.lucroBruto)}
          selo={`margem ${dre.margemBrutaPercentual}%`}
          descricao="Receita líquida − custo das peças"
          icone={<Coins />}
        />
        <CartaoHeroi
          gradiente="violeta"
          titulo="Resultado do período"
          valor={formatarReais(dre.resultado)}
          selo={`margem ${dre.margemLiquidaPercentual}%`}
          descricao="Depois de impostos, taxas, peças e despesas"
          icone={<Scale />}
        />
      </div>

      <PainelBI titulo="Demonstração de Resultado" legenda={periodoRotulo}>
        {!aliquotaConfigurada ? (
          <p className="mb-3 rounded-kx-botao border border-kx-painel-borda px-3 py-2 text-xs text-kx-texto-2" style={{ background: "var(--kx-vidro)" }}>
            Os impostos estão em 0% porque sua alíquota ainda não foi definida.{" "}
            <Link href="/financeiro/configuracoes" className="font-semibold text-kx-texto underline">
              Definir alíquota em Configurações
            </Link>{" "}
            deixa a DRE completa.
          </p>
        ) : null}

        <TabelaDRE dre={dre} />

        <p className="mt-3 text-[11px] text-kx-legenda">
          Base de caixa: considera o que entrou e o que foi pago no mês. CMV = peças consumidas em OS;
          despesas da loja = demais contas pagas. Reconciliado com Contas a Pagar.
        </p>
      </PainelBI>
    </div>
  );
}
