import { useEffect, useRef, useState, type ReactNode } from "react";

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
import { salvarFotoPerfilCliente } from "@lib/auth";
import { auth } from "@lib/firebase";
import ScreenCatalogo from "./PopupConfig/ScreenCatalogo";
import ScreenSuporte from "./PopupConfig/ScreenSuporte";
import ScreenDesconectar from "./PopupConfig/ScreenDesconectar";

export const PHOTO_PROFILE_EVENT = "photoProfileUpdated";

function normalizarFoto(valor: string | null): string | null {
  if (!valor) return null;
  const limpa = valor.trim();
  if (!limpa || limpa === "null" || limpa === "undefined") return null;
  return limpa;
}

export default function ProfileOpt({
  children,
  onPhotoChange,
}: {
  children: ReactNode;
  onPhotoChange?: (url: string | null) => void;
}): ReactNode {
  const [buttonMenuSelect, setButtonMenuSelect] = useState("Perfil");
  const [preview, setPreview] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const syncPreview = () => {
      if (blobUrlRef.current) return;
      setPreview(normalizarFoto(localStorage.getItem("photoProfile")));
    };

    syncPreview();
    window.addEventListener(PHOTO_PROFILE_EVENT, syncPreview);

    return () => {
      window.removeEventListener(PHOTO_PROFILE_EVENT, syncPreview);
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  async function handleImagem(event: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    event.target.value = "";

    if (!arquivo) return;

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    const objectUrl = URL.createObjectURL(arquivo);
    blobUrlRef.current = objectUrl;
    setPreview(objectUrl);

    const lojaId = localStorage.getItem("lojaId");
    const uid = auth.currentUser?.uid;

    if (!lojaId) {
      console.warn("lojaId não encontrado no localStorage");
      return;
    }

    try {
      const imagemPerfil = await atualizarImagemPerfilLoja({
        imagem: arquivo,
        lojaId,
      });

      const urlFinal = normalizarFoto(imagemPerfil);
      if (!urlFinal) return;

      if (uid) {
        await salvarFotoPerfilCliente(uid, urlFinal);
      }

      localStorage.setItem("photoProfile", urlFinal);
      setPreview(urlFinal);
      onPhotoChange?.(urlFinal);
      window.dispatchEvent(new Event(PHOTO_PROFILE_EVENT));

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    } catch (error) {
      console.error("Erro ao atualizar imagem:", error);
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open && !blobUrlRef.current) {
          setPreview(normalizarFoto(localStorage.getItem("photoProfile")));
        }
      }}
    >
      <DialogTrigger>{children}</DialogTrigger>
      <DialogContent className="md:max-w-[60vw] p-8 bg-gray-100">
        <DialogHeader className="mb-4">
          <DialogTitle>Configurações</DialogTitle>
        </DialogHeader>

        <div className="h-[60vh] flex gap-4">
          <div className="min-w-[30%] flex flex-col gap-6 items-center">
            <form className="flex justify-center items-center">
              <label
                htmlFor="imagemPerfil"
                className="
                  w-35
                  h-35
                  border-2
                  border-dashed
                  border-[#ccc]
                  rounded-[50%]
                  overflow-hidden
                  bg-[#f0f0f0]
                  text-[#777]
                  cursor-pointer
                  flex
                  justify-center
                  items-center
                "
              >
                {preview ? (
                  <img
                    src={preview}
                    alt="Pré-visualização"
                    className="w-full h-full object-cover"
                    onError={() => {
                      if (blobUrlRef.current) return;
                      localStorage.removeItem("photoProfile");
                      setPreview(null);
                    }}
                  />
                ) : (
                  <h2 className="text-center text-sm w-fit">Logo da empresa</h2>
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

            <div
              dir="rtl"
              className="w-full overflow-y-auto [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-400 pl-4 pb-4"
            >
              <div dir="ltr" className="flex flex-col gap-2">
                <ButtonMenuSidePopup
                  onActive={setButtonMenuSelect}
                  titulo="Perfil"
                  buttonSelect={buttonMenuSelect}
                />
                <ButtonMenuSidePopup
                  onActive={setButtonMenuSelect}
                  titulo="Contato"
                  buttonSelect={buttonMenuSelect}
                />
                <ButtonMenuSidePopup
                  onActive={setButtonMenuSelect}
                  titulo="Catalogo"
                  buttonSelect={buttonMenuSelect}
                />
                <ButtonMenuSidePopup
                  onActive={setButtonMenuSelect}
                  titulo="Suporte"
                  buttonSelect={buttonMenuSelect}
                />
                <ButtonMenuSidePopup
                  onActive={setButtonMenuSelect}
                  titulo="Desconectar"
                  buttonSelect={buttonMenuSelect}
                />
              </div>
            </div>
          </div>

          <Separator orientation="vertical" className="bg-gray-300" />

          <div className="flex w-full">
            {buttonMenuSelect === "Perfil" ? <ScreenPerfil /> : <></>}
            {buttonMenuSelect === "Contato" ? <ScreenContato /> : <></>}
            {buttonMenuSelect === "Catalogo" ? <ScreenCatalogo /> : <></>}
            {buttonMenuSelect === "Suporte" ? <ScreenSuporte /> : <></>}
            {buttonMenuSelect === "Desconectar" ? <ScreenDesconectar /> : <></>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
