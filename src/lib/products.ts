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
  lojaId?: string;
}

interface AtualizarProduto {
  produtoId: string;
  nome: string;
  preco: string;
  descricao: string;
  imagem?: File | null;
  tempoPreparoMinutos?: number | null;
  lojaId?: string;
}

export const EVENTO_PRODUTOS_ATUALIZADOS = "produtosAtualizados";

const REGEX_PRECO_BR =
  /^(?:R\$\s*)?(?:\d{1,3}(?:[.,]\d{3})*|\d+)(?:[.,]\d{1,2})?$/;

const exigirUsuario = () => {
  const user = auth.currentUser;
  if (!user) throw new Error("Usuário não autenticado.");
  return user;
};

function lerLojaIdStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const valor = window.localStorage.getItem("lojaId")?.trim();
    return valor || null;
  } catch {
    return null;
  }
}

function exigirLojaId(lojaId?: string): string {
  const direto = lojaId?.trim();
  if (direto) return direto;

  const armazenado = lerLojaIdStorage();
  if (armazenado) return armazenado;

  const uid = auth.currentUser?.uid?.trim();
  if (uid) return uid;

  throw new Error("ID da loja não informado e usuário não autenticado.");
}

const refProdutosLoja = (lojaId: string) =>
  collection(db, "lojas", lojaId, "produtos");

function notificarProdutosAtualizados(lojaId: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(EVENTO_PRODUTOS_ATUALIZADOS, { detail: { lojaId } }),
  );
}

function parsearPreco(valor: unknown): number | null {
  if (typeof valor === "number") {
    return Number.isFinite(valor) && valor >= 0 ? valor : null;
  }
  if (typeof valor !== "string") return null;

  const limpo = valor.trim().replace(/\s+/g, " ");
  if (!limpo || !REGEX_PRECO_BR.test(limpo)) return null;

  let n = limpo.replace(/^R\$\s*/i, "");
  const virgula = n.lastIndexOf(",");
  const ponto = n.lastIndexOf(".");

  if (virgula !== -1 && ponto !== -1) {
    n =
      virgula > ponto
        ? n.replace(/\./g, "").replace(",", ".")
        : n.replace(/,/g, "");
  } else if (virgula !== -1) {
    n = n.replace(",", ".");
  } else if (ponto !== -1) {
    const partes = n.split(".");
    if (partes.length > 2 || partes[1].length === 3) n = n.replace(/\./g, "");
  }

  const num = Number(n);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function normalizarPrecoProduto(valor: unknown): string {
  const num = parsearPreco(valor);
  if (num === null) {
    throw new Error("Preço inválido. Use algo como 19,90 ou R$ 19,90.");
  }
  return num.toFixed(2);
}

const normalizarTempo = (valor: unknown): number | null => {
  if (valor === null || valor === undefined || valor === "") return null;
  const num = Number(valor);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
};

function mapearProduto(id: string, data: DocumentData): Produto {
  const precoNum = parsearPreco(data.preco);
  return {
    id,
    nome: data.nome ?? "",
    preco: precoNum !== null ? precoNum.toFixed(2) : "0.00",
    descricao: data.descricao ?? "",
    imagem: data.imagem ?? null,
    tempoPreparoMinutos: normalizarTempo(data.tempoPreparoMinutos),
    oculto: Boolean(data.oculto),
  };
}

async function uploadImagem(
  imagem: File | null | undefined,
  lojaId: string,
  contexto: string,
): Promise<string | null> {
  if (!imagem?.size) return null;
  const url = await enviarImagem(imagem, lojaId);
  if (!url) throw new Error(`Falha ao enviar imagem (${contexto}).`);
  return url;
}

export async function listarProdutos(lojaId?: string): Promise<Produto[]> {
  const alvoLojaId = exigirLojaId(lojaId);
  const snap = await getDocs(refProdutosLoja(alvoLojaId));
  return snap.docs.map((d) => mapearProduto(d.id, d.data()));
}

export async function buscarProdutoPorId(
  produtoId: string,
  lojaId?: string,
): Promise<Produto | null> {
  exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);
  const snap = await getDoc(doc(refProdutosLoja(alvoLojaId), produtoId));
  return snap.exists() ? mapearProduto(snap.id, snap.data()) : null;
}

export async function salvarProduto({
  nome,
  preco,
  descricao,
  imagem,
  tempoPreparoMinutos,
  lojaId,
}: NovoProduto): Promise<void> {
  const user = exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);
  const precoNorm = normalizarPrecoProduto(preco);
  const urlImagem = await uploadImagem(imagem, alvoLojaId, "novo produto");

  await addDoc(refProdutosLoja(alvoLojaId), {
    nome: nome.trim(),
    preco: precoNorm,
    descricao: descricao.trim(),
    imagem: urlImagem,
    tempoPreparoMinutos: normalizarTempo(tempoPreparoMinutos),
    oculto: false,
    lojaId: alvoLojaId,
    criadoPor: user.uid,
    email: user.email,
    criadoEm: serverTimestamp(),
  });

  notificarProdutosAtualizados(alvoLojaId);
}

export async function atualizarProduto({
  produtoId,
  nome,
  preco,
  descricao,
  imagem,
  tempoPreparoMinutos,
  lojaId,
}: AtualizarProduto): Promise<void> {
  exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);
  const ref = doc(refProdutosLoja(alvoLojaId), produtoId);
  const atual = await getDoc(ref);
  if (!atual.exists()) throw new Error("Produto não encontrado.");

  const antigo = atual.data();
  const precoNorm = normalizarPrecoProduto(preco);
  const precoAntigo = parsearPreco(antigo.preco)?.toFixed(2) ?? null;
  const alteracoes: Record<string, unknown> = {};

  const nomeLimpo = nome.trim();
  const descLimpa = descricao.trim();

  if (antigo.nome !== nomeLimpo) alteracoes.nome = nomeLimpo;
  if (precoAntigo !== precoNorm) alteracoes.preco = precoNorm;
  if (antigo.descricao !== descLimpa) alteracoes.descricao = descLimpa;

  const novaImagem = await uploadImagem(
    imagem,
    alvoLojaId,
    "atualizar produto",
  );
  if (novaImagem && novaImagem !== antigo.imagem) {
    alteracoes.imagem = novaImagem;
  }

  const tempoAntigo = normalizarTempo(antigo.tempoPreparoMinutos);
  const novoTempo =
    tempoPreparoMinutos === undefined
      ? tempoAntigo
      : normalizarTempo(tempoPreparoMinutos);
  if (tempoAntigo !== novoTempo) alteracoes.tempoPreparoMinutos = novoTempo;

  if (!Object.keys(alteracoes).length) return;

  alteracoes.atualizadoEm = serverTimestamp();
  await updateDoc(ref, alteracoes);
  notificarProdutosAtualizados(alvoLojaId);
}

export async function alternarOcultoProduto(
  produtoId: string,
  oculto: boolean,
  lojaId?: string,
): Promise<void> {
  exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);
  await updateDoc(doc(refProdutosLoja(alvoLojaId), produtoId), {
    oculto,
    atualizadoEm: serverTimestamp(),
  });
  notificarProdutosAtualizados(alvoLojaId);
}

export async function excluirProduto(
  produtoId: string,
  lojaId?: string,
): Promise<void> {
  exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);
  await deleteDoc(doc(refProdutosLoja(alvoLojaId), produtoId));
  notificarProdutosAtualizados(alvoLojaId);
}

export async function buscarLojaPorEmail(
  emailOuFormatado: string,
): Promise<Loja | null> {
  const valor = emailOuFormatado.trim();
  if (!valor) return null;

  const porFormatado = await getDocs(
    query(collection(db, "lojas"), where("emailFormatado", "==", valor)),
  );
  if (!porFormatado.empty) {
    const lojaDoc = porFormatado.docs[0];
    const data = lojaDoc.data();
    return {
      id: lojaDoc.id,
      nome: data.nome ?? data.nomeLoja ?? "Catálogo",
      email: data.email ?? "",
    };
  }

  const porEmail = await getDocs(
    query(collection(db, "lojas"), where("email", "==", valor)),
  );
  if (!porEmail.empty) {
    const lojaDoc = porEmail.docs[0];
    const data = lojaDoc.data();
    return {
      id: lojaDoc.id,
      nome: data.nome ?? data.nomeLoja ?? "Catálogo",
      email: data.email ?? "",
    };
  }

  return null;
}

export async function listarProdutosPublicos(
  lojaId: string,
): Promise<Produto[]> {
  const alvoLojaId = exigirLojaId(lojaId);
  const snap = await getDocs(refProdutosLoja(alvoLojaId));
  return snap.docs
    .map((d) => mapearProduto(d.id, d.data()))
    .filter((p) => !p.oculto);
}

export async function buscarProdutoPublicoPorId(
  lojaId: string,
  produtoId: string,
): Promise<Produto | null> {
  const alvoLojaId = exigirLojaId(lojaId);
  const snap = await getDoc(doc(refProdutosLoja(alvoLojaId), produtoId));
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
  const user = exigirUsuario();
  const alvoLojaId = exigirLojaId(lojaId);

  const urlImagem = await uploadImagem(imagem, alvoLojaId, "perfil da loja");
  if (!urlImagem) throw new Error("Nenhuma imagem selecionada.");

  await setDoc(
    doc(db, "lojas", alvoLojaId, "perfil", "geral"),
    {
      imagem: urlImagem,
      atualizadoEm: serverTimestamp(),
      atualizadoPor: user.uid,
    },
    { merge: true },
  );

  return urlImagem;
}

export async function resolverLojaPublica(
  identificador: string,
): Promise<Loja | null> {
  const paramLoja = decodeURIComponent(identificador ?? "").trim();
  if (!paramLoja) return null;

  const lojaSnap = await getDoc(doc(db, "lojas", paramLoja));
  if (lojaSnap.exists()) {
    const data = lojaSnap.data();
    return {
      id: lojaSnap.id,
      nome: data.nome ?? data.nomeLoja ?? "Catálogo",
      email: data.email ?? "",
    };
  }

  return buscarLojaPorEmail(paramLoja);
}
