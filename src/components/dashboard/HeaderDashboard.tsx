import { iniciarDashboard } from "@lib/dashboard";
import { useEffect, useState, type ReactNode } from "react";

export default function HeaderDashboard({
  logoutEvent,
}: {
  logoutEvent: () => Promise<void>;
}): ReactNode {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    return iniciarDashboard();
  }, []);

  return (
    <header
      className="
        flex
        justify-between
        items-center
        mb-6
        p-4
        px-8
        max-[850px]:gap-4
      "
    >
      <div className="flex gap-2 items-center justify-center cursor-pointer transition-shadow duration-300 hover:shadow-lg p-6 px-4 border border-white hover:border-gray-200 rounded-lg">
        <div className="flex w-16">
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTu9q6Tcser4l7DlRay0Ug9UEE_VszwqKMHGovGOUlyjg&s=10"
            alt=""
          />
        </div>

        <div>
          <h1 className="m-0 text-[20px] font-bold">Painel Administrativo</h1>

          <p className="text-[14px] text-slate-500">
            Gerencie produtos e pedidos
          </p>
        </div>
      </div>

      {/* Desktop */}
      <div
        className="
          flex
          flex-col
          items-end
          gap-1.5
          max-[600px]:hidden
        "
      >
        <p id="authStatus" className="m-0"></p>

        <button
          onClick={logoutEvent}
          className="
              border
              border-black
              text-black-950
              rounded-[10px]
              px-8
              py-3
              cursor-pointer
              transition-colors
              duration-300

              hover:bg-black
              hover:text-white
            "
        >
          Sair
        </button>
      </div>

      {/* Mobile */}
      <div className="block min-[601px]:hidden">
        {/* Menu fullscreen */}
        <nav
          className={`
            fixed
            top-0
            right-0
            z-10
            h-screen
            w-screen
            bg-[#e3e4f0]
            flex
            flex-col
            justify-center
            items-center
            gap-8
            transition-opacity
            duration-300

            ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"}
          `}
        >
          <p
            id="authStatus"
            className="
              text-white
              text-sm
            "
          />

          <a
            href="/dashboard"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Pedidos
          </a>

          <a
            href="/dashboard/produtos"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Produtos
          </a>

          <a
            href="/dashboard/novo-produto"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Novo produto
          </a>

          <a
            href="/dashboard/qrcode"
            className="text-2xl! hover:underline hover:font-bold! transition duration-200 sm:text-sm! md:text-lg!"
          >
            Qrcode cliente
          </a>

          <button
            onClick={logoutEvent}
            className="
              border
              border-black
              text-black-950
              rounded-[10px]
              px-8
              py-3
              cursor-pointer
              transition-colors
              duration-300

              hover:bg-black
              hover:text-white
            "
          >
            Sair
          </button>
        </nav>

        {/* Hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className={`
            flex
            w-10
            h-8
            flex-col
            gap-2
            cursor-pointer
            items-center
            justify-center
            z-20
            transition-transform
            hover:scale-[1.1]

            ${menuOpen ? "fixed right-10 top-22" : ""}
          `}
        >
          <span
            className={`
              w-full
              h-0.5
              bg-[#292929]
              transition-transform
              duration-300

              ${menuOpen ? "-translate-y-2 rotate-45 bg-black" : ""}
            `}
          />

          <span
            className={`
              w-full
              h-0.5
              bg-black
              transition-opacity
              duration-300

              ${menuOpen ? "opacity-0" : ""}
            `}
          />

          <span
            className={`
              w-full
              h-0.5
              bg-black
              transition-transform
              duration-300

              ${menuOpen ? "-translate-y-7 -rotate-45 bg-black" : ""}
            `}
          />
        </button>
      </div>
    </header>
  );
}
