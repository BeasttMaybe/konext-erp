"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch, type Resolver, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formClienteSchema, type FormCliente } from "@/lib/validations/crm";
import { criarCliente } from "@/app/actions/crm";

const VALORES_PADRAO: FormCliente = {
  tipoPessoa: "FISICA",
  papel: "CLIENTE",
  nomeRazaoSocial: "",
  nomeFantasia: "",
  documento: "",
  inscricaoEstadual: "",
  email: "",
  telefone: "",
  isWhatsapp: true,
  cep: "",
  logradouro: "",
  numero: "",
  bairro: "",
  cidade: "",
  estado: "",
  categoria: "CLIENTE_FINAL",
  observacoes: "",
};

const PASSOS = ["Dados básicos", "Endereço", "Fiscal & financeiro", "Revisão"] as const;

/** Campos validados ao avançar cada passo (só o passo 1 tem obrigatórios). */
const CAMPOS_POR_PASSO: Path<FormCliente>[][] = [
  ["nomeRazaoSocial", "telefone", "documento", "email"],
  ["cep", "logradouro", "numero", "bairro", "cidade", "estado"],
  ["inscricaoEstadual", "observacoes"],
  [],
];

function Campo({
  rotulo,
  opcional,
  className,
  children,
  erro,
}: {
  rotulo: string;
  opcional?: boolean;
  className?: string;
  children: React.ReactNode;
  erro?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.06em] text-kx-legenda">
        {rotulo}
        {opcional ? <span className="ml-1 font-medium normal-case tracking-normal text-kx-legenda/70">(opcional)</span> : null}
      </label>
      {children}
      {erro ? <p className="mt-1 text-xs text-kx-erro-texto">{erro}</p> : null}
    </div>
  );
}

/**
 * Novo cliente — assistente de 4 passos em página cheia (redesenho dez/2026,
 * mockup NovoCliente.dc.html). Mesma validação (formClienteSchema) e mesma
 * action (criarCliente) do cadastro anterior; muda só a apresentação, de modal
 * para wizard. Só nome e telefone são obrigatórios (decisão do dono).
 */
export default function PaginaNovoCliente() {
  const router = useRouter();
  const [passo, setPasso] = useState(0);
  const [salvando, setSalvando] = useState(false);

  const {
    register,
    handleSubmit,
    trigger,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormCliente>({
    resolver: zodResolver(formClienteSchema) as unknown as Resolver<FormCliente>,
    mode: "onBlur",
    defaultValues: VALORES_PADRAO,
  });

  // useWatch (não watch()) para o React Compiler memoizar sem avisos, como no modal.
  const valores = useWatch({ control }) as FormCliente;
  const tipoPessoa = valores.tipoPessoa;
  const papel = valores.papel;
  const isWhatsapp = valores.isWhatsapp;
  const ehPJ = tipoPessoa === "JURIDICA";

  const avancar = async () => {
    const ok = await trigger(CAMPOS_POR_PASSO[passo]);
    if (ok) setPasso((p) => Math.min(PASSOS.length - 1, p + 1));
  };

  const finalizar = handleSubmit(async (dados) => {
    setSalvando(true);
    try {
      const resultado = await criarCliente(dados);
      if (resultado.sucesso) {
        toast.success(resultado.mensagem ?? "Cliente cadastrado.");
        router.push(papel === "FORNECEDOR" ? "/crm?papel=fornecedor" : "/crm");
        router.refresh();
      } else {
        toast.error(resultado.mensagem || "Não foi possível cadastrar.");
        setSalvando(false);
      }
    } catch {
      toast.error("Não foi possível cadastrar. Tente novamente.");
      setSalvando(false);
    }
  });

  const campoInput =
    "w-full rounded-kx-botao border border-kx-campo-borda bg-kx-superficie px-3.5 py-2.5 text-[15px] text-kx-texto outline-none placeholder:text-kx-placeholder focus-visible:ring-2 focus-visible:ring-kx-foco";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Cabeçalho */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/crm")}
          aria-label="Voltar"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-kx-botao border border-kx-painel-borda bg-kx-painel text-kx-texto hover:bg-kx-superficie"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-kx-texto">Novo cliente</h1>
          <p className="mt-0.5 text-sm text-kx-legenda">
            Etapa {passo + 1} de {PASSOS.length} · leva menos de um minuto
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="mt-6 flex items-center">
        {PASSOS.map((nome, indice) => {
          const feito = indice < passo;
          const atual = indice === passo;
          return (
            <div key={nome} className="flex min-w-0 flex-1 items-center last:flex-none">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border text-[13px] font-bold ${
                    feito
                      ? "border-kx-primaria bg-kx-primaria text-primary-foreground"
                      : atual
                        ? "border-kx-primaria bg-kx-primaria text-primary-foreground"
                        : "border-kx-painel-borda bg-kx-painel text-kx-legenda"
                  }`}
                >
                  {feito ? <Check className="h-4 w-4" aria-hidden="true" /> : indice + 1}
                </span>
                <span
                  className={`hidden truncate text-[12.5px] font-semibold sm:inline ${
                    atual || feito ? "text-kx-texto" : "text-kx-legenda"
                  }`}
                >
                  {nome}
                </span>
              </div>
              {indice < PASSOS.length - 1 ? <div className="mx-3 h-0.5 min-w-[12px] flex-1 bg-kx-painel-borda" /> : null}
            </div>
          );
        })}
      </div>

      {/* Card do formulário */}
      <div className="mt-5 rounded-kx-cartao border border-kx-painel-borda bg-kx-painel p-6 shadow-[0_1px_2px_rgba(16,32,60,0.05)] sm:p-7">
        {passo === 0 ? (
          <>
            <h2 className="mb-5 text-[16px] font-bold text-kx-texto">Dados básicos</h2>
            {/* Pessoa física / jurídica */}
            <div className="mb-5 flex gap-2.5">
              {(["FISICA", "JURIDICA"] as const).map((tipo) => (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => setValue("tipoPessoa", tipo, { shouldValidate: true })}
                  className={`flex-1 rounded-kx-botao border px-3 py-2.5 text-[13px] font-bold transition-colors ${
                    tipoPessoa === tipo
                      ? "border-kx-primaria bg-kx-primaria/10 text-kx-link"
                      : "border-kx-painel-borda text-kx-texto-2 hover:border-kx-destaque"
                  }`}
                >
                  {tipo === "FISICA" ? "Pessoa física" : "Pessoa jurídica"}
                </button>
              ))}
            </div>
            {/* Cliente / fornecedor */}
            <div className="mb-5 flex gap-2.5">
              {(["CLIENTE", "FORNECEDOR"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setValue("papel", p)}
                  className={`flex-1 rounded-kx-botao border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                    papel === p
                      ? "border-kx-primaria bg-kx-primaria/10 text-kx-link"
                      : "border-kx-painel-borda text-kx-texto-2 hover:border-kx-destaque"
                  }`}
                >
                  {p === "CLIENTE" ? "Cliente" : "Fornecedor"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo
                rotulo={ehPJ ? "Razão social" : "Nome completo"}
                className="sm:col-span-2"
                erro={errors.nomeRazaoSocial?.message}
              >
                <input className={campoInput} {...register("nomeRazaoSocial")} />
              </Campo>
              {ehPJ ? (
                <Campo rotulo="Nome fantasia" opcional className="sm:col-span-2">
                  <input className={campoInput} {...register("nomeFantasia")} />
                </Campo>
              ) : null}
              <Campo rotulo={ehPJ ? "CNPJ" : "CPF"} opcional erro={errors.documento?.message}>
                <input className={campoInput} {...register("documento")} />
              </Campo>
              <Campo rotulo="Telefone / WhatsApp" erro={errors.telefone?.message}>
                <input className={campoInput} inputMode="tel" {...register("telefone")} />
              </Campo>
              <Campo rotulo="E-mail" opcional className="sm:col-span-2" erro={errors.email?.message}>
                <input className={campoInput} type="email" placeholder="cliente@email.com" {...register("email")} />
              </Campo>
            </div>
            <label className="mt-4 flex w-fit items-center gap-2 text-sm text-kx-texto">
              <input
                type="checkbox"
                checked={isWhatsapp}
                onChange={(e) => setValue("isWhatsapp", e.target.checked)}
                className="h-4 w-4 rounded border-kx-campo-borda"
              />
              Este telefone é WhatsApp
            </label>
          </>
        ) : null}

        {passo === 1 ? (
          <>
            <h2 className="mb-5 text-[16px] font-bold text-kx-texto">Endereço</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <Campo rotulo="CEP" opcional className="sm:col-span-2">
                <input className={campoInput} inputMode="numeric" {...register("cep")} />
              </Campo>
              <Campo rotulo="Logradouro" opcional className="sm:col-span-4">
                <input className={campoInput} {...register("logradouro")} />
              </Campo>
              <Campo rotulo="Número" opcional className="sm:col-span-2">
                <input className={campoInput} {...register("numero")} />
              </Campo>
              <Campo rotulo="Bairro" opcional className="sm:col-span-4">
                <input className={campoInput} {...register("bairro")} />
              </Campo>
              <Campo rotulo="Cidade" opcional className="sm:col-span-4">
                <input className={campoInput} {...register("cidade")} />
              </Campo>
              <Campo rotulo="UF" opcional className="sm:col-span-2" erro={errors.estado?.message}>
                <input className={campoInput} maxLength={2} placeholder="SP" {...register("estado")} />
              </Campo>
            </div>
          </>
        ) : null}

        {passo === 2 ? (
          <>
            <h2 className="mb-5 text-[16px] font-bold text-kx-texto">Fiscal & financeiro</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ehPJ ? (
                <Campo rotulo="Inscrição estadual" opcional>
                  <input className={campoInput} {...register("inscricaoEstadual")} />
                </Campo>
              ) : null}
              <Campo rotulo="Categoria" opcional className={ehPJ ? "" : "sm:col-span-2"}>
                <Select value={valores.categoria} onValueChange={(v) => setValue("categoria", v as FormCliente["categoria"])}>
                  <SelectTrigger className="h-[46px]">
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLIENTE_FINAL">Cliente final</SelectItem>
                    <SelectItem value="EMPRESA">Empresa</SelectItem>
                    <SelectItem value="ORGAO_PUBLICO">Órgão público</SelectItem>
                  </SelectContent>
                </Select>
              </Campo>
              <Campo rotulo="Observações" opcional className="sm:col-span-2">
                <textarea rows={3} className={campoInput} {...register("observacoes")} />
              </Campo>
            </div>
          </>
        ) : null}

        {passo === 3 ? (
          <>
            <h2 className="mb-5 text-[16px] font-bold text-kx-texto">Revisão</h2>
            <dl className="divide-y divide-kx-painel-borda">
              {[
                ["Tipo", ehPJ ? "Pessoa jurídica" : "Pessoa física"],
                ["Papel", papel === "FORNECEDOR" ? "Fornecedor" : "Cliente"],
                [ehPJ ? "Razão social" : "Nome", valores.nomeRazaoSocial || "—"],
                [ehPJ ? "CNPJ" : "CPF", valores.documento || "—"],
                ["Telefone", `${valores.telefone || "—"}${isWhatsapp ? " · WhatsApp" : ""}`],
                ["E-mail", valores.email || "—"],
                ["Cidade/UF", [valores.cidade, valores.estado].filter(Boolean).join(" / ") || "—"],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-sm text-kx-legenda">{rotulo}</dt>
                  <dd className="truncate text-sm font-semibold text-kx-texto">{valor}</dd>
                </div>
              ))}
            </dl>
          </>
        ) : null}
      </div>

      {/* Rodapé */}
      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push("/crm")}
          className="px-1 py-2.5 text-[13px] font-semibold text-kx-legenda hover:text-kx-texto"
        >
          Cancelar
        </button>
        <div className="flex gap-2.5">
          {passo > 0 ? (
            <Button type="button" variant="outline" className="rounded-kx-pilula px-5" onClick={() => setPasso((p) => p - 1)}>
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Voltar
            </Button>
          ) : null}
          {passo < PASSOS.length - 1 ? (
            <Button type="button" className="rounded-kx-pilula px-6" onClick={avancar}>
              Continuar
              <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" className="rounded-kx-pilula px-6" onClick={finalizar} disabled={salvando}>
              {salvando ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Cadastrar cliente
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
