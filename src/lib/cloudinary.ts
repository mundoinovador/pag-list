import { auth } from "./firebase";
import { limparNomePasta } from "./utils"; // ou onde ela estiver

const cloudName = "ua8fdenc";
const uploadPreset = "pag-list-produtos";

console.log(cloudName, uploadPreset);

export async function enviarImagem(
  arquivo: File | null,
): Promise<string | null> {
  if (!arquivo) {
    return null;
  }

  if (!auth.currentUser?.email) {
    throw new Error("Usuário não autenticado");
  }

  const cliente = limparNomePasta(auth.currentUser.email);

  const formData = new FormData();

  formData.append("file", arquivo);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", `clientes/${cliente}/produtos`);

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

  console.log(dados.secure_url);

  return dados.secure_url;
}
