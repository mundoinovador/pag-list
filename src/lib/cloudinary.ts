import { auth } from "./firebase";
import { limparNomePasta } from "./utils"; // ou onde ela estiver

const cloudName = "ua8fdenc";
const uploadPreset = "pag-list-produtos";

function resolverPastaLoja(lojaId?: string): string {
  const direto = lojaId?.trim();
  if (direto) {
    return `lojas/${direto}/produtos`;
  }

  if (typeof window !== "undefined") {
    try {
      const localLojaId = window.localStorage.getItem("lojaId")?.trim();
      if (localLojaId) {
        return `lojas/${localLojaId}/produtos`;
      }
    } catch {
      // Ignora falhas de acesso ao storage
    }
  }

  const user = auth.currentUser;
  if (user?.uid) {
    return `lojas/${user.uid}/produtos`;
  }

  if (user?.email) {
    return `lojas/${limparNomePasta(user.email)}/produtos`;
  }

  throw new Error("Usuário não autenticado");
}

export async function enviarImagem(
  arquivo: File | null,
  lojaId?: string,
): Promise<string | null> {
  if (!arquivo) {
    return null;
  }

  if (!auth.currentUser) {
    throw new Error("Usuário não autenticado");
  }

  const folder = resolverPastaLoja(lojaId);

  const formData = new FormData();

  formData.append("file", arquivo);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", folder);

  const resposta = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  const dados = await resposta.json();

  if (!dados.secure_url) {
    console.error(dados);
    throw new Error("Erro ao enviar imagem");
  }

  return dados.secure_url;
}
