import { useEffect, useState, type ReactNode } from "react";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterEstilosCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";

export const PERFIL_UPDATED_EVENT = "perfilAtualizado";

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

  useEffect(() => {
    setMontado(true);

    if (!config) {
      const cache = lerCacheCatalogo(lojaId);
      if (cache) {
        setConfigLocal(cache);
      }
    }

    const sincronizar = () => setNomePerfil(lerNomeLojaPreferencial(loja));
    sincronizar();

    window.addEventListener(PERFIL_UPDATED_EVENT, sincronizar);
    window.addEventListener("storage", sincronizar);

    return () => {
      window.removeEventListener(PERFIL_UPDATED_EVENT, sincronizar);
      window.removeEventListener("storage", sincronizar);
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
