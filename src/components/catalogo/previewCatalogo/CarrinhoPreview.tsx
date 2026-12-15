import { useEffect, useState } from "react";

import {
  obterCarrinho,
  removerDoCarrinho,
  limparCarrinho,
  enviarPedido,
  ouvirPedidosCliente,
  obterOuCriarClienteId,
  type PedidoCliente,
} from "@lib/carrinhoPreview";

interface ItemCarrinho {
  id: string;
  nome: string;
  preco: string;
  imagem: string | null;
  quantidade: number;
  lojaId?: string;
}

interface Props {
  lojaId: string;
}

export default function CarrinhoPreview({ lojaId }: Props) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [pedidos, setPedidos] = useState<PedidoCliente[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [clienteNome, setClienteNome] = useState("Cliente anônimo");

  function atualizarCarrinho() {
    setItens(obterCarrinho());
  }

  useEffect(() => {
    atualizarCarrinho();

    window.addEventListener("carrinhoAtualizado", atualizarCarrinho);

    const cancelarPedidos = ouvirPedidosCliente((lista) => {
      setPedidos(lista.filter((pedido) => pedido.status !== "pago"));
    });

    const idCliente = obterOuCriarClienteId();

    setClienteId(idCliente);
    setClienteNome("Cliente anônimo");

    return () => {
      window.removeEventListener("carrinhoAtualizado", atualizarCarrinho);
      cancelarPedidos();
    };
  }, []);

  function remover(id: string) {
    removerDoCarrinho(id);
    atualizarCarrinho();
  }

  const total = itens.reduce(
    (valor, item) => valor + Number(item.preco) * item.quantidade,
    0,
  );

  return (
    <main
      className="
      w-full
        min-h-screen
        bg-[#f8f9fb]
        px-5
        py-10
      "
    >
      <section
        className="
          mx-auto
          flex
          w-full
          max-w-5xl
          flex-col
          gap-8
        "
      >
        <header>
          <h1
            className="
              text-3xl
              font-semibold
              text-slate-950
            "
          >
            Seu carrinho
          </h1>

          <p
            className="
              mt-2
              text-sm
              text-slate-500
            "
          >
            Confira seus produtos antes de finalizar.
          </p>
        </header>

        {mensagem && (
          <div
            className="
              rounded-2xl
              bg-blue-600
              p-4
              text-white
            "
          >
            {mensagem}
          </div>
        )}

        {pedidos.length > 0 && (
          <section
            className="
              rounded-3xl
              bg-white
              p-6
              shadow-sm
            "
          >
            <h2
              className="
                mb-4
                text-xl
                font-semibold
              "
            >
              Pedidos recentes
            </h2>

            <div
              className="
                flex
                flex-col
                gap-3
              "
            >
              <article
                className="
                    rounded-2xl
                    bg-slate-50
                    p-4
                  "
              >
                <div
                  className="
                      flex
                      items-center
                      justify-between
                      gap-3
                    "
                >
                  <strong>Pedido #0000</strong>

                  <span
                    className={`
                        rounded-full
                        px-3
                        py-1
                        text-xs
                        font-semibold
                      `}
                  >
                    Preparando
                  </span>
                </div>

                <p
                  className="
                      mt-3
                      text-sm
                      text-slate-600
                    "
                >
                  Total: R$ 50,00
                </p>
              </article>
            </div>
          </section>
        )}

        {itens.length > 0 ? (
          <section
            className="
              flex
              flex-col
              gap-4
            "
          >
            {itens.map((item) => (
              <article
                key={item.id}
                className="
                  flex
                  items-center
                  justify-between
                  rounded-3xl
                  bg-white
                  p-5
                  shadow-sm
                "
              >
                <div>
                  <h2 className="font-semibold">{item.nome}</h2>

                  <p>Quantidade: {item.quantidade}</p>
                </div>

                <button
                  onClick={() => remover(item.id)}
                  className="
                    text-red-600
                  "
                >
                  Remover
                </button>
              </article>
            ))}

            <div
              className="
                rounded-3xl
                bg-white
                p-6
                shadow-sm
              "
            >
              <strong
                className="
                  text-2xl
                "
              >
                {total.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                })}
              </strong>

              <div
                className="
                  mt-6
                  grid
                  gap-3
                  sm:grid-cols-2
                "
              >
                <button
                  disabled={enviando}
                  className="
                    rounded-2xl
                    border
                    px-5
                    py-4
                    transition
                    hover:bg-slate-50
                    disabled:opacity-50
                  "
                >
                  {enviando ? "Enviando..." : "Retirar na loja"}
                </button>

                <button
                  className="
                    rounded-2xl
                    bg-green-600
                    px-5
                    py-4
                    text-white
                  "
                >
                  Continuar no WhatsApp
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section
            className="
              rounded-3xl
              bg-white
              p-10
              text-center
            "
          >
            <p
              className="
                text-slate-500
              "
            >
              Seu carrinho está vazio.
            </p>
          </section>
        )}
      </section>
    </main>
  );
}
