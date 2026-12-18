import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";

import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

import { db } from "./firebase.js";
import { limparNomePasta } from "./utils";

import { auth } from "./firebase.js";

const provider = new GoogleAuthProvider();

provider.setCustomParameters({
  prompt: "select_account",
});

export async function loginGoogle() {
  const resultado = await signInWithPopup(auth, provider);

  await criarPerfilCliente(resultado.user);

  return resultado;
}

export function logout() {
  return signOut(auth);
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

  if (existente.exists()) {
    return;
  }

  await setDoc(referencia, {
    nome: user.displayName ?? "Catálogo",
    email: user.email,
    emailFormatado: limparNomePasta(user.email ?? ""),
    foto: user.photoURL ?? null,
    criadoEm: serverTimestamp(),
  });
}

export async function buscarFotoPerfilCliente(
  uid: string,
): Promise<string | null> {
  const referencia = doc(db, "clientes", uid);
  const snap = await getDoc(referencia);

  if (!snap.exists()) return null;

  const foto = snap.data()?.foto;
  return typeof foto === "string" && foto.length > 0 ? foto : null;
}

export async function salvarFotoPerfilCliente(
  uid: string,
  fotoUrl: string | null,
): Promise<void> {
  const referencia = doc(db, "clientes", uid);
  await setDoc(referencia, { foto: fotoUrl }, { merge: true });
}
