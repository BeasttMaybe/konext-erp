/**
 * Regras das categorias de despesa.
 *
 * Mesmo formato das [[categorias de produto]] e das marcas de peça: o dono
 * cadastra com o nome que quiser, e `nomeNormalizado` é a chave de unicidade
 * (pra "Aluguel", "aluguel" e "ALUGUEL " não coexistirem e quebrarem o
 * agrupamento do "Despesa por categoria" e do DRE).
 *
 * Diferença importante pro produto: categoria de despesa é OPCIONAL. Despesa
 * não é obrigada a ter categoria, então aqui NÃO existe a regra de "não pode
 * desativar a última" nem "não pode desativar com despesa ativa" — desativar
 * só tira a categoria do seletor de novas despesas; o histórico que já aponta
 * pra ela continua intacto (e o vínculo é `onDelete: SetNull` no banco).
 */

import { validarNomeDeCadastro, type ValidacaoDeNome } from "@/lib/dominio/texto/chave-de-nome";

/** Nome mais longo que isso não é categoria, é descrição no campo errado. */
export const TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA = 40;

/**
 * Sugestões que a tela oferece com um clique quando ainda não há categoria
 * nenhuma. Não são semeadas no banco — é só atalho de cadastro; o dono cria as
 * que quiser. São as despesas mais comuns de uma assistência técnica.
 */
export const CATEGORIAS_DESPESA_SUGERIDAS = [
  "Aluguel",
  "Energia",
  "Água",
  "Internet e telefone",
  "Peças e insumos",
  "Salários e pró-labore",
  "Impostos e taxas",
  "Marketing",
  "Manutenção e equipamentos",
  "Outras despesas",
] as const;

export function validarNomeCategoriaDespesa(nomeBruto: string): ValidacaoDeNome {
  return validarNomeDeCadastro(nomeBruto, {
    tamanhoMaximo: TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA,
    erroVazio: "Informe o nome da categoria.",
    erroLongo: `O nome da categoria deve ter no máximo ${TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA} caracteres.`,
    erroSemLetraOuNumero: "Informe um nome de categoria com letras ou números.",
  });
}
