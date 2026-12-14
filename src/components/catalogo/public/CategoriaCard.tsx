import type { ProdutoType } from "@type/produtoType";
import type { ReactNode } from "react";

export default function CategoriaCard({
  produto,
  lojaId,
}: {
  produto: ProdutoType;
  lojaId: string;
}): ReactNode {
  return (
    <a
      href={`/catalogo/${lojaId}/produto/${produto.id}`}
      key={produto.id}
      className="
                group
                overflow-hidden
                rounded-lg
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
  );
}
