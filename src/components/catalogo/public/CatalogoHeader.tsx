import type { ReactNode } from "react";

export default function CatalogoHeader({
  lojaId,
  quantidade,
  loja,
}: {
  lojaId: string;
  quantidade: number;
  loja: string;
}): ReactNode {
  return (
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
  );
}
