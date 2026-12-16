import type { ReactNode } from "react";

export default function ToolBarDashboard({
  lojaId,
}: {
  lojaId: string;
}): ReactNode {
  return (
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
      {/* <a
        className="flex items-center gap-2 p-2 text-sm border rounded-lg mb-4 cursor-pointer"
        href={"/dashboard/preview/" + lojaId}
      >
        <img
          src="https://static.vecteezy.com/system/resources/previews/047/543/110/non_2x/view-icon-symbol-design-illustration-vector.jpg"
          alt="Olho representando o botão do preview"
          className="w-6"
        />
        Preview
      </a> */}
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
  );
}
