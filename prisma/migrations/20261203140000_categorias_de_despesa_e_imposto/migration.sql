-- Fase 2 do Financeiro: categorias de despesa cadastraveis + aliquota de
-- imposto padrao da empresa.
--
-- POR QUE: a despesa nao tinha categoria nenhuma, entao "Despesa por categoria"
-- e o futuro DRE nao tinham de onde sair. E a aliquota de imposto so existia
-- por venda — faltava um padrao da empresa (o Simples 4% da Konext) num lugar
-- so, pra alimentar o DRE e pre-preencher as vendas.
--
-- ORDEM DE PUBLICACAO: banco primeiro, codigo depois, como sempre. Tudo aqui e
-- ADITIVO e NAO quebra o build anterior:
--   * "CategoriaDespesa" e tabela nova; nenhum codigo antigo a le.
--   * "Despesa.categoriaId" nasce NULA e OPCIONAL — o build antigo ignora a
--     coluna e nenhuma linha antiga precisa de backfill. Linha com categoria
--     so nasce do build NOVO, que ainda nao esta no ar quando isto roda.
--   * "Configuracao.aliquotaImpostoPadraoPercentual" tem DEFAULT 0, entao
--     insert e leitura do build antigo seguem valendo.
--
-- O QUE E DESTRUTIVO AQUI: nada. Sem DROP, sem ALTER TYPE, sem UPDATE/DELETE.

-- ── 1. tabela de categorias de despesa ──────────────────────────────────────
-- Mesmo formato de CategoriaProduto: `nomeNormalizado` e a unicidade real, pra
-- que "Aluguel", "aluguel" e "ALUGUEL " nao coexistam e quebrem a lista.
CREATE TABLE "CategoriaDespesa" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeNormalizado" TEXT NOT NULL,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- Sem DEFAULT: e `@updatedAt`, o Prisma e quem escreve. Um DEFAULT aqui
    -- apareceria como divergencia no `migrate diff` do CI.
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CategoriaDespesa_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CategoriaDespesa_nomeNormalizado_key" ON "CategoriaDespesa"("nomeNormalizado");
CREATE INDEX "CategoriaDespesa_ativa_idx" ON "CategoriaDespesa"("ativa");

-- ── 2. despesa ganha categoria OPCIONAL ─────────────────────────────────────
-- Nullable de proposito: despesa cadastrada antes desta coluna nunca teve
-- categoria, e inventar uma aqui seria errado. Quem abrir a despesa classifica.
ALTER TABLE "Despesa" ADD COLUMN "categoriaId" TEXT;

CREATE INDEX "Despesa_categoriaId_idx" ON "Despesa"("categoriaId");

-- ON DELETE SET NULL: apagar uma categoria nao apaga despesa — so a desmarca.
ALTER TABLE "Despesa" ADD CONSTRAINT "Despesa_categoriaId_fkey"
    FOREIGN KEY ("categoriaId") REFERENCES "CategoriaDespesa"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

-- ── 3. aliquota de imposto padrao da empresa ────────────────────────────────
-- DECIMAL(7,4) com DEFAULT 0, igual as taxas de maquininha. 0 ate o dono salvar
-- a dele (4.00 no caso da Konext); nao semeio 4 aqui porque o valor e por
-- empresa (SaaS multi-tenant), nao global.
ALTER TABLE "Configuracao" ADD COLUMN "aliquotaImpostoPadraoPercentual" DECIMAL(7,4) NOT NULL DEFAULT 0;
