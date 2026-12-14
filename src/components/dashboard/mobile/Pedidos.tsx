import { useEffect, useState, type ReactNode } from "react";

import { ouvirPedidos, atualizarStatusPedido, type Pedido } from "@lib/pedidos";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@lib/firebase";

function limparNomePasta(email: string) {
  return email.replace("@", "_").replace(/\./g, "_");
}

export default function Pedidos(): ReactNode {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [lojaId, setLojaId] = useState("");

  useEffect(() => {
    let unsubscribePedidos: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user?.email) {
        setPedidos([]);
        setLojaId("");

        if (unsubscribePedidos) {
          unsubscribePedidos();
          unsubscribePedidos = undefined;
        }

        return;
      }

      const idLoja = limparNomePasta(user.email);

      setLojaId(idLoja);

      if (unsubscribePedidos) {
        unsubscribePedidos();
      }

      unsubscribePedidos = ouvirPedidos(idLoja, (resultado) => {
        setPedidos(resultado);
      });
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribePedidos) {
        unsubscribePedidos();
      }
    };
  }, []);

  async function clicarPedido(pedido: Pedido) {
    if (!lojaId) {
      return;
    }

    if (pedido.status === "pago") {
      return;
    }

    try {
      await atualizarStatusPedido(lojaId, pedido);
    } catch (erro) {
      console.error("Erro ao atualizar pedido:", erro);
    }
  }

  function textoStatus(status: Pedido["status"]) {
    if (status === "pronto") {
      return "Pronto";
    }

    if (status === "pago") {
      return "Pago";
    }

    return "Preparando";
  }

  function corStatus(status: Pedido["status"]) {
    if (status === "pronto") {
      return `
        bg-green-600
        text-white
      `;
    }

    if (status === "pago") {
      return `
        bg-blue-600
        text-white
      `;
    }

    return `
      bg-slate-100
      text-slate-700
    `;
  }

  return (
    <section
      className="
        card
        flex
        flex-col
        w-full
        h-[85vh]
        bg-white
        border
        border-[#cbced3]
        rounded-2xl
        p-5
        max-[600px]:p-3.75
      "
    >
      <div
        className="
          card-header
          flex
          flex-col
          mb-4
        "
      >
        <h2 className="text-lg font-semibold mb-2.5">Pedidos recebidos</h2>

        <span
          className="
            w-fit
            rounded-full
            bg-green-100
            text-green-700
            text-xs
            px-2.5
            py-1.5
          "
        >
          {pedidos.length} pedidos
        </span>
      </div>

      <div
        className="
          flex
          flex-col
          gap-3
          overflow-y-auto
        "
      >
        {pedidos.map((pedido) => (
          <button
            key={pedido.id}
            type="button"
            disabled={pedido.status === "pago"}
            onClick={() => clicarPedido(pedido)}
            className={`
              w-full
              rounded-2xl
              border
              p-4
              text-left
              transition

              ${
                pedido.status === "pronto"
                  ? `
                    border-green-500
                    bg-green-100
                  `
                  : pedido.status === "pago"
                    ? `
                      border-blue-500
                      bg-blue-50
                    `
                    : `
                      border-[#cbced3]
                      bg-white
                      hover:bg-slate-50
                    `
              }

              disabled:cursor-default
            `}
          >
            <div
              className="
                flex
                items-start
                justify-between
                gap-4
              "
            >
              <div>
                <strong
                  className="
                    block
                    text-lg
                  "
                >
                  Pedido #{pedido.numeroPedido}
                </strong>

                <p
                  className="
                    mt-1
                    text-sm
                    text-slate-600
                  "
                >
                  {pedido.cliente}
                </p>
              </div>

              <span
                className={`
                  rounded-full
                  px-3
                  py-1
                  text-xs
                  font-medium
                  ${corStatus(pedido.status)}
                `}
              >
                {textoStatus(pedido.status)}
              </span>
            </div>

            <div className="mt-4">
              <strong className="text-sm">Itens</strong>

              <ul
                className="
                  mt-2
                  list-disc
                  pl-5
                  text-sm
                  text-slate-700
                  space-y-1
                "
              >
                {pedido.itens.map((item, index) => (
                  <li key={index}>
                    {item.quantidade}x {item.nome}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="
                mt-4
                flex
                justify-between
                border-t
                pt-3
              "
            >
              <span
                className="
                  text-sm
                  text-slate-500
                "
              >
                Total
              </span>

              <strong>
                {pedido.total.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </strong>
            </div>
          </button>
        ))}

        {pedidos.length === 0 && (
          <div
            className="
              rounded-2xl
              bg-slate-50
              p-6
              text-center
              text-sm
              text-slate-500
            "
          >
            Nenhum pedido recebido.
          </div>
        )}
      </div>
    </section>
  );
}
