import { useEffect, useState, type ReactNode } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@lib/firebase";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterEstilosCatalogo,
  ouvirConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";

export const PERFIL_UPDATED_EVENT = "perfilAtualizado";
const PHOTO_PROFILE_UPDATED_EVENT = "photoProfileUpdated";
const STORAGE_KEY_PHOTO_PROFILE = "photoProfile";

function normalizarUrlImagem(valor: unknown): string {
  if (typeof valor !== "string") return "";
  const limpa = valor.trim();
  if (!limpa || limpa === "null" || limpa === "undefined") return "";
  return limpa;
}

function lerNomeLojaPreferencial(lojaFallback: string): string {
  if (typeof window === "undefined") return lojaFallback;
  try {
    const nomeLoja = window.localStorage.getItem("perfilNomeLoja")?.trim();
    if (nomeLoja) return nomeLoja;

    const nomeUsuario = window.localStorage.getItem("perfilNome")?.trim();
    if (nomeUsuario) return nomeUsuario;
  } catch {
    // Ignora falhas de acesso ao storage
  }
  return lojaFallback;
}

function lerPhotoProfileLocalStorage(): string {
  if (typeof window === "undefined") return "";
  try {
    return normalizarUrlImagem(
      window.localStorage.getItem(STORAGE_KEY_PHOTO_PROFILE),
    );
  } catch {
    return "";
  }
}

export default function CatalogoHeader({
  lojaId,
  quantidade,
  loja,
  config,
}: {
  lojaId: string;
  quantidade: number;
  loja: string;
  config?: CatalogoConfigData;
}): ReactNode {
  const [montado, setMontado] = useState(false);
  const [configLocal, setConfigLocal] = useState<CatalogoConfigData | null>(
    null,
  );
  const [nomePerfil, setNomePerfil] = useState<string>(loja);
  const [fotoPerfilFirestore, setFotoPerfilFirestore] = useState<string>("");
  const [fotoLocal, setFotoLocal] = useState<string>("");
  const [erroLogo, setErroLogo] = useState(false);

  useEffect(() => {
    setMontado(true);

    const sincronizarLocal = () => {
      setNomePerfil(lerNomeLojaPreferencial(loja));
      setFotoLocal(lerPhotoProfileLocalStorage());
      setErroLogo(false);
    };
    sincronizarLocal();

    window.addEventListener(PERFIL_UPDATED_EVENT, sincronizarLocal);
    window.addEventListener(PHOTO_PROFILE_UPDATED_EVENT, sincronizarLocal);
    window.addEventListener("storage", sincronizarLocal);

    let cancelarCatalogo: (() => void) | undefined;
    if (!config) {
      const cache = lerCacheCatalogo(lojaId);
      if (cache) {
        setConfigLocal(cache);
      }
      cancelarCatalogo = ouvirConfigCatalogo(lojaId, (novaConfig) => {
        setConfigLocal(novaConfig);
      });
    }

    let cancelarPerfil = () => {};
    if (lojaId) {
      const refPerfil = doc(db, "lojas", lojaId, "perfil", "geral");
      cancelarPerfil = onSnapshot(
        refPerfil,
        (snap) => {
          const data = snap.exists() ? snap.data() : null;
          const url = normalizarUrlImagem(data?.imagem);
          setFotoPerfilFirestore(url);
          setErroLogo(false);
        },
        (error) => {
          console.error("Erro ao ouvir imagem de perfil da loja:", error);
        },
      );
    }

    return () => {
      window.removeEventListener(PERFIL_UPDATED_EVENT, sincronizarLocal);
      window.removeEventListener(PHOTO_PROFILE_UPDATED_EVENT, sincronizarLocal);
      window.removeEventListener("storage", sincronizarLocal);
      cancelarCatalogo?.();
      cancelarPerfil();
    };
  }, [loja, lojaId, config]);

  const configEfetiva =
    config ?? (montado ? (configLocal ?? CATALOGO_PADRAO) : CATALOGO_PADRAO);
  const estilos = obterEstilosCatalogo(configEfetiva);
  const tituloExibido = montado
    ? configEfetiva.tituloTopo.trim() || loja || nomePerfil
    : configEfetiva.tituloTopo.trim() || nomePerfil;
  const subtituloExibido =
    configEfetiva.subtituloTopo.trim() || CATALOGO_PADRAO.subtituloTopo;
  const srcLogo = fotoPerfilFirestore || (montado ? fotoLocal : "");
  const exibirLogo =
    montado &&
    (configEfetiva.exibirLogo ?? true) &&
    Boolean(srcLogo) &&
    !erroLogo;

  return (
    <header
      className="
        sticky
        top-0
        z-20
        mb-10
        border-b
        border-slate-200
        bg-white/90
        backdrop-blur
      "
    >
      <div
        className="
          mx-auto
          flex
          max-w-7xl
          items-center
          justify-between
          px-5
          py-5
        "
      >
        <div className="flex items-center gap-3.5">
          {exibirLogo && (
            <img
              src={srcLogo}
              alt={tituloExibido || "Logo da loja"}
              onError={() => setErroLogo(true)}
              className="h-12 w-12 shrink-0 rounded-full object-cover"
            />
          )}

          <div>
            <h1
              className="
                text-2xl
                font-semibold
                tracking-tight
                text-slate-950
              "
            >
              {tituloExibido}
            </h1>

            <p
              className="
                text-sm
                text-slate-500
              "
            >
              {subtituloExibido}
            </p>
          </div>
        </div>

        {configEfetiva.mostrarCarrinho && (
          <a
            href={`/catalogo/${lojaId}/carrinho`}
            aria-label="Abrir carrinho"
            className="
              flex
              items-center
              gap-2
              rounded-full
              bg-slate-950
              px-5
              py-2.5
              text-sm
              font-medium
              text-white
              transition
              hover:bg-slate-800
              active:scale-95
            "
          >
            🛒
            {quantidade > 0 && (
              <span
                style={estilos.badgeCarrinho}
                className="
                  flex
                  h-6
                  min-w-6
                  items-center
                  justify-center
                  rounded-full
                  px-1.5
                  text-xs
                  font-semibold
                "
              >
                {quantidade}
              </span>
            )}
          </a>
        )}
      </div>
    </header>
  );
}
