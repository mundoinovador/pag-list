import HeaderDashboard from "@components/HeaderDashboard";
import CatalogoHomePreview from "@components/catalogo/previewCatalogo/CatalogoHomePreview";
import { logoutDashboard } from "@lib/dashboard";
import type { Produto } from "@lib/products";
import { useEffect, useState, type ReactNode } from "react";
import CarrinhoPreview from "./CarrinhoPreview";
import ProdutoDetalhePreview from "./ProdutoDetalhePreview";

export default function PreviewCatalogo({
  produtos,
  lojaId,
}: {
  produtos: Produto[];
  lojaId: string;
}): ReactNode {
  const [previewPage, setPreviewPage] = useState<string>();
  async function logoutEvent(): Promise<void> {
    await logoutDashboard();
  }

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
    <div className="flex flex-col">
      <HeaderDashboard logoutEvent={logoutEvent} />

      <div className="flex px-2 gap-2">
        <div className="w-full flex flex-col">
          <div className="flex gap-4">
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              href="/dashboard"
            >
              <img
                src="https://static.vecteezy.com/system/resources/previews/012/528/164/non_2x/home-icon-house-icon-illustration-perfect-for-all-project-vector.jpg"
                alt="Seta para esquerda"
                className="w-6"
              />
              Inicio
            </a>
            <button
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              onClick={() => {
                localStorage.setItem("previewPage", "produtos");
                window.location.reload();
              }}
            >
              <img
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS6JglrgonT426jgIHI_O7vdeAJBPfWZ-f70n43BPH-GbvxDqwPnrh1upg&s=10"
                alt="Seta para esquerda"
                className="w-6"
              />
              Voltar
            </button>
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4"
              href={"/catalogo/" + lojaId}
              target="_blank"
            >
              Abrir catalogo
              <img
                src="https://static.vecteezy.com/ti/vetor-gratis/p1/46027330-curvado-seta-direcao-placa-icone-vetor.jpg"
                alt="seta pra direita"
                className="w-6"
              />
            </a>
          </div>

          <div className="flex w-full pb-20">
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
        </div>

        <div className="fixed bottom-0 w-full md:sticky md:top-[30vh] md:w-[10%] h-[10vh] md:h-[60vh] flex justify-center md:flex-col items-center">
          <div className="shadow-2xl md:shadow-none flex items-center justify-center md:flex-col w-full md:w-auto rounded-t-[5rem] md:border-none border-t-4 h-full gap-8 md:gap-6 bg-white md:bg-transparent">
            <div className="w-14 md:w-18">
              <img
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRbC1s9mmSyc6FSwIwI62BhJnax1VVsC-kf-IZ7P-KkfKpucaKMrrdJdCw&s=10"
                alt="Paleta de cores em formato circular"
                className="shadow-lg rounded-[50%] transition-transform duration-200 hover:scale-[1.2] cursor-pointer"
                title="Alterar Cores"
              />
            </div>

            <div className="w-14 md:w-18">
              <img
                src="https://img.icons8.com/ios_filled/1200/lowercase-2.jpg"
                alt="Duas letras 't' representando mudança de texto"
                className="shadow-lg rounded-[50%] transition-transform duration-200 hover:scale-[1.2] cursor-pointer"
                title="Alterar Texto"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
