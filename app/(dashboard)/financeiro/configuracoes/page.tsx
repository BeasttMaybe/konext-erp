import { Prisma } from "@prisma/client";
import { NavFinanceiro } from "@/components/financeiro/nav-financeiro";
import { PainelBI } from "@/components/financeiro/bi/painel-bi";
import { GestorCategoriasDespesa } from "@/components/financeiro/config/gestor-categorias-despesa";
import { FormConfigFinanceira } from "@/components/financeiro/config/form-config-financeira";
import {
  listarCategoriasDespesa,
  type CategoriaDespesaListada,
} from "@/app/actions/categorias-despesa";
import {
  obterConfiguracoesFinanceiras,
  type ConfiguracoesFinanceiras,
} from "@/app/actions/configuracoes-financeiro";
import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { temPermissao } from "@/lib/auth/permissoes";
import { AcessoNegado } from "@/components/ui/acesso-negado";

/**
 * Configurações do Financeiro (Fase 2). Painel central com subpainéis:
 * categorias de despesa (cadastro do dono), e taxas de maquininha + alíquota
 * de imposto padrão. Tudo o que alimenta "Despesa por categoria", o cálculo do
 * líquido no cartão e o futuro DRE mora aqui.
 */
export default async function FinanceiroConfiguracoesPage() {
  const contexto = await exigirContextoTenant();

  if (!temPermissao(contexto, "financeiro.ver")) {
    return <AcessoNegado />;
  }

  const podeGerir = temPermissao(contexto, "configuracoes.sistema");
  const podeCriarCategoria = temPermissao(contexto, "financeiro.lancar");

  // A migração desta fase pode ainda não ter sido aplicada no banco quando o
  // código sobe (migração é passo manual, separado do deploy). Enquanto a
  // tabela/coluna não existe, a tela mostra um aviso em vez de quebrar — e
  // liga sozinha assim que a migração roda. Só P2021 (tabela não existe) e
  // P2022 (coluna não existe) caem aqui; qualquer outro erro sobe normal.
  let categorias: CategoriaDespesaListada[] = [];
  let configFinanceira: ConfiguracoesFinanceiras | null = null;
  let bancoDesatualizado = false;
  try {
    [categorias, configFinanceira] = await Promise.all([
      listarCategoriasDespesa(),
      obterConfiguracoesFinanceiras(),
    ]);
  } catch (erro) {
    if (
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      (erro.code === "P2021" || erro.code === "P2022")
    ) {
      bancoDesatualizado = true;
    } else {
      throw erro;
    }
  }

  return (
    <div className="flex w-full flex-col gap-4 bg-kx-fundo p-4 pb-8 sm:p-5 lg:p-6">
      <div className="flex flex-col gap-0.5">
        <span className="text-xs text-kx-legenda">Ajustes do módulo</span>
        <span className="text-[22px] font-extrabold tracking-tight text-kx-texto">Configurações do Financeiro</span>
      </div>

      <NavFinanceiro />

      {bancoDesatualizado || configFinanceira === null ? (
        <PainelBI titulo="Configurações" legenda="quase lá">
          <p className="text-sm text-kx-texto-2">
            Esta área está sendo preparada — a atualização do banco de dados ainda não foi aplicada.
          </p>
          <p className="mt-1 text-xs text-kx-legenda">
            Assim que a atualização rodar, as categorias de despesa, as taxas de maquininha e a alíquota de
            imposto aparecem aqui automaticamente. O resto do Financeiro segue funcionando normalmente.
          </p>
        </PainelBI>
      ) : (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          <PainelBI titulo="Categorias de despesa" legenda="pra classificar o que sai">
            <GestorCategoriasDespesa
              categorias={categorias}
              podeCriar={podeCriarCategoria}
              podeGerir={podeGerir}
            />
          </PainelBI>

          <PainelBI titulo="Taxas e impostos" legenda="cartão e Simples">
            <FormConfigFinanceira valores={configFinanceira} podeEditar={podeGerir} />
          </PainelBI>
        </div>
      )}
    </div>
  );
}
