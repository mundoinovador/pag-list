import type { ReactNode } from "react";

const WHATSAPP_SUPORTE_URL =
  "https://wa.me/5500000000000?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20no%20painel.";

function IconWhatsAppOutline() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

export default function ScreenSuporte(): ReactNode {
  return (
    <div className="flex flex-col w-full p-6">
      <h2 className="text-lg text-gray-500 border-b border-b-gray-300 pb-2 mb-4">
        Suporte
      </h2>

      <div className="relative flex flex-1 w-full overflow-hidden rounded-xl border border-gray-200/80 bg-white/70">
        {/* Wallpaper minimalista com poucos traços abstratos */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full text-emerald-700/[0.08]"
          viewBox="0 0 800 500"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="650"
            cy="95"
            r="140"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="6 8"
          />
          <path
            d="M-40 390 C150 310, 260 470, 480 370"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M520 460 Q640 330 830 385"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 py-10 text-center">
          <span className="mb-3 rounded-full border border-emerald-200/90 bg-emerald-50/80 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-emerald-700">
            Atendimento direto
          </span>

          <h3 className="text-xl font-semibold tracking-tight text-gray-800">
            Precisa de ajuda com o painel?
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500">
            Clique nesse botão para acessar o suporte e falar com a equipe sem
            sair da sua operação.
          </p>

          <a
            href={WHATSAPP_SUPORTE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-6 inline-flex items-center gap-3 rounded-xl border border-emerald-600/45 bg-transparent px-6 py-3 text-sm font-medium text-emerald-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-600 hover:bg-emerald-600/12 hover:shadow-[0_10px_28px_-10px_rgba(5,150,105,0.45)] active:translate-y-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600/80 text-white transition-transform duration-300 group-hover:scale-105 group-hover:bg-emerald-600">
              <IconWhatsAppOutline />
            </span>
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
