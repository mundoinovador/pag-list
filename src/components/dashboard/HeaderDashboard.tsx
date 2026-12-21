import { iniciarDashboard } from "@lib/dashboard";
import { useEffect, useState, type ReactNode } from "react";
import { buscarFotoPerfilCliente, observarUsuario } from "@lib/auth";
import { buscarConfigCatalogo } from "@lib/catalogo";
import ProfileOpt from "./ProfileOpt";

const PHOTO_PROFILE_EVENT = "photoProfile";
const CATALOGO_UPDATED_EVENT = "catalogoAtualizado";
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
    const raw = localStorage.getItem("catalogoConfig");

    if (raw) {
      const config = JSON.parse(raw) as { tituloTopo?: string };
      const titulo = config.tituloTopo?.trim();

      if (titulo) return titulo;
    }

    const nomeLoja = localStorage.getItem("perfilNomeLoja")?.trim();
    if (nomeLoja) return nomeLoja;

    const nomeUsuario = localStorage.getItem("perfilNome")?.trim();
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
  const [titulo, setTitulo] = useState<string>(TITULO_PADRAO);

  useEffect(() => {
    const cleanupDashboard = iniciarDashboard();

    let ativo = true;

    const atualizarTitulo = async () => {
      if (!ativo) return;
      setTitulo(lerTituloHeader());

      const lojaId = localStorage.getItem("lojaId");

      if (!lojaId) return;

      try {
        const config = await buscarConfigCatalogo(lojaId);

        if (!ativo) return;

        const novoTitulo = config.tituloTopo?.trim();

        if (novoTitulo) {
          setTitulo(novoTitulo);
        }
      } catch (error) {
        console.error("Erro ao atualizar título do catálogo:", error);
      }
    };

    const cached = normalizarFoto(localStorage.getItem("photoProfile"));

    setPhotoProfile(cached);
    void atualizarTitulo();

    const onCustomUpdate = () => {
      const updated = normalizarFoto(localStorage.getItem("photoProfile"));
      setPhotoProfile(updated);
    };

    const onPerfilUpdate = () => {
      void atualizarTitulo();
    };

    window.addEventListener(PHOTO_PROFILE_EVENT, onCustomUpdate);
    window.addEventListener("perfilAtualizado", onPerfilUpdate);
    window.addEventListener(CATALOGO_UPDATED_EVENT, onPerfilUpdate);
    window.addEventListener("storage", onPerfilUpdate);

    const unsubscribeAuth = observarUsuario(async (user) => {
      if (!user) {
        localStorage.removeItem("photoProfile");
        if (!ativo) return;
        setUserEmail("");
        setPhotoProfile(null);
        setTitulo(TITULO_PADRAO);
        return;
      }

      if (user.email && ativo) {
        setUserEmail(user.email);
      }

      void atualizarTitulo();

      const localPhoto = normalizarFoto(localStorage.getItem("photoProfile"));

      if (localPhoto) {
        if (ativo) setPhotoProfile(localPhoto);
        return;
      }

      try {
        const fotoBanco = normalizarFoto(
          await buscarFotoPerfilCliente(user.uid),
        );

        if (!ativo) return;

        if (fotoBanco) {
          localStorage.setItem("photoProfile", fotoBanco);
          setPhotoProfile(fotoBanco);
        } else {
          setPhotoProfile(null);
        }
      } catch (error) {
        console.error("Erro ao buscar foto no banco:", error);
        if (ativo) setPhotoProfile(null);
      }
    });

    return () => {
      ativo = false;
      cleanupDashboard?.();
      unsubscribeAuth();

      window.removeEventListener(PHOTO_PROFILE_EVENT, onCustomUpdate);
      window.removeEventListener("perfilAtualizado", onPerfilUpdate);
      window.removeEventListener(CATALOGO_UPDATED_EVENT, onPerfilUpdate);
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
              <img
                src={"/logo-pag-list.jpg"}
                alt="Foto de perfil"
                className="w-full h-full object-cover"
                onError={() => {
                  localStorage.removeItem("photoProfile");
                  setPhotoProfile(null);
                }}
              />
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
      <div className="hidden min-[601px]:flex flex-col items-end gap-1.5">
        <button
          type="button"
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
      <div className="flex min-[601px]:hidden items-center">
        <nav
          className={`
            fixed
            inset-0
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
          <p id="authStatus" className="text-white text-sm" />

          <a
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="text-2xl hover:underline hover:font-bold transition duration-200"
          >
            Pedidos
          </a>

          <a
            href="/dashboard/produtos"
            onClick={() => setMenuOpen(false)}
            className="text-2xl hover:underline hover:font-bold transition duration-200"
          >
            Produtos
          </a>

          <a
            href="/dashboard/novo-produto"
            onClick={() => setMenuOpen(false)}
            className="text-2xl hover:underline hover:font-bold transition duration-200"
          >
            Novo produto
          </a>

          <a
            href="/dashboard/qrcode"
            onClick={() => setMenuOpen(false)}
            className="text-2xl hover:underline hover:font-bold transition duration-200"
          >
            Qrcode cliente
          </a>

          <button
            type="button"
            onClick={async () => {
              setMenuOpen(false);
              await logoutEvent();
            }}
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

        <button
          type="button"
          aria-label="Abrir ou fechar menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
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
            ${menuOpen ? "fixed right-4 top-6" : ""}
          `}
        >
          <span
            className={`
              w-full
              h-0.5
              bg-[#292929]
              transition-transform
              duration-300
              ${menuOpen ? "translate-y-2.5 rotate-45 bg-black" : ""}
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
              ${menuOpen ? "-translate-y-2.5 -rotate-45 bg-black" : ""}
            `}
          />
        </button>
      </div>
    </header>
  );
}
