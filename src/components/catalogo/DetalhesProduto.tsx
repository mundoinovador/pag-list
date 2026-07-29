import { useState, type ReactNode } from "react";

import { adicionarAoCarrinho } from "@lib/carrinho";

interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: string;
  imagem: string | null;
}

interface Props {
  produto: Produto;
  loja: string;
  lojaId: string;
}

export default function ProdutoDetalhe({
  produto,
  loja,
  lojaId,
}: Props): ReactNode {
  const [adicionado, setAdicionado] = useState(false);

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

    window.dispatchEvent(new Event("carrinhoAtualizado"));
    window.dispatchEvent(new Event("produtoAdicionado"));

    setAdicionado(true);

    setTimeout(() => {
      setAdicionado(false);
    }, 2000);
  }

  return (
    <main
      className="
      min-h-screen
      bg-[#fafafa]
      px-5
      py-10
      sm:px-8
    "
    >
      <div
        className="
        mx-auto
        grid
        max-w-6xl
        gap-10
        rounded-3xl
        bg-white
        p-6
        shadow-[0_20px_50px_rgba(0,0,0,0.06)]
        md:grid-cols-2
        md:p-10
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
                min-h-80
                w-full
                object-cover
              "
            />
          ) : (
            <div
              className="
              flex
              min-h-80
              items-center
              justify-center
              text-slate-400
            "
            >
              Sem imagem
            </div>
          )}
        </div>

        <section
          className="
          flex
          flex-col
          justify-center
        "
        >
          <span
            className="
            mb-4
            text-sm
            font-medium
            text-blue-600
          "
          >
            {loja}
          </span>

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
            text-slate-500
          "
          >
            {produto.descricao}
          </p>

          <strong
            className="
            mt-8
            text-3xl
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
            onClick={adicionar}
            className="
              mt-8
              rounded-2xl
              bg-slate-950
              px-6
              py-4
              text-sm
              font-medium
              text-white
              transition
              hover:bg-slate-800
              active:scale-95
            "
          >
            {adicionado ? "Adicionado ao carrinho ✓" : "Adicionar ao carrinho"}
          </button>
        </section>
      </div>
    </main>
  );
}
