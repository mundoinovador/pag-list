import HeaderDashboard from "@components/dashboard/HeaderDashboard";
import CatalogoHomePreview from "@components/catalogo/previewCatalogo/CatalogoHomePreview";
import { logoutDashboard } from "@lib/dashboard";
import type { Produto } from "@lib/products";
import { useEffect, useState, type ReactNode } from "react";
import CarrinhoPreview from "./CarrinhoPreview";
import ProdutoDetalhePreview from "./ProdutoDetalhePreview";
import type { transform } from "astro:schema";

export default function PreviewCatalogo({
  produtos,
  lojaId,
}: {
  produtos: Produto[];
  lojaId: string;
}): ReactNode {
  const [previewPage, setPreviewPage] = useState<string>();
  const [propertyRight, setPropertyRight] = useState<object>({});

  useEffect(() => {
    try {
      const previewLocal = String(localStorage.getItem("previewPage"));

      console.log("Aqui,", previewLocal);

      if (previewLocal && previewLocal != "null") {
        setPreviewPage(previewLocal);
      } else {
        localStorage.setItem("previewPage", "produtos");
        setPreviewPage("produtos");
      }
    } catch {
      localStorage.setItem("previewPage", "produtos");
      setPreviewPage("produtos");
    }
  }, []);

  return (
    <div className="flex px-2 md:px-0 gap-2 md:gap-8">
      <div className="flex w-full pb-10 mb-20 md:border md:border-gray-300 rounded-2xl">
        {previewPage == "produtos" ? (
          <CatalogoHomePreview produtos={produtos} lojaId={lojaId} />
        ) : (
          <>
            {previewPage == "carrinho" ? (
              <CarrinhoPreview lojaId={lojaId} />
            ) : (
              <>
                {previewPage == "detalhes" ? (
                  <ProdutoDetalhePreview
                    lojaId={lojaId}
                    produto={produtos[0]}
                  />
                ) : (
                  <div className="flex flex-col gap-5 h-screen w-full justify-center items-center">
                    <h2 className="text-center text-3xl">Carregando</h2>
                    <button
                      className="p-4 text-lg rounded-lg"
                      onClick={() => window.location.reload()}
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      <div className="fixed bottom-0 w-full md:w-auto md:sticky md:top-[20vh] h-[10vh] md:h-[60vh] flex justify-start items-center md:gap-10">
        <div className="shadow-2xl md:shadow-none flex items-center justify-center md:flex-col md:items-start w-full rounded-t-[5rem] md:border-none border-t-4 h-full gap-8 md:gap-6 bg-white md:bg-transparent md:w-fit">
          <div className="w-14">
            <img
              onClick={() =>
                setPropertyRight({
                  display: "flex",
                })
              }
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRbC1s9mmSyc6FSwIwI62BhJnax1VVsC-kf-IZ7P-KkfKpucaKMrrdJdCw&s=10"
              alt="Paleta de cores em formato circular"
              className="w-14 shadow-lg rounded-[50%] transition-transform duration-200 hover:scale-[1.2] cursor-pointer"
              title="Alterar Cores"
            />
          </div>

          <div className="w-14">
            <img
              src="https://img.icons8.com/ios_filled/1200/lowercase-2.jpg"
              alt="Duas letras 't' representando mudança de texto"
              className="w-14 shadow-lg rounded-[50%] transition-transform duration-200 hover:scale-[1.2] cursor-pointer"
              title="Alterar Texto"
            />
          </div>
        </div>

        <div className="hidden" style={{ ...propertyRight }}>
          <div className="flex flex-col gap-4">
            <button
              onClick={() => setPropertyRight({})}
              className="border rounded-[50%] w-14 h-14 shadow-lg cursor-pointer transition-all duration-300 hover:scale-[1.05] hover:font-semibold hover:border-gray-300"
            >
              X
            </button>

            <div className="flex flex-col w-[30vw] border border-gray-300 rounded-lg h-[70vh] p-8 shadow-lg">
              <h2 className="text-2xl">Cores</h2>

              <form className="">
                <input type="text" />
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
