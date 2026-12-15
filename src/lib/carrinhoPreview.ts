import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  setDoc,
  serverTimestamp,
  getDoc,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@lib/firebase";

/* ===========================
   CARRINHO
=========================== */

export interface ItemCarrinho {
  id: string;
  nome: string;
  preco: string;
  imagem: string | null;
  quantidade: number;
  lojaId?: string;
}

const CHAVE_CARRINHO = "carrinhoPreview";
const CHAVE_CLIENTE_ID = "clienteId";

export function obterCarrinho(): ItemCarrinho[] {
  if (typeof window === "undefined") {
    return [];
  }

  const carrinho = localStorage.getItem(CHAVE_CARRINHO);

  if (!carrinho) {
    return [];
  }

  try {
    return JSON.parse(carrinho);
  } catch {
    return [];
  }
}

export function obterOuCriarClienteId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const existente = window.localStorage.getItem(CHAVE_CLIENTE_ID);

  if (existente) {
    return existente;
  }

  const novoId =
    window.crypto?.randomUUID?.() ??
    `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  window.localStorage.setItem(CHAVE_CLIENTE_ID, novoId);

  return novoId;
}

export function adicionarAoCarrinho(
  produto: Omit<ItemCarrinho, "quantidade">,
  lojaId?: string,
) {
  const carrinhoAtual = obterCarrinho();
  const lojaDestino = lojaId ?? produto.lojaId;

  const possuiLojaDiferente = carrinhoAtual.some(
    (item) => item.lojaId && lojaDestino && item.lojaId !== lojaDestino,
  );

  const carrinhoSemMistura = possuiLojaDiferente ? [] : carrinhoAtual;

  const produtoExistente = carrinhoSemMistura.find(
    (item) => item.id === produto.id,
  );

  if (produtoExistente) {
    produtoExistente.quantidade += 1;
  } else {
    carrinhoSemMistura.push({
      ...produto,
      quantidade: 1,
      lojaId: lojaDestino,
    });
  }

  salvarCarrinho(carrinhoSemMistura);
}

export function removerDoCarrinho(id: string) {
  const carrinhoAtual = obterCarrinho();

  salvarCarrinho(carrinhoAtual.filter((item) => item.id !== id));
}

export function limparCarrinho() {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(CHAVE_CARRINHO);

  dispararEventoCarrinho();
}

function salvarCarrinho(carrinho: ItemCarrinho[]) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));

  dispararEventoCarrinho();
}

function dispararEventoCarrinho() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event("carrinhoAtualizado"));
}

export function quantidadeCarrinho(): number {
  return obterCarrinho().reduce((total, item) => total + item.quantidade, 0);
}

/* ===========================
   ENVIO DE PEDIDO
=========================== */

interface ItemPedido {
  nome: string;
  quantidade: number;
}

export interface PedidoPayload {
  id?: string;
  numeroPedido?: string;
  lojaId: string;
  clienteId: string;
  cliente: string;
  itens: ItemPedido[];
  total: number;
  status?: "novo" | "pronto" | "pago";
  criadoEm?: string;
}

const API_URL = "https://webhook-pag-list.onrender.com/pedidos";

function gerarIdPedido() {
  return `pedido-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function extrairNumeroPedido(valor: unknown): string | null {
  const numero = String(valor ?? "").replace(/\D/g, "");

  if (!numero) {
    return null;
  }

  return numero.slice(-4).padStart(4, "0");
}

function validarNumeroPedidoResposta(
  dados: Record<string, unknown> | null,
): string {
  const candidatos = [dados?.numeroPedido, dados?.numero, dados?.pedidoId];

  for (const candidato of candidatos) {
    const numero = extrairNumeroPedido(candidato);

    if (numero && /^\d{4}$/.test(numero)) {
      return numero;
    }
  }

  throw new Error("O servidor não retornou um número de pedido válido.");
}

function resolverNumeroPedidoExibicao(valor: unknown, docId: string): string {
  const doCampo = extrairNumeroPedido(valor);

  if (doCampo && doCampo !== "0000") {
    return doCampo;
  }

  const doId = extrairNumeroPedido(docId);

  if (doId && /^\d{4}$/.test(doId)) {
    return doId;
  }

  if (doCampo) {
    return doCampo;
  }

  return doId ?? "----";
}

export async function enviarPedido(pedido: PedidoPayload) {
  if (!pedido.lojaId || !pedido.clienteId) {
    throw new Error("Pedido precisa de lojaId e clienteId.");
  }

  const pedidoBase: PedidoPayload = {
    id: pedido.id ?? gerarIdPedido(),
    lojaId: pedido.lojaId,
    clienteId: pedido.clienteId,
    cliente: pedido.cliente,
    itens: pedido.itens,
    total: Number(pedido.total ?? 0),
    status: "novo",
    criadoEm: new Date().toISOString(),
  };

  const lojaId = pedidoBase.lojaId ?? "";
  const clienteId = pedidoBase.clienteId ?? "";

  if (!lojaId || !clienteId) {
    throw new Error("Pedido precisa de lojaId e clienteId.");
  }

  async function tentativa(numero: number): Promise<Response> {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    try {
      const resposta = await fetch(API_URL, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(pedidoBase),

        signal: controller.signal,
      });

      clearTimeout(timeout);

      return resposta;
    } catch (erro) {
      clearTimeout(timeout);

      if (numero < 3) {
        await new Promise((resolve) => setTimeout(resolve, 5000));

        return tentativa(numero + 1);
      }

      throw erro;
    }
  }

  const resposta = await tentativa(1);

  if (!resposta.ok) {
    throw new Error(`Erro API ${resposta.status}`);
  }

  let dadosResposta: Record<string, unknown> | null = null;

  const textoResposta = await resposta.text();

  if (textoResposta) {
    try {
      dadosResposta = JSON.parse(textoResposta);
    } catch {
      dadosResposta = { raw: textoResposta };
    }
  }

  const numeroPedido = validarNumeroPedidoResposta(dadosResposta);

  const pedidoPersistido: PedidoPayload = {
    ...pedidoBase,
    id: String(dadosResposta?.pedidoId ?? dadosResposta?.id ?? pedidoBase.id),
    numeroPedido,
    criadoEm: new Date().toISOString(),
  };

  const pedidoId = pedidoPersistido.id ?? gerarIdPedido();
  const pedidoFirestore = {
    ...pedidoPersistido,
    id: pedidoId,
    lojaId,
    clienteId,
    criadoEm: serverTimestamp(),
  };

  await Promise.all([
    setDoc(doc(db, "lojas", lojaId, "pedidos", pedidoId), pedidoFirestore),
    setDoc(
      doc(db, "clientes", clienteId, "pedidos", pedidoId),
      pedidoFirestore,
    ),
  ]);

  return pedidoPersistido;
}

/* ===========================
   PEDIDOS DO CLIENTE
=========================== */

export interface PedidoCliente {
  id: string;
  numeroPedido: string;
  lojaId: string;
  clienteId: string;
  cliente: string;
  status: "novo" | "pronto" | "pago";
  itens: {
    nome: string;
    quantidade: number;
  }[];
  total: number;
  criadoEm: any;
}

function limparNome(email: string) {
  return email.replace("@", "_").replace(/\./g, "_");
}

function normalizarStatus(valor: unknown): PedidoCliente["status"] {
  if (valor === "pronto") {
    return "pronto";
  }

  if (valor === "pago") {
    return "pago";
  }

  return "novo";
}

export function ouvirPedidosCliente(
  callback: (pedidos: PedidoCliente[]) => void,
): Unsubscribe {
  let pararFirestore: Unsubscribe = () => {};

  const clienteId = obterOuCriarClienteId();

  if (!clienteId) {
    callback([]);

    return () => {};
  }

  const referencia = collection(db, "clientes", clienteId, "pedidos");
  const consulta = query(referencia, orderBy("criadoEm", "desc"));

  pararFirestore = onSnapshot(
    consulta,
    (snapshot) => {
      const pedidos = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data();

          return {
            id: docSnap.id,
            numeroPedido: resolverNumeroPedidoExibicao(
              data.numeroPedido,
              docSnap.id,
            ),
            lojaId: String(data.lojaId ?? ""),
            clienteId: String(data.clienteId ?? clienteId),
            cliente: String(data.cliente ?? "Cliente do catálogo"),
            status: normalizarStatus(data.status),
            itens: Array.isArray(data.itens) ? data.itens : [],
            total: Number(data.total ?? 0),
            criadoEm: data.criadoEm ?? null,
          } satisfies PedidoCliente;
        })
        .filter((pedido) => pedido.status !== "pago");

      callback(pedidos);
    },
    (erro) => {
      console.error("Erro ao ouvir pedidos:", erro);
      callback([]);
    },
  );

  return () => {
    pararFirestore();
  };
}

/* ===========================
   ALTERAR STATUS DO PEDIDO
=========================== */

export async function atualizarStatusPedidoCliente(
  clienteId: string,
  pedidoId: string,
  status: "pronto" | "pago",
) {
  const referenciaCliente = doc(db, "clientes", clienteId, "pedidos", pedidoId);
  const snapshot = await getDoc(referenciaCliente);
  const data = snapshot.data();
  const lojaId = data?.lojaId;

  await updateDoc(referenciaCliente, {
    status,
  });

  if (lojaId) {
    await updateDoc(doc(db, "lojas", lojaId, "pedidos", pedidoId), {
      status,
    });
  }
}
