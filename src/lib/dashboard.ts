import { doc, serverTimestamp, setDoc } from "firebase/firestore";

import { observarUsuario, validarCliente, logout } from "@lib/auth";
import { db } from "@lib/firebase";
import { limparNomePasta } from "@lib/utils";

export function observarLargura(setWidth: (width: number) => void): () => void {
  function handleResize() {
    setWidth(window.innerWidth);
  }

  handleResize();

  window.addEventListener("resize", handleResize);

  return () => {
    window.removeEventListener("resize", handleResize);
  };
}

export function isDesktop(width: number): boolean {
  return width >= 700;
}

export async function garantirLojaDocumento(
  uid: string,
  email?: string | null,
): Promise<string> {
  const emailNormalizado = email?.trim().toLowerCase() ?? "";
  const lojaId = emailNormalizado ? limparNomePasta(emailNormalizado) : uid;

  if (!lojaId) return "";

  try {
    await setDoc(
      doc(db, "lojas", lojaId),
      {
        donoUid: uid,
        email: emailNormalizado,
        emailFormatado: lojaId,
        atualizadoEm: serverTimestamp(),
      },
      { merge: true },
    );

    try {
      localStorage.setItem("lojaId", lojaId);
    } catch {
      // Ignora falhas de acesso ao storage
    }
  } catch (error) {
    console.error("Erro ao garantir documento da loja:", error);
  }

  return lojaId;
}

export function iniciarDashboard() {
  return observarUsuario(async (user) => {
    if (!user) {
      window.location.href = "/";
      return;
    }

    const autorizado = await validarCliente(user);

    if (!autorizado) {
      logoutDashboard();

      return;
    }

    await garantirLojaDocumento(user.uid, user.email);
  });
}

export async function logoutDashboard(): Promise<void> {
  localStorage.clear();
  await logout();

  window.location.href = "/";
}
