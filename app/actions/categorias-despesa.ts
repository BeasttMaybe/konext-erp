"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { exigirPermissao } from "@/lib/auth/permissoes";
import { mensagemDeErroConhecido } from "@/lib/erros";
import { ACOES_AUDITORIA, ENTIDADES_AUDITORIA } from "@/lib/auditoria-constantes";
import { contextoAuditoriaDoUsuario, registrarLogAuditoria } from "@/lib/auditoria";
import { validarNomeCategoriaDespesa } from "@/lib/dominio/financeiro/categoria-despesa";

/**
 * Cadastro de categorias de despesa (Fase 2 do Financeiro).
 *
 * Mesmo desenho de permissões das categorias de produto:
 * - **Criar** exige só `financeiro.lancar` — a mesma de lançar despesa. Sem
 *   isso, quem está lançando uma despesa de categoria nova ficaria num beco
 *   sem saída (nem todo mundo que lança tem acesso a configurações).
 * - **Renomear e ativar/desativar** exigem `configuracoes.sistema`: é
 *   vocabulário controlado, e renomear muda o rótulo de todo o histórico.
 *
 * Diferente do produto, categoria de despesa é OPCIONAL — então não há regra de
 * "última categoria" nem bloqueio por despesa vinculada: desativar só tira do
 * seletor, e o vínculo no banco é `onDelete: SetNull`.
 */

export type CategoriaDespesaListada = {
  id: string;
  nome: string;
  ativa: boolean;
  /** Quantas despesas usam a categoria — contexto na tela de gestão. */
  despesasNoTotal: number;
};

export type ResultadoAcaoCategoriaDespesa =
  | { sucesso: true; mensagem: string; categoria: { id: string; nome: string } }
  | { sucesso: false; mensagem: string };

/** Só as ativas, em ordem alfabética — alimenta o seletor da despesa. */
export async function listarCategoriasDespesaAtivas(): Promise<Array<{ id: string; nome: string }>> {
  const contexto = await exigirContextoTenant();
  exigirPermissao(contexto, "financeiro.ver");

  return contexto.prisma.categoriaDespesa.findMany({
    where: { ativa: true },
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
  });
}

/** Todas, com a contagem de uso — alimenta a tela de gestão. */
export async function listarCategoriasDespesa(): Promise<CategoriaDespesaListada[]> {
  const contexto = await exigirContextoTenant();
  exigirPermissao(contexto, "financeiro.ver");

  const categorias = await contexto.prisma.categoriaDespesa.findMany({
    select: {
      id: true,
      nome: true,
      ativa: true,
      _count: { select: { despesas: true } },
    },
    orderBy: [{ ativa: "desc" }, { nome: "asc" }],
  });

  return categorias.map((categoria) => ({
    id: categoria.id,
    nome: categoria.nome,
    ativa: categoria.ativa,
    despesasNoTotal: categoria._count.despesas,
  }));
}

export async function criarCategoriaDespesa(nomeBruto: string): Promise<ResultadoAcaoCategoriaDespesa> {
  try {
    const contexto = await exigirContextoTenant();
    exigirPermissao(contexto, "financeiro.lancar");

    const validacao = validarNomeCategoriaDespesa(nomeBruto);
    if (!validacao.valido) {
      return { sucesso: false, mensagem: validacao.erro };
    }

    const categoria = await contexto.prisma.categoriaDespesa.create({
      data: { nome: validacao.nome, nomeNormalizado: validacao.nomeNormalizado },
      select: { id: true, nome: true },
    });

    await registrarLogAuditoria(
      contexto.prisma,
      contextoAuditoriaDoUsuario(
        contexto.usuarioOperacional,
        "app/actions/categorias-despesa.ts:criarCategoriaDespesa"
      ),
      {
        acao: ACOES_AUDITORIA.CRIAR,
        entidade: ENTIDADES_AUDITORIA.CATEGORIA_DESPESA,
        entidadeId: categoria.id,
        dadosDepois: { nome: categoria.nome },
      }
    );

    revalidatePath("/financeiro/configuracoes");
    revalidatePath("/financeiro/pagar");

    return { sucesso: true, mensagem: `Categoria "${categoria.nome}" criada.`, categoria };
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      return { sucesso: false, mensagem: "Esta categoria já existe." };
    }

    const mensagemConhecida = mensagemDeErroConhecido(erro);
    if (mensagemConhecida !== null) {
      return { sucesso: false, mensagem: mensagemConhecida };
    }

    console.error("Erro ao criar categoria de despesa:", erro);
    return { sucesso: false, mensagem: "Não foi possível criar a categoria." };
  }
}

export async function renomearCategoriaDespesa(
  id: string,
  nomeBruto: string
): Promise<ResultadoAcaoCategoriaDespesa> {
  try {
    const contexto = await exigirContextoTenant();
    exigirPermissao(contexto, "configuracoes.sistema");

    const validacao = validarNomeCategoriaDespesa(nomeBruto);
    if (!validacao.valido) {
      return { sucesso: false, mensagem: validacao.erro };
    }

    const anterior = await contexto.prisma.categoriaDespesa.findUnique({
      where: { id },
      select: { nome: true },
    });

    if (!anterior) {
      return { sucesso: false, mensagem: "Categoria não encontrada." };
    }

    const categoria = await contexto.prisma.categoriaDespesa.update({
      where: { id },
      data: { nome: validacao.nome, nomeNormalizado: validacao.nomeNormalizado },
      select: { id: true, nome: true },
    });

    await registrarLogAuditoria(
      contexto.prisma,
      contextoAuditoriaDoUsuario(
        contexto.usuarioOperacional,
        "app/actions/categorias-despesa.ts:renomearCategoriaDespesa"
      ),
      {
        acao: ACOES_AUDITORIA.RENOMEAR_CATEGORIA_DESPESA,
        entidade: ENTIDADES_AUDITORIA.CATEGORIA_DESPESA,
        entidadeId: categoria.id,
        dadosAntes: { nome: anterior.nome },
        dadosDepois: { nome: categoria.nome },
      }
    );

    revalidatePath("/financeiro/configuracoes");
    revalidatePath("/financeiro/pagar");

    return {
      sucesso: true,
      mensagem: `Categoria renomeada para "${categoria.nome}".`,
      categoria,
    };
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      return { sucesso: false, mensagem: "Já existe outra categoria com este nome." };
    }

    const mensagemConhecida = mensagemDeErroConhecido(erro);
    if (mensagemConhecida !== null) {
      return { sucesso: false, mensagem: mensagemConhecida };
    }

    console.error("Erro ao renomear categoria de despesa:", erro);
    return { sucesso: false, mensagem: "Não foi possível renomear a categoria." };
  }
}

/**
 * Liga e desliga a categoria. Não existe "excluir": a categoria que já
 * classificou despesa é referência de histórico. Desativar só tira do seletor
 * de novas despesas — sem bloqueio, porque categoria de despesa é opcional.
 */
export async function definirSituacaoCategoriaDespesa(
  id: string,
  ativa: boolean
): Promise<ResultadoAcaoCategoriaDespesa> {
  try {
    const contexto = await exigirContextoTenant();
    exigirPermissao(contexto, "configuracoes.sistema");

    const categoria = await contexto.prisma.categoriaDespesa.update({
      where: { id },
      data: { ativa },
      select: { id: true, nome: true },
    });

    await registrarLogAuditoria(
      contexto.prisma,
      contextoAuditoriaDoUsuario(
        contexto.usuarioOperacional,
        "app/actions/categorias-despesa.ts:definirSituacaoCategoriaDespesa"
      ),
      {
        acao: ativa
          ? ACOES_AUDITORIA.REATIVAR_CATEGORIA_DESPESA
          : ACOES_AUDITORIA.DESATIVAR_CATEGORIA_DESPESA,
        entidade: ENTIDADES_AUDITORIA.CATEGORIA_DESPESA,
        entidadeId: categoria.id,
        dadosDepois: { nome: categoria.nome, ativa },
      }
    );

    revalidatePath("/financeiro/configuracoes");
    revalidatePath("/financeiro/pagar");

    return {
      sucesso: true,
      mensagem: ativa
        ? `Categoria "${categoria.nome}" reativada.`
        : `Categoria "${categoria.nome}" desativada.`,
      categoria,
    };
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2025") {
      return { sucesso: false, mensagem: "Categoria não encontrada." };
    }

    const mensagemConhecida = mensagemDeErroConhecido(erro);
    if (mensagemConhecida !== null) {
      return { sucesso: false, mensagem: mensagemConhecida };
    }

    console.error("Erro ao alterar situação da categoria de despesa:", erro);
    return { sucesso: false, mensagem: "Não foi possível alterar a situação da categoria." };
  }
}
