import {
  collection,
  onSnapshot,
  query,
  where,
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
  tempoPreparoMinutos?: number | null;
}

const CHAVE_CARRINHO = "carrinho";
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
    if (
      produto.tempoPreparoMinutos !== undefined &&
      produto.tempoPreparoMinutos !== null
    ) {
      produtoExistente.tempoPreparoMinutos = produto.tempoPreparoMinutos;
    }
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
  tempoPreparoMinutos?: number | null;
  preparoAteMs?: number | null;
  status?: "novo" | "pronto" | "pago";
  criadoEm?: string;
}

const API_URL = "https://webhook-pag-list.onrender.com/pedidos";

function normalizarTempoPreparo(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const numero = typeof valor === "number" ? valor : Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) {
    return null;
  }
  return Math.round(numero);
}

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

function criadoEmParaMillis(valor: unknown): number {
  if (!valor) return 0;
  if (typeof valor === "number") return valor;
  if (typeof valor === "string") {
    const parsed = Date.parse(valor);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (
    typeof valor === "object" &&
    "toMillis" in valor &&
    typeof valor.toMillis === "function"
  ) {
    return valor.toMillis();
  }
  return 0;
}

export async function enviarPedido(pedido: PedidoPayload) {
  if (!pedido.lojaId || !pedido.clienteId) {
    throw new Error("Pedido precisa de lojaId e clienteId.");
  }

  const tempoPreparoMinutos = normalizarTempoPreparo(
    pedido.tempoPreparoMinutos,
  );
  const agoraMs = Date.now();
  const preparoAteMs =
    typeof pedido.preparoAteMs === "number" && pedido.preparoAteMs > 0
      ? pedido.preparoAteMs
      : tempoPreparoMinutos
        ? agoraMs + tempoPreparoMinutos * 60_000
        : null;

  const pedidoBase: PedidoPayload = {
    id: pedido.id ?? gerarIdPedido(),
    lojaId: pedido.lojaId,
    clienteId: pedido.clienteId,
    cliente: pedido.cliente,
    itens: pedido.itens,
    total: Number(pedido.total ?? 0),
    tempoPreparoMinutos,
    preparoAteMs,
    status: "novo",
    criadoEm: new Date(agoraMs).toISOString(),
  };

  const lojaId = pedidoBase.lojaId.trim();
  const clienteId = pedidoBase.clienteId.trim();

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
  const confirmadoMs = Date.now();
  const preparoConfirmadoMs = tempoPreparoMinutos
    ? confirmadoMs + tempoPreparoMinutos * 60_000
    : preparoAteMs;

  const pedidoPersistido: PedidoPayload = {
    ...pedidoBase,
    id: String(dadosResposta?.pedidoId ?? dadosResposta?.id ?? pedidoBase.id),
    numeroPedido,
    tempoPreparoMinutos,
    preparoAteMs: preparoConfirmadoMs,
    criadoEm: new Date(confirmadoMs).toISOString(),
  };

  const pedidoId = pedidoPersistido.id ?? gerarIdPedido();
  const pedidoFirestore = {
    ...pedidoPersistido,
    id: pedidoId,
    lojaId,
    clienteId,
    criadoEm: serverTimestamp(),
  };

  await setDoc(doc(db, "lojas", lojaId, "pedidos", pedidoId), pedidoFirestore);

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
  tempoPreparoMinutos?: number | null;
  preparoAteMs?: number | null;
  criadoEm: any;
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
  lojaIdFiltro?: string,
): Unsubscribe {
  const clienteId = obterOuCriarClienteId();
  const lojaAlvo = lojaIdFiltro?.trim() || "";

  if (!clienteId || !lojaAlvo) {
    callback([]);
    return () => {};
  }

  const referencia = collection(db, "lojas", lojaAlvo, "pedidos");
  const consulta = query(referencia, where("clienteId", "==", clienteId));

  return onSnapshot(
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
            lojaId: String(data.lojaId ?? lojaAlvo),
            clienteId: String(data.clienteId ?? clienteId),
            cliente: String(data.cliente ?? "Cliente do catálogo"),
            status: normalizarStatus(data.status),
            itens: Array.isArray(data.itens) ? data.itens : [],
            total: Number(data.total ?? 0),
            tempoPreparoMinutos: normalizarTempoPreparo(
              data.tempoPreparoMinutos,
            ),
            preparoAteMs:
              typeof data.preparoAteMs === "number" && data.preparoAteMs > 0
                ? data.preparoAteMs
                : null,
            criadoEm: data.criadoEm ?? null,
          } satisfies PedidoCliente;
        })
        .filter((pedido) => pedido.status !== "pago")
        .sort(
          (a, b) =>
            criadoEmParaMillis(b.criadoEm) - criadoEmParaMillis(a.criadoEm),
        );

      callback(pedidos);
    },
    (erro) => {
      console.error("Erro ao ouvir pedidos:", erro);
      callback([]);
    },
  );
}

/* ===========================
   ALTERAR STATUS DO PEDIDO
=========================== */

export async function atualizarStatusPedidoCliente(
  lojaId: string,
  pedidoId: string,
  status: "pronto" | "pago",
) {
  const idLoja = lojaId?.trim();
  if (!idLoja) {
    throw new Error("lojaId é obrigatório para atualizar o status do pedido.");
  }

  const refPedido = doc(db, "lojas", idLoja, "pedidos", pedidoId);
  const snapshot = await getDoc(refPedido);
  if (!snapshot.exists()) return;

  await updateDoc(refPedido, { status });
}
