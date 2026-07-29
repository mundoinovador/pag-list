import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  type Unsubscribe,
  updateDoc,
} from "firebase/firestore";

import { db } from "@lib/firebase";

export interface Pedido {
  id: string;
  numeroPedido: string;
  lojaId: string;
  clienteId: string;
  cliente: string;
  itens: {
    nome: string;
    quantidade: number;
  }[];
  total: number;
  status: "novo" | "pronto" | "pago";
  criadoEm: any;
}

function extrairNumeroPedido(valor: unknown): string | null {
  const numero = String(valor ?? "").replace(/\D/g, "");

  if (!numero) {
    return null;
  }

  return numero.slice(-4).padStart(4, "0");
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

function normalizarStatus(valor: unknown): Pedido["status"] {
  if (valor === "pronto") {
    return "pronto";
  }

  if (valor === "pago") {
    return "pago";
  }

  return "novo";
}

export function ouvirPedidosLoja(
  lojaId: string,
  callback: (pedidos: Pedido[]) => void,
): Unsubscribe {
  if (!lojaId) {
    callback([]);

    return () => {};
  }

  const referencia = collection(db, "lojas", lojaId, "pedidos");
  const consulta = query(referencia, orderBy("criadoEm", "desc"));

  return onSnapshot(
    consulta,
    (snapshot) => {
      const pedidos: Pedido[] = snapshot.docs
        .map((docSnap) => {
          const data = docSnap.data();

          return {
            id: docSnap.id,
            numeroPedido: resolverNumeroPedidoExibicao(
              data.numeroPedido,
              docSnap.id,
            ),
            lojaId: String(data.lojaId ?? lojaId),
            clienteId: String(data.clienteId ?? ""),
            cliente: String(data.cliente ?? "Cliente"),
            itens: Array.isArray(data.itens) ? data.itens : [],
            total: Number(data.total ?? 0),
            status: normalizarStatus(data.status),
            criadoEm: data.criadoEm ?? null,
          };
        })
        .filter((pedido) => pedido.status !== "pago");

      callback(pedidos);
    },
    (erro) => {
      console.error("Erro ouvindo pedidos da loja:", erro);
      callback([]);
    },
  );
}

export const ouvirPedidos = ouvirPedidosLoja;

export async function atualizarStatusPedido(lojaId: string, pedido: Pedido) {
  if (!lojaId || !pedido.id) {
    return;
  }

  const proximoStatus =
    pedido.status === "novo"
      ? "pronto"
      : pedido.status === "pronto"
        ? "pago"
        : pedido.status;

  const atualizacao = { status: proximoStatus };

  await updateDoc(doc(db, "lojas", lojaId, "pedidos", pedido.id), atualizacao);

  if (pedido.clienteId) {
    await updateDoc(
      doc(db, "clientes", pedido.clienteId, "pedidos", pedido.id),
      atualizacao,
    );
  }
}
