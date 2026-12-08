import type { Permissao } from "@/lib/auth/permissoes";
import { moduloDaRota, type IdModulo } from "@/lib/modulos/catalogo";

export type SubItemNavegacao = {
  label: string;
  path: string;
  /** Ausente = visível pra qualquer usuário logado. Presente = precisa de ALGUMA dessas permissões. */
  permissoesRequeridas?: readonly Permissao[];
};

export type ItemNavegacao = {
  label: string;
  path: string;
  iconKey: string;
  filhos?: readonly SubItemNavegacao[];
};

// Fonte única da navegação principal. Consumida pelo cabeçalho e pelo menu mobile.
// "Configurações" não entra aqui: vive no menu do usuário.
//
// Redesenho 11/2026 (direção aprovada pelo dono): os módulos foram AGRUPADOS
// pra caber numa barra horizontal limpa (antes eram 13 itens, que quebravam em
// duas linhas e poluíam o topo). Agora são 7 grupos. Dashboard saiu do menu —
// é a tela inicial, alcançada pela marca no canto. Prefeitura entrou no
// Financeiro (é o mesmo módulo); PDV e Vendas viraram "Vendas"; e Agenda,
// Metas, Ferramentas e Ajuda viraram "Mais".
//
// O `path` de um grupo é sempre o de uma PÁGINA REAL (um teste garante isso) —
// por isso o grupo usa a rota do primeiro filho relevante; o clique no grupo,
// no desktop, abre o dropdown, não navega. Grupos cujo `path` é de núcleo
// (/crm, /agenda) aparecem sempre; os filhos é que são filtrados por módulo e
// permissão, um a um.
export const ITENS_NAVEGACAO: readonly ItemNavegacao[] = [
  {
    label: "Ordens de Serviço",
    path: "/os",
    iconKey: "OS",
    filhos: [
      // "Em andamento" aponta para /os puro: "Hub Central" levava ao MESMO
      // lugar e saiu. O item se chamava "Kanban"; desde que a tela passou a
      // oferecer quadro OU lista, o nome diz o QUE se ve, nao o formato. Sem parametro, ele tambem vale para quem chega a /os por
      // qualquer outro link — e nas outras abas perde pela especificidade
      // (`indiceFilhoAtivo`), entao o destaque continua certo.
      { label: "Em andamento", path: "/os" },
      { label: "Finalizadas", path: "/os?modo=lista" },
      { label: "Garantias", path: "/os?modo=garantia" },
      // A tela existia e funcionava desde que as marcas de peça entraram —
      // custo lançado na OS contra o valor cobrado, agrupado por tipo e
      // marca, que é o relatório de lucro de peça que o dono pediu. O que
      // faltava era a porta: nenhum link no sistema levava até ela, e sem
      // link uma tela pronta vale o mesmo que uma tela que não existe.
      { label: "Relatório de peças", path: "/os/relatorio-pecas" },
    ],
  },
  // PDV + Vendas num grupo só (pedido do dono). `path` no PDV (página real) —
  // o balcão é o uso diário; o dropdown dá os dois.
  {
    label: "Vendas",
    path: "/pdv",
    iconKey: "Vendas",
    filhos: [
      { label: "PDV (balcão)", path: "/pdv" },
      { label: "Pedidos de venda", path: "/vendas" },
    ],
  },
  {
    label: "Clientes",
    path: "/crm",
    iconKey: "CRM",
    filhos: [
      // O "Hub Central" era uma tela de indicadores com valores fixos em zero
      // e textos de alerta escritos no codigo — removida em 02/11/2026. O /crm
      // passou a ser a propria tela de clientes, e Oportunidades e o funil
      // sairam por decisao do dono: o CRM dele e cadastro de cliente e
      // proposta, nao pipeline comercial.
      { label: "Clientes", path: "/crm" },
      { label: "Fornecedores", path: "/crm?papel=fornecedor" },
      { label: "Propostas", path: "/crm/propostas" },
    ],
  },
  {
    label: "Estoque",
    path: "/estoque",
    iconKey: "Estoque",
    filhos: [
      { label: "Produtos", path: "/estoque" },
      { label: "Entrada de nota", path: "/estoque/notas/nova", permissoesRequeridas: ["estoque.editar"] },
    ],
  },
  // Financeiro inclui Prefeitura (mesmo módulo "financeiro", ver catalogo.ts).
  // O dono pediu pra enxugar: a Prefeitura virou um item só (a tela de
  // Resultado já leva pro Caixa pela sub-navegação dela), tirando um item do
  // topo. As telas de dentro do Financeiro (DRE, Configurações, etc.) ficam na
  // sub-navegação do próprio módulo, pra não inchar este menu.
  {
    label: "Financeiro",
    path: "/financeiro",
    iconKey: "Financeiro",
    filhos: [
      { label: "Visão Geral", path: "/financeiro", permissoesRequeridas: ["financeiro.ver"] },
      { label: "Contas a Receber", path: "/financeiro/receber", permissoesRequeridas: ["financeiro.ver"] },
      { label: "Contas a Pagar", path: "/financeiro/pagar", permissoesRequeridas: ["financeiro.ver"] },
      { label: "Fluxo e Relatórios", path: "/financeiro/fluxo", permissoesRequeridas: ["dashboard.financeiro"] },
      { label: "Notas Fiscais", path: "/financeiro/notas-fiscais", permissoesRequeridas: ["financeiro.ver"] },
      { label: "Prefeitura", path: "/prefeitura" },
    ],
  },
  {
    label: "Marketing",
    path: "/marketing",
    iconKey: "Marketing",
    filhos: [
      { label: "Análise & Dicas", path: "/marketing/analise" },
      { label: "Mensagens", path: "/marketing/inbox" },
      { label: "Comentários", path: "/marketing/comentarios" },
      { label: "Publicações", path: "/marketing/publicacoes" },
      { label: "Instagram", path: "/marketing/instagram" },
      { label: "TikTok", path: "/marketing/tiktok" },
      { label: "Perfil do Google", path: "/marketing/google" },
      { label: "Conexões", path: "/marketing/conexoes" },
    ],
  },
  // "Mais": o que não é uso diário — Agenda, Metas, Ferramentas e Ajuda. `path`
  // na Agenda (núcleo), então o grupo aparece sempre; cada filho some sozinho
  // se o módulo dele estiver desligado.
  {
    label: "Mais",
    path: "/agenda",
    iconKey: "Mais",
    filhos: [
      // Compromissos da equipe + vencimentos do financeiro + prazos de meta.
      { label: "Agenda", path: "/agenda" },
      { label: "Metas", path: "/metas" },
      // Ferramentas de bancada (modulo "ferramentas"); /ferramentas lista todas.
      { label: "Ferramentas", path: "/ferramentas" },
      // Guias passo a passo das tarefas do sistema (lib/ajuda/artigos.ts).
      { label: "Ajuda", path: "/ajuda" },
    ],
  },
];

type LeituraParametros = Pick<URLSearchParams, "get">;

function separarCaminho(path: string): { pathname: string; parametros: Array<[string, string]> } {
  const [pathname = "", query = ""] = path.split("?");
  const parametros: Array<[string, string]> = [];

  if (query) {
    for (const [chave, valor] of new URLSearchParams(query).entries()) {
      parametros.push([chave, valor]);
    }
  }

  return { pathname, parametros };
}

/**
 * Um caminho está ativo quando a rota atual bate com ele.
 * "/" só casa com a raiz; caminhos com query exigem que todo parâmetro declarado confira.
 */
export function estaAtivo(
  path: string,
  pathname: string,
  searchParams: LeituraParametros
): boolean {
  const { pathname: alvo, parametros } = separarCaminho(path);

  if (alvo === "/") {
    return pathname === "/" && parametros.every(([chave, valor]) => searchParams.get(chave) === valor);
  }

  const casaPathname = pathname === alvo || pathname.startsWith(`${alvo}/`);

  if (!casaPathname) {
    return false;
  }

  return parametros.every(([chave, valor]) => searchParams.get(chave) === valor);
}

// Quanto mais específico o caminho (segmentos e parâmetros), maior a pontuação.
function pontuarEspecificidade(path: string): number {
  const { pathname, parametros } = separarCaminho(path);
  const segmentos = pathname.split("/").filter(Boolean).length;

  return segmentos * 10 + parametros.length;
}

/**
 * Entre filhos que casam com a rota atual, vence o mais específico.
 * É o que separa "/os", "/os?modo=kanban" e "/os?modo=lista".
 */
export function indiceFilhoAtivo(
  filhos: readonly SubItemNavegacao[],
  pathname: string,
  searchParams: LeituraParametros
): number {
  let indiceVencedor = -1;
  let melhorPontuacao = -1;

  filhos.forEach((filho, indice) => {
    if (!estaAtivo(filho.path, pathname, searchParams)) {
      return;
    }

    const pontuacao = pontuarEspecificidade(filho.path);

    if (pontuacao > melhorPontuacao) {
      melhorPontuacao = pontuacao;
      indiceVencedor = indice;
    }
  });

  return indiceVencedor;
}

/** Um item é ativo quando ele mesmo casa com a rota ou quando algum filho casa. */
export function itemEstaAtivo(
  item: ItemNavegacao,
  pathname: string,
  searchParams: LeituraParametros
): boolean {
  if (estaAtivo(item.path, pathname, searchParams)) {
    return true;
  }

  return indiceFilhoAtivo(item.filhos ?? [], pathname, searchParams) >= 0;
}

/**
 * Fase 1D-2, Parte 4: uma página bloqueada por `AcessoNegado` some do menu —
 * quem não pode abrir a página não vê o link. Filhos sem `permissoesRequeridas`
 * ficam visíveis pra qualquer usuário logado.
 */
export function filhosVisiveis(
  item: ItemNavegacao,
  temAlgumaPermissao: (permissoes: readonly Permissao[]) => boolean
): readonly SubItemNavegacao[] {
  if (!item.filhos) return [];

  return item.filhos.filter(
    (filho) => !filho.permissoesRequeridas || temAlgumaPermissao(filho.permissoesRequeridas)
  );
}

/**
 * Caminho pro qual o item pai deve linkar: o próprio `item.path` quando ele
 * segue visível entre os filhos filtrados, senão o primeiro filho visível —
 * evita levar o usuário pro hub bloqueado quando só um filho secundário
 * (ex.: Inteligência) permanece acessível pra ele.
 */
export function caminhoDoItem(item: ItemNavegacao, filhosFiltrados: readonly SubItemNavegacao[]): string {
  if (!item.filhos?.length) return item.path;
  if (filhosFiltrados.some((filho) => filho.path === item.path)) return item.path;
  return filhosFiltrados[0]?.path ?? item.path;
}

/**
 * O menu da loja: sem os itens (e submenus) de modulos nao contratados
 * (lib/modulos/catalogo.ts). O modulo de cada link vem da propria rota.
 */
export function itensDaNavegacao(modulosAtivos: ReadonlySet<IdModulo>): readonly ItemNavegacao[] {
  const liberado = (path: string) => {
    const modulo = moduloDaRota(path.split("?")[0] ?? path);
    return modulo === null || modulosAtivos.has(modulo);
  };
  return ITENS_NAVEGACAO.filter((item) => liberado(item.path)).map((item) =>
    item.filhos ? { ...item, filhos: item.filhos.filter((filho) => liberado(filho.path)) } : item
  );
}
