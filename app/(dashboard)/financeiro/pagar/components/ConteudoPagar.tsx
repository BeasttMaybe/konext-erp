"use client";

import { lerEntradaMonetaria, paraMoeda } from "@/lib/dinheiro";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Plus, MoreHorizontal, Pencil, Info, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ClienteBuscaCRM } from "@/app/actions/crm";
import {
  criarDespesa,
  editarDespesa,
  encerrarDespesaFixa,
  excluirDespesa,
  pagarParcela,
  pagarParcelasEmLote,
  type ParcelaDespesaComRelacao,
  type TipoDespesa,
} from "@/app/actions/financeiro-pagar";
import { SeletorClienteCRM } from "@/components/financeiro/seletor-cliente-crm";
import { BarraAcaoLote } from "@/components/financeiro/barra-acao-lote";
import { PainelConfirmarLote } from "@/components/financeiro/painel-confirmar-lote";
import { alternarSelecaoLinha, resumirSelecao, selecionarTodosFiltrados } from "@/lib/dominio/financeiro/selecao-lote";
import { casaComBusca, prepararTermoDeBusca } from "@/lib/dominio/financeiro/busca-de-conta";
import {
  CATEGORIAS_DE_DESPESA,
  categoriaDaDespesa,
  rotuloDaCategoriaDeDespesa,
  type CategoriaDeDespesa,
} from "@/lib/dominio/financeiro/categoria-de-despesa";
import { FUSO_HORARIO_PADRAO, hojeComoDataDeCalendario } from "@/lib/datas";
import { useTemPermissao } from "@/contextos/contexto-permissoes";
import { PilulaStatus } from "@/components/ui/pilula-status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// ── Tipos e constantes ───────────────────────────────────────────────────────

type StatusExibicao = "PENDENTE" | "ATRASADO" | "PAGO";

/**
 * As situações do filtro. "Pagas" é o que o dono chamou de "um contas pagas":
 * a lista do que já saiu, incluindo as peças de OS, sem precisar de uma tela
 * separada que mostraria os mesmos dados com outro nome.
 */
const SITUACOES_PAGAR: ReadonlyArray<{ valor: StatusExibicao | "TODAS"; rotulo: string }> = [
  { valor: "TODAS", rotulo: "Todas" },
  { valor: "PENDENTE", rotulo: "A vencer" },
  { valor: "ATRASADO", rotulo: "Atrasadas" },
  { valor: "PAGO", rotulo: "Pagas" },
];
type VistaPagar = "PERIODO" | "RECORRENCIAS";

/** Mesmo texto fixo gravado por os-itens.ts (adicionarItemOS) em
 * Despesa.fornecedor — não existe campo de origem no schema (Fase 3-2D,
 * Parte 1/3): esta string é a única forma de distinguir custo de peça de OS
 * de uma despesa de loja de verdade. */

interface FormDespesa {
  fornecedor: string;
  descricao: string;
  valorTotal: string;
  tipo: TipoDespesa;
  qtdParcelas: string;
  dataVencimento: string;
}

function statusExibicaoParcela(parcela: ParcelaDespesaComRelacao, referencia: Date): StatusExibicao {
  if (parcela.status === "PAGO") return "PAGO";
  if (new Date(parcela.dataVencimento) < referencia) return "ATRASADO";
  return "PENDENTE";
}

function pilulaDoStatus(status: StatusExibicao) {
  if (status === "PAGO") return <PilulaStatus variante="sucesso">Pago</PilulaStatus>;
  if (status === "ATRASADO") return <PilulaStatus variante="erro">Atrasado</PilulaStatus>;
  return <PilulaStatus variante="alerta">Pendente</PilulaStatus>;
}


function rotuloTipoDespesa(tipo: TipoDespesa) {
  if (tipo === "UNICA") return "Única";
  if (tipo === "PARCELADA") return "Parcelada";
  return "Fixa Mensal";
}

const formatarMoeda = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const FORM_INICIAL: FormDespesa = {
  fornecedor: "",
  descricao: "",
  valorTotal: "",
  tipo: "UNICA",
  qtdParcelas: "1",
  dataVencimento: format(new Date(), "yyyy-MM-dd"),
};

// ── Componente ───────────────────────────────────────────────────────────────

interface ConteudoPagarProps {
  parcelas: ParcelaDespesaComRelacao[];
}

/**
 * Contas a Pagar (Fase 3-2D, Parte 3) — referência:
 * docs/design/referencia-financeiro-pagar.html. Duas vistas por pílula:
 * "Contas do período" (a tabela de sempre, com a categoria derivada — ver
 * categoriaDaDespesa) e "Recorrências". Não existe modelo de recorrência
 * no schema (Fase 3-2D, Parte 1 já apurou isso) — a vista mostra as
 * despesas tipo FIXA_MENSAL que têm parcela no período carregado, a
 * aproximação mais honesta possível sem inventar dado novo.
 */
export function ConteudoPagar({ parcelas }: ConteudoPagarProps) {
  const router = useRouter();
  // dataVencimento é DATA DE CALENDÁRIO (meia-noite UTC) — nunca setHours(0)
  // local do navegador. Ver lib/datas.ts.
  const hoje = useMemo(() => hojeComoDataDeCalendario(FUSO_HORARIO_PADRAO), []);

  const podeLancar = useTemPermissao("financeiro.lancar");
  const podeBaixar = useTemPermissao("financeiro.baixar");
  const podeEditar = useTemPermissao("financeiro.editar");
  const podeExcluir = useTemPermissao("financeiro.excluir");

  const [vista, setVista] = useState<VistaPagar>("PERIODO");

  const [dialogNovaDespesaAberto, setDialogNovaDespesaAberto] = useState(false);
  const [salvandoDespesa, setSalvandoDespesa] = useState(false);
  const [clienteSelecionado, setClienteSelecionado] = useState<ClienteBuscaCRM | null>(null);
  const [formDespesa, setFormDespesa] = useState<FormDespesa>(FORM_INICIAL);

  const [sheetAberto, setSheetAberto] = useState(false);
  const [despesaSelecionadaId, setDespesaSelecionadaId] = useState<string | null>(null);
  const [encerrandoDespesa, setEncerrandoDespesa] = useState(false);
  const [busca, setBusca] = useState("");
  const [situacaoAtiva, setSituacaoAtiva] = useState<StatusExibicao | "TODAS">("TODAS");
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaDeDespesa | "TODAS">("TODAS");

  const [dialogPagarAberto, setDialogPagarAberto] = useState(false);
  const [dialogEditarAberto, setDialogEditarAberto] = useState(false);
  const [dialogExcluirAberto, setDialogExcluirAberto] = useState(false);
  const [formEditar, setFormEditar] = useState({ fornecedor: "", descricao: "", valorTotal: "", dataVencimento: "" });
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [parcelaSelecionada, setParcelaSelecionada] = useState<ParcelaDespesaComRelacao | null>(null);
  const [valorPagamento, setValorPagamento] = useState("");
  const [pagandoParcela, setPagandoParcela] = useState(false);

  // Seleção em lote (Fase 3-2D, Parte 5) — só na vista "Contas do período".
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [painelLoteAberto, setPainelLoteAberto] = useState(false);
  const [processandoLote, setProcessandoLote] = useState(false);

  const despesaSelecionada = useMemo(() => {
    if (!despesaSelecionadaId) return null;
    return parcelas.find((p) => p.despesaId === despesaSelecionadaId)?.despesa ?? null;
  }, [despesaSelecionadaId, parcelas]);

  const parcelasDaDespesa = useMemo(() => {
    if (!despesaSelecionadaId) return [];
    return parcelas.filter((p) => p.despesaId === despesaSelecionadaId).sort((a, b) => a.numeroParcela - b.numeroParcela);
  }, [despesaSelecionadaId, parcelas]);

  const progressoDespesa = useMemo(() => {
    if (!parcelasDaDespesa.length) return { percentual: 0, pagas: 0, pendentes: 0, total: 0 };
    const pagas = parcelasDaDespesa.filter((p) => p.status === "PAGO").length;
    const total = parcelasDaDespesa.reduce((acc, p) => acc + p.valor, 0);
    return {
      percentual: Math.round((pagas / parcelasDaDespesa.length) * 100),
      pagas,
      pendentes: parcelasDaDespesa.length - pagas,
      total,
    };
  }, [parcelasDaDespesa]);

  /**
   * O que a tela mostra, depois de busca, situação e categoria.
   *
   * O filtro é no cliente, em cima do que o período já trouxe, de propósito:
   * o período é a janela que limita o volume, e dentro dela filtrar sem ida
   * ao servidor é instantâneo — digitar "vivo" vai estreitando a lista letra
   * por letra. Se um dia o período de um ano ficar grande demais pra isso, o
   * lugar de mudar é a action, não esta tela.
   */
  const parcelasVisiveis = useMemo(() => {
    const palavras = prepararTermoDeBusca(busca);
    const referencia = hoje;

    return parcelas.filter((parcela) => {
      if (situacaoAtiva !== "TODAS" && statusExibicaoParcela(parcela, referencia) !== situacaoAtiva) {
        return false;
      }

      if (
        categoriaAtiva !== "TODAS" &&
        categoriaDaDespesa(parcela.despesa.fornecedor) !== categoriaAtiva
      ) {
        return false;
      }

      return casaComBusca(palavras, [
        parcela.despesa.fornecedor,
        parcela.despesa.descricao,
        parcela.despesa.cliente?.nomeRazaoSocial,
      ]);
    });
  }, [parcelas, busca, situacaoAtiva, categoriaAtiva, hoje]);

  const totalDoPeriodo = useMemo(
    () => parcelasVisiveis.reduce((acc, p) => acc + p.valor, 0),
    [parcelasVisiveis]
  );

  // Selecionar segue o que está VISÍVEL: "selecionar todas" com um filtro
  // aplicado não pode marcar linha que a pessoa não está vendo.
  const itensSelecionaveisPeriodo = useMemo(
    () => parcelasVisiveis.map((p) => ({ id: p.id, jaLiquidado: p.status === "PAGO" })),
    [parcelasVisiveis]
  );

  const resumoLote = useMemo(
    () => resumirSelecao(selecionados, parcelasVisiveis.map((p) => ({ id: p.id, valor: p.valor }))),
    [selecionados, parcelasVisiveis]
  );

  const todosFiltradosSelecionados =
    itensSelecionaveisPeriodo.some((i) => !i.jaLiquidado) &&
    itensSelecionaveisPeriodo.filter((i) => !i.jaLiquidado).every((i) => selecionados.has(i.id));

  const recorrencias = useMemo(() => {
    const porDespesa = new Map<string, ParcelaDespesaComRelacao[]>();
    for (const parcela of parcelas) {
      if (parcela.despesa.tipo !== "FIXA_MENSAL") continue;
      const lista = porDespesa.get(parcela.despesaId) ?? [];
      lista.push(parcela);
      porDespesa.set(parcela.despesaId, lista);
    }
    return Array.from(porDespesa.entries()).map(([despesaId, lista]) => {
      const ordenadas = [...lista].sort((a, b) => new Date(a.dataVencimento).getTime() - new Date(b.dataVencimento).getTime());
      const proxima = ordenadas.find((p) => p.status !== "PAGO") ?? ordenadas[ordenadas.length - 1]!;
      return { despesaId, despesa: lista[0]!.despesa, proxima };
    });
  }, [parcelas]);

  // ── Handlers: Seleção em lote ────────────────────────────────────────────

  function alternarLinhaSelecionada(parcela: ParcelaDespesaComRelacao) {
    setSelecionados((atual) => alternarSelecaoLinha(atual, { id: parcela.id, jaLiquidado: parcela.status === "PAGO" }));
  }

  function alternarTodosFiltrados() {
    setSelecionados((atual) => selecionarTodosFiltrados(atual, itensSelecionaveisPeriodo));
  }

  async function confirmarPagamentoLote() {
    try {
      setProcessandoLote(true);
      const resultado = await pagarParcelasEmLote(Array.from(selecionados));
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success(`${resultado.quantidade} ${resultado.quantidade === 1 ? "parcela paga" : "parcelas pagas"} com sucesso.`);
      setSelecionados(new Set());
      setPainelLoteAberto(false);
      router.refresh();
    } catch {
      toast.error("Não foi possível pagar as parcelas selecionadas.");
    } finally {
      setProcessandoLote(false);
    }
  }

  // ── Handlers: Nova Despesa ───────────────────────────────────────────────

  function abrirNovaDespesa() {
    setFormDespesa(FORM_INICIAL);
    setClienteSelecionado(null);
    setDialogNovaDespesaAberto(true);
  }

  async function salvarDespesa() {
    const valorTotalNumero = paraMoeda(lerEntradaMonetaria(formDespesa.valorTotal) ?? NaN);
    const qtdParcelasNumero = Math.max(1, Math.trunc(Number(formDespesa.qtdParcelas || "1")));

    if (!clienteSelecionado) {
      toast.error("Selecione a pessoa no CRM para registrar a despesa.");
      return;
    }
    if (!formDespesa.descricao.trim()) {
      toast.error("Preencha a descrição da despesa.");
      return;
    }
    if (!Number.isFinite(valorTotalNumero) || valorTotalNumero <= 0) {
      toast.error("Informe um valor total válido.");
      return;
    }

    try {
      setSalvandoDespesa(true);
      const resultado = await criarDespesa({
        fornecedor: clienteSelecionado.nomeRazaoSocial,
        clienteId: clienteSelecionado.id,
        descricao: formDespesa.descricao,
        valorTotal: valorTotalNumero,
        tipo: formDespesa.tipo,
        qtdParcelas: qtdParcelasNumero,
        // Vai como TEXTO: quem converte é o servidor, com `dataDeCalendario`.
        // Montar a data aqui ancorava no fuso do navegador e gravava 15:00 UTC,
        // o que tirava o último dia do intervalo de todo filtro de período.
        dataVencimento: formDespesa.dataVencimento,
      });
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success("Despesa registrada com sucesso.");
      setDialogNovaDespesaAberto(false);
      router.refresh();
    } catch {
      toast.error("Não foi possível registrar a despesa.");
    } finally {
      setSalvandoDespesa(false);
    }
  }

  // ── Handlers: Pagamento de Parcela ───────────────────────────────────────

  function abrirDialogPagamento(parcela: ParcelaDespesaComRelacao) {
    setParcelaSelecionada(parcela);
    setValorPagamento(parcela.valor.toFixed(2));
    setDialogPagarAberto(true);
  }

  async function confirmarPagamento() {
    if (!parcelaSelecionada) return;

    const valorPagoNumero = paraMoeda(lerEntradaMonetaria(valorPagamento) ?? NaN);
    if (!Number.isFinite(valorPagoNumero) || valorPagoNumero <= 0) {
      toast.error("Informe um valor de pagamento válido.");
      return;
    }

    try {
      setPagandoParcela(true);
      const resultado = await pagarParcela(parcelaSelecionada.id, valorPagoNumero);
      if (!resultado.sucesso) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success("Parcela registrada como paga.");
      setDialogPagarAberto(false);
      setParcelaSelecionada(null);
      router.refresh();
    } catch {
      toast.error("Não foi possível registrar o pagamento.");
    } finally {
      setPagandoParcela(false);
    }
  }

  function abrirGerenciamento(despesaId: string) {
    setDespesaSelecionadaId(despesaId);
    setSheetAberto(true);
  }

  // ── Handlers: editar e excluir despesa ───────────────────────────────────

  /**
   * Valor e vencimento só podem mudar enquanto nenhuma parcela estiver paga —
   * a action recusa de qualquer forma, e desabilitar aqui evita o usuário
   * digitar um número que vai ser rejeitado no envio.
   */
  const despesaTemParcelaPaga = parcelasDaDespesa.some((parcela) => parcela.status === "PAGO");

  /**
   * Recebe o id em vez de depender do painel lateral estar aberto: o menu da
   * linha abre a edição direto, sem passar por ele. Lê de `parcelas` e não dos
   * memos derivados de `despesaSelecionadaId`, porque `setState` é assíncrono —
   * o memo só estaria atualizado no render seguinte, e o formulário abriria
   * preenchido com a despesa anterior.
   */
  function abrirEdicaoDespesa(despesaId: string) {
    const daDespesa = parcelas
      .filter((p) => p.despesaId === despesaId)
      .sort((a, b) => a.numeroParcela - b.numeroParcela);
    const despesa = daDespesa[0]?.despesa;
    if (!despesa) return;

    setDespesaSelecionadaId(despesaId);
    setFormEditar({
      fornecedor: despesa.fornecedor,
      descricao: despesa.descricao,
      valorTotal: String(despesa.valorTotal ?? ""),
      dataVencimento: daDespesa[0] ? format(new Date(daDespesa[0].dataVencimento), "yyyy-MM-dd") : "",
    });
    setDialogEditarAberto(true);
  }

  function abrirExclusaoDespesa(despesaId: string) {
    setDespesaSelecionadaId(despesaId);
    setDialogExcluirAberto(true);
  }

  async function confirmarEdicaoDespesa() {
    if (!despesaSelecionadaId) return;

    setSalvandoEdicao(true);
    try {
      const valorNumero = Number(formEditar.valorTotal);
      const resultado = await editarDespesa(despesaSelecionadaId, {
        fornecedor: formEditar.fornecedor,
        descricao: formEditar.descricao,
        // Só manda valor e vencimento quando podem mudar: enviar o mesmo valor
        // numa despesa já paga faria a action recusar sem motivo real.
        ...(despesaTemParcelaPaga
          ? {}
          : {
              ...(Number.isFinite(valorNumero) && valorNumero > 0 ? { valorTotal: valorNumero } : {}),
              ...(formEditar.dataVencimento
                ? { dataVencimento: formEditar.dataVencimento }
                : {}),
            }),
      });

      if (!resultado.sucesso) {
        toast.error(resultado.mensagem ?? "Não foi possível salvar a despesa.");
        return;
      }

      toast.success("Despesa atualizada.");
      setDialogEditarAberto(false);
      router.refresh();
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function confirmarExclusaoDespesa() {
    if (!despesaSelecionadaId) return;

    setExcluindo(true);
    try {
      const resultado = await excluirDespesa(despesaSelecionadaId);

      if (!resultado.sucesso) {
        toast.error(resultado.mensagem ?? "Não foi possível excluir a despesa.");
        return;
      }

      toast.success("Despesa excluída.");
      setDialogExcluirAberto(false);
      setSheetAberto(false);
      setDespesaSelecionadaId(null);
      router.refresh();
    } finally {
      setExcluindo(false);
    }
  }

  async function alternarEncerramento(encerrar: boolean) {
    if (!despesaSelecionadaId) return;

    setEncerrandoDespesa(true);
    try {
      const resultado = await encerrarDespesaFixa(despesaSelecionadaId, encerrar);

      if (!resultado.sucesso) {
        toast.error(resultado.mensagem ?? "Não foi possível encerrar a despesa.");
        return;
      }

      toast.success(
        encerrar
          ? "Despesa encerrada. O histórico do que já venceu continua aqui."
          : "Despesa reativada. Os próximos meses voltam a ser gerados."
      );
      router.refresh();
    } finally {
      setEncerrandoDespesa(false);
    }
  }

  // ── Renderização ─────────────────────────────────────────────────────────

  return (
    <>
      <div className="flex flex-col gap-3 rounded-kx-painel border border-kx-painel-borda bg-kx-painel p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVista("PERIODO")}
            aria-pressed={vista === "PERIODO"}
            className={`h-9 shrink-0 rounded-kx-pilula px-4 text-sm font-bold transition-colors ${
              vista === "PERIODO" ? "shadow-kx-cartao" : "border border-kx-painel-borda text-kx-texto-2 hover:text-kx-texto"
            }`}
            style={vista === "PERIODO" ? { background: "var(--kx-grad-azul)", color: "rgba(255,255,255,0.96)" } : { background: "var(--kx-vidro)" }}
          >
            Contas do período
          </button>
          <button
            type="button"
            onClick={() => setVista("RECORRENCIAS")}
            aria-pressed={vista === "RECORRENCIAS"}
            className={`h-9 shrink-0 rounded-kx-pilula px-4 text-sm font-bold transition-colors ${
              vista === "RECORRENCIAS" ? "shadow-kx-cartao" : "border border-kx-painel-borda text-kx-texto-2 hover:text-kx-texto"
            }`}
            style={vista === "RECORRENCIAS" ? { background: "var(--kx-grad-azul)", color: "rgba(255,255,255,0.96)" } : { background: "var(--kx-vidro)" }}
          >
            Recorrências
          </button>
          {podeLancar && (
            <Button onClick={abrirNovaDespesa} size="sm" className="ml-auto h-9 rounded-kx-botao">
              <Plus className="mr-1.5 h-4 w-4" />
              Nova Despesa
            </Button>
          )}
        </div>

        {vista === "PERIODO" ? (
          <>
            {/* Busca, situação e categoria.
                A categoria é o filtro que o dono pediu: cada OS que consome
                peça gera uma despesa, então numa loja com dezenas de OS por
                mês elas são a maioria das linhas e o boleto da internet fica
                enterrado. As duas coisas precisam estar no mesmo total, mas
                quase nunca precisam ser olhadas juntas. */}
            <div className="flex flex-col gap-2 border-b border-kx-painel-borda pb-3 lg:flex-row lg:items-center">
              <div className="relative flex-1 lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-kx-legenda"
                  aria-hidden
                />
                <Input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar fornecedor ou descrição"
                  className="h-9 pl-9"
                  aria-label="Buscar conta por fornecedor ou descrição"
                />
              </div>

              <Select
                value={categoriaAtiva}
                onValueChange={(valor) => setCategoriaAtiva(valor as CategoriaDeDespesa | "TODAS")}
              >
                <SelectTrigger className="h-9 lg:w-56" aria-label="Filtrar por categoria">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS_DE_DESPESA.map((categoria) => (
                    <SelectItem key={categoria.valor} value={categoria.valor}>
                      {categoria.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex flex-wrap items-center gap-1.5">
                {SITUACOES_PAGAR.map((situacao) => {
                  const ativa = situacaoAtiva === situacao.valor;
                  return (
                    <button
                      key={situacao.valor}
                      type="button"
                      onClick={() => setSituacaoAtiva(situacao.valor)}
                      aria-pressed={ativa}
                      className={`h-9 shrink-0 rounded-kx-pilula px-3 text-sm font-semibold transition-colors ${
                        ativa ? "shadow-kx-cartao" : "border border-kx-painel-borda text-kx-texto-2 hover:text-kx-texto"
                      }`}
                      style={
                        ativa
                          ? { background: "var(--kx-grad-azul)", color: "rgba(255,255,255,0.96)" }
                          : { background: "var(--kx-vidro)" }
                      }
                    >
                      {situacao.rotulo}
                    </button>
                  );
                })}
              </div>
            </div>

            {(busca.trim() !== "" || categoriaAtiva !== "TODAS" || situacaoAtiva !== "TODAS") && (
              <p className="text-xs text-kx-legenda">
                Mostrando {parcelasVisiveis.length} de {parcelas.length} contas do período ·{" "}
                {formatarMoeda(totalDoPeriodo)}
              </p>
            )}

            <div className="sticky top-0 z-kx-sticky flex flex-col gap-2 bg-kx-painel pt-1 pb-2">
              {podeBaixar && selecionados.size > 0 && (
                <BarraAcaoLote
                  quantidade={resumoLote.quantidade}
                  total={resumoLote.total}
                  rotuloAcaoPrincipal="Pagar"
                  onAcaoPrincipal={() => setPainelLoteAberto(true)}
                  onLimparSelecao={() => setSelecionados(new Set())}
                />
              )}

              <div
                className={`hidden gap-3 px-3 text-[11px] font-bold uppercase tracking-wide text-kx-legenda sm:grid ${
                  podeBaixar ? "grid-cols-[24px_minmax(0,1.4fr)_120px_90px_110px_110px_120px_40px]" : "grid-cols-[minmax(0,1.4fr)_120px_90px_110px_110px_120px_40px]"
                }`}
              >
                {podeBaixar && (
                  <Checkbox
                    checked={todosFiltradosSelecionados}
                    onCheckedChange={alternarTodosFiltrados}
                    aria-label={`Selecionar todas as ${itensSelecionaveisPeriodo.filter((i) => !i.jaLiquidado).length} parcelas do período`}
                  />
                )}
                <span>Fornecedor / descrição</span>
                <span>Categoria</span>
                <span>Parcela</span>
                <span>Vencimento</span>
                <span className="text-right">Valor</span>
                <span className="text-right">Situação</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {parcelasVisiveis.length === 0 && (
                <p className="py-10 text-center text-sm text-kx-legenda">
                  {parcelas.length === 0
                    ? "Nenhuma parcela no período selecionado."
                    : "Nenhuma parcela com esses filtros. Limpe a busca ou troque a categoria."}
                </p>
              )}
              {parcelasVisiveis.map((parcela) => {
                const status = statusExibicaoParcela(parcela, hoje);
                const categoria = categoriaDaDespesa(parcela.despesa.fornecedor);
                return (
                  <div
                    key={parcela.id}
                    className={`grid grid-cols-1 gap-2 rounded-kx-botao border border-kx-painel-borda bg-kx-cartao px-3 py-2.5 text-sm sm:items-center sm:gap-3 ${
                      podeBaixar ? "sm:grid-cols-[24px_minmax(0,1.4fr)_120px_90px_110px_110px_120px_40px]" : "sm:grid-cols-[minmax(0,1.4fr)_120px_90px_110px_110px_120px_40px]"
                    }`}
                  >
                    {podeBaixar && (
                      <Checkbox
                        checked={selecionados.has(parcela.id)}
                        disabled={parcela.status === "PAGO"}
                        onCheckedChange={() => alternarLinhaSelecionada(parcela)}
                        aria-label={`Selecionar ${parcela.despesa.cliente?.nomeRazaoSocial ?? parcela.despesa.fornecedor}`}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => abrirGerenciamento(parcela.despesaId)}
                      className="flex min-w-0 flex-col text-left transition-colors hover:text-kx-destaque"
                    >
                      <span className="truncate font-bold text-kx-texto">
                        {parcela.despesa.cliente?.nomeRazaoSocial ?? parcela.despesa.fornecedor}
                      </span>
                      <span className="truncate text-xs text-kx-legenda">{parcela.despesa.descricao}</span>
                    </button>
                    <span>
                      <PilulaStatus
                        variante={categoria === "PECA_OS" ? "garantia" : "neutro"}
                        className="w-fit"
                      >
                        {rotuloDaCategoriaDeDespesa(categoria)}
                      </PilulaStatus>
                    </span>
                    <span className="text-kx-texto-2">
                      {parcela.despesa.tipo === "FIXA_MENSAL"
                        ? "mensal"
                        : `${parcela.numeroParcela}/${parcela.despesa.qtdParcelas}`}
                    </span>
                    <span className="tabular-nums text-kx-texto-2">{format(new Date(parcela.dataVencimento), "dd/MM/yyyy")}</span>
                    <span className="text-right font-bold tabular-nums text-kx-texto">{formatarMoeda(parcela.valor)}</span>
                    <span className="flex justify-end">{pilulaDoStatus(status)}</span>
                    <span className="flex items-center justify-end gap-0.5">
                      {/* Excluir sai do menu e fica à vista: era a acão que
                          mais custava para chegar, escondida atrás de dois
                          cliques. A confirmação continua existindo — isto
                          abre o diálogo, não apaga nada. */}
                      {podeExcluir && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-kx-legenda hover:text-kx-erro-texto"
                          onClick={() => abrirExclusaoDespesa(parcela.despesaId)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                          <span className="sr-only">
                            Excluir {parcela.despesa.descricao}
                          </span>
                        </Button>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Mais ações">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {podeEditar && (
                            <DropdownMenuItem onClick={() => abrirEdicaoDespesa(parcela.despesaId)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => abrirGerenciamento(parcela.despesaId)}>
                            <Info className="mr-2 h-4 w-4" /> Detalhes
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </span>
                  </div>
                );
              })}
            </div>

            {parcelas.length > 0 && (
              <div className="flex shrink-0 items-center justify-between border-t border-kx-painel-borda px-2 pt-2.5 text-sm">
                <span className="text-kx-legenda">
                  {parcelas.length} {parcelas.length === 1 ? "conta" : "contas"} no período
                </span>
                <span className="font-extrabold tabular-nums text-kx-texto">Total: {formatarMoeda(totalDoPeriodo)}</span>
              </div>
            )}
          </>
        ) : (
          <div className="grid auto-rows-min grid-cols-1 gap-3 sm:grid-cols-2">
            {recorrencias.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-kx-legenda">
                Nenhuma despesa fixa mensal com parcela no período selecionado.
              </p>
            )}
            {recorrencias.map(({ despesaId, despesa, proxima }) => (
              <div key={despesaId} className="flex flex-col gap-2 rounded-kx-cartao border border-kx-painel-borda bg-kx-cartao p-4">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-kx-texto">{despesa.cliente?.nomeRazaoSocial ?? despesa.fornecedor}</span>
                  <PilulaStatus variante="neutro">{rotuloTipoDespesa(despesa.tipo)}</PilulaStatus>
                  <span className="ml-auto font-extrabold tabular-nums text-kx-texto">{formatarMoeda(proxima.valor)}</span>
                  {/* A lixeira fica no cartão, não escondida num menu: nesta
                      vista o cartão É a despesa inteira, e apagar daqui é o
                      que a pessoa espera poder fazer. A confirmação continua
                      sendo a mesma de sempre — isto abre o diálogo, não
                      apaga. */}
                  {podeEditar && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-kx-legenda hover:text-kx-erro-texto"
                      onClick={() => abrirExclusaoDespesa(despesaId)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      <span className="sr-only">Excluir {despesa.descricao}</span>
                    </Button>
                  )}
                </div>
                <p className="truncate text-xs text-kx-texto-2">{despesa.descricao}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-kx-legenda">
                    Próxima: <span className="tabular-nums text-kx-texto-2">{format(new Date(proxima.dataVencimento), "dd/MM/yyyy")}</span>
                  </span>
                  <span className={`ml-auto flex items-center gap-1.5 font-bold ${proxima.status === "PAGO" ? "text-kx-legenda" : "text-kx-sucesso"}`}>
                    <span className={`h-2 w-2 rounded-full ${proxima.status === "PAGO" ? "bg-kx-legenda" : "bg-kx-sucesso"}`} />
                    {proxima.status === "PAGO" ? "Paga este mês" : "Ativa"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sheet: Gerenciamento de despesa com suas parcelas — mesma action/validação de antes. */}
      <Sheet open={sheetAberto} onOpenChange={setSheetAberto}>
        <SheetContent side="right" className="w-full p-0 sm:max-w-2xl">
          <div className="flex h-full flex-col">
            <SheetHeader className="border-b border-border px-6 py-5">
              <SheetTitle>Gerenciamento da Despesa</SheetTitle>
              <SheetDescription>Contexto completo da despesa com linha do tempo das parcelas.</SheetDescription>
            </SheetHeader>

            {despesaSelecionada ? (
              <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                <div className="rounded-md border border-border bg-card p-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Fornecedor</p>
                      <p className="mt-1 text-base font-semibold text-foreground">
                        {despesaSelecionada.cliente?.nomeRazaoSocial ?? despesaSelecionada.fornecedor}
                      </p>
                      {despesaSelecionada.cliente?.documento && (
                        <p className="mt-0.5 text-xs text-muted-foreground">{despesaSelecionada.cliente.documento}</p>
                      )}
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Tipo de Despesa</p>
                      <p className="mt-1 text-base font-semibold text-foreground">{rotuloTipoDespesa(despesaSelecionada.tipo)}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Valor Total Base</p>
                      <p className="mt-1 text-base font-semibold text-foreground">{formatarMoeda(despesaSelecionada.valorTotal)}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">Total Programado</p>
                      <p className="mt-1 text-base font-semibold text-foreground">{formatarMoeda(progressoDespesa.total)}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progresso de pagamento</span>
                      <span className="font-semibold text-foreground">
                        {progressoDespesa.pagas} pagas / {progressoDespesa.pendentes} pendentes
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-kx-sucesso transition-all duration-300" style={{ width: `${progressoDespesa.percentual}%` }} />
                    </div>
                  </div>
                </div>

                {(podeEditar || podeExcluir) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {podeEditar && (
                      <Button variant="outline" size="sm" onClick={() => abrirEdicaoDespesa(despesaSelecionadaId ?? "")}>
                        Editar despesa
                      </Button>
                    )}
                    {podeExcluir && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDialogExcluirAberto(true)}
                        className="text-destructive hover:text-destructive"
                      >
                        Excluir despesa
                      </Button>
                    )}
                    {/* Encerrar é a saída que falta pra "despesa fixa que fica
                        sempre" ser gerenciável: sem ela, um aluguel cadastrado
                        por engano só poderia ser apagado inteiro, levando junto
                        o registro do que já foi pago. */}
                    {podeEditar && despesaSelecionada.tipo === "FIXA_MENSAL" && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={encerrandoDespesa}
                        onClick={() => alternarEncerramento(!despesaSelecionada.encerradaEm)}
                      >
                        {despesaSelecionada.encerradaEm ? "Reativar despesa" : "Encerrar despesa"}
                      </Button>
                    )}
                    {despesaSelecionada.encerradaEm && (
                      <span className="text-xs text-muted-foreground">
                        Encerrada — não gera mais mês novo.
                      </span>
                    )}
                    {despesaTemParcelaPaga && podeEditar && (
                      <span className="text-xs text-muted-foreground">
                        Já há parcela paga: valor e vencimento não podem mais ser alterados.
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  {parcelasDaDespesa.map((parcela) => {
                    const status = statusExibicaoParcela(parcela, hoje);
                    return (
                      <div key={parcela.id} className="flex items-center gap-3 rounded-md border border-border p-3 text-sm">
                        <span className="w-16 text-muted-foreground">
                          {despesaSelecionada.tipo === "FIXA_MENSAL"
                            ? `mês ${parcela.numeroParcela}`
                            : `${parcela.numeroParcela}/${despesaSelecionada.qtdParcelas}`}
                        </span>
                        <span className="w-24">{format(new Date(parcela.dataVencimento), "dd/MM/yyyy")}</span>
                        <span className="w-24 font-mono">{formatarMoeda(parcela.valor)}</span>
                        <span>{pilulaDoStatus(status)}</span>
                        <span className="w-24 font-mono text-muted-foreground">{parcela.valorPago ? formatarMoeda(parcela.valorPago) : "-"}</span>
                        <span className="ml-auto">
                          {status === "PAGO" ? (
                            <span className="text-sm text-muted-foreground">Concluída</span>
                          ) : podeBaixar ? (
                            <Button size="sm" variant="outline" onClick={() => abrirDialogPagamento(parcela)}>
                              Pagar / Antecipar
                            </Button>
                          ) : null}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="px-6 py-8 text-sm text-muted-foreground">Nenhuma despesa selecionada.</div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Dialog: Editar Despesa */}
      <Dialog open={dialogEditarAberto} onOpenChange={setDialogEditarAberto}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar despesa</DialogTitle>
            <DialogDescription>
              Fornecedor e descrição podem ser corrigidos a qualquer momento. Valor e vencimento só
              enquanto nenhuma parcela estiver paga.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Fornecedor</Label>
              <Input
                value={formEditar.fornecedor}
                onChange={(e) => setFormEditar((prev) => ({ ...prev, fornecedor: e.target.value }))}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Descrição</Label>
              <Input
                value={formEditar.descricao}
                onChange={(e) => setFormEditar((prev) => ({ ...prev, descricao: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Valor Total</Label>
              <Input
                // Texto, nao `type="number"`: campo numerico do navegador
                // recusa a virgula, descartando o que vem depois dela antes
                // de o sistema ver. `inputMode="decimal"` mantem o teclado
                // numerico no celular.
                type="text"
                inputMode="decimal"
                disabled={despesaTemParcelaPaga}
                value={formEditar.valorTotal}
                onChange={(e) => setFormEditar((prev) => ({ ...prev, valorTotal: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Primeiro Vencimento</Label>
              <Input
                type="date"
                disabled={despesaTemParcelaPaga}
                value={formEditar.dataVencimento}
                onChange={(e) => setFormEditar((prev) => ({ ...prev, dataVencimento: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogEditarAberto(false)} disabled={salvandoEdicao}>
              Cancelar
            </Button>
            <Button onClick={confirmarEdicaoDespesa} disabled={salvandoEdicao}>
              {salvandoEdicao ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Excluir Despesa */}
      <Dialog open={dialogExcluirAberto} onOpenChange={setDialogExcluirAberto}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Excluir esta despesa?</DialogTitle>
            <DialogDescription>
              A despesa e todas as suas parcelas saem do financeiro. A ação fica registrada na
              auditoria, com os valores que existiam, mas não há como desfazer pela tela.
            </DialogDescription>
          </DialogHeader>

          {despesaTemParcelaPaga && (
            <p className="rounded-kx-botao border border-kx-painel-borda bg-kx-superficie px-3 py-2.5 text-sm text-kx-texto-2">
              Atenção: há parcela já paga nesta despesa. Excluir apaga também o registro desse
              pagamento.
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogExcluirAberto(false)} disabled={excluindo}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmarExclusaoDespesa} disabled={excluindo}>
              {excluindo ? "Excluindo..." : "Excluir despesa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Nova Despesa */}
      <Dialog open={dialogNovaDespesaAberto} onOpenChange={setDialogNovaDespesaAberto}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Nova Despesa</DialogTitle>
            <DialogDescription>Cadastre uma despesa única, parcelada ou recorrente mensal.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <SeletorClienteCRM
                label="Pessoa do CRM (Fornecedor)"
                clienteSelecionado={clienteSelecionado}
                papelFiltro="FORNECEDOR"
                onSelecionarCliente={(cliente) => {
                  setClienteSelecionado(cliente);
                  setFormDespesa((prev) => ({ ...prev, fornecedor: cliente.nomeRazaoSocial }));
                }}
                onLimparCliente={() => {
                  setClienteSelecionado(null);
                  setFormDespesa((prev) => ({ ...prev, fornecedor: "" }));
                }}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Descrição</Label>
              <Input
                value={formDespesa.descricao}
                onChange={(e) => setFormDespesa((prev) => ({ ...prev, descricao: e.target.value }))}
                placeholder="Ex: Compra de peças para estoque"
              />
            </div>

            <div className="space-y-2">
              <Label>Valor Total</Label>
              <Input
                // Texto, nao `type="number"`: campo numerico do navegador
                // recusa a virgula, descartando o que vem depois dela antes
                // de o sistema ver. `inputMode="decimal"` mantem o teclado
                // numerico no celular.
                type="text"
                inputMode="decimal"
                value={formDespesa.valorTotal}
                onChange={(e) => setFormDespesa((prev) => ({ ...prev, valorTotal: e.target.value }))}
                placeholder="0,00"
              />
            </div>

            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={formDespesa.tipo} onValueChange={(v: TipoDespesa) => setFormDespesa((prev) => ({ ...prev, tipo: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNICA">Única</SelectItem>
                  <SelectItem value="PARCELADA">Parcelada</SelectItem>
                  <SelectItem value="FIXA_MENSAL">Fixa Mensal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Quantidade de parcelas só existe em PARCELADA.
                Em "Única" o campo nunca fez nada, e em "Fixa Mensal" ele
                fazia MAL: era o campo que, com "1", fazia o aluguel existir
                num mês e desaparecer no seguinte — despesa fixa não termina
                por contagem de parcela. No lugar dele, a explicação do que
                vai acontecer. */}
            {formDespesa.tipo === "PARCELADA" && (
              <div className="space-y-2">
                <Label>Quantidade de Parcelas</Label>
                <Input
                  type="number"
                  step="1"
                  min="1"
                  value={formDespesa.qtdParcelas}
                  onChange={(e) =>
                    setFormDespesa((prev) => ({ ...prev, qtdParcelas: e.target.value }))
                  }
                  placeholder="1"
                />
              </div>
            )}

            {formDespesa.tipo === "FIXA_MENSAL" && (
              <div className="space-y-2">
                <Label>Repetição</Label>
                <p className="rounded-kx-painel border border-kx-painel-borda bg-kx-superficie px-3 py-2 text-sm text-kx-legenda">
                  Repete todo mês, sem fim. Você encerra quando quiser, na
                  própria despesa.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Primeiro Vencimento</Label>
              <Input
                type="date"
                value={formDespesa.dataVencimento}
                onChange={(e) => setFormDespesa((prev) => ({ ...prev, dataVencimento: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogNovaDespesaAberto(false)} disabled={salvandoDespesa}>
              Cancelar
            </Button>
            <Button onClick={salvarDespesa} disabled={salvandoDespesa}>
              {salvandoDespesa ? "Salvando..." : "Salvar Despesa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Pagar / Antecipar Parcela */}
      <Dialog open={dialogPagarAberto} onOpenChange={setDialogPagarAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pagar / Antecipar Parcela</DialogTitle>
            <DialogDescription>Ajuste o valor pago para refletir desconto por antecipação ou juros por atraso.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {parcelaSelecionada && (
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-sm text-muted-foreground">Parcela selecionada</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {parcelaSelecionada.numeroParcela}/{parcelaSelecionada.despesa.qtdParcelas} —{" "}
                  {format(new Date(parcelaSelecionada.dataVencimento), "dd/MM/yyyy")}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Valor original: {formatarMoeda(parcelaSelecionada.valor)}</p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Valor pago (R$)</Label>
              <Input type="text" inputMode="decimal" value={valorPagamento} onChange={(e) => setValorPagamento(e.target.value)} placeholder="0,00" />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogPagarAberto(false)} disabled={pagandoParcela}>
              Cancelar
            </Button>
            <Button onClick={confirmarPagamento} disabled={pagandoParcela}>
              {pagandoParcela ? "Confirmando..." : "Confirmar Pagamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de pagamento em lote (Fase 3-2D, Parte 5) */}
      <PainelConfirmarLote
        aberto={painelLoteAberto}
        onOpenChange={setPainelLoteAberto}
        titulo="Pagar em lote"
        quantidade={resumoLote.quantidade}
        total={resumoLote.total}
        avisoValorOriginal="Cada parcela será paga pelo seu valor original — para aplicar desconto ou juros numa parcela específica, pague-a individualmente."
        confirmando={processandoLote}
        rotuloConfirmar="Confirmar pagamento"
        onConfirmar={confirmarPagamentoLote}
      />
    </>
  );
}
