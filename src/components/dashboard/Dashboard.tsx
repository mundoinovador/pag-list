import { useEffect, useState, type ReactNode } from "react";

import { isDesktop, logoutDashboard, observarLargura } from "@lib/dashboard";
import { observarUsuario } from "@lib/auth.ts";
import { limparNomePasta } from "@lib/utils.ts";

import Produtos from "./mobile/Products.tsx";
import HeaderDashboard from "./HeaderDashboard.tsx";
import Pedidos from "./mobile/Pedidos.tsx";
import NovoProduto from "./mobile/NovoProduto.tsx";
import QrCodeCatalogo from "./mobile/QrCodeCatalogo.tsx";
import ToolBarDashboard from "./ToolBarDashboard.tsx";
import ToolBarPreview from "@components/catalogo/previewCatalogo/ToolBarPreview.tsx";

export default function DashboardConfig({
  children,
  toolsBar,
}: {
  children: ReactNode;
  toolsBar?: string;
}) {
  const [width, setWidth] = useState(0);
  const [lojaId, setLojaId] = useState<string>("");
  const [carregandoAuth, setCarregandoAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = observarUsuario((user) => {
      if (!user?.email) {
        setLojaId("");
        localStorage.removeItem("lojaId");
        setCarregandoAuth(false);
        return;
      }

      const novoLojaId = limparNomePasta(user.email);
      setLojaId(novoLojaId);
      localStorage.setItem("lojaId", novoLojaId);
      setCarregandoAuth(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return observarLargura(setWidth);
  }, []);

  async function logoutEvent(): Promise<void> {
    await logoutDashboard();
  }

  const renderToolBar = () => {
    if (!lojaId) return null;

    return toolsBar === "previewState" ? (
      <ToolBarPreview lojaId={lojaId} />
    ) : (
      <ToolBarDashboard lojaId={lojaId} />
    );
  };

  return (
    <div className="dashboard max-[1500px]:px-[3%] max-w-350 mx-auto max-[600px]:p-3 max-[380px]:p-2 lg:max-w-375">
      <HeaderDashboard logoutEvent={logoutEvent} />

      {isDesktop(width) ? (
        carregandoAuth ? (
          <div className="flex justify-center items-center w-full h-[70vh]">
            <p className="text-lg text-gray-400">Carregando painel...</p>
          </div>
        ) : lojaId ? (
          <>
            {renderToolBar()}

            {toolsBar === "previewState" ? (
              children
            ) : (
              <>
                <main className="flex gap-5 items-start max-[850px]:flex-col">
                  {/* EDITAR PRODUTO */}
                  <NovoProduto />

                  {/* PRODUTOS */}
                  <Produtos />

                  {/* PEDIDOS */}
                  <Pedidos />
                </main>

                <QrCodeCatalogo />
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col justify-center items-center w-full h-screen">
            <h2 className="mb-4 text-2xl text-gray-400">Loja não encontrada</h2>
            <button
              className="border p-4 rounded-lg"
              onClick={() => window.location.reload()}
            >
              Tentar novamente
            </button>
          </div>
        )
      ) : (
        <>
          {!carregandoAuth && renderToolBar()}
          {children}
        </>
      )}
    </div>
  );
}
