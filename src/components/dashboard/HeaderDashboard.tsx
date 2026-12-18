import { iniciarDashboard } from "@lib/dashboard";
import { useEffect, useState, type ReactNode } from "react";
import ProfileOpt, { PHOTO_PROFILE_EVENT } from "./ProfileOpt";
import { buscarFotoPerfilCliente, observarUsuario } from "@lib/auth";

const PERFIL_UPDATED_EVENT = "perfilAtualizado";
const TITULO_PADRAO = "Painel Administrativo";

function normalizarFoto(valor: string | null): string | null {
  if (!valor) return null;
  const limpa = valor.trim();
  if (!limpa || limpa === "null" || limpa === "undefined") return null;
  return limpa;
}

function lerTituloHeader(): string {
  if (typeof window === "undefined") return TITULO_PADRAO;
  try {
    const nomeLoja = window.localStorage.getItem("perfilNomeLoja")?.trim();
    if (nomeLoja) return nomeLoja;

    const nomeUsuario = window.localStorage.getItem("perfilNome")?.trim();
    if (nomeUsuario) return nomeUsuario;
  } catch {
    // Ignora falhas de acesso ao storage
  }
  return TITULO_PADRAO;
}

export default function HeaderDashboard({
  logoutEvent,
}: {
  logoutEvent: () => Promise<void>;
}): ReactNode {
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoProfile, setPhotoProfile] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [titulo, setTitulo] = useState<string>(() => lerTituloHeader());

  useEffect(() => {
    const cleanupDashboard = iniciarDashboard();

    const cached = normalizarFoto(localStorage.getItem("photoProfile"));
    setPhotoProfile(cached);
    setTitulo(lerTituloHeader());

    const onCustomUpdate = () => {
      const updated = normalizarFoto(localStorage.getItem("photoProfile"));
      setPhotoProfile(updated);
    };

    const onPerfilUpdate = () => {
      setTitulo(lerTituloHeader());
    };

    window.addEventListener(PHOTO_PROFILE_EVENT, onCustomUpdate);
    window.addEventListener(PERFIL_UPDATED_EVENT, onPerfilUpdate);
    window.addEventListener("storage", onPerfilUpdate);

    const unsubscribeAuth = observarUsuario(async (user) => {
      if (!user) {
        localStorage.removeItem("photoProfile");
        setUserEmail("");
        setPhotoProfile(null);
        setTitulo(lerTituloHeader());
        return;
      }

      if (user.email) {
        setUserEmail(user.email);
      }

      const localPhoto = normalizarFoto(localStorage.getItem("photoProfile"));
      if (localPhoto) {
        setPhotoProfile(localPhoto);
        return;
      }

      try {
        const fotoBanco = normalizarFoto(
          await buscarFotoPerfilCliente(user.uid),
        );

        if (fotoBanco) {
          localStorage.setItem("photoProfile", fotoBanco);
          setPhotoProfile(fotoBanco);
        } else {
          setPhotoProfile(null);
        }
      } catch (error) {
        console.error("Erro ao buscar foto no banco:", error);
        setPhotoProfile(null);
      }
    });

    return () => {
      cleanupDashboard?.();
      unsubscribeAuth();
      window.removeEventListener(PHOTO_PROFILE_EVENT, onCustomUpdate);
      window.removeEventListener(PERFIL_UPDATED_EVENT, onPerfilUpdate);
      window.removeEventListener("storage", onPerfilUpdate);
    };
  }, []);

  return (
    <header
      className="
        flex
        justify-between
        items-center
        py-4
        mb-4
        max-[850px]:gap-4
      "
    >
      <ProfileOpt onPhotoChange={(url) => setPhotoProfile(normalizarFoto(url))}>
        <div className="flex gap-4 items-center justify-center cursor-pointer transition-shadow duration-300 hover:shadow-lg p-6 px-4 border border-white hover:border-gray-200 rounded-lg">
          <div className="flex w-16 h-16 rounded-full overflow-hidden items-center justify-center bg-gray-100 text-lg font-semibold text-gray-700">
            {photoProfile ? (
              <img
                src={photoProfile}
                alt="Foto de perfil"
                className="w-full h-full object-cover"
                onError={() => {
                  localStorage.removeItem("photoProfile");
                  setPhotoProfile(null);
                }}
              />
            ) : (
              <span>{userEmail[0]?.toUpperCase() || "?"}</span>
            )}
          </div>

          <div className="text-left flex flex-col">
            <h1 className="m-0 text-[20px] font-bold">{titulo}</h1>

            <p className="text-[14px] text-slate-500">
              {userEmail ? userEmail : "Gerencie produtos e pedidos"}
            </p>
          </div>
        </div>
      </ProfileOpt>

      {/* Desktop */}
      <div
        className="
          flex
          flex-col
          items-end
          gap-1.5
          max-[600px]:hidden
        "
      >
        <button
          onClick={logoutEvent}
          className="
              border
              border-black
              text-black-950
              rounded-[10px]
              px-8
              py-3
              cursor-pointer
              transition-colors
              duration-300

              hover:bg-black
              hover:text-white
            "
        >
          Sair
        </button>
      </div>

      {/* Mobile */}
      <div className="block min-[601px]:hidden">
        {/* Menu fullscreen */}
        <nav
          className={`
            fixed
            top-0
            right-0
            z-10
            h-screen
            w-screen
            bg-[#e3e4f0]
            flex
            flex-col
            justify-center
            items-center
            gap-8
            transition-opacity
            duration-300

            ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"}
          `}
        >
          <p
            id="authStatus"
            className="
              text-white
              text-sm
            "
          />

          <a
            href="/dashboard"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Pedidos
          </a>

          <a
            href="/dashboard/produtos"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Produtos
          </a>

          <a
            href="/dashboard/novo-produto"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Novo produto
          </a>

          <a
            href="/dashboard/qrcode"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Qrcode cliente
          </a>

          <button
            onClick={logoutEvent}
            className="
              border
              border-black
              text-black-950
              rounded-[10px]
              px-8
              py-3
              cursor-pointer
              transition-colors
              duration-300

              hover:bg-black
              hover:text-white
            "
          >
            Sair
          </button>
        </nav>

        {/* Hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className={`
            flex
            w-10
            h-8
            flex-col
            gap-2
            cursor-pointer
            items-center
            justify-center
            z-20
            transition-transform
            hover:scale-[1.1]

            ${menuOpen ? "fixed right-[3%] top-22" : ""}
          `}
        >
          <span
            className={`
              w-full
              h-0.5
              bg-[#292929]
              transition-transform
              duration-300

              ${menuOpen ? "-translate-y-2 rotate-45 bg-black" : ""}
            `}
          />

          <span
            className={`
              w-full
              h-0.5
              bg-black
              transition-opacity
              duration-300

              ${menuOpen ? "opacity-0" : ""}
            `}
          />

          <span
            className={`
              w-full
              h-0.5
              bg-black
              transition-transform
              duration-300

              ${menuOpen ? "-translate-y-7 -rotate-45 bg-black" : ""}
            `}
          />
        </button>
      </div>
    </header>
  );
}
