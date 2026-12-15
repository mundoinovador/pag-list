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

      <div className="flex px-8 gap-24">
        <div className="w-[60%]">
          <h2>Preview</h2>

          <div className="flex gap-4">
            <button
              className="flex items-center gap-2 p-4 border rounded-lg mb-4"
              onClick={() => {
                localStorage.setItem("previewPage", "produtos");
                window.location.reload();
              }}
            >
              <img
                src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS6JglrgonT426jgIHI_O7vdeAJBPfWZ-f70n43BPH-GbvxDqwPnrh1upg&s=10"
                alt="Seta para esquerda"
                className="w-10"
              />
              Voltar
            </button>

            <a
              className="flex items-center gap-2 p-4 border rounded-lg mb-4"
              href={"/catalogo/" + lojaId}
              target="_blank"
            >
              Abrir catalogo
              <img
                src="https://static.vecteezy.com/ti/vetor-gratis/p1/46027330-curvado-seta-direcao-placa-icone-vetor.jpg"
                alt="seta pra direita"
                className="w-10"
              />
            </a>
          </div>

          <div className="flex border rounded">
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

        <div className="w-[50%]">
          <h2>Alterar propriedades</h2>

          <div className="w-full h-screen border rounded"></div>
        </div>
      </div>
    </div>
  );
}
