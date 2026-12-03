import { linhasDaDRE, type DRE } from "@/lib/dominio/financeiro/dre";
import { cn } from "@/lib/utils";

const formatarReais = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

/**
 * A cascata da DRE como demonstrativo. A ordem e os sinais vêm de
 * `linhasDaDRE` (domínio testado) — a tabela só formata e colore. Deduções em
 * cinza com "−", subtotais com traço em cima, e o resultado destacado, verde
 * se lucro e vermelho se prejuízo. Desenhada no servidor.
 */
export function TabelaDRE({ dre }: { dre: DRE }) {
  const linhas = linhasDaDRE(dre);

  return (
    <div className="flex flex-col">
      {linhas.map((linha) => {
        const ehSubtotal = linha.papel === "subtotal";
        const ehResultado = linha.papel === "resultado";
        const ehDeducao = linha.papel === "deducao";
        const resultadoNegativo = ehResultado && linha.valor < 0;

        return (
          <div
            key={linha.rotulo}
            className={cn(
              "flex items-baseline justify-between gap-3 px-2 py-2",
              (ehSubtotal || ehResultado) && "mt-0.5 border-t border-kx-painel-borda",
              ehResultado && "mt-1.5 rounded-kx-botao border px-3 py-3",
            )}
            style={
              ehResultado
                ? { background: "var(--kx-vidro)" }
                : undefined
            }
          >
            <span
              className={cn(
                "min-w-0 truncate",
                ehResultado ? "text-sm font-bold text-kx-texto" : ehSubtotal ? "text-sm font-semibold text-kx-texto" : "text-sm text-kx-texto-2",
              )}
            >
              {linha.rotulo}
            </span>

            <span className="flex shrink-0 items-baseline gap-3">
              {!ehResultado && linha.percentualDaReceita !== 100 ? (
                <span className="w-10 text-right text-[11px] tabular-nums text-kx-legenda">
                  {linha.percentualDaReceita}%
                </span>
              ) : null}
              <span
                className={cn(
                  "text-right tabular-nums",
                  ehResultado
                    ? resultadoNegativo
                      ? "text-lg font-extrabold text-kx-erro-texto"
                      : "text-lg font-extrabold text-kx-sucesso-texto"
                    : ehSubtotal
                      ? "text-sm font-bold text-kx-texto"
                      : "text-sm text-kx-texto-2",
                )}
              >
                {ehDeducao ? `− ${formatarReais(linha.valor)}` : formatarReais(linha.valor)}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
