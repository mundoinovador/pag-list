import type { ReactNode } from "react";

export default function PopupTextos(): ReactNode {
  return (
    <div className="flex flex-col w-[30vw] border border-gray-300 rounded-lg h-[70vh] p-8 shadow-lg">
      <h2 className="text-2xl">Textos</h2>

      <form className="">
        <input type="text" />
      </form>
    </div>
  );
}
