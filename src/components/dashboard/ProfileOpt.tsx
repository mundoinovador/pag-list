import { useEffect, useRef, useState, type ReactNode } from "react";
import { doc, getDoc } from "firebase/firestore";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@components/ui/dialog";
import { Separator } from "@components/ui/separator";
import ButtonMenuSidePopup from "./PopupConfig/ButtonMenuSidePopup";
import ScreenPerfil from "./PopupConfig/ScreenPerfil";
import ScreenContato from "./PopupConfig/ScreenContato";
import { atualizarImagemPerfilLoja } from "@lib/products";
import { resolverLojaIdUsuario } from "@lib/auth";
import { auth, db } from "@lib/firebase";
import ScreenCatalogo from "./PopupConfig/ScreenCatalogo";
import ScreenSuporte from "./PopupConfig/ScreenSuporte";
import ScreenDesconectar from "./PopupConfig/ScreenDesconectar";

const MENU_ITEMS = ["Perfil", "Catalogo", "Desconectar"] as const;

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

async function resolverLojaIdPopup(): Promise<string> {
  try {
    const local = localStorage.getItem("lojaId")?.trim();
    if (local) return local;
  } catch {
    // Ignora falhas de acesso ao storage
  }

  const uid = auth.currentUser?.uid;
  if (!uid) return "";

  try {
    const lojaId = await resolverLojaIdUsuario(uid);
    if (lojaId) return lojaId;
  } catch {
    // Ignora erro de leitura
  }

  return "";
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

export default function ProfileOpt({
  children,
  onPhotoChange,
}: {
  children: ReactNode;
  onPhotoChange?: (url: string | null) => void;
}): ReactNode {
  const [buttonMenuSelect, setButtonMenuSelect] = useState<string>("Perfil");
  const [preview, setPreview] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const fetchSeqRef = useRef(0);

  const limparBlob = () => {
    if (!blobUrlRef.current) return;
    URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = null;
  };

  const carregarFotoBanco = async () => {
    if (blobUrlRef.current) return;
    const seq = ++fetchSeqRef.current;
    const lojaId = await resolverLojaIdPopup();

    try {
      const url = lojaId ? await buscarLogoLoja(lojaId) : null;

      if (seq !== fetchSeqRef.current || blobUrlRef.current) return;
      setPreview(url);
      onPhotoChange?.(url);
    } catch (error) {
      console.error("Erro ao buscar foto de perfil:", error);
    }
  };

  useEffect(() => () => limparBlob(), []);

  async function handleImagem(event: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    event.target.value = "";
    if (!arquivo) return;

    fetchSeqRef.current += 1;
    limparBlob();
    const objectUrl = URL.createObjectURL(arquivo);
    blobUrlRef.current = objectUrl;
    setPreview(objectUrl);

    const lojaId = await resolverLojaIdPopup();
    if (!lojaId) {
      console.warn("lojaId não encontrado para atualizar imagem do perfil");
      return;
    }

    try {
      const imagemPerfil = await atualizarImagemPerfilLoja({
        imagem: arquivo,
        lojaId,
      });

      const urlBase = normalizarFoto(imagemPerfil);
      if (!urlBase) return;

      const urlFinal = comCacheBust(urlBase, Date.now());
      limparBlob();
      setPreview(urlFinal);
      onPhotoChange?.(urlFinal);
      window.dispatchEvent(new Event("perfilAtualizado"));
    } catch (error) {
      console.error("Erro ao atualizar imagem:", error);
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) void carregarFotoBanco();
      }}
    >
      <DialogTrigger className="max-w-full text-left">{children}</DialogTrigger>
      <DialogContent className="w-[95vw] max-w-[95vw] md:max-w-[78vw] lg:max-w-[60vw] max-h-[90vh] p-4 sm:p-6 md:p-8 bg-gray-100 overflow-hidden flex flex-col">
        <DialogHeader className="mb-2 sm:mb-4 shrink-0">
          <DialogTitle>Configurações</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col md:flex-row gap-4 md:gap-5 flex-1 min-h-0 overflow-hidden">
          {/* Sidebar / Topo no mobile */}
          <div className="w-full md:w-[32%] lg:w-[30%] md:min-w-[210px] shrink-0 flex flex-col gap-3 sm:gap-4 md:gap-6 items-center">
            <form className="flex justify-center items-center shrink-0">
              <label
                htmlFor="imagemPerfil"
                className="w-20 h-20 sm:w-24 sm:h-24 md:w-32 md:h-32 border-2 border-dashed border-[#ccc] rounded-full overflow-hidden bg-[#f0f0f0] text-[#777] cursor-pointer flex justify-center items-center transition-colors hover:border-gray-400"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Pré-visualização"
                    className="w-full h-full object-cover"
                    onError={() => !blobUrlRef.current && setPreview(null)}
                  />
                ) : (
                  <h2 className="text-center text-xs sm:text-sm px-2">
                    Logo da empresa
                  </h2>
                )}
              </label>

              <input
                id="imagemPerfil"
                type="file"
                accept="image/*"
                hidden
                onChange={handleImagem}
              />
            </form>

            {/* Menu: horizontal no mobile, vertical no desktop */}
            <div className="w-full overflow-x-auto md:overflow-x-visible md:overflow-y-auto [&::-webkit-scrollbar]:h-1 md:[&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400 pb-1 md:pb-4 md:pr-1">
              <div className="flex flex-row md:flex-col gap-2 w-max md:w-full">
                {MENU_ITEMS.map((titulo) => (
                  <ButtonMenuSidePopup
                    key={titulo}
                    onActive={setButtonMenuSelect}
                    titulo={titulo}
                    buttonSelect={buttonMenuSelect}
                  />
                ))}
              </div>
            </div>
          </div>

          <Separator
            orientation="horizontal"
            className="bg-gray-300 md:hidden shrink-0"
          />
          <Separator
            orientation="vertical"
            className="bg-gray-300 hidden md:block shrink-0"
          />

          {/* Conteúdo da aba ativa */}
          <div className="flex-1 min-h-0 min-w-0 overflow-y-auto flex">
            {buttonMenuSelect === "Perfil" && <ScreenPerfil />}
            {buttonMenuSelect === "Contato" && <ScreenContato />}
            {buttonMenuSelect === "Catalogo" && <ScreenCatalogo />}
            {buttonMenuSelect === "Suporte" && <ScreenSuporte />}
            {buttonMenuSelect === "Desconectar" && <ScreenDesconectar />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
