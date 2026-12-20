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
  tempoPreparoMinutos?: number | null;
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
  tempoPreparoMinutos?: number | null;
}

interface AtualizarProduto {
  produtoId: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem?: File | null;
  tempoPreparoMinutos?: number | null;
}

// Aceita: "19", "19,90", "19.90", "1.250,50", "R$ 19,90", "R$1.250.50"
const REGEX_PRECO_BR =
  /^(?:R\$\s*)?(?:\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,]\d{1,2})?$/;

function exigirUsuarioLogado() {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
}

function refProdutosCliente(clienteId: string) {
  return collection(db, "clientes", clienteId, "produtos");
}

function parsearPrecoNumero(valor: unknown): number | null {
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor >= 0 ? valor : null;
  }

  if (typeof valor !== "string") return null;

  const limpo = valor.trim().replace(/\s+/g, " ");
  if (!limpo || !REGEX_PRECO_BR.test(limpo)) return null;

  let semMoeda = limpo.replace(/^R\$\s*/i, "");
  const ultimaVirgula = semMoeda.lastIndexOf(",");
  const ultimoPonto = semMoeda.lastIndexOf(".");

  if (ultimaVirgula !== -1 && ultimoPonto !== -1) {
    if (ultimaVirgula > ultimoPonto) {
      semMoeda = semMoeda.replace(/\./g, "").replace(",", ".");
    } else {
      semMoeda = semMoeda.replace(/,/g, "");
    }
  } else if (ultimaVirgula !== -1) {
    semMoeda = semMoeda.replace(",", ".");
  } else if (ultimoPonto !== -1) {
    const partes = semMoeda.split(".");
    if (partes.length > 2 || (partes.length === 2 && partes[1].length === 3)) {
      semMoeda = semMoeda.replace(/\./g, "");
    }
  }

  const numero = Number(semMoeda);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

export function normalizarPrecoProduto(valor: unknown): string {
  const numero = parsearPrecoNumero(valor);
  if (numero === null) {
    throw new Error("Preço inválido. Use algo como 19,90 ou R$ 19,90.");
  }
  return numero.toFixed(2);
}

function normalizarTempoPreparo(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null;
  const numero = typeof valor === "number" ? valor : Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return null;
  return Math.round(numero);
}

function mapearProduto(id: string, data: DocumentData): Produto {
  const precoNumero = parsearPrecoNumero(data.preco);

  return {
    id,
    nome: data.nome ?? "",
    preco: precoNumero !== null ? precoNumero.toFixed(2) : "0.00",
    descricao: data.descricao ?? "",
    imagem: data.imagem ?? null,
    tempoPreparoMinutos: normalizarTempoPreparo(data.tempoPreparoMinutos),
    oculto: Boolean(data.oculto),
  };
}

async function uploadImagemSeValida(
  imagem: File | null | undefined,
  contexto: string,
): Promise<string | null> {
  if (!imagem || imagem.size === 0) return null;
  const url = await enviarImagem(imagem);
  if (!url) {
    throw new Error(`Falha ao enviar imagem (${contexto}).`);
  }
  return url;
}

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
  tempoPreparoMinutos,
}: NovoProduto): Promise<void> {
  const user = exigirUsuarioLogado();
  const precoNormalizado = normalizarPrecoProduto(preco);
  const urlImagem = await uploadImagemSeValida(imagem, "novo produto");
  const tempoPreparo = normalizarTempoPreparo(tempoPreparoMinutos);

  await addDoc(refProdutosCliente(user.uid), {
    nome,
    preco: precoNormalizado,
    descricao,
    imagem: urlImagem,
    tempoPreparoMinutos: tempoPreparo,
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
  tempoPreparoMinutos,
}: AtualizarProduto): Promise<void> {
  const user = exigirUsuarioLogado();
  const ref = doc(refProdutosCliente(user.uid), produtoId);
  const atual = await getDoc(ref);

  if (!atual.exists()) throw new Error("Produto não encontrado.");

  const precoNormalizado = normalizarPrecoProduto(preco);
  const antigo = atual.data();
  const alteracoes: Record<string, unknown> = {};

  if (antigo.nome !== nome) alteracoes.nome = nome;

  const precoAnteriorNum = parsearPrecoNumero(antigo.preco);
  const precoAnteriorNorm =
    precoAnteriorNum !== null ? precoAnteriorNum.toFixed(2) : null;
  if (precoAnteriorNorm !== precoNormalizado) {
    alteracoes.preco = precoNormalizado;
  }

  if (antigo.descricao !== descricao) alteracoes.descricao = descricao;

  const novaImagem = await uploadImagemSeValida(imagem, "atualizar produto");
  if (novaImagem && novaImagem !== antigo.imagem) {
    alteracoes.imagem = novaImagem;
  }

  const tempoAnterior = normalizarTempoPreparo(antigo.tempoPreparoMinutos);
  const novoTempo =
    tempoPreparoMinutos === undefined
      ? tempoAnterior
      : normalizarTempoPreparo(tempoPreparoMinutos);

  if (tempoAnterior !== novoTempo) {
    alteracoes.tempoPreparoMinutos = novoTempo;
  }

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

export async function atualizarImagemPerfilLoja({
  imagem,
  lojaId,
}: {
  imagem: File;
  lojaId: string;
}): Promise<string> {
  const user = exigirUsuarioLogado();
  if (!lojaId) throw new Error("ID da loja não informado.");

  const urlImagem = await uploadImagemSeValida(imagem, "perfil da loja");
  if (!urlImagem) {
    throw new Error("Nenhuma imagem selecionada.");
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
