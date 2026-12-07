"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Wallet } from "lucide-react";
import { useTemPermissao } from "@/contextos/contexto-permissoes";
import { formatarMoeda } from "@/components/ui/pagina";
import {
  obterResumoCaixaAbertoAtual,
  verificarStatusCaixa,
  type ResumoCaixaAbertoAtual,
} from "@/app/actions/caixa-pdv";

type Estado =
  | { tela: "carregando" }
  | { tela: "fechado" }
  | { tela: "aberto"; resumo: ResumoCaixaAbertoAtual };

const CARTAO =
  "min-w-0 rounded-kx-cartao border border-kx-painel-borda bg-kx-painel p-[18px] shadow-[0_1px_2px_rgba(16,32,60,0.05)]";
const ROTULO = "text-[11px] font-bold uppercase tracking-[0.08em] text-kx-legenda";

function horaDe(dataIso: string): string {
  const data = new Date(dataIso);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/**
 * Card "Caixa" da home (dez/2026): status do caixa do dia + saldo, com a mesma
 * moldura dos outros painéis (fica abaixo da Composição de vendas). Reusa as
 * actions de escopo do tenant (verificarStatusCaixa / obterResumoCaixaAbertoAtual,
 * ver status-caixa.tsx). Some inteiro pra quem não tem `pdv.vender` — nunca
 * aparece desabilitado.
 */
export function CaixaHome() {
  const podeVerCaixa = useTemPermissao("pdv.vender");
  const [estado, setEstado] = useState<Estado>({ tela: "carregando" });

  useEffect(() => {
    if (!podeVerCaixa) return;
    let vivo = true;
    verificarStatusCaixa()
      .then((aberto) => {
        if (!aberto) {
          if (vivo) setEstado({ tela: "fechado" });
          return;
        }
        obterResumoCaixaAbertoAtual()
          .then((resumo) => vivo && setEstado({ tela: "aberto", resumo }))
          .catch(() => vivo && setEstado({ tela: "fechado" }));
      })
      .catch(() => vivo && setEstado({ tela: "fechado" }));
    return () => {
      vivo = false;
    };
  }, [podeVerCaixa]);

  if (!podeVerCaixa) return null;

  const aberto = estado.tela === "aberto";

  return (
    <div className={CARTAO}>
      <div className="flex items-center justify-between">
        <span className={ROTULO}>Caixa</span>
        {estado.tela === "carregando" ? (
          <span className="h-5 w-16 animate-pulse rounded-kx-pilula bg-kx-superficie" />
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 rounded-kx-pilula px-2.5 py-1 text-[11px] font-semibold ${
              aberto ? "bg-kx-sucesso/15 text-kx-sucesso-texto" : "bg-kx-superficie text-kx-legenda"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${aberto ? "bg-kx-sucesso" : "bg-kx-legenda"}`} aria-hidden="true" />
            {aberto ? "Aberto" : "Fechado"}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-kx-botao text-kx-destaque"
          style={{ background: "color-mix(in srgb, var(--kx-primaria) 12%, var(--kx-painel))" }}
        >
          <Wallet className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {estado.tela === "carregando" ? (
            <span className="block h-7 w-28 animate-pulse rounded bg-kx-superficie" />
          ) : (
            <span className="block text-[24px] font-extrabold leading-none tabular-nums text-kx-texto">
              {estado.tela === "aberto" ? formatarMoeda(estado.resumo.valorSugeridoFechamento) : formatarMoeda(0)}
            </span>
          )}
          <span className="mt-1 block text-xs text-kx-legenda">
            {estado.tela === "aberto"
              ? `Vendas na sessão: ${formatarMoeda(estado.resumo.totalVendasSessao)}`
              : estado.tela === "fechado"
                ? "Nenhuma sessão aberta"
                : "Carregando…"}
          </span>
        </div>
      </div>

      {estado.tela === "aberto" ? (
        <div className="mt-3 flex items-center justify-between border-t border-kx-painel-borda pt-3 text-xs text-kx-legenda">
          <span>Aberto desde {horaDe(estado.resumo.dataAbertura)}</span>
          <span className="tabular-nums">Abertura: {formatarMoeda(estado.resumo.valorAbertura)}</span>
        </div>
      ) : null}

      <Link
        href="/pdv"
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-kx-botao border border-kx-painel-borda px-3 py-2 text-[13px] font-semibold text-kx-texto transition-colors hover:bg-kx-superficie"
      >
        {aberto ? "Ir para o PDV" : "Abrir caixa"}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
