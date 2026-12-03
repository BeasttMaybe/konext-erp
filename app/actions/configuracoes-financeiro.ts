"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { exigirContextoTenant } from "@/lib/tenant/exigir-contexto-tenant";
import { exigirPermissao } from "@/lib/auth/permissoes";
import { paraMensagemSegura } from "@/lib/erros";
import { contextoAuditoriaDoUsuario, registrarLogAuditoria } from "@/lib/auditoria";
import { ACOES_AUDITORIA, ENTIDADES_AUDITORIA } from "@/lib/auditoria-constantes";

/**
 * Configurações financeiras da empresa (Fase 2): taxas de maquininha e a
 * alíquota de imposto padrão. É um recorte focado do `Configuracao` singleton —
 * de propósito separado de `configuracoes.ts`, que valida e salva o objeto
 * inteiro. Aqui lemos e gravamos SÓ esses campos, pra tela do Financeiro não
 * precisar carregar nem reenviar todo o resto do cadastro.
 *
 * As taxas e a alíquota são porcentagens, não dinheiro — então usam
 * `z.coerce.number()` (como o resto das taxas no sistema), não o parser
 * monetário. A tela usa inputs numéricos (ponto decimal), então não há vírgula
 * a converter.
 */

export type ConfiguracoesFinanceiras = {
  taxaCartaoDebitoPercentual: number;
  taxaCartaoCredito1xPercentual: number;
  taxaCartaoCredito2xPercentual: number;
  taxaCartaoCredito3xPercentual: number;
  taxaCartaoCredito4xPercentual: number;
  taxaCartaoCredito5xPercentual: number;
  taxaCartaoCredito6xPercentual: number;
  taxaCartaoCredito7xPercentual: number;
  taxaCartaoCredito8xPercentual: number;
  taxaCartaoCredito9xPercentual: number;
  taxaCartaoCredito10xPercentual: number;
  taxaCartaoCredito11xPercentual: number;
  taxaCartaoCredito12xPercentual: number;
  aliquotaImpostoPadraoPercentual: number;
};

export type ResultadoConfigFinanceira =
  | { sucesso: true; mensagem: string }
  | { sucesso: false; mensagem: string };

const CONFIG_FINANCEIRA_PADRAO: ConfiguracoesFinanceiras = {
  taxaCartaoDebitoPercentual: 0,
  taxaCartaoCredito1xPercentual: 0,
  taxaCartaoCredito2xPercentual: 0,
  taxaCartaoCredito3xPercentual: 0,
  taxaCartaoCredito4xPercentual: 0,
  taxaCartaoCredito5xPercentual: 0,
  taxaCartaoCredito6xPercentual: 0,
  taxaCartaoCredito7xPercentual: 0,
  taxaCartaoCredito8xPercentual: 0,
  taxaCartaoCredito9xPercentual: 0,
  taxaCartaoCredito10xPercentual: 0,
  taxaCartaoCredito11xPercentual: 0,
  taxaCartaoCredito12xPercentual: 0,
  aliquotaImpostoPadraoPercentual: 0,
};

const percentual = (rotulo: string) =>
  z.coerce
    .number({ invalid_type_error: `Informe ${rotulo} como número (ex.: 2.5).` })
    .min(0, `${rotulo} não pode ser negativa.`)
    .max(100, `${rotulo} deve estar entre 0 e 100.`);

const esquemaConfigFinanceira = z.object({
  taxaCartaoDebitoPercentual: percentual("a taxa do débito"),
  taxaCartaoCredito1xPercentual: percentual("a taxa do crédito 1x"),
  taxaCartaoCredito2xPercentual: percentual("a taxa do crédito 2x"),
  taxaCartaoCredito3xPercentual: percentual("a taxa do crédito 3x"),
  taxaCartaoCredito4xPercentual: percentual("a taxa do crédito 4x"),
  taxaCartaoCredito5xPercentual: percentual("a taxa do crédito 5x"),
  taxaCartaoCredito6xPercentual: percentual("a taxa do crédito 6x"),
  taxaCartaoCredito7xPercentual: percentual("a taxa do crédito 7x"),
  taxaCartaoCredito8xPercentual: percentual("a taxa do crédito 8x"),
  taxaCartaoCredito9xPercentual: percentual("a taxa do crédito 9x"),
  taxaCartaoCredito10xPercentual: percentual("a taxa do crédito 10x"),
  taxaCartaoCredito11xPercentual: percentual("a taxa do crédito 11x"),
  taxaCartaoCredito12xPercentual: percentual("a taxa do crédito 12x"),
  aliquotaImpostoPadraoPercentual: percentual("a alíquota de imposto"),
});

export async function obterConfiguracoesFinanceiras(): Promise<ConfiguracoesFinanceiras> {
  const contexto = await exigirContextoTenant();
  exigirPermissao(contexto, "financeiro.ver");

  const config = await contexto.prisma.configuracao.findFirst({
    select: {
      taxaCartaoDebitoPercentual: true,
      taxaCartaoCredito1xPercentual: true,
      taxaCartaoCredito2xPercentual: true,
      taxaCartaoCredito3xPercentual: true,
      taxaCartaoCredito4xPercentual: true,
      taxaCartaoCredito5xPercentual: true,
      taxaCartaoCredito6xPercentual: true,
      taxaCartaoCredito7xPercentual: true,
      taxaCartaoCredito8xPercentual: true,
      taxaCartaoCredito9xPercentual: true,
      taxaCartaoCredito10xPercentual: true,
      taxaCartaoCredito11xPercentual: true,
      taxaCartaoCredito12xPercentual: true,
      aliquotaImpostoPadraoPercentual: true,
    },
  });

  if (!config) {
    return { ...CONFIG_FINANCEIRA_PADRAO };
  }

  return {
    taxaCartaoDebitoPercentual: Number(config.taxaCartaoDebitoPercentual),
    taxaCartaoCredito1xPercentual: Number(config.taxaCartaoCredito1xPercentual),
    taxaCartaoCredito2xPercentual: Number(config.taxaCartaoCredito2xPercentual),
    taxaCartaoCredito3xPercentual: Number(config.taxaCartaoCredito3xPercentual),
    taxaCartaoCredito4xPercentual: Number(config.taxaCartaoCredito4xPercentual),
    taxaCartaoCredito5xPercentual: Number(config.taxaCartaoCredito5xPercentual),
    taxaCartaoCredito6xPercentual: Number(config.taxaCartaoCredito6xPercentual),
    taxaCartaoCredito7xPercentual: Number(config.taxaCartaoCredito7xPercentual),
    taxaCartaoCredito8xPercentual: Number(config.taxaCartaoCredito8xPercentual),
    taxaCartaoCredito9xPercentual: Number(config.taxaCartaoCredito9xPercentual),
    taxaCartaoCredito10xPercentual: Number(config.taxaCartaoCredito10xPercentual),
    taxaCartaoCredito11xPercentual: Number(config.taxaCartaoCredito11xPercentual),
    taxaCartaoCredito12xPercentual: Number(config.taxaCartaoCredito12xPercentual),
    aliquotaImpostoPadraoPercentual: Number(config.aliquotaImpostoPadraoPercentual),
  };
}

export async function salvarConfiguracoesFinanceiras(
  entrada: ConfiguracoesFinanceiras
): Promise<ResultadoConfigFinanceira> {
  try {
    const contexto = await exigirContextoTenant();
    exigirPermissao(contexto, "configuracoes.sistema");

    const analise = esquemaConfigFinanceira.safeParse(entrada);
    if (!analise.success) {
      const primeiro = analise.error.issues[0];
      return { sucesso: false, mensagem: primeiro?.message ?? "Dados inválidos." };
    }
    const dados = analise.data;

    const existente = await contexto.prisma.configuracao.findFirst({ select: { id: true } });
    // Singleton pode não existir ainda (loja nova que nunca abriu Configurações).
    // Os demais campos têm default no schema, então criar só com estes basta.
    const salvo = existente
      ? await contexto.prisma.configuracao.update({
          where: { id: existente.id },
          data: dados,
          select: { id: true },
        })
      : await contexto.prisma.configuracao.create({ data: dados, select: { id: true } });

    await registrarLogAuditoria(
      contexto.prisma,
      contextoAuditoriaDoUsuario(
        contexto.usuarioOperacional,
        "app/actions/configuracoes-financeiro.ts:salvarConfiguracoesFinanceiras"
      ),
      {
        acao: ACOES_AUDITORIA.ATUALIZAR_CONFIGURACOES_FINANCEIRO,
        entidade: ENTIDADES_AUDITORIA.CONFIGURACAO,
        entidadeId: salvo.id,
        dadosDepois: { ...dados },
      }
    );

    revalidatePath("/financeiro/configuracoes");
    revalidatePath("/financeiro");

    return { sucesso: true, mensagem: "Configurações financeiras salvas." };
  } catch (erro) {
    console.error("Erro ao salvar configurações financeiras:", erro);
    return { sucesso: false, mensagem: paraMensagemSegura(erro) };
  }
}
