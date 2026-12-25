import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";

import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

import { auth, db } from "./firebase.js";
import { limparNomePasta } from "./utils";

const provider = new GoogleAuthProvider();

provider.setCustomParameters({
  prompt: "select_account",
});

const CHAVE_LOJA_ID = "lojaId";
const CHAVE_CATALOGO_CACHE = "catalogoConfig";
const PREFIXO_CATALOGO_CACHE = "catalogoConfig:";

const promessasResolucaoLoja = new Map<string, Promise<string>>();

function salvarLojaIdLocal(lojaId: string): void {
  if (typeof window === "undefined" || !lojaId) return;
  try {
    window.localStorage.setItem(CHAVE_LOJA_ID, lojaId);
  } catch {
    // Ignora falhas de acesso ao storage
  }
}

function limparSessaoLocalLoja(): void {
  if (typeof window === "undefined") return;
  try {
    const chavesParaRemover: string[] = [
      CHAVE_LOJA_ID,
      CHAVE_CATALOGO_CACHE,
      "perfilNomeLoja",
      "perfilNome",
      "perfilWhatsapp",
      "perfilReceberPedidosWhatsapp",
      "photoProfile",
    ];

    for (let i = 0; i < window.localStorage.length; i++) {
      const chave = window.localStorage.key(i);
      if (chave && chave.startsWith(PREFIXO_CATALOGO_CACHE)) {
        chavesParaRemover.push(chave);
      }
    }

    for (const chave of chavesParaRemover) {
      window.localStorage.removeItem(chave);
    }
  } catch {
    // Ignora falhas de acesso ao storage
  }
}

export async function loginGoogle() {
  const resultado = await signInWithPopup(auth, provider);

  await criarPerfilCliente(resultado.user);
  await resolverLojaIdUsuario(resultado.user.uid);

  return resultado;
}

export async function logout() {
  promessasResolucaoLoja.clear();
  try {
    return await signOut(auth);
  } finally {
    limparSessaoLocalLoja();
  }
}

export function observarUsuario(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function validarCliente(user: User): Promise<boolean> {
  const token = await user.getIdTokenResult(true);

  return Boolean(token.claims.cliente);
}

export async function criarPerfilCliente(user: User) {
  const referencia = doc(db, "clientes", user.uid);
  const existente = await getDoc(referencia);
  const emailFormatado = limparNomePasta(user.email ?? "");

  if (existente.exists()) {
    const lojaAtual = String(existente.data()?.lojaId ?? "").trim() || user.uid;
    salvarLojaIdLocal(lojaAtual);

    await setDoc(
      doc(db, "lojas", lojaAtual),
      {
        donoUid: user.uid,
        emailFormatado,
      },
      { merge: true },
    );
    return;
  }

  const lojaId = user.uid;

  await Promise.all([
    setDoc(referencia, {
      nome: user.displayName ?? "Catálogo",
      email: user.email,
      emailFormatado,
      lojaId,
      criadoEm: serverTimestamp(),
    }),
    setDoc(
      doc(db, "lojas", lojaId),
      {
        nome: user.displayName ?? "Catálogo",
        email: user.email ?? "",
        emailFormatado,
        donoUid: user.uid,
        criadoEm: serverTimestamp(),
      },
      { merge: true },
    ),
  ]);

  salvarLojaIdLocal(lojaId);
}

export async function resolverLojaIdUsuario(uid: string): Promise<string> {
  if (!uid) return "";

  if (typeof window !== "undefined") {
    try {
      const local = window.localStorage.getItem(CHAVE_LOJA_ID)?.trim();
      if (local) return local;
    } catch {
      // Ignora falhas de acesso ao storage
    }
  }

  const pendente = promessasResolucaoLoja.get(uid);
  if (pendente) return pendente;

  const promessa = (async () => {
    try {
      const snap = await getDoc(doc(db, "clientes", uid));
      if (!snap.exists()) return uid;

      const lojaId = String(snap.data()?.lojaId ?? "").trim() || uid;
      salvarLojaIdLocal(lojaId);
      return lojaId;
    } finally {
      promessasResolucaoLoja.delete(uid);
    }
  })();

  promessasResolucaoLoja.set(uid, promessa);
  return promessa;
}
