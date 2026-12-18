import { useState, type ReactNode } from "react";
import { logoutDashboard } from "@lib/dashboard";

function IconLogoutOutline() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

const CHAVES_LIMPAR_NO_LOGOUT = [
  "lojaId",
  "photoProfile",
  "perfilNome",
  "perfilNomeLoja",
  "perfilWhatsapp",
  "perfilReceberPedidosWhatsapp",
  "perfilHorarioFuncionamento",
  "contatoWhatsapp",
  "contatoInstagram",
  "contatoTiktok",
  "contatoFacebook",
  "contatoSuporte",
  "catalogoConfig",
] as const;

export default function ScreenDesconectar(): ReactNode {
  const [saindo, setSaindo] = useState(false);

  async function handleDesconectar(): Promise<void> {
    if (saindo) return;
    setSaindo(true);

    try {
      for (const chave of CHAVES_LIMPAR_NO_LOGOUT) {
        localStorage.removeItem(chave);
      }

      await logoutDashboard();
    } catch (error) {
      console.error("Erro ao desconectar:", error);
      setSaindo(false);
    }
  }

  return (
    <div className="flex flex-col w-full p-6">
      <h2 className="text-lg text-gray-500 border-b border-b-gray-300 pb-2 mb-4">
        Desconectar
      </h2>

      <div className="relative flex flex-1 w-full overflow-hidden rounded-xl border border-gray-200/80 bg-white/70">
        {/* Wallpaper minimalista com poucos traços abstratos */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full text-red-700/[0.06]"
          viewBox="0 0 800 500"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="140"
            cy="110"
            r="130"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 8"
          />
          <path
            d="M420 460 C530 330, 660 410, 820 310"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-10 text-center">
          <span className="mb-3 rounded-full border border-red-200/90 bg-red-50/80 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-red-700">
            Encerrar sessão
          </span>

          <h3 className="text-xl font-semibold tracking-tight text-gray-800">
            Deseja sair do painel?
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500">
            Ao desconectar, sua sessão será encerrada e os dados em cache deste
            navegador serão limpos para evitar conflito com outra conta.
          </p>

          <button
            type="button"
            disabled={saindo}
            onClick={() => void handleDesconectar()}
            className="group mt-6 inline-flex items-center gap-3 rounded-xl border border-red-600/40 bg-transparent px-6 py-3 text-sm font-medium text-red-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-red-600 hover:bg-red-600/10 hover:shadow-[0_10px_28px_-10px_rgba(220,38,38,0.35)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600/85 text-white transition-transform duration-300 group-hover:scale-105 group-hover:bg-red-600">
              <IconLogoutOutline />
            </span>
            <span>{saindo ? "Saindo..." : "Sair da conta"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
