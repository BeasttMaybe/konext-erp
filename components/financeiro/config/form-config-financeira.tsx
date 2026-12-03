"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  salvarConfiguracoesFinanceiras,
  type ConfiguracoesFinanceiras,
} from "@/app/actions/configuracoes-financeiro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Débito primeiro, depois crédito 1x…12x — a ordem que a pessoa lê na máquina. */
const CHAVES_TAXA: Array<{ chave: keyof ConfiguracoesFinanceiras; rotulo: string }> = [
  { chave: "taxaCartaoDebitoPercentual", rotulo: "Débito" },
  { chave: "taxaCartaoCredito1xPercentual", rotulo: "Crédito 1x" },
  { chave: "taxaCartaoCredito2xPercentual", rotulo: "2x" },
  { chave: "taxaCartaoCredito3xPercentual", rotulo: "3x" },
  { chave: "taxaCartaoCredito4xPercentual", rotulo: "4x" },
  { chave: "taxaCartaoCredito5xPercentual", rotulo: "5x" },
  { chave: "taxaCartaoCredito6xPercentual", rotulo: "6x" },
  { chave: "taxaCartaoCredito7xPercentual", rotulo: "7x" },
  { chave: "taxaCartaoCredito8xPercentual", rotulo: "8x" },
  { chave: "taxaCartaoCredito9xPercentual", rotulo: "9x" },
  { chave: "taxaCartaoCredito10xPercentual", rotulo: "10x" },
  { chave: "taxaCartaoCredito11xPercentual", rotulo: "11x" },
  { chave: "taxaCartaoCredito12xPercentual", rotulo: "12x" },
];

type Textos = Record<keyof ConfiguracoesFinanceiras, string>;

function paraTextos(valores: ConfiguracoesFinanceiras): Textos {
  const saida = {} as Textos;
  (Object.keys(valores) as Array<keyof ConfiguracoesFinanceiras>).forEach((chave) => {
    saida[chave] = String(valores[chave]);
  });
  return saida;
}

/**
 * Edita as taxas de maquininha e a alíquota de imposto padrão — os dois no
 * mesmo formulário porque vão para o mesmo lugar (o singleton Configuracao) e
 * têm um único botão de salvar. Visualmente ficam em duas seções: Impostos em
 * cima (o número que mais importa) e as taxas embaixo.
 *
 * Inputs numéricos (ponto decimal) de propósito: evitam vírgula a converter e
 * já restringem a porcentagens.
 */
export function FormConfigFinanceira({
  valores,
  podeEditar,
}: {
  valores: ConfiguracoesFinanceiras;
  podeEditar: boolean;
}) {
  const router = useRouter();
  const [textos, setTextos] = useState<Textos>(() => paraTextos(valores));
  const [salvando, iniciarSalvamento] = useTransition();

  const atualizar = (chave: keyof ConfiguracoesFinanceiras, valor: string) =>
    setTextos((anterior) => ({ ...anterior, [chave]: valor }));

  const aoSalvar = () => {
    const numericos = {} as ConfiguracoesFinanceiras;
    (Object.keys(textos) as Array<keyof ConfiguracoesFinanceiras>).forEach((chave) => {
      const bruto = textos[chave].trim();
      numericos[chave] = bruto === "" ? 0 : Number(bruto);
    });

    iniciarSalvamento(async () => {
      const resultado = await salvarConfiguracoesFinanceiras(numericos);
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success(resultado.mensagem);
      router.refresh();
    });
  };

  const campoPercentual = (chave: keyof ConfiguracoesFinanceiras) => (
    <div className="relative">
      <Input
        id={`campo-${chave}`}
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step={0.01}
        value={textos[chave]}
        onChange={(evento) => atualizar(chave, evento.target.value)}
        disabled={!podeEditar || salvando}
        className="pr-7 text-right tabular-nums"
        aria-label={`Porcentagem (${chave})`}
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-kx-legenda">
        %
      </span>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* ── Impostos ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-kx-texto">Impostos</h3>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="campo-aliquotaImpostoPadraoPercentual" className="text-xs text-kx-texto-2">
              Alíquota padrão da empresa
            </Label>
            <div className="w-40">{campoPercentual("aliquotaImpostoPadraoPercentual")}</div>
          </div>
          <p className="max-w-md flex-1 text-xs text-kx-legenda">
            A sua alíquota do Simples Nacional (ex.: 4). Alimenta o DRE e pode pré-preencher as vendas.
          </p>
        </div>
      </div>

      {/* ── Taxas de maquininha ──────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-kx-texto">Taxas de maquininha</h3>
        <p className="text-xs text-kx-legenda">
          Quanto a operadora desconta em cada forma. É o que permite calcular quanto cai líquido por venda no
          cartão.
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
          {CHAVES_TAXA.map(({ chave, rotulo }) => (
            <div key={chave} className="flex flex-col gap-1">
              <Label htmlFor={`campo-${chave}`} className="text-xs text-kx-texto-2">
                {rotulo}
              </Label>
              {campoPercentual(chave)}
            </div>
          ))}
        </div>
      </div>

      {podeEditar ? (
        <div className="flex justify-end">
          <Button type="button" onClick={aoSalvar} disabled={salvando} className="rounded-kx-botao">
            {salvando ? "Salvando…" : "Salvar configurações"}
          </Button>
        </div>
      ) : (
        <p className="text-xs text-kx-legenda">
          Você pode ver estes valores, mas só quem tem permissão de configurações do sistema pode alterá-los.
        </p>
      )}
    </div>
  );
}
