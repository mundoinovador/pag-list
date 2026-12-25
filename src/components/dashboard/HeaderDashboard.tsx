import { iniciarDashboard } from "@lib/dashboard";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { doc, getDoc } from "firebase/firestore";
import { observarUsuario, resolverLojaIdUsuario } from "@lib/auth";
import { buscarConfigCatalogo } from "@lib/catalogo";
import { db } from "@lib/firebase";
import ProfileOpt from "./ProfileOpt";

const TITULO_PADRAO = "Painel Administrativo";
const LOGO_PADRAO = "/logo-pag-list.jpg";

const NAV_LINKS = [
  { href: "/dashboard", label: "Pedidos" },
  { href: "/dashboard/produtos", label: "Produtos" },
  { href: "/dashboard/novo-produto", label: "Novo produto" },
  { href: "/dashboard/qrcode", label: "Qrcode cliente" },
];

const LOGOUT_BTN_CLASS =
  "border border-black text-black-950 rounded-[10px] px-8 py-3 cursor-pointer transition-colors duration-300 hover:bg-black hover:text-white";

const normalizarFoto = (valor?: string | null): string | null => {
  const limpa = valor?.trim();
  return !limpa || limpa === "null" || limpa === "undefined" ? null : limpa;
};

const comCacheBust = (url: string, tag?: string | number | null): string => {
  if (url.startsWith("blob:") || url.startsWith("data:")) return url;
  if (tag === undefined || tag === null || tag === "") return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${encodeURIComponent(String(tag))}`;
};

async function resolverLojaIdEfetivo(uid: string): Promise<string> {
  try {
    const lojaId = await resolverLojaIdUsuario(uid);
    if (lojaId) return lojaId;
  } catch {
    // Fallback para localStorage ou uid
  }

  try {
    const local = localStorage.getItem("lojaId")?.trim();
    if (local) return local;
  } catch {
    // Ignora falhas de acesso ao storage
  }

  return uid;
}

async function buscarLogoLoja(lojaId: string): Promise<string | null> {
  const snap = await getDoc(doc(db, "lojas", lojaId, "perfil", "geral"));
  if (!snap.exists()) return null;

  const data = snap.data() as {
    imagem?: unknown;
    atualizadoEm?: { toMillis?: () => number };
  };
  const url =
    typeof data.imagem === "string" ? normalizarFoto(data.imagem) : null;
  if (!url) return null;

  return comCacheBust(url, data.atualizadoEm?.toMillis?.());
}

function lerTituloLocal(): string {
  try {
    const raw = localStorage.getItem("catalogoConfig");
    const titulo = raw
      ? (JSON.parse(raw) as { tituloTopo?: string }).tituloTopo?.trim()
      : "";
    return (
      titulo ||
      localStorage.getItem("perfilNomeLoja")?.trim() ||
      localStorage.getItem("perfilNome")?.trim() ||
      TITULO_PADRAO
    );
  } catch {
    return TITULO_PADRAO;
  }
}

export default function HeaderDashboard({
  logoutEvent,
}: {
  logoutEvent: () => Promise<void>;
}): ReactNode {
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoProfile, setPhotoProfile] = useState<string | null>(null);
  const [imgFalhou, setImgFalhou] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [titulo, setTitulo] = useState(TITULO_PADRAO);

  const authSeqRef = useRef(0);
  const photoVersionRef = useRef(0);
  const usuarioAtualRef = useRef<{ uid: string; seq: number } | null>(null);

  const definirFoto = (url?: string | null) => {
    photoVersionRef.current += 1;
    setImgFalhou(false);
    setPhotoProfile(normalizarFoto(url));
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    usuarioAtualRef.current = null;
    definirFoto(null);
    await logoutEvent();
  };

  useEffect(() => {
    const cleanupDashboard = iniciarDashboard();
    let ativo = true;

    const atualizarTitulo = async (lojaId?: string) => {
      if (!ativo) return;

      setTitulo(lerTituloLocal());

      const alvoLojaId = lojaId ?? localStorage.getItem("lojaId")?.trim();
      if (!alvoLojaId) return;

      try {
        const config = await buscarConfigCatalogo(alvoLojaId);

        if (ativo && config.tituloTopo?.trim()) {
          setTitulo(config.tituloTopo.trim());
        }
      } catch (error) {
        console.error("Erro ao atualizar título do catálogo:", error);
      }
    };

    const carregarFoto = async (uid: string, seq: number) => {
      const versaoInicial = photoVersionRef.current;
      const lojaId = await resolverLojaIdEfetivo(uid);

      try {
        const foto = (await buscarLogoLoja(lojaId)) ?? LOGO_PADRAO;

        if (
          !ativo ||
          seq !== authSeqRef.current ||
          photoVersionRef.current !== versaoInicial
        ) {
          return;
        }

        setImgFalhou(false);
        setPhotoProfile(foto);
      } catch (error) {
        console.error("Erro ao buscar foto no banco:", error);
      }
    };

    const onPerfilAtualizado = () => {
      void atualizarTitulo();

      const atual = usuarioAtualRef.current;

      if (atual) {
        void carregarFoto(atual.uid, atual.seq);
      }
    };

    const onCatalogoAtualizado = () => {
      void atualizarTitulo();
    };

    void atualizarTitulo();

    window.addEventListener("perfilAtualizado", onPerfilAtualizado);
    window.addEventListener("catalogoAtualizado", onCatalogoAtualizado);

    const unsubscribeAuth = observarUsuario(async (user) => {
      const seq = ++authSeqRef.current;

      if (!user) {
        usuarioAtualRef.current = null;
        if (!ativo || seq !== authSeqRef.current) return;
        setUserEmail("");
        setPhotoProfile(null);
        setImgFalhou(false);
        setTitulo(TITULO_PADRAO);
        return;
      }

      usuarioAtualRef.current = { uid: user.uid, seq };
      if (user.email) setUserEmail(user.email);

      const lojaId = await resolverLojaIdEfetivo(user.uid);
      if (!ativo || seq !== authSeqRef.current) return;

      void atualizarTitulo(lojaId);
      await carregarFoto(user.uid, seq);
    });

    return () => {
      ativo = false;
      cleanupDashboard?.();
      unsubscribeAuth();
      window.removeEventListener("perfilAtualizado", onPerfilAtualizado);
      window.removeEventListener("catalogoAtualizado", onCatalogoAtualizado);
    };
  }, []);

  const srcAvatar = !imgFalhou && photoProfile ? photoProfile : LOGO_PADRAO;

  return (
    <header className="flex justify-between items-center py-4 mb-4 max-[850px]:gap-4">
      <ProfileOpt onPhotoChange={definirFoto}>
        <div className="flex gap-4 items-center justify-center cursor-pointer transition-shadow duration-300 hover:shadow-lg p-6 px-4 border border-white hover:border-gray-200 rounded-lg">
          <div className="flex w-16 h-16 rounded-full overflow-hidden items-center justify-center bg-gray-100 text-lg font-semibold text-gray-700">
            <img
              src={srcAvatar}
              alt="Foto de perfil"
              className="w-full h-full object-cover"
              onError={() => photoProfile && setImgFalhou(true)}
            />
          </div>

          <div className="text-left flex flex-col">
            <h1 className="m-0 text-[20px] font-bold">{titulo}</h1>
            <p className="text-[14px] text-slate-500">
              {userEmail || "Gerencie produtos e pedidos"}
            </p>
          </div>
        </div>
      </ProfileOpt>

      {/* Desktop */}
      <div className="hidden min-[601px]:flex flex-col items-end gap-1.5">
        <button
          type="button"
          onClick={handleLogout}
          className={LOGOUT_BTN_CLASS}
        >
          Sair
        </button>
      </div>

      {/* Mobile */}
      <div className="flex min-[601px]:hidden items-center">
        <nav
          className={`fixed inset-0 z-10 h-screen w-screen bg-[#e3e4f0] flex flex-col justify-center items-center gap-8 transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <p id="authStatus" className="text-white text-sm" />

          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="text-2xl hover:underline hover:font-bold transition duration-200"
            >
              {item.label}
            </a>
          ))}

          <button
            type="button"
            onClick={handleLogout}
            className={LOGOUT_BTN_CLASS}
          >
            Sair
          </button>
        </nav>

        <button
          type="button"
          aria-label="Abrir ou fechar menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className={`flex w-10 h-8 flex-col gap-2 cursor-pointer items-center justify-center z-20 transition-transform hover:scale-[1.1] ${
            menuOpen ? "fixed right-4 top-6" : ""
          }`}
        >
          <span
            className={`w-full h-0.5 bg-[#292929] transition-transform duration-300 ${
              menuOpen ? "translate-y-2.5 rotate-45 bg-black" : ""
            }`}
          />
          <span
            className={`w-full h-0.5 bg-black transition-opacity duration-300 ${
              menuOpen ? "opacity-0" : ""
            }`}
          />
          <span
            className={`w-full h-0.5 bg-black transition-transform duration-300 ${
              menuOpen ? "-translate-y-2.5 -rotate-45 bg-black" : ""
            }`}
          />
        </button>
      </div>
    </header>
  );
}
