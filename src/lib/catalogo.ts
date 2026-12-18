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

export interface CatalogoConfigData {
  tituloTopo: string;
  subtituloTopo: string;
  textoBotaoVer: string;
  exibirBanner: boolean;
  bannerTitulo: string;
  bannerSubtitulo: string;
  corDestaque: string;
  corTextoBanner: string;
  colunasDesktop: ColunasCatalogo;
  mostrarDescricao: boolean;
  mostrarCarrinho: boolean;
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

const REGEX_HEX = /^#[0-9A-Fa-f]{6}$/;
const CACHE_PREFIX = "catalogoConfig:";

export const CATALOGO_PADRAO: CatalogoConfigData = {
  tituloTopo: "",
  subtituloTopo: "Catálogo oficial",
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
};

// --- Helpers internos ---

function exigirUsuarioLogado() {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
}

function exigirLojaId(lojaId?: string): string {
  const id = (lojaId ?? localStorage.getItem("lojaId") ?? "").trim();
  if (!id) throw new Error("ID da loja não informado.");
  return id;
}

function normalizarColunas(valor: unknown): ColunasCatalogo {
  return valor === "2" || valor === "3" || valor === "4" ? valor : "3";
}

function normalizarHex(valor: unknown, fallback: string): string {
  if (typeof valor !== "string") return fallback;
  const limpa = valor.trim();
  return REGEX_HEX.test(limpa) ? limpa : fallback;
}

function refLoja(lojaId: string) {
  return doc(db, "lojas", lojaId);
}

export function normalizarConfigCatalogo(
  fonte?: Partial<CatalogoConfigData> | null,
): CatalogoConfigData {
  if (!fonte) return { ...CATALOGO_PADRAO };

  return {
    tituloTopo:
      typeof fonte.tituloTopo === "string"
        ? fonte.tituloTopo
        : CATALOGO_PADRAO.tituloTopo,
    subtituloTopo:
      typeof fonte.subtituloTopo === "string"
        ? fonte.subtituloTopo
        : CATALOGO_PADRAO.subtituloTopo,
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
  };
}

function mapearCatalogoDoc(data?: DocumentData): CatalogoConfigData {
  if (!data) return { ...CATALOGO_PADRAO };
  const fonte = (data.catalogo ?? data) as Partial<CatalogoConfigData>;
  return normalizarConfigCatalogo(fonte);
}

// --- Cache local por loja (opcional para componentes públicos) ---

export function lerCacheCatalogo(lojaId: string): CatalogoConfigData | null {
  if (!lojaId) return null;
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
  if (!lojaId) return;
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
  const snap = await getDoc(refLoja(id));

  if (!snap.exists()) {
    return lerCacheCatalogo(id) ?? { ...CATALOGO_PADRAO };
  }

  const config = mapearCatalogoDoc(snap.data());
  salvarCacheCatalogo(id, config);
  return config;
}

export function ouvirConfigCatalogo(
  lojaId: string,
  onChange: (config: CatalogoConfigData) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const id = lojaId.trim();
  if (!id) {
    onChange({ ...CATALOGO_PADRAO });
    return () => {};
  }

  return onSnapshot(
    refLoja(id),
    (snap) => {
      const config = snap.exists()
        ? mapearCatalogoDoc(snap.data())
        : (lerCacheCatalogo(id) ?? { ...CATALOGO_PADRAO });

      salvarCacheCatalogo(id, config);
      onChange(config);
    },
    (error) => {
      onError?.(error);
      onChange(lerCacheCatalogo(id) ?? { ...CATALOGO_PADRAO });
    },
  );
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
  };

  await setDoc(
    refLoja(id),
    {
      catalogo: payload,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: user.uid,
    },
    { merge: true },
  );

  salvarCacheCatalogo(id, payload);
  return payload;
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
