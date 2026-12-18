import { useEffect, useRef, useState } from "react";

import { quantidadeCarrinho } from "@lib/carrinho";
import {
  CATALOGO_PADRAO,
  lerCacheCatalogo,
  obterClassesGridCatalogo,
  obterEstilosCatalogo,
  ouvirConfigCatalogo,
  type CatalogoConfigData,
} from "@lib/catalogo";
import CategoriaCard from "./CategoriaCard";
import type { ProdutoType } from "@type/produtoType";
import CatalogoHeader from "./CatalogoHeader";

interface Props {
  loja: string;
  lojaId: string;
  produtos: ProdutoType[];
  configInicial?: CatalogoConfigData;
}

export default function CatalogoProdutos({
  loja,
  lojaId,
  produtos,
  configInicial,
}: Props) {
  const [quantidade, setQuantidade] = useState(0);
  const [mostrarAviso, setMostrarAviso] = useState(false);
  const [config, setConfig] = useState<CatalogoConfigData>(
    () => configInicial ?? lerCacheCatalogo(lojaId) ?? { ...CATALOGO_PADRAO },
  );
  const timerAvisoRef = useRef<number | null>(null);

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

      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }

      timerAvisoRef.current = window.setTimeout(() => {
        setMostrarAviso(false);
        timerAvisoRef.current = null;
      }, 3500);
    }

    window.addEventListener("produtoAdicionado", mostrarProdutoAdicionado);

    return () => {
      window.removeEventListener("produtoAdicionado", mostrarProdutoAdicionado);

      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const cache = configInicial ?? lerCacheCatalogo(lojaId);
    if (cache) {
      setConfig(cache);
    }

    const cancelar = ouvirConfigCatalogo(lojaId, (novaConfig) => {
      setConfig(novaConfig);
    });

    return () => {
      cancelar();
    };
  }, [lojaId, configInicial]);

  const estilos = obterEstilosCatalogo(config);
  const classesGrid = obterClassesGridCatalogo(config.colunasDesktop);

  return (
    <main
      className="
        min-h-screen
        bg-[#f8f9fb]
        px-5
        pb-16
      "
    >
      <CatalogoHeader
        lojaId={lojaId}
        quantidade={quantidade}
        loja={config.tituloTopo.trim() || loja}
        config={config}
      />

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
          <p className="text-sm font-semibold">Produto adicionado</p>
          <span className="text-xs text-slate-300">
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

      <div className="mx-auto max-w-7xl">
        {config.exibirBanner && (
          <section
            style={estilos.banner}
            className="
              mb-12
              rounded-3xl
              p-8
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
              {config.bannerTitulo || CATALOGO_PADRAO.bannerTitulo}
            </h2>

            <p className="mt-4 max-w-lg opacity-90">{config.bannerSubtitulo}</p>
          </section>
        )}

        <section id="produtos" className={classesGrid}>
          {produtos.map((produto) => (
            <CategoriaCard
              key={produto.id}
              produto={produto}
              lojaId={lojaId}
              config={config}
            />
          ))}
        </section>
      </div>
    </main>
  );
}
