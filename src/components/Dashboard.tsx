import { useEffect, useState, type ReactNode } from "react";

import {
  iniciarDashboard,
  isDesktop,
  logoutDashboard,
  observarLargura,
} from "@lib/dashboard";

import Produtos from "./Products.tsx";
import HeaderDashboard from "./HeaderDashboard.tsx";
import Pedidos from "./Pedidos.tsx";
import NovoProduto from "./NovoProduto.tsx";
import QrCodeCatalogo from "./QrCodeCatalogo.tsx";

export default function DashboardConfig({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    return observarLargura(setWidth);
  }, []);

  useEffect(() => {
    return iniciarDashboard();
  }, []);

  async function logoutEvent(): Promise<void> {
    await logoutDashboard();
  }

  return (
    <div className="dashboard max-w-350 mx-auto p-6 max-[600px]:p-3 max-[380px]:p-2">
      {isDesktop(width) ? (
        <div className="dashboard max-w-350 mx-auto p-6 max-[600px]:p-3 max-[380px]:p-2">
          <HeaderDashboard logoutEvent={logoutEvent} />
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
          {children}
        </>
      )}
    </div>
  );
}
