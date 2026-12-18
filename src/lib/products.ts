import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from "firebase/firestore";
import { auth, db } from "@lib/firebase";
import { enviarImagem } from "./cloudinary";

export interface Produto {
  id: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem: string | null;
  oculto?: boolean;
}

export interface Loja {
  id: string;
  nome: string;
  email: string;
}

interface NovoProduto {
  nome: string;
  preco: string;
  descricao: string;
  imagem: File | null;
}

interface AtualizarProduto {
  produtoId: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem?: File | null;
}

// --- Helpers internos ---

function exigirUsuarioLogado() {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
}

function refProdutosCliente(clienteId: string) {
  return collection(db, "clientes", clienteId, "produtos");
}

function mapearProduto(id: string, data: DocumentData): Produto {
  return {
    id,
    nome: data.nome ?? "",
    preco: data.preco ?? "",
    descricao: data.descricao ?? "",
    imagem: data.imagem ?? null,
    oculto: Boolean(data.oculto),
  };
}

// --- Produtos (painel interno) ---

export async function listarProdutos(uid?: string): Promise<Produto[]> {
  const alvoId = uid ?? auth.currentUser?.uid;
  if (!alvoId) return [];

  const snapshot = await getDocs(refProdutosCliente(alvoId));
  return snapshot.docs.map((item) => mapearProduto(item.id, item.data()));
}

export async function buscarProdutoPorId(
  produtoId: string,
): Promise<Produto | null> {
  const user = exigirUsuarioLogado();
  const snap = await getDoc(doc(refProdutosCliente(user.uid), produtoId));
  return snap.exists() ? mapearProduto(snap.id, snap.data()) : null;
}

export async function salvarProduto({
  nome,
  preco,
  descricao,
  imagem,
}: NovoProduto): Promise<void> {
  const user = exigirUsuarioLogado();
  const urlImagem = imagem ? await enviarImagem(imagem) : null;

  await addDoc(refProdutosCliente(user.uid), {
    nome,
    preco,
    descricao,
    imagem: urlImagem,
    oculto: false,
    criadoPor: user.uid,
    email: user.email,
    criadoEm: serverTimestamp(),
  });
}

export async function atualizarProduto({
  produtoId,
  nome,
  preco,
  descricao,
  imagem,
}: AtualizarProduto): Promise<void> {
  const user = exigirUsuarioLogado();
  const ref = doc(refProdutosCliente(user.uid), produtoId);
  const atual = await getDoc(ref);

  if (!atual.exists()) throw new Error("Produto não encontrado.");

  const antigo = atual.data();
  const alteracoes: Record<string, unknown> = {};

  if (antigo.nome !== nome) alteracoes.nome = nome;
  if (antigo.preco !== preco) alteracoes.preco = preco;
  if (antigo.descricao !== descricao) alteracoes.descricao = descricao;
  if (imagem) alteracoes.imagem = await enviarImagem(imagem);

  if (Object.keys(alteracoes).length === 0) return;

  alteracoes.atualizadoEm = serverTimestamp();
  await updateDoc(ref, alteracoes);
}

export async function alternarOcultoProduto(
  produtoId: string,
  oculto: boolean,
): Promise<void> {
  const user = exigirUsuarioLogado();
  await updateDoc(doc(refProdutosCliente(user.uid), produtoId), {
    oculto,
    atualizadoEm: serverTimestamp(),
  });
}

export async function excluirProduto(produtoId: string): Promise<void> {
  const user = exigirUsuarioLogado();
  await deleteDoc(doc(refProdutosCliente(user.uid), produtoId));
}

// --- Catálogo público ---

export async function buscarLojaPorEmail(
  emailFormatado: string,
): Promise<Loja | null> {
  const consulta = query(
    collection(db, "clientes"),
    where("emailFormatado", "==", emailFormatado),
  );
  const snapshot = await getDocs(consulta);
  if (snapshot.empty) return null;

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
  const snapshot = await getDocs(refProdutosCliente(clienteId));
  return snapshot.docs
    .map((item) => mapearProduto(item.id, item.data()))
    .filter((produto) => !produto.oculto);
}

export async function buscarProdutoPublicoPorId(
  clienteId: string,
  produtoId: string,
): Promise<Produto | null> {
  const snap = await getDoc(doc(refProdutosCliente(clienteId), produtoId));
  if (!snap.exists()) return null;

  const produto = mapearProduto(snap.id, snap.data());
  return produto.oculto ? null : produto;
}

// --- Perfil da loja ---
export async function atualizarImagemPerfilLoja({
  imagem,
  lojaId,
}: {
  imagem: File;
  lojaId: string;
}): Promise<string> {
  const user = exigirUsuarioLogado();
  if (!lojaId) throw new Error("ID da loja não informado.");
  if (!imagem) throw new Error("Nenhuma imagem selecionada.");

  const urlImagem = await enviarImagem(imagem);
  if (!urlImagem) {
    throw new Error("Falha ao enviar imagem de perfil.");
  }

  const ref = doc(db, "lojas", lojaId, "perfil", "geral");

  await setDoc(
    ref,
    {
      imagem: urlImagem,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: user.uid,
    },
    { merge: true },
  );

  return urlImagem;
}
