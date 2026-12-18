import type { ReactNode } from "react";

export default function ButtonMenuSidePopup({
  titulo,
  onActive,
  buttonSelect,
}: {
  titulo: string;
  onActive: (valor: string) => void;
  buttonSelect?: string;
}): ReactNode {
  return (
    <button
      className="border-b-2 border-b-[#e6e6e6] text-left px-4 py-6 text-gray-500 transition-colors duration-200 hover:bg-gray-200! hover:text-gray-600 cursor-pointer text-lg rounded-sm"
      style={
        buttonSelect === titulo
          ? { background: "#e6e6e6" }
          : { background: "transparent" }
      }
      onClick={() => {
        onActive(titulo);
      }}
    >
      {titulo}
    </button>
  );
}
