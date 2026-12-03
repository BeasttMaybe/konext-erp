"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, X } from "lucide-react";
import { toast } from "sonner";

import {
  criarCategoriaDespesa,
  definirSituacaoCategoriaDespesa,
  renomearCategoriaDespesa,
  type CategoriaDespesaListada,
} from "@/app/actions/categorias-despesa";
import {
  CATEGORIAS_DESPESA_SUGERIDAS,
  TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA,
} from "@/lib/dominio/financeiro/categoria-despesa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

/**
 * Gestão das categorias de despesa (Fase 2 do Financeiro). Espelha de propósito
 * o painel de categorias de produto — é o mesmo tipo de cadastro, e dois
 * desenhos diferentes fariam a pessoa reaprender a tela.
 *
 * Diferença: categoria de despesa é opcional, então desativar nunca é bloqueado
 * e quando a lista está vazia a tela oferece sugestões de um clique.
 */
export function GestorCategoriasDespesa({
  categorias,
  podeCriar,
  podeGerir,
}: {
  categorias: CategoriaDespesaListada[];
  podeCriar: boolean;
  podeGerir: boolean;
}) {
  const router = useRouter();
  const [nomeNovo, setNomeNovo] = useState("");
  const [idEmEdicao, setIdEmEdicao] = useState<string | null>(null);
  const [nomeEmEdicao, setNomeEmEdicao] = useState("");
  const [processando, iniciarProcessamento] = useTransition();

  const criar = (nome: string) => {
    if (!nome.trim()) return;
    iniciarProcessamento(async () => {
      const resultado = await criarCategoriaDespesa(nome);
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success(resultado.mensagem);
      setNomeNovo("");
      router.refresh();
    });
  };

  const aoRenomear = (id: string) => {
    iniciarProcessamento(async () => {
      const resultado = await renomearCategoriaDespesa(id, nomeEmEdicao);
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success(resultado.mensagem);
      setIdEmEdicao(null);
      setNomeEmEdicao("");
      router.refresh();
    });
  };

  const aoAlternarSituacao = (id: string, ativa: boolean) => {
    iniciarProcessamento(async () => {
      const resultado = await definirSituacaoCategoriaDespesa(id, ativa);
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success(resultado.mensagem);
      router.refresh();
    });
  };

  const nomesExistentes = new Set(categorias.map((c) => c.nome.trim().toLowerCase()));
  const sugestoesRestantes = CATEGORIAS_DESPESA_SUGERIDAS.filter(
    (nome) => !nomesExistentes.has(nome.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-3">
      {podeCriar ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-start gap-2">
            <Input
              value={nomeNovo}
              onChange={(evento) => setNomeNovo(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") {
                  evento.preventDefault();
                  criar(nomeNovo);
                }
              }}
              maxLength={TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA}
              placeholder="Nome da categoria (ex.: Aluguel, Energia, Peças)"
              aria-label="Nome da nova categoria de despesa"
              disabled={processando}
            />
            <Button
              type="button"
              onClick={() => criar(nomeNovo)}
              disabled={processando || nomeNovo.trim().length === 0}
              className="shrink-0 rounded-kx-botao"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Adicionar
            </Button>
          </div>
          {categorias.length === 0 && sugestoesRestantes.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              <span className="text-xs text-kx-legenda">Sugestões:</span>
              {sugestoesRestantes.map((nome) => (
                <button
                  key={nome}
                  type="button"
                  onClick={() => criar(nome)}
                  disabled={processando}
                  className="rounded-kx-pilula border border-kx-painel-borda px-2.5 py-1 text-xs text-kx-texto-2 transition-colors hover:text-kx-texto"
                  style={{ background: "var(--kx-vidro)" }}
                >
                  {nome}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {categorias.length === 0 ? (
        <p className="py-2 text-sm text-kx-legenda">
          Nenhuma categoria cadastrada ainda. {podeCriar ? "Crie a primeira acima ou direto na despesa." : ""}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-kx-painel-borda rounded-kx-botao border border-kx-painel-borda">
          {categorias.map((categoria) => {
            const editando = idEmEdicao === categoria.id;
            return (
              <li key={categoria.id} className="flex items-center gap-3 px-3 py-2.5">
                {editando ? (
                  <>
                    <Input
                      value={nomeEmEdicao}
                      onChange={(evento) => setNomeEmEdicao(evento.target.value)}
                      onKeyDown={(evento) => {
                        if (evento.key === "Enter") {
                          evento.preventDefault();
                          aoRenomear(categoria.id);
                        }
                        if (evento.key === "Escape") {
                          evento.preventDefault();
                          setIdEmEdicao(null);
                        }
                      }}
                      maxLength={TAMANHO_MAXIMO_NOME_CATEGORIA_DESPESA}
                      aria-label={`Novo nome para a categoria ${categoria.nome}`}
                      disabled={processando}
                      autoFocus
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => aoRenomear(categoria.id)}
                      disabled={processando}
                      className="shrink-0 rounded-kx-botao"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Salvar
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setIdEmEdicao(null)}
                      disabled={processando}
                      className="shrink-0 rounded-kx-botao"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">Cancelar edição</span>
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className={`truncate text-sm ${categoria.ativa ? "text-kx-texto" : "text-kx-legenda"}`}>
                        {categoria.nome}
                      </span>
                      <span className="text-xs text-kx-legenda">
                        {categoria.despesasNoTotal === 0
                          ? "Nenhuma despesa"
                          : categoria.despesasNoTotal === 1
                            ? "1 despesa"
                            : `${categoria.despesasNoTotal} despesas`}
                      </span>
                    </div>

                    {podeGerir ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setIdEmEdicao(categoria.id);
                            setNomeEmEdicao(categoria.nome);
                          }}
                          disabled={processando}
                          className="shrink-0 rounded-kx-botao"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          <span className="sr-only">Renomear {categoria.nome}</span>
                        </Button>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs text-kx-legenda">{categoria.ativa ? "Ativa" : "Inativa"}</span>
                          <Switch
                            checked={categoria.ativa}
                            onCheckedChange={(valor) => aoAlternarSituacao(categoria.id, valor)}
                            disabled={processando}
                            aria-label={`${categoria.ativa ? "Desativar" : "Reativar"} a categoria ${categoria.nome}`}
                          />
                        </div>
                      </>
                    ) : (
                      <span className="shrink-0 text-xs text-kx-legenda">{categoria.ativa ? "Ativa" : "Inativa"}</span>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs text-kx-legenda">
        Categoria não se apaga: desativar só tira do seletor de despesa nova e mantém o histórico intacto.
        Maiúsculas e acentos não criam categorias diferentes.
      </p>
    </div>
  );
}
