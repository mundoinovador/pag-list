import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@lib/firebase";

export type ColunasCatalogo = "2" | "3" | "4";

export type DiaSemanaIdx = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DiaHorarioAtendimento {
  ativo: boolean;
  abertura: string; // "HH:MM"
  fechamento: string; // "HH:MM"
}

export type HorarioAtendimentoConfig = Partial<
  Record<DiaSemanaIdx, DiaHorarioAtendimento>
>;

export interface StatusHorarioLoja {
  aberta: boolean;
  fechadoManualmente: boolean;
  resumo: string;
}

export interface CatalogoConfigData {
  tituloTopo: string;
  subtituloTopo: string;
  logoUrl?: string;
  exibirLogo?: boolean;
  textoBotaoVer: string;
  exibirBanner: boolean;
  bannerTitulo: string;
  bannerSubtitulo: string;
  corDestaque: string;
  corTextoBanner: string;
  colunasDesktop: ColunasCatalogo;
  mostrarDescricao: boolean;
  mostrarCarrinho: boolean;
  fechadoManualmente: boolean;
  horarioAtendimento: HorarioAtendimentoConfig;
}

export interface EstilosCatalogoPublico {
  banner: {
    backgroundColor: string;
    color: string;
  };
  botaoAcao: {
    backgroundColor: string;
    color: string;
  };
  badgeCarrinho: {
    backgroundColor: string;
    color: string;
  };
}

const REGEX_HEX_6 = /^#[0-9A-Fa-f]{6}$/;
const REGEX_HEX_3 = /^[0-9A-Fa-f]{3}$/;
const REGEX_HEX_6_SEM_HASH = /^[0-9A-Fa-f]{6}$/;
const REGEX_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const CACHE_PREFIX = "catalogoConfig:";

const DIAS_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
] as const;

export const HORARIO_ATENDIMENTO_PADRAO: Record<
  DiaSemanaIdx,
  DiaHorarioAtendimento
> = {
  0: { ativo: false, abertura: "08:00", fechamento: "18:00" },
  1: { ativo: true, abertura: "08:00", fechamento: "18:00" },
  2: { ativo: true, abertura: "08:00", fechamento: "18:00" },
  3: { ativo: true, abertura: "08:00", fechamento: "18:00" },
  4: { ativo: true, abertura: "08:00", fechamento: "18:00" },
  5: { ativo: true, abertura: "08:00", fechamento: "18:00" },
  6: { ativo: true, abertura: "08:00", fechamento: "14:00" },
};

export const CATALOGO_PADRAO: CatalogoConfigData = {
  tituloTopo: "",
  subtituloTopo: "Catálogo oficial",
  logoUrl: "",
  exibirLogo: true,
  textoBotaoVer: "Ver",
  exibirBanner: true,
  bannerTitulo: "Encontre produtos incríveis",
  bannerSubtitulo:
    "Escolha seus produtos favoritos e faça seu pedido rapidamente.",
  corDestaque: "#1252e6",
  corTextoBanner: "#ffffff",
  colunasDesktop: "3",
  mostrarDescricao: true,
  mostrarCarrinho: true,
  fechadoManualmente: false,
  horarioAtendimento: { ...HORARIO_ATENDIMENTO_PADRAO },
};

// --- Helpers internos ---

function exigirUsuarioLogado() {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
}

function lerLojaIdStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const valor = window.localStorage.getItem("lojaId")?.trim();
    return valor || null;
  } catch {
    return null;
  }
}

function exigirLojaId(lojaId?: string): string {
  const direto = lojaId?.trim();
  if (direto) return direto;

  const armazenado = lerLojaIdStorage();
  if (armazenado) return armazenado;

  const uid = auth.currentUser?.uid?.trim();
  if (uid) return uid;

  throw new Error("ID da loja não informado e usuário não autenticado.");
}

function normalizarColunas(valor: unknown): ColunasCatalogo {
  if (typeof valor === "number") {
    const str = String(valor);
    return str === "2" || str === "3" || str === "4" ? str : "3";
  }
  return valor === "2" || valor === "3" || valor === "4" ? valor : "3";
}

function normalizarHex(valor: unknown, fallback: string): string {
  if (typeof valor !== "string") return fallback;
  const limpa = valor.trim();
  if (REGEX_HEX_6.test(limpa)) return limpa.toLowerCase();
  if (REGEX_HEX_6_SEM_HASH.test(limpa)) return `#${limpa.toLowerCase()}`;

  const semHash = limpa.startsWith("#") ? limpa.slice(1) : limpa;
  if (REGEX_HEX_3.test(semHash)) {
    const expandido = semHash
      .split("")
      .map((ch) => `${ch}${ch}`)
      .join("");
    return `#${expandido.toLowerCase()}`;
  }

  return fallback;
}

function normalizarHora(valor: unknown, fallback: string): string {
  if (typeof valor !== "string") return fallback;
  const limpa = valor.trim();
  return REGEX_HORA.test(limpa) ? limpa : fallback;
}

function normalizarLogoUrl(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor.trim().slice(0, 500);
}

function normalizarHorarioAtendimento(
  fonte?: Partial<
    Record<string | number, Partial<DiaHorarioAtendimento>>
  > | null,
): HorarioAtendimentoConfig {
  const resultado: HorarioAtendimentoConfig = {};

  for (let i = 0; i <= 6; i++) {
    const dia = i as DiaSemanaIdx;
    const base = HORARIO_ATENDIMENTO_PADRAO[dia];
    const bruto = fonte?.[dia] ?? fonte?.[String(dia)];

    if (!bruto || typeof bruto !== "object") {
      resultado[dia] = { ...base };
      continue;
    }

    resultado[dia] = {
      ativo: typeof bruto.ativo === "boolean" ? bruto.ativo : base.ativo,
      abertura: normalizarHora(bruto.abertura, base.abertura),
      fechamento: normalizarHora(bruto.fechamento, base.fechamento),
    };
  }

  return resultado;
}

function minutosDesdeMeiaNoite(hora: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function refCatalogoConfig(lojaId: string) {
  return doc(db, "lojas", lojaId, "catalogo", "config");
}

function refLojaLegado(lojaId: string) {
  return doc(db, "lojas", lojaId);
}

export function normalizarConfigCatalogo(
  fonte?: Partial<CatalogoConfigData> | null,
): CatalogoConfigData {
  if (!fonte) {
    return {
      ...CATALOGO_PADRAO,
      horarioAtendimento: normalizarHorarioAtendimento(),
    };
  }

  return {
    tituloTopo:
      typeof fonte.tituloTopo === "string"
        ? fonte.tituloTopo
        : CATALOGO_PADRAO.tituloTopo,
    subtituloTopo:
      typeof fonte.subtituloTopo === "string"
        ? fonte.subtituloTopo
        : CATALOGO_PADRAO.subtituloTopo,
    logoUrl: normalizarLogoUrl(fonte.logoUrl),
    exibirLogo:
      typeof fonte.exibirLogo === "boolean"
        ? fonte.exibirLogo
        : (CATALOGO_PADRAO.exibirLogo ?? true),
    textoBotaoVer:
      typeof fonte.textoBotaoVer === "string" && fonte.textoBotaoVer.trim()
        ? fonte.textoBotaoVer
        : CATALOGO_PADRAO.textoBotaoVer,
    exibirBanner:
      typeof fonte.exibirBanner === "boolean"
        ? fonte.exibirBanner
        : CATALOGO_PADRAO.exibirBanner,
    bannerTitulo:
      typeof fonte.bannerTitulo === "string"
        ? fonte.bannerTitulo
        : CATALOGO_PADRAO.bannerTitulo,
    bannerSubtitulo:
      typeof fonte.bannerSubtitulo === "string"
        ? fonte.bannerSubtitulo
        : CATALOGO_PADRAO.bannerSubtitulo,
    corDestaque: normalizarHex(fonte.corDestaque, CATALOGO_PADRAO.corDestaque),
    corTextoBanner: normalizarHex(
      fonte.corTextoBanner,
      CATALOGO_PADRAO.corTextoBanner,
    ),
    colunasDesktop: normalizarColunas(fonte.colunasDesktop),
    mostrarDescricao:
      typeof fonte.mostrarDescricao === "boolean"
        ? fonte.mostrarDescricao
        : CATALOGO_PADRAO.mostrarDescricao,
    mostrarCarrinho:
      typeof fonte.mostrarCarrinho === "boolean"
        ? fonte.mostrarCarrinho
        : CATALOGO_PADRAO.mostrarCarrinho,
    fechadoManualmente:
      typeof fonte.fechadoManualmente === "boolean"
        ? fonte.fechadoManualmente
        : CATALOGO_PADRAO.fechadoManualmente,
    horarioAtendimento: normalizarHorarioAtendimento(fonte.horarioAtendimento),
  };
}

function mapearCatalogoDoc(data?: DocumentData): CatalogoConfigData {
  if (!data) {
    return {
      ...CATALOGO_PADRAO,
      horarioAtendimento: normalizarHorarioAtendimento(),
    };
  }

  const fonteCatalogo =
    data.catalogo && typeof data.catalogo === "object"
      ? (data.catalogo as Partial<CatalogoConfigData>)
      : (data as Partial<CatalogoConfigData>);

  const mesclado: Partial<CatalogoConfigData> = {
    ...fonteCatalogo,
    logoUrl:
      typeof fonteCatalogo.logoUrl === "string"
        ? fonteCatalogo.logoUrl
        : typeof data.logoUrl === "string"
          ? data.logoUrl
          : CATALOGO_PADRAO.logoUrl,
    exibirLogo:
      typeof fonteCatalogo.exibirLogo === "boolean"
        ? fonteCatalogo.exibirLogo
        : typeof data.exibirLogo === "boolean"
          ? data.exibirLogo
          : CATALOGO_PADRAO.exibirLogo,
    fechadoManualmente:
      typeof fonteCatalogo.fechadoManualmente === "boolean"
        ? fonteCatalogo.fechadoManualmente
        : typeof data.fechadoManualmente === "boolean"
          ? data.fechadoManualmente
          : CATALOGO_PADRAO.fechadoManualmente,
    horarioAtendimento:
      (fonteCatalogo.horarioAtendimento as CatalogoConfigData["horarioAtendimento"]) ??
      (data.horarioAtendimento as CatalogoConfigData["horarioAtendimento"]),
  };

  return normalizarConfigCatalogo(mesclado);
}

// --- Cache local por loja (opcional para componentes públicos) ---

export function lerCacheCatalogo(lojaId: string): CatalogoConfigData | null {
  if (!lojaId || typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${lojaId}`);
    if (!raw) return null;
    return normalizarConfigCatalogo(
      JSON.parse(raw) as Partial<CatalogoConfigData>,
    );
  } catch {
    return null;
  }
}

export function salvarCacheCatalogo(
  lojaId: string,
  config: CatalogoConfigData,
): void {
  if (!lojaId || typeof window === "undefined") return;
  try {
    localStorage.setItem(`${CACHE_PREFIX}${lojaId}`, JSON.stringify(config));
  } catch {
    // Ignora falhas de quota/privacidade do navegador
  }
}

// --- Leitura e escrita no Firestore ---

export async function buscarConfigCatalogo(
  lojaId: string,
): Promise<CatalogoConfigData> {
  const id = exigirLojaId(lojaId);
  const snap = await getDoc(refCatalogoConfig(id));

  if (snap.exists()) {
    const config = mapearCatalogoDoc(snap.data());
    salvarCacheCatalogo(id, config);
    return config;
  }

  // Fallback único para dado antigo em lojas/{lojaId}
  const snapLegado = await getDoc(refLojaLegado(id));
  if (snapLegado.exists()) {
    const dataLegado = snapLegado.data();
    if (dataLegado?.catalogo) {
      const config = mapearCatalogoDoc(dataLegado);
      salvarCacheCatalogo(id, config);
      return config;
    }
  }

  return lerCacheCatalogo(id) ?? normalizarConfigCatalogo();
}

export function ouvirConfigCatalogo(
  lojaId: string,
  onChange: (config: CatalogoConfigData) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const id = lojaId.trim();
  if (!id) {
    onChange(normalizarConfigCatalogo());
    return () => {};
  }

  let ativo = true;

  const unsubscribe = onSnapshot(
    refCatalogoConfig(id),
    async (snap) => {
      if (!ativo) return;

      if (snap.exists()) {
        const config = mapearCatalogoDoc(snap.data());
        salvarCacheCatalogo(id, config);
        onChange(config);
        return;
      }

      try {
        const snapLegado = await getDoc(refLojaLegado(id));
        if (!ativo) return;

        if (snapLegado.exists() && snapLegado.data()?.catalogo) {
          const config = mapearCatalogoDoc(snapLegado.data());
          salvarCacheCatalogo(id, config);
          onChange(config);
          return;
        }
      } catch (err) {
        console.warn("[ouvirConfigCatalogo] fallback legado falhou:", id, err);
      }

      onChange(lerCacheCatalogo(id) ?? normalizarConfigCatalogo());
    },
    (error) => {
      if (!ativo) return;
      console.error("[ouvirConfigCatalogo] erro no snapshot:", id, error);
      onError?.(error);
      onChange(lerCacheCatalogo(id) ?? normalizarConfigCatalogo());
    },
  );

  return () => {
    ativo = false;
    unsubscribe();
  };
}

export async function salvarConfigCatalogo(
  config: CatalogoConfigData,
  lojaId?: string,
): Promise<CatalogoConfigData> {
  const user = exigirUsuarioLogado();
  const id = exigirLojaId(lojaId);

  const payload: CatalogoConfigData = {
    tituloTopo: config.tituloTopo.trim().slice(0, 60),
    subtituloTopo: config.subtituloTopo.trim().slice(0, 80),
    logoUrl: normalizarLogoUrl(config.logoUrl),
    exibirLogo: config.exibirLogo ?? true,
    textoBotaoVer: (config.textoBotaoVer.trim() || "Ver").slice(0, 20),
    exibirBanner: Boolean(config.exibirBanner),
    bannerTitulo: config.bannerTitulo.trim().slice(0, 80),
    bannerSubtitulo: config.bannerSubtitulo.trim().slice(0, 160),
    corDestaque: normalizarHex(config.corDestaque, CATALOGO_PADRAO.corDestaque),
    corTextoBanner: normalizarHex(
      config.corTextoBanner,
      CATALOGO_PADRAO.corTextoBanner,
    ),
    colunasDesktop: normalizarColunas(config.colunasDesktop),
    mostrarDescricao: Boolean(config.mostrarDescricao),
    mostrarCarrinho: Boolean(config.mostrarCarrinho),
    fechadoManualmente: Boolean(config.fechadoManualmente),
    horarioAtendimento: normalizarHorarioAtendimento(config.horarioAtendimento),
  };

  await setDoc(
    refCatalogoConfig(id),
    {
      ...payload,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: user.uid,
    },
    { merge: true },
  );

  salvarCacheCatalogo(id, payload);
  return payload;
}

export async function aplicarConfigCatalogoExterna(
  patch: Partial<CatalogoConfigData>,
  lojaId?: string,
): Promise<CatalogoConfigData> {
  const id = exigirLojaId(lojaId);
  const atual = await buscarConfigCatalogo(id);
  const mesclado = normalizarConfigCatalogo({ ...atual, ...patch });
  const salvo = await salvarConfigCatalogo(mesclado, id);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem("catalogoConfig", JSON.stringify(salvo));
      window.dispatchEvent(new Event("catalogoAtualizado"));
    } catch {
      // Ignora falhas de acesso ao browser
    }
  }

  return salvo;
}

// --- Regra de horário de atendimento ---

export function avaliarHorarioAtendimento(
  config: Pick<CatalogoConfigData, "fechadoManualmente" | "horarioAtendimento">,
  agora: Date = new Date(),
): StatusHorarioLoja {
  if (config.fechadoManualmente) {
    return {
      aberta: false,
      fechadoManualmente: true,
      resumo: "Fechada temporariamente pela loja",
    };
  }

  const horario = normalizarHorarioAtendimento(config.horarioAtendimento);
  const diaAtual = agora.getDay() as DiaSemanaIdx;
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();

  const diaAnterior = ((diaAtual + 6) % 7) as DiaSemanaIdx;
  const cfgAnterior = horario[diaAnterior];
  if (cfgAnterior?.ativo) {
    const iniAnt = minutosDesdeMeiaNoite(cfgAnterior.abertura);
    const fimAnt = minutosDesdeMeiaNoite(cfgAnterior.fechamento);
    if (
      iniAnt !== null &&
      fimAnt !== null &&
      fimAnt < iniAnt &&
      minutosAgora < fimAnt
    ) {
      return {
        aberta: true,
        fechadoManualmente: false,
        resumo: `Aberta até ${cfgAnterior.fechamento}`,
      };
    }
  }

  const cfgHoje = horario[diaAtual];
  if (cfgHoje?.ativo) {
    const ini = minutosDesdeMeiaNoite(cfgHoje.abertura);
    const fim = minutosDesdeMeiaNoite(cfgHoje.fechamento);
    if (ini !== null && fim !== null) {
      const dentroDoTurno =
        fim >= ini
          ? minutosAgora >= ini && minutosAgora < fim
          : minutosAgora >= ini;

      if (dentroDoTurno) {
        return {
          aberta: true,
          fechadoManualmente: false,
          resumo: `Aberta até ${cfgHoje.fechamento}`,
        };
      }

      if (minutosAgora < ini) {
        return {
          aberta: false,
          fechadoManualmente: false,
          resumo: `Abre hoje às ${cfgHoje.abertura}`,
        };
      }
    }
  }

  for (let offset = 1; offset <= 7; offset++) {
    const proximoDia = ((diaAtual + offset) % 7) as DiaSemanaIdx;
    const cfgProx = horario[proximoDia];
    if (cfgProx?.ativo && minutosDesdeMeiaNoite(cfgProx.abertura) !== null) {
      const labelDia = offset === 1 ? "amanhã" : DIAS_SEMANA[proximoDia];
      return {
        aberta: false,
        fechadoManualmente: false,
        resumo: `Abre ${labelDia} às ${cfgProx.abertura}`,
      };
    }
  }

  return {
    aberta: false,
    fechadoManualmente: false,
    resumo: "Sem horário de atendimento definido",
  };
}

// --- Helpers visuais para os componentes do catálogo público ---

export function obterClassesGridCatalogo(colunas: ColunasCatalogo): string {
  switch (colunas) {
    case "2":
      return "grid grid-cols-1 sm:grid-cols-2 gap-5";
    case "4":
      return "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5";
    case "3":
    default:
      return "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5";
  }
}

export function obterEstilosCatalogo(
  config: CatalogoConfigData,
): EstilosCatalogoPublico {
  const destaque = normalizarHex(
    config.corDestaque,
    CATALOGO_PADRAO.corDestaque,
  );
  const textoBanner = normalizarHex(
    config.corTextoBanner,
    CATALOGO_PADRAO.corTextoBanner,
  );

  return {
    banner: {
      backgroundColor: destaque,
      color: textoBanner,
    },
    botaoAcao: {
      backgroundColor: destaque,
      color: "#ffffff",
    },
    badgeCarrinho: {
      backgroundColor: destaque,
      color: "#ffffff",
    },
  };
}
