import { CheckCircle2, Circle, Clock, Wrench, ClipboardList, PackageCheck } from "lucide-react";
import {
  ETAPA_OS_SEQUENCIA,
  ROTULOS_ETAPA_OS,
  ROTULOS_SITUACAO_OS,
  type EtapaOS,
  type SituacaoOS,
} from "@/lib/dominio/os/maquina-estados";
import { normalizarSituacao } from "@/lib/dominio/os/etapas";
import { CLASSES_POR_ETAPA } from "@/lib/dominio/os/cores-etapa";
import { primeiroNomePublico } from "@/lib/dominio/os/nome-publico";

// ── Tipos ─────────────────────────────────────────────────────────────────────

/** Subconjunto seguro da OS — sem custos internos, margens ou dados sensíveis. */
export interface OsPublica {
  id: string;
  numeroOs: number;
  primeiroNomeCliente: string; // Apenas o primeiro nome, por privacidade
  equipamento: string;
  marca: string | null;
  modelo: string | null;
  relatoCliente: string;
  /** Etapa atual no fluxo de 4 etapas (ORCAMENTO → CONSERTO → PRONTO → ENTREGUE). */
  etapaAtual: EtapaOS;
  /** Situação independente da etapa (aguardando aprovação / peça), quando houver. */
  situacaoAtual: SituacaoOS | null;
  criadoEm: Date;
  atualizadoEm: Date; // Necessário para calcular expiração do link após entrega
}

type OrdemServicoPublicaDelegate = {
  findUnique?: (args: unknown) => Promise<{
    id: string;
    numeroOs: number;
    equipamento: string;
    marca?: string | null;
    modelo?: string | null;
    relatoCliente: string;
    etapa: string;
    situacao?: string | null;
    criadoEm: Date;
    atualizadoEm: Date;
    cliente?: { nomeRazaoSocial?: string | null } | null;
  } | null>;
};

// ── Etapas do timeline ─────────────────────────────────────────────────────────

/**
 * As quatro etapas do fluxo atual da OS, na ordem, com rótulo e descrição
 * amigáveis ao cliente. A fonte da ordem e dos rótulos internos é
 * `lib/dominio/os/maquina-estados.ts` (ETAPA_OS_SEQUENCIA / ROTULOS_ETAPA_OS);
 * aqui só traduzimos para uma linguagem voltada a quem deixou o aparelho.
 *
 * Antes esta página mostrava os OITO status legados (AGUARDANDO_ORCAMENTO,
 * AGUARDANDO_APROVACAO, APROVADO, AGUARDANDO_PECA, EM_MANUTENCAO,
 * GARANTIA_RETORNO, PRONTO, ENTREGUE) — o modelo que a loja já não usa no
 * quadro. Agora segue o mesmo fluxo que o operador vê no sistema.
 */
const ETAPAS_TIMELINE: {
  etapa: EtapaOS;
  rotulo: string;
  descricao: string;
  Icone: React.ElementType;
}[] = [
  {
    etapa: "ORCAMENTO",
    rotulo: "Recebido",
    descricao: "Aparelho recebido. Estamos avaliando e preparando o orçamento.",
    Icone: ClipboardList,
  },
  {
    etapa: "CONSERTO",
    rotulo: "Em conserto",
    descricao: "Reparo autorizado. Seu aparelho está sendo consertado pelo nosso técnico.",
    Icone: Wrench,
  },
  {
    etapa: "PRONTO",
    rotulo: "Pronto para retirada",
    descricao: "Reparo concluído! Seu aparelho está pronto para retirada.",
    Icone: PackageCheck,
  },
  {
    etapa: "ENTREGUE",
    rotulo: "Entregue",
    descricao: "Aparelho entregue ao cliente. Obrigado pela confiança!",
    Icone: CheckCircle2,
  },
];

/**
 * Descrição da etapa ATUAL, refinada pela situação quando houver — é o único
 * ponto em que a `situacao` aparece pro cliente, dentro da etapa a que ela
 * pertence (aprovação dentro de Orçamento, peça dentro de Conserto).
 */
function descricaoDaEtapaAtual(etapa: EtapaOS, situacao: SituacaoOS | null, descricaoPadrao: string): string {
  if (situacao === "AGUARDANDO_APROVACAO" && etapa === "ORCAMENTO") {
    return "Orçamento enviado. Aguardando a sua aprovação para iniciar o reparo.";
  }
  if (situacao === "AGUARDANDO_PECA" && etapa === "CONSERTO") {
    return "Peça solicitada ao fornecedor. O reparo continua assim que ela chegar.";
  }
  return descricaoPadrao;
}

// ── Consulta Prisma (apenas campos públicos) ───────────────────────────────────

/**
 * Busca a OS pelo ID e retorna apenas os campos seguros para exibição pública.
 * Campos internos (custoPeca, margens, observações internas, IMEI) são omitidos.
 *
 * O cliente do Prisma vem de QUEM CHAMA, nunca de um import global — é o que
 * torna esta tela utilizável por mais de uma loja (cada loja tem o próprio
 * banco, e uma rota pública não tem sessão pra dizer qual é; a rota resolve a
 * loja pelo slug na URL e entrega o cliente certo aqui dentro).
 */
export async function buscarOsPublica(
  cliente: unknown,
  id: string
): Promise<OsPublica | null> {
  const prismaAny = cliente as {
    ordemServico?: OrdemServicoPublicaDelegate;
    OrdemServico?: OrdemServicoPublicaDelegate;
  };
  const ordemServicoDelegate = prismaAny.ordemServico ?? prismaAny.OrdemServico;

  if (!ordemServicoDelegate?.findUnique) return null;

  const os = await ordemServicoDelegate.findUnique({
    where: { id },
    select: {
      id: true,
      numeroOs: true,
      equipamento: true,
      marca: true,
      modelo: true,
      relatoCliente: true,
      etapa: true,
      situacao: true,
      criadoEm: true,
      atualizadoEm: true, // Usado para calcular expiração do link de rastreio
      // Apenas o nome do cliente — sem documento, telefone ou endereço
      cliente: {
        select: {
          nomeRazaoSocial: true,
        },
      },
    },
  });

  if (!os) return null;

  const primeiroNome = primeiroNomePublico(os.cliente?.nomeRazaoSocial);
  const etapaAtual = ehEtapaValida(os.etapa) ? os.etapa : "ORCAMENTO";
  const situacaoAtual = normalizarSituacao(etapaAtual, situacaoValida(os.situacao));

  return {
    id: os.id,
    numeroOs: os.numeroOs,
    primeiroNomeCliente: primeiroNome,
    equipamento: os.equipamento,
    marca: os.marca ?? null,
    modelo: os.modelo ?? null,
    relatoCliente: os.relatoCliente,
    etapaAtual,
    situacaoAtual,
    criadoEm: new Date(os.criadoEm),
    atualizadoEm: new Date(os.atualizadoEm),
  };
}

function ehEtapaValida(valor: string): valor is EtapaOS {
  return (ETAPA_OS_SEQUENCIA as readonly string[]).includes(valor);
}

function situacaoValida(valor: string | null | undefined): SituacaoOS | null {
  if (valor === "AGUARDANDO_APROVACAO" || valor === "AGUARDANDO_PECA") return valor;
  return null;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Índice da etapa atual na sequência do fluxo (0 se não encontrada). */
function indiceEtapaAtual(etapa: EtapaOS): number {
  const idx = ETAPAS_TIMELINE.findIndex((e) => e.etapa === etapa);
  return idx === -1 ? 0 : idx;
}

/**
 * Verifica se o link de rastreio expirou.
 * A regra: OS entregue há mais de 6 horas → link expirado.
 */
function linkExpirado(etapa: EtapaOS, atualizadoEm: Date): boolean {
  if (etapa !== "ENTREGUE") return false;
  const diferencaMs = new Date().getTime() - atualizadoEm.getTime();
  const diferencaHoras = diferencaMs / (1000 * 60 * 60);
  return diferencaHoras > 6;
}

/** Formata uma data no padrão brasileiro dd/mm/aaaa. */
function formatarData(data: Date): string {
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// ── Componentes de UI ──────────────────────────────────────────────────────────

/** Indicador visual de uma etapa da linha do tempo. */
function EtapaTimeline({
  rotulo,
  descricao,
  Icone,
  estado,
  ehUltima,
}: {
  rotulo: string;
  descricao: string;
  Icone: React.ElementType;
  /**"concluida" = passada, "atual" = em andamento, "pendente" = futura */
  estado: "concluida" |"atual" |"pendente";
  ehUltima: boolean;
}) {
  const corIcone =
    estado === "concluida"
      ? "text-kx-sucesso"
      : estado === "atual"
        ? "text-kx-link"
        : "text-kx-texto-2";

  const corFundoIcone =
    estado === "concluida"
      ? "bg-kx-sucesso-fundo border-kx-sucesso"
      : estado === "atual"
        ? "bg-kx-info-fundo border-kx-info ring-4 ring-kx-foco"
        : "bg-kx-superficie border-kx-painel-borda";

  const corRotulo =
    estado === "concluida"
      ? "text-kx-sucesso-texto font-medium"
      : estado === "atual"
        ? "text-kx-info-texto font-semibold"
        : "text-kx-legenda";

  const corDescricao =
    estado === "pendente" ? "text-kx-texto-2" : "text-kx-legenda";

  const corLinha =
    estado === "concluida" ? "bg-kx-sucesso" : "bg-kx-painel-borda";

  return (
    <div className="flex gap-4">
      {/* Coluna do ícone + linha conectora */}
      <div className="flex flex-col items-center">
        <div
          className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${corFundoIcone}`}
        >
          {estado === "concluida" ? (
            <CheckCircle2 className={`w-5 h-5 ${corIcone}`} />
          ) : estado === "atual" ? (
            <Icone className={`w-5 h-5 ${corIcone}`} />
          ) : (
            <Circle className="w-5 h-5 text-kx-texto-2" />
          )}
        </div>
        {/* Linha conectora vertical — oculta na última etapa */}
        {!ehUltima && <div className={`w-0.5 flex-1 mt-1 ${corLinha}`} />}
      </div>

      {/* Conteúdo textual da etapa */}
      <div className="pb-8">
        <p className={`text-sm leading-tight ${corRotulo}`}>{rotulo}</p>
        <p className={`text-xs mt-0.5 leading-snug ${corDescricao}`}>{descricao}</p>
      </div>
    </div>
  );
}

// ── Tela ───────────────────────────────────────────────────────────────────────

/**
 * A tela de rastreio, já com a OS em mãos.
 *
 * Recebe a OS pronta em vez de buscá-la porque as duas rotas que a usam
 * descobrem a loja de formas diferentes: a nova pelo slug na URL, a antiga
 * pelo banco do tenant principal. A tela é a mesma nos dois casos.
 */
export function PaginaRastreio({ os }: { os: (OsPublica & { nomeDaLoja?: string }) | null }) {
  // OS não encontrada — exibe estado amigável sem expor detalhes internos.
  if (!os) {
    return (
      <main className="min-h-screen bg-kx-superficie flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-kx-painel rounded-kx-cartao shadow-lg p-8 text-center">
          {/* Logotipo */}
          <div className="flex justify-center mb-6">
            <div className="w-12 h-12 bg-kx-primaria rounded-kx-cartao flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">T</span>
            </div>
          </div>

          <div className="w-16 h-16 bg-kx-erro-fundo rounded-full flex items-center justify-center mx-auto mb-4">
            <ClipboardList className="w-8 h-8 text-kx-erro-texto" />
          </div>
          <h1 className="text-xl font-bold text-kx-texto mb-2">OS não encontrada</h1>
          <p className="text-sm text-kx-legenda leading-relaxed">
            Não encontramos nenhuma Ordem de Serviço com o código informado. Verifique o link
            recebido ou entre em contato com nossa equipe.
          </p>
        </div>
      </main>
    );
  }

  // Bloqueia a visualização se o link expirou (entregue há mais de 6 horas).
  if (linkExpirado(os.etapaAtual, os.atualizadoEm)) {
    return (
      <main className="min-h-screen bg-kx-superficie flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-kx-painel rounded-kx-cartao shadow-lg p-8 text-center">
          {/* Logotipo */}
          <div className="flex justify-center mb-6">
            <div className="w-12 h-12 bg-kx-primaria rounded-kx-cartao flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">T</span>
            </div>
          </div>

          <div className="w-16 h-16 bg-kx-superficie rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-kx-legenda" />
          </div>
          <h1 className="text-xl font-bold text-kx-texto mb-2">Link expirado</h1>
          <p className="text-sm text-kx-legenda leading-relaxed">
            Este link de rastreio expirou. O aparelho já foi entregue e a ordem de serviço foi encerrada.
          </p>
        </div>
      </main>
    );
  }

  const idxAtual = indiceEtapaAtual(os.etapaAtual);
  const equipamentoCompleto = [os.marca, os.modelo, os.equipamento]
    .filter(Boolean)
    .join("");

  return (
    <main className="min-h-screen bg-kx-superficie py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">

        {/* Cabeçalho da página — logotipo + título */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 bg-kx-primaria rounded-kx-cartao flex items-center justify-center shadow">
            <span className="text-primary-foreground font-bold text-lg select-none">
              {(os.nomeDaLoja?.trim()[0] ?? "T").toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-kx-legenda uppercase tracking-widest font-medium">
            {os.nomeDaLoja ? `${os.nomeDaLoja} — Rastreio de Reparo` : "Rastreio de Reparo"}
          </p>
        </div>

        {/* Card principal — identificação da OS */}
        <div className="bg-kx-painel rounded-kx-cartao shadow-lg p-6 border border-kx-painel-borda">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-xs text-kx-legenda uppercase tracking-wider font-medium mb-0.5">
                Ordem de Serviço
              </p>
              <h1 className="text-3xl font-extrabold text-kx-texto tracking-tight">
                #{os.numeroOs}
              </h1>
            </div>

            {/* Badge da etapa atual */}
            <EtapaBadge etapa={os.etapaAtual} situacao={os.situacaoAtual} />
          </div>

          {/* Detalhes públicos da OS — sem dados sensíveis */}
          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-kx-superficie rounded-kx-cartao p-3">
              <dt className="text-xs text-kx-legenda font-medium mb-0.5">Cliente</dt>
              <dd className="text-sm font-semibold text-kx-texto">{os.primeiroNomeCliente}</dd>
            </div>

            <div className="bg-kx-superficie rounded-kx-cartao p-3">
              <dt className="text-xs text-kx-legenda font-medium mb-0.5">Equipamento</dt>
              <dd className="text-sm font-semibold text-kx-texto">{equipamentoCompleto}</dd>
            </div>

            <div className="bg-kx-superficie rounded-kx-cartao p-3">
              <dt className="text-xs text-kx-legenda font-medium mb-0.5">Data de Entrada</dt>
              <dd className="text-sm font-semibold text-kx-texto">{formatarData(os.criadoEm)}</dd>
            </div>
          </dl>

          {/* Relato do cliente — exibido como informação de contexto */}
          <div className="mt-4 p-3 bg-kx-alerta-fundo border border-kx-alerta rounded-kx-cartao">
            <p className="text-xs text-kx-alerta-texto font-medium mb-0.5">Problema relatado</p>
            <p className="text-sm text-kx-texto leading-relaxed">{os.relatoCliente}</p>
          </div>
        </div>

        {/* Card da linha do tempo — progressão visual do reparo */}
        <div className="bg-kx-painel rounded-kx-cartao shadow-lg p-6 border border-kx-painel-borda">
          <h2 className="text-base font-bold text-kx-texto mb-6">
            Acompanhamento do Reparo
          </h2>

          <div>
            {ETAPAS_TIMELINE.map((etapa, idx) => {
              const estado =
                idx < idxAtual
                  ? "concluida"
                  : idx === idxAtual
                    ? "atual"
                    : "pendente";

              const descricao =
                idx === idxAtual
                  ? descricaoDaEtapaAtual(os.etapaAtual, os.situacaoAtual, etapa.descricao)
                  : etapa.descricao;

              return (
                <EtapaTimeline
                  key={etapa.etapa}
                  rotulo={etapa.rotulo}
                  descricao={descricao}
                  Icone={etapa.Icone}
                  estado={estado}
                  ehUltima={idx === ETAPAS_TIMELINE.length - 1}
                />
              );
            })}
          </div>
        </div>

        {/* Rodapé informativo */}
        <p className="text-center text-xs text-kx-legenda pb-6">
          Dúvidas? Entre em contato com nossa equipe de atendimento.
          <br />
          Esta página é atualizada automaticamente conforme o andamento do reparo.
        </p>

      </div>
    </main>
  );
}

// ── Badge de etapa ─────────────────────────────────────────────────────────────

/**
 * Exibe a etapa atual da OS como um badge colorido e legível, no mesmo esquema
 * de cor por etapa que o operador vê no quadro (CLASSES_POR_ETAPA). Quando há
 * uma situação (aguardando aprovação / peça), ela entra como complemento.
 */
function EtapaBadge({ etapa, situacao }: { etapa: EtapaOS; situacao: SituacaoOS | null }) {
  const rotulo = situacao ? ROTULOS_SITUACAO_OS[situacao] : ROTULOS_ETAPA_OS[etapa];
  const classes = CLASSES_POR_ETAPA[etapa].chip;

  return (
    <span
      className={`inline-flex items-center border px-3 py-1.5 rounded-kx-pilula text-xs font-semibold tracking-wide whitespace-nowrap ${classes}`}
    >
      {rotulo}
    </span>
  );
}
