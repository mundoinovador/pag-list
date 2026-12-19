import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

import { observarUsuario } from "@lib/auth";
import { limparNomePasta } from "@lib/utils";
import CompartilharCatalogo from "@components/dashboard/PopupConfig/CompartilharCatalogo";

export default function QrCodeCatalogo() {
  const [lojaId, setLojaId] = useState<string | null>(null);

  const [gerado, setGerado] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [compartilharAberto, setCompartilharAberto] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

  async function gerarQRCode() {
    if (!canvasRef.current || !lojaId) {
      return;
    }

    try {
      setGerando(true);

      const linkCatalogo = `${window.location.origin}/catalogo/${lojaId}`;

      await QRCode.toCanvas(canvasRef.current, linkCatalogo, {
        width: innerWidth <= 500 ? 300 : 500,
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#111827",
          light: "#ffffff",
        },
      });

      setGerado(true);
    } catch (error) {
      console.error("Erro ao gerar QR Code:", error);
    } finally {
      setGerando(false);
    }
  }

  return (
    <section className="container-qrcode flex justify-center">
      <div
        className="
          qr
          flex
          flex-col
          items-center
          w-full
          max-w-150
          my-8
          bg-white
          rounded-2xl
          p-5
        "
      >
        <h2 className="m-0 text-lg font-semibold">Gerar QR Code do catálogo</h2>

        <div
          className="
            flex
            justify-center
            items-center
            bg-white
            p-4
            rounded-xl
            border
            border-slate-200
          "
        >
          <canvas ref={canvasRef} className={gerado ? "block" : "hidden"} />
        </div>

        <div className="w-full flex flex-col gap-4">
          <button
            type="button"
            onClick={gerarQRCode}
            disabled={gerando || !lojaId}
            className="
              w-full
              border
              border-[#cbced3]
              rounded-[10px]
              bg-blue-600
              text-white
              p-3.25
              cursor-pointer
              disabled:opacity-50
            "
          >
            {gerando ? "Gerando..." : "Gerar QR Code"}
          </button>

          <button
            type="button"
            onClick={() => setCompartilharAberto(true)}
            disabled={!lojaId}
            className="
              w-full
              border
              border-[#cbced3]
              rounded-[10px]
              bg-white
              text-slate-900
              p-3.25
              cursor-pointer
              hover:bg-slate-50
              disabled:opacity-50
            "
          >
            Compartilhar catálogo
          </button>

          {/* <a
            href={"/dashboard/preview/" + lojaId}
            className="
              w-full
              border
              border-[#cbced3]
              rounded-[10px]
              bg-blue-600
              text-center
              text-white
              p-3.25
              cursor-pointer
              disabled:opacity-50
            "
          >
            Personalizar catalogo
          </a> */}
        </div>
      </div>

      <CompartilharCatalogo
        aberto={compartilharAberto}
        onFechar={() => setCompartilharAberto(false)}
        lojaId={lojaId ?? undefined}
      />
    </section>
  );
}
