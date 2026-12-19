import { useState, type ReactNode } from "react";

interface PopupCompartilharCatalogoProps {
  aberto: boolean;
  onFechar: () => void;
  lojaId?: string;
  urlCatalogo?: string;
}

function resolverUrlCatalogo(lojaIdProp?: string, urlProp?: string): string {
  if (urlProp?.trim()) return urlProp.trim();

  let slug = (lojaIdProp ?? "").trim();
  if (!slug && typeof window !== "undefined") {
    try {
      slug = (window.localStorage.getItem("lojaId") ?? "").trim();
    } catch {
      // Ignora falhas de acesso ao storage
    }
  }

  if (typeof window !== "undefined") {
    const origem = window.location.origin;
    return slug ? `${origem}/catalogo/${encodeURIComponent(slug)}` : origem;
  }

  return slug ? `/catalogo/${encodeURIComponent(slug)}` : "/catalogo";
}

function lerNomeLojaLocal(): string {
  if (typeof window === "undefined") return "";
  try {
    return (
      window.localStorage.getItem("perfilNomeLoja")?.trim() ||
      window.localStorage.getItem("perfilNome")?.trim() ||
      ""
    );
  } catch {
    return "";
  }
}

export default function CompartilharCatalogo({
  aberto,
  onFechar,
  lojaId,
  urlCatalogo,
}: PopupCompartilharCatalogoProps): ReactNode {
  const [copiado, setCopiado] = useState(false);

  if (!aberto) return null;

  const url = resolverUrlCatalogo(lojaId, urlCatalogo);
  const nomeLoja = lerNomeLojaLocal();
  const textoCompartilhar = nomeLoja
    ? `Confira o catálogo de ${nomeLoja}: ${url}`
    : `Confira o catálogo: ${url}`;

  async function copiarLink(): Promise<void> {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (typeof document !== "undefined") {
        const input = document.createElement("input");
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  function compartilharWhatsapp(): void {
    const href = `https://wa.me/?text=${encodeURIComponent(textoCompartilhar)}`;
    window.open(href, "_blank", "noopener,noreferrer");
  }

  function compartilharInstagram(): void {
    void copiarLink();
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onFechar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Compartilhar catálogo"
        className="w-80 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-900">
            Compartilhar catálogo
          </span>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="cursor-pointer rounded-lg px-2 py-0.5 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            ✕
          </button>
        </div>

        <div className="mb-3 flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
          <input
            type="text"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full bg-transparent text-xs text-gray-700 outline-none"
          />
          <button
            type="button"
            onClick={() => void copiarLink()}
            className="shrink-0 cursor-pointer rounded-lg bg-gray-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-gray-800"
          >
            {copiado ? "Copiado" : "Copiar"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={compartilharWhatsapp}
            className="cursor-pointer rounded-xl bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700"
          >
            WhatsApp
          </button>
          <button
            type="button"
            onClick={compartilharInstagram}
            className="cursor-pointer rounded-xl bg-pink-600 px-3 py-2 text-xs font-medium text-white hover:bg-pink-700"
          >
            Instagram
          </button>
        </div>
      </div>
    </div>
  );
}
