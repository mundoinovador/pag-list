import { useEffect, useState } from "react";

import { quantidadeCarrinho } from "@lib/carrinho";

console.log("CATALOGO ATUALIZADO CARREGADO");

interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: string;
  imagem: string | null;
}

interface Props {
  loja: string;
  lojaId: string;
  produtos: Produto[];
}

export default function CatalogoProdutos({ loja, lojaId, produtos }: Props) {
  const [quantidade, setQuantidade] = useState(0);
  const [mostrarAviso, setMostrarAviso] = useState(false);
  const [timerAviso, setTimerAviso] = useState<number | null>(null);

  useEffect(() => {
    function atualizarCarrinho() {
      if (typeof window === "undefined") {
        return;
      }

      setQuantidade(quantidadeCarrinho());
    }

    atualizarCarrinho();

    window.addEventListener("carrinhoAtualizado", atualizarCarrinho);

    return () => {
      window.removeEventListener("carrinhoAtualizado", atualizarCarrinho);
    };
  }, []);

  useEffect(() => {
    function mostrarProdutoAdicionado() {
      setMostrarAviso(true);

      if (timerAviso) {
        clearTimeout(timerAviso);
      }

      const novoTimer = window.setTimeout(() => {
        setMostrarAviso(false);
      }, 3500);

      setTimerAviso(novoTimer);
    }

    window.addEventListener("produtoAdicionado", mostrarProdutoAdicionado);

    return () => {
      window.removeEventListener("produtoAdicionado", mostrarProdutoAdicionado);

      if (timerAviso) {
        clearTimeout(timerAviso);
      }
    };
  }, [timerAviso]);

  return (
    <main
      className="
        min-h-screen
        bg-[#f8f9fb]
        px-5
        pb-16
      "
    >
      <header
        className="
          sticky
          top-0
          z-20
          mb-10
          border-b
          border-slate-200
          bg-white/90
          backdrop-blur
        "
      >
        <div
          className="
            mx-auto
            flex
            max-w-7xl
            items-center
            justify-between
            px-5
            py-5
          "
        >
          <div>
            <h1
              className="
                text-2xl
                font-semibold
                tracking-tight
                text-slate-950
              "
            >
              {loja}
            </h1>

            <p
              className="
                text-sm
                text-slate-500
              "
            >
              Catálogo oficial
            </p>
          </div>

          <a
            href={`/catalogo/${lojaId}/carrinho`}
            aria-label="Abrir carrinho"
            className="
              flex
              items-center
              gap-2
              rounded-full
              bg-slate-950
              px-5
              py-2.5
              text-sm
              font-medium
              text-white
              transition
              hover:bg-slate-800
              active:scale-95
            "
          >
            🛒
            {quantidade > 0 && (
              <span
                className="
                  flex
                  h-6
                  min-w-6
                  items-center
                  justify-center
                  rounded-full
                  bg-blue-600
                  px-1.5
                  text-xs
                  font-semibold
                "
              >
                {quantidade}
              </span>
            )}
          </a>
        </div>
      </header>

      <div
        className={`
          fixed
          bottom-6
          left-1/2
          z-50
          flex
          w-[calc(100%-40px)]
          max-w-md
          -translate-x-1/2
          items-center
          justify-between
          gap-4
          rounded-3xl
          bg-slate-950
          px-5
          py-4
          text-white
          shadow-[0_20px_60px_rgba(0,0,0,0.25)]
          transition-all
          duration-500

          ${
            mostrarAviso
              ? "translate-y-0 opacity-100 scale-100"
              : "pointer-events-none translate-y-10 opacity-0 scale-95"
          }
        `}
      >
        <div>
          <p
            className="
              text-sm
              font-semibold
            "
          >
            Produto adicionado
          </p>

          <span
            className="
              text-xs
              text-slate-300
            "
          >
            {quantidade} item(ns) no carrinho
          </span>
        </div>

        <a
          href={`/catalogo/${lojaId}/carrinho`}
          className="
            rounded-xl
            bg-white
            px-4
            py-2
            text-sm
            font-medium
            text-slate-950
            transition
            hover:bg-slate-100
          "
        >
          Abrir carrinho
        </a>
      </div>

      <div
        className="
          mx-auto
          max-w-7xl
        "
      >
        <section
          className="
            mb-12
            rounded-3xl
            bg-gradient-to-br
            from-blue-600
            to-blue-700
            p-8
            text-white
            sm:p-12
          "
        >
          <h2
            className="
              max-w-xl
              text-3xl
              font-semibold
              tracking-tight
              sm:text-5xl
            "
          >
            Encontre produtos incríveis
          </h2>

          <p
            className="
              mt-4
              max-w-lg
              text-blue-100
            "
          >
            Escolha seus produtos favoritos e faça seu pedido rapidamente.
          </p>
        </section>

        <section
          id="produtos"
          className="
            grid
            gap-7
            sm:grid-cols-2
            lg:grid-cols-3
          "
        >
          {produtos.map((produto) => (
            <a
              href={`/catalogo/${lojaId}/produto/${produto.id}`}
              key={produto.id}
              className="
                group
                overflow-hidden
                rounded-3xl
                border
                border-slate-200
                bg-white
                transition-all
                duration-300
                hover:-translate-y-1
                hover:shadow-xl
              "
            >
              <div
                className="
                  aspect-[4/3]
                  overflow-hidden
                  bg-slate-100
                "
              >
                {produto.imagem ? (
                  <img
                    src={produto.imagem}
                    alt={produto.nome}
                    className="
                      h-full
                      w-full
                      object-cover
                      transition
                      duration-500
                      group-hover:scale-105
                    "
                  />
                ) : (
                  <div
                    className="
                      flex
                      h-full
                      items-center
                      justify-center
                      text-slate-400
                    "
                  >
                    Sem imagem
                  </div>
                )}
              </div>

              <div className="p-6">
                <h3
                  className="
                    text-xl
                    font-semibold
                    text-slate-950
                  "
                >
                  {produto.nome}
                </h3>

                <p
                  className="
                    mt-3
                    line-clamp-3
                    text-sm
                    leading-relaxed
                    text-slate-500
                  "
                >
                  {produto.descricao}
                </p>

                <div
                  className="
                    mt-6
                    flex
                    items-center
                    justify-between
                  "
                >
                  <strong
                    className="
                      text-2xl
                      font-semibold
                      text-slate-950
                    "
                  >
                    {Number(produto.preco).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>

                  <span
                    className="
                      rounded-xl
                      bg-blue-600
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-white
                    "
                  >
                    Ver
                  </span>
                </div>
              </div>
            </a>
          ))}
        </section>
      </div>
    </main>
  );
}
