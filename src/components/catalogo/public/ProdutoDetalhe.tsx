import { useState } from "react";

import { adicionarAoCarrinho, obterCarrinho } from "@lib/carrinho";

interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: string;
  imagem: string | null;
}

interface Props {
  produto: Produto;
  lojaId: string;
  loja?: string;
}

export default function ProdutoDetalhe({ produto, lojaId }: Props) {
  const [adicionado, setAdicionado] = useState(false);
  const [quantidadeCarrinho, setQuantidadeCarrinho] = useState(0);

  function adicionar() {
    adicionarAoCarrinho(
      {
        id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        imagem: produto.imagem,
      },
      lojaId,
    );

    const itemAtual = obterCarrinho().find((item) => item.id === produto.id);

    setQuantidadeCarrinho(itemAtual?.quantidade ?? 1);

    setAdicionado(true);

    setTimeout(() => {
      setAdicionado(false);
    }, 3500);
  }

  return (
    <main
      className="
        min-h-screen
        bg-[#f8f9fb]
        px-5
        py-10
      "
    >
      <section
        className="
          mx-auto
          grid
          max-w-6xl
          gap-10
          rounded-3xl
          bg-white
          p-6
          shadow-[0_10px_40px_rgba(0,0,0,0.05)]
          sm:p-10
          lg:grid-cols-2
        "
      >
        <div
          className="
            overflow-hidden
            rounded-3xl
            bg-slate-100
          "
        >
          {produto.imagem ? (
            <img
              src={produto.imagem}
              alt={produto.nome}
              className="
                h-full
                min-h-87.5
                w-full
                object-cover
              "
            />
          ) : (
            <div
              className="
                flex
                min-h-87.5
                items-center
                justify-center
                text-slate-400
              "
            >
              Sem imagem
            </div>
          )}
        </div>

        <div
          className="
            flex
            flex-col
            justify-center
          "
        >
          <h1
            className="
              text-4xl
              font-semibold
              tracking-tight
              text-slate-950
            "
          >
            {produto.nome}
          </h1>

          <p
            className="
              mt-6
              text-base
              leading-relaxed
              text-slate-600
            "
          >
            {produto.descricao}
          </p>

          <strong
            className="
              mt-8
              text-4xl
              font-semibold
              text-slate-950
            "
          >
            {Number(produto.preco).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </strong>

          <button
            type="button"
            onClick={adicionar}
            className="
              mt-8
              rounded-2xl
              bg-blue-600
              px-6
              py-4
              text-sm
              font-medium
              text-white
              transition-all
              hover:bg-blue-700
              active:scale-95
            "
          >
            Adicionar ao carrinho
          </button>
        </div>
      </section>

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
          gap-5
          rounded-3xl
          border
          border-slate-200
          bg-white
          px-5
          py-4
          shadow-[0_20px_60px_rgba(0,0,0,0.15)]
          transition-all
          duration-500
          ease-out

          ${
            adicionado
              ? "translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-24 scale-95 opacity-0"
          }
        `}
      >
        <div
          className="
            flex
            flex-col
          "
        >
          <span
            className="
              text-sm
              font-semibold
              text-slate-950
            "
          >
            Produto adicionado ao carrinho
          </span>

          <span
            className="
              mt-1
              text-xs
              text-slate-500
            "
          >
            {quantidadeCarrinho}x {produto.nome}
          </span>
        </div>

        <a
          href="../carrinho"
          className="
            whitespace-nowrap
            rounded-xl
            bg-slate-950
            px-4
            py-2.5
            text-sm
            font-medium
            text-white
            transition
            hover:bg-slate-800
            active:scale-95
          "
        >
          Ver carrinho
        </a>
      </div>

      <div
        className="
              w-20
              h-20
              fixed
              bottom-6
              right-6
              bg-slate-950
              transition
              hover:bg-slate-800
              active:scale-95
              rounded-full
        "
      >
        <a
          href={`/catalogo/${lojaId}/carrinho`}
          aria-label="Abrir carrinho"
          className="
              flex
              items-center
              justify-center
              h-full
              gap-2
              text-3xl
              font-medium
              text-white
            "
        >
          🛒
        </a>
      </div>
    </main>
  );
}
