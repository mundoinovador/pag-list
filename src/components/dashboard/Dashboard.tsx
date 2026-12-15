import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  iniciarDashboard,
  isDesktop,
  logoutDashboard,
  observarLargura,
} from "@lib/dashboard";

import Produtos from "./mobile/Products.tsx";
import HeaderDashboard from "./HeaderDashboard.tsx";
import Pedidos from "./mobile/Pedidos.tsx";
import NovoProduto from "./mobile/NovoProduto.tsx";
import QrCodeCatalogo from "./QrCodeCatalogo.tsx";
import { observarUsuario } from "@lib/auth.ts";
import { limparNomePasta } from "@lib/utils.ts";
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
  const [lojaId, setLojaId] = useState<string>();

  useEffect(() => {
    const unsubscribe = observarUsuario((user) => {
      if (!user?.email) {
        setLojaId("");
        return;
      }

      setLojaId(limparNomePasta(user.email));
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    return observarLargura(setWidth);
  }, []);

  async function logoutEvent(): Promise<void> {
    await logoutDashboard();
  }

  return (
    <div className="dashboard max-w-350 mx-auto p-6 max-[600px]:p-3 max-[380px]:p-2">
      {isDesktop(width) ? (
        <div className="dashboard max-w-350 mx-auto max-[600px]:p-3 max-[380px]:p-2">
          <HeaderDashboard logoutEvent={logoutEvent} />

          {lojaId ? (
            <>
              {toolsBar === "previewState" ? (
                <ToolBarPreview lojaId={lojaId} />
              ) : (
                <ToolBarDashboard lojaId={lojaId} />
              )}
            </>
          ) : (
            <></>
          )}

          <main className="flex gap-5 items-start max-[850px]:flex-col">
            {/* EDITAR PRODUTO */}
            <NovoProduto />

            {/* PRODUTOS */}
            <Produtos />

            {/* PEDIDOS */}
            <Pedidos />
          </main>

          <QrCodeCatalogo />
        </div>
      ) : (
        <>
          <HeaderDashboard logoutEvent={logoutEvent} />

          {lojaId ? (
            <>
              {toolsBar === "previewState" ? (
                <ToolBarPreview lojaId={lojaId} />
              ) : (
                <ToolBarDashboard lojaId={lojaId} />
              )}
            </>
          ) : (
            <></>
          )}

          {children}
        </>
      )}
    </div>
  );
}
