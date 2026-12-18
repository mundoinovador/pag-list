import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  deleteDoc,
  serverTimestamp,
  updateDoc,
  onSnapshot,
  setDoc,
} from "firebase/firestore";

import { db } from "@lib/firebase";
import { auth } from "@lib/firebase";
import { enviarImagem } from "./cloudinary";
import type { Unsubscribe } from "firebase/auth";

export interface Produto {
  id: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem: string | null;
}

export async function listarProdutos(uid: string): Promise<Produto[]> {
  const user = auth.currentUser;

  if (!user) {
    return [];
  }

  const snapshot = await getDocs(
    collection(db, "clientes", user.uid, "produtos"),
  );

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      nome: data.nome,
      preco: data.preco,
      descricao: data.descricao,
      imagem: data.imagem ?? null,
    };
  });
}

interface NovoProduto {
  nome: string;
  preco: string;
  descricao: string;
  imagem: File | null;
}

export async function salvarProduto({
  nome,
  preco,
  descricao,
  imagem,
}: NovoProduto): Promise<void> {
  if (!auth.currentUser) {
    throw new Error("Usuário não autenticado.");
  }

  const clienteUID = auth.currentUser.uid;

  const urlImagem = imagem ? await enviarImagem(imagem) : null;

  await addDoc(collection(db, "clientes", clienteUID, "produtos"), {
    nome,
    preco,
    descricao,
    imagem: urlImagem,
    criadoPor: clienteUID,
    email: auth.currentUser.email,
    criadoEm: serverTimestamp(),
  });
}

interface AtualizarProduto {
  produtoId: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem?: File | null;
}

export async function atualizarImagemPerfilLoja({
  imagem,
  lojaId,
}: {
  imagem: File;
  lojaId: string;
}) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado.");
  }

  if (!lojaId) {
    throw new Error("ID da loja não informado.");
  }

  if (!imagem) {
    throw new Error("Nenhuma imagem selecionada.");
  }

  // Documento de perfil geral dentro da loja identificada por lojaId
  const referencia = doc(db, "lojas", lojaId, "perfil", "geral");

  const urlImagem = await enviarImagem(imagem);

  await setDoc(
    referencia,
    {
      imagem: urlImagem,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: user.uid,
    },
    { merge: true },
  );

  return urlImagem;
}

export async function atualizarProduto({
  produtoId,
  nome,
  preco,
  descricao,
  imagem,
}: AtualizarProduto) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado.");
  }

  const referencia = doc(db, "clientes", user.uid, "produtos", produtoId);

  const atual = await getDoc(referencia);

  if (!atual.exists()) {
    throw new Error("Produto não encontrado.");
  }

  const antigo = atual.data();

  const alteracoes: any = {};

  if (antigo.nome !== nome) {
    alteracoes.nome = nome;
  }

  if (antigo.preco !== preco) {
    alteracoes.preco = preco;
  }

  if (antigo.descricao !== descricao) {
    alteracoes.descricao = descricao;
  }

  if (imagem) {
    alteracoes.imagem = await enviarImagem(imagem);
  }

  if (Object.keys(alteracoes).length === 0) {
    return;
  }

  alteracoes.atualizadoEm = serverTimestamp();

  await updateDoc(referencia, alteracoes);
}

export async function excluirProduto(produtoId: string) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado.");
  }

  await deleteDoc(doc(db, "clientes", user.uid, "produtos", produtoId));
}

export async function buscarProdutoPorId(
  produtoId: string,
): Promise<Produto | null> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado.");
  }

  const referencia = doc(db, "clientes", user.uid, "produtos", produtoId);

  const snapshot = await getDoc(referencia);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    id: snapshot.id,
    nome: data.nome,
    preco: data.preco,
    descricao: data.descricao,
    imagem: data.imagem ?? null,
  };
}

export interface Loja {
  id: string;
  nome: string;
  email: string;
}

export async function buscarLojaPorEmail(
  emailFormatado: string,
): Promise<Loja | null> {
  const clientesRef = collection(db, "clientes");

  const consulta = query(
    clientesRef,
    where("emailFormatado", "==", emailFormatado),
  );

  const snapshot = await getDocs(consulta);

  if (snapshot.empty) {
    return null;
  }

  const cliente = snapshot.docs[0];

  const data = cliente.data();

  return {
    id: cliente.id,
    nome: data.nome ?? data.displayName ?? "Catálogo",
    email: data.email ?? "",
  };
}

export async function listarProdutosPublicos(
  clienteId: string,
): Promise<Produto[]> {
  const referencia = collection(db, "clientes", clienteId, "produtos");

  const snapshot = await getDocs(referencia);

  return snapshot.docs.map((doc) => {
    const data = doc.data();

    return {
      id: doc.id,
      nome: data.nome,
      preco: data.preco,
      descricao: data.descricao,
      imagem: data.imagem ?? null,
    };
  });
}

export async function buscarProdutoPublicoPorId(
  clienteId: string,
  produtoId: string,
): Promise<Produto | null> {
  const referencia = doc(db, "clientes", clienteId, "produtos", produtoId);

  const snapshot = await getDoc(referencia);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    id: snapshot.id,
    nome: data.nome,
    preco: data.preco,
    descricao: data.descricao,
    imagem: data.imagem ?? null,
  };
}

export function ouvirProdutos(
  callback: (produtos: Produto[]) => void,
): Unsubscribe {
  const user = auth.currentUser;

  if (!user) {
    callback([]);

    return () => {};
  }

  const referencia = collection(db, "clientes", user.uid, "produtos");

  return onSnapshot(
    referencia,
    (snapshot) => {
      const produtos: Produto[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();

        return {
          id: docSnap.id,
          nome: data.nome ?? "",
          preco: data.preco ?? "",
          descricao: data.descricao ?? "",
          imagem: data.imagem ?? null,
        };
      });

      callback(produtos);
    },
    (erro) => {
      console.error("Erro ouvindo produtos:", erro);

      callback([]);
    },
  );
}
