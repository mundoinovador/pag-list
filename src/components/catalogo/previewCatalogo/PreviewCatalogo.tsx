import CatalogoHomePreview from "@components/catalogo/previewCatalogo/CatalogoHomePreview";
import type { Produto } from "@lib/products";
import { useEffect, useState, type ReactNode } from "react";
import CarrinhoPreview from "./CarrinhoPreview";
import ProdutoDetalhePreview from "./ProdutoDetalhePreview";
import ToolsPropertyIcon from "./tools/ToolsPropertyIcon";
import PopupCores from "./tools/PopupCores";
import PopupTextos from "./tools/PopupTextos";

export default function PreviewCatalogo({
  produtos,
  lojaId,
}: {
  produtos: Produto[];
  lojaId: string;
}): ReactNode {
  const [previewPage, setPreviewPage] = useState<string>();
  const [propertyRight, setPropertyRight] = useState<object>({});
  const [toolsSelected, setToolsSelected] = useState<string>("");

  useEffect(() => {
    try {
      const previewLocal = String(localStorage.getItem("previewPage"));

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
        {toolsSelected === "cores" ? (
          <div className="hidden" style={{ ...propertyRight }}>
            <div className="flex flex-col items-end gap-4">
              <button
                onClick={() => setPropertyRight({})}
                className="border rounded-[50%] w-14 h-14 shadow-lg cursor-pointer transition-all duration-300 hover:scale-[1.05] hover:font-semibold hover:border-gray-300"
              >
                X
              </button>

              <PopupCores />
            </div>
          </div>
        ) : (
          <></>
        )}

        {toolsSelected === "textos" ? (
          <div className="hidden" style={{ ...propertyRight }}>
            <div className="flex flex-col items-end gap-4">
              <button
                onClick={() => setPropertyRight({})}
                className="border rounded-[50%] w-14 h-14 shadow-lg cursor-pointer transition-all duration-300 hover:scale-[1.05] hover:font-semibold hover:border-gray-300"
              >
                X
              </button>

              <PopupTextos />
            </div>
          </div>
        ) : (
          <></>
        )}

        <div className="shadow-2xl md:shadow-none flex items-center justify-center md:flex-col md:items-start w-full rounded-t-[5rem] md:border-none border-t-4 h-full gap-8 md:gap-6 bg-white md:bg-transparent md:w-fit">
          <ToolsPropertyIcon
            imageSource="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRbC1s9mmSyc6FSwIwI62BhJnax1VVsC-kf-IZ7P-KkfKpucaKMrrdJdCw&s=10"
            altImage="Paleta de cores em formato circular"
            titleAction="cores"
            setPropertyRight={setPropertyRight}
            toolSelect={setToolsSelected}
          />

          <ToolsPropertyIcon
            imageSource="https://img.icons8.com/ios_filled/1200/lowercase-2.jpg"
            altImage="Duas letras 't' representando mudança de texto"
            titleAction="textos"
            setPropertyRight={setPropertyRight}
            toolSelect={setToolsSelected}
          />
        </div>
      </div>
    </div>
  );
}
