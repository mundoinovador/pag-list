import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  iniciarDashboard,
  isDesktop,
  logoutDashboard,
  observarLargura,
} from "@lib/dashboard";

import Produtos from "./mobile/Products.tsx";
import HeaderDashboard from "../HeaderDashboard.tsx";
import Pedidos from "./mobile/Pedidos.tsx";
import NovoProduto from "./mobile/NovoProduto.tsx";
import QrCodeCatalogo from "./QrCodeCatalogo.tsx";
import { observarUsuario } from "@lib/auth.ts";
import { limparNomePasta } from "@lib/utils.ts";

export default function DashboardConfig({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState(0);
  const [lojaId, setLojaId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = observarUsuario((user) => {
      if (!user?.email) {
        setLojaId(null);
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
        <div className="dashboard max-w-350 mx-auto p-6 max-[600px]:p-3 max-[380px]:p-2">
          <HeaderDashboard logoutEvent={logoutEvent} />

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
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              href={"/dashboard/preview/" + lojaId}
            >
              <img
                src="https://static.vecteezy.com/system/resources/previews/047/543/110/non_2x/view-icon-symbol-design-illustration-vector.jpg"
                alt="Olho representando o botão do preview"
                className="w-6"
              />
              Preview
            </a>
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              href={"/catalogo/" + lojaId}
              target="_blank"
            >
              <img
                src="https://iconmonstr.com/wp-content/releases/preview/2018/240/iconmonstr-link-thin.png"
                alt="Clips representando o link do catalogo"
                className="w-6"
              />
              Catalogo
            </a>
          </div>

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
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              href={"/dashboard/preview/" + lojaId}
            >
              <img
                src="https://static.vecteezy.com/system/resources/previews/047/543/110/non_2x/view-icon-symbol-design-illustration-vector.jpg"
                alt="Olho representando o botão do preview"
                className="w-6"
              />
              Preview
            </a>
            <a
              className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
              href={"/dashboard/preview/" + lojaId}
              target="_blank"
            >
              <img
                src="https://iconmonstr.com/wp-content/releases/preview/2018/240/iconmonstr-link-thin.png"
                alt="Clips representando o link do catalogo"
                className="w-6"
              />
              Catalogo
            </a>
          </div>
          {children}
        </>
      )}
    </div>
  );
}
