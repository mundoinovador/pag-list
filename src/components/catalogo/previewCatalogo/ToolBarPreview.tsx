import type { ReactNode } from "react";

export default function ToolBarPreview({
  lojaId,
}: {
  lojaId: string;
}): ReactNode {
  console.log("Chegou");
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
  );
}
